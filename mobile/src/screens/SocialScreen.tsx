import React, { useCallback, useEffect, useState } from 'react'
import { ActionSheetIOS, Alert, Image, Platform, Pressable, RefreshControl, Share, Switch, Text, View } from 'react-native'
import { useIsFocused, useNavigation } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Body, Card, Chip, Chips, Field, Icon, IconButton, Kicker, Muted, Outline, Page, Primary, Segment, Sheet, Title, useKit, tap } from '../ui/kit'
import { exerciseArt, mealArt } from '../ui/art'
import { useSR } from '../lib/i18n/sr'
import { loadSharing, saveSharing, SocialFriend, SocialPost, useSocialFeed } from '../lib/social'
import { fonts } from '../theme'
import type { RootStackParamList } from '../navigation'

type Metric = 'calories' | 'protein' | 'workouts'

export function timeAgo(iso: string, ago: ReturnType<typeof useSR>['home']['ago']): string {
  const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000))
  if (mins < 1) return ago.now
  if (mins < 60) return ago.m(mins)
  if (mins < 60 * 24) return ago.h(Math.round(mins / 60))
  return ago.d(Math.round(mins / 1440))
}

/** Social tab: friends' workouts, records and meals, plus a 7-day ranking. */
export default function SocialScreen() {
  const sr = useSR()
  const { c } = useKit()
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()
  const focused = useIsFocused()
  const { feed, error, loading, reload, act } = useSocialFeed(focused)
  const [section, setSection] = useState<'wall' | 'rank'>('wall')
  const [metric, setMetric] = useState<Metric>('calories')
  const [friendsOpen, setFriendsOpen] = useState(false)
  const [sharing, setSharing] = useState(true)

  useEffect(() => { loadSharing().then(setSharing) }, [focused])

  const toggleSharing = async (on: boolean) => {
    setSharing(on)
    await saveSharing(on)
    if (on) void reload()
  }

  const report = (post: SocialPost | null, person: { id: string; displayName: string }) => {
    const reasons = sr.social.reasons
    const send = (reason: string) => {
      void act({ action: 'report', personId: person.id, postId: post?.id, reason }).then(r => {
        if (!r.error) Alert.alert(sr.social.reported)
      })
    }
    Alert.alert(sr.social.reportTitle, sr.social.reportBody, [
      { text: reasons.spam, onPress: () => send('spam') },
      { text: reasons.offensive, onPress: () => send('offensive') },
      { text: reasons.other, onPress: () => send('other') },
      { text: sr.cancel, style: 'cancel' },
    ])
  }

  const block = (person: { id: string; displayName: string }) => {
    Alert.alert(sr.social.blockTitle(person.displayName), sr.social.blockBody, [
      { text: sr.cancel, style: 'cancel' },
      { text: sr.social.block, style: 'destructive', onPress: () => { void act({ action: 'block', personId: person.id }) } },
    ])
  }

  const postMenu = (post: SocialPost) => {
    const person = { id: post.personId, displayName: post.displayName }
    if (post.mine) {
      const del = () => { void act({ action: 'deletePost', postId: post.id }) }
      if (Platform.OS === 'ios') {
        ActionSheetIOS.showActionSheetWithOptions(
          { options: [sr.social.deletePost, sr.cancel], destructiveButtonIndex: 0, cancelButtonIndex: 1 },
          i => { if (i === 0) del() },
        )
      } else {
        Alert.alert(sr.social.postMenu, undefined, [{ text: sr.social.deletePost, style: 'destructive', onPress: del }, { text: sr.cancel, style: 'cancel' }])
      }
      return
    }
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { title: post.displayName, options: [sr.social.report, sr.social.block, sr.cancel], destructiveButtonIndex: 1, cancelButtonIndex: 2 },
        i => { if (i === 0) report(post, person); if (i === 1) block(person) },
      )
    } else {
      Alert.alert(sr.social.postMenu, undefined, [
        { text: sr.social.report, onPress: () => report(post, person) },
        { text: sr.social.block, style: 'destructive', onPress: () => block(person) },
        { text: sr.cancel, style: 'cancel' },
      ])
    }
  }

  const ranked = [...(feed?.rank ?? [])].sort((a, b) => b[metric] - a[metric] || a.displayName.localeCompare(b.displayName))
  const unit = metric === 'calories' ? ' kcal' : metric === 'protein' ? ' g' : ''
  const badge = feed?.requests.length ?? 0

  return (
    <Page
      refresh={<RefreshControl refreshing={loading && !!feed} onRefresh={reload} tintColor={c.leaf} />}
      actions={<>
        <View>
          <IconButton name="person.badge.plus" label={sr.nav.addFriends} onPress={() => setFriendsOpen(true)} />
          {badge > 0 && (
            <View style={{ position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: c.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
              <Text style={{ color: '#fff', fontSize: 11, fontFamily: fonts.bodyBold }}>{badge}</Text>
            </View>
          )}
        </View>
        <IconButton name="gearshape" label={sr.nav.settings} onPress={() => navigation.navigate('Me')} />
      </>}
    >
      <Kicker>{sr.social.title}</Kicker>
      <Title>{sr.social.title}</Title>
      <View style={{ marginTop: 16 }}>
        <Segment value={section} onChange={setSection} options={[{ id: 'wall', label: sr.social.wall }, { id: 'rank', label: sr.social.rank }]} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 }}>
        <Muted style={{ flex: 1, fontSize: 13 }}>{sharing ? sr.social.sharing : sr.social.sharingOff}</Muted>
        <Switch value={sharing} onValueChange={toggleSharing} trackColor={{ true: c.leaf, false: c.line }} />
      </View>

      {error && !feed && <Muted style={{ marginTop: 24, textAlign: 'center' }}>{sr.social.offline}</Muted>}

      {feed && section === 'wall' && (
        <View style={{ marginTop: 14, gap: 12 }}>
          {feed.posts.length === 0 && (
            <View style={{ minHeight: 260, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
              <Muted style={{ textAlign: 'center', fontSize: 14 }}>{sr.social.empty}</Muted>
              <Primary onPress={() => setFriendsOpen(true)} height={48} style={{ marginTop: 16, alignSelf: 'center' }}>{sr.nav.addFriends}</Primary>
            </View>
          )}
          {feed.posts.map(post => <FeedCard key={post.id} post={post} onMenu={() => postMenu(post)} />)}
        </View>
      )}

      {feed && section === 'rank' && (
        <View style={{ marginTop: 14 }}>
          <Muted style={{ fontSize: 14 }}>{sr.social.week}</Muted>
          <Chips>
            {(['calories', 'protein', 'workouts'] as Metric[]).map(m => (
              <Chip key={m} on={metric === m} onPress={() => setMetric(m)}>{sr.social[m]}</Chip>
            ))}
          </Chips>
          <View style={{ marginTop: 12, gap: 8 }}>
            {ranked.map((row, i) => (
              <Card key={row.personId} radius={16} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
                <Text style={{ width: 24, color: c.primary, fontFamily: fonts.display, fontSize: 18 }}>{i + 1}</Text>
                <Body style={{ flex: 1 }}>{row.you ? sr.social.you : row.displayName}</Body>
                <Muted style={{ fontSize: 14 }}>{row[metric].toLocaleString()}{unit}</Muted>
              </Card>
            ))}
          </View>
        </View>
      )}

      {feed && (
        <FriendsSheet
          visible={friendsOpen}
          onClose={() => setFriendsOpen(false)}
          code={feed.me.code}
          friends={feed.friends}
          requests={feed.requests}
          sent={feed.sent}
          blocked={feed.blocked}
          act={act}
          onReport={p => report(null, p)}
          onBlock={block}
        />
      )}
    </Page>
  )
}

function FeedCard({ post, onMenu }: { post: SocialPost; onMenu: () => void }) {
  const sr = useSR()
  const { c } = useKit()
  const parts = post.summary.split(' · ')
  const head = parts[0] ?? ''
  const detail = post.kind === 'meal' ? parts.slice(1).join(' · ') : parts.slice(1).join(' · ')
  const art = post.kind === 'meal' ? mealArt(head) : exerciseArt(head)
  return (
    <Pressable onLongPress={() => { tap(); onMenu() }} accessibilityHint={sr.social.postMenu}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.surface, borderRadius: 24, padding: 12 }}>
      <Image source={art} style={{ width: 64, height: 64, borderRadius: 16, backgroundColor: c.sage }} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
          <Text style={{ color: c.primary, fontFamily: fonts.body, fontSize: 14, flexShrink: 1 }} numberOfLines={1}>{post.displayName}</Text>
          <Muted small>{timeAgo(post.createdAt, sr.home.ago)}</Muted>
        </View>
        {post.kind === 'achievement' && <Text style={{ color: c.leaf, fontSize: 11, letterSpacing: 1, marginTop: 2, fontFamily: fonts.bodyBold }}>{sr.social.record.toUpperCase()}</Text>}
        <Text style={{ color: c.fg, fontFamily: fonts.display, fontSize: 22, marginTop: 2 }} numberOfLines={1}>{detail || head}</Text>
        {detail ? <Muted style={{ fontSize: 13 }} >{post.kind === 'meal' ? head : head}</Muted> : null}
      </View>
      <Pressable onPress={onMenu} hitSlop={10} accessibilityLabel={sr.social.postMenu}>
        <Icon name="ellipsis" size={18} color={c.muted} fallback="⋯" />
      </Pressable>
    </Pressable>
  )
}

function FriendsSheet({ visible, onClose, code, friends, requests, sent, blocked, act, onReport, onBlock }: {
  visible: boolean
  onClose: () => void
  code: string
  friends: SocialFriend[]
  requests: SocialFriend[]
  sent: SocialFriend[]
  blocked: SocialFriend[]
  act: ReturnType<typeof useSocialFeed>['act']
  onReport: (p: SocialFriend) => void
  onBlock: (p: SocialFriend) => void
}) {
  const sr = useSR()
  const f = sr.friends
  const { c } = useKit()
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null)

  const send = useCallback(async () => {
    setBusy(true)
    setNote(null)
    const r = await act({ action: 'add', code: input })
    setBusy(false)
    if (r.error) return setNote({ text: f.errors[r.error] ?? f.errors.server, bad: true })
    setInput('')
    setNote({ text: r.status === 'accepted' ? f.nowFriends : f.requestSent, bad: false })
  }, [act, input, f])

  const personMenu = (p: SocialFriend) => {
    const options = [f.remove, sr.social.report, sr.social.block, sr.cancel]
    const run = (i: number) => {
      if (i === 0) void act({ action: 'remove', personId: p.id })
      if (i === 1) onReport(p)
      if (i === 2) onBlock(p)
    }
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions({ title: p.displayName, options, destructiveButtonIndex: 2, cancelButtonIndex: 3 }, run)
    } else {
      Alert.alert(p.displayName, undefined, options.slice(0, 3).map((text, i) => ({ text, onPress: () => run(i) })))
    }
  }

  return (
    <Sheet visible={visible} title={f.title} onClose={onClose} closeLabel={sr.close}>
      <Kicker>{f.yourCode}</Kicker>
      <Text selectable style={{ color: c.primary, fontFamily: fonts.display, fontSize: 40, letterSpacing: 7, marginTop: 4 }}>{code}</Text>
      <Muted style={{ fontSize: 14, marginTop: 4 }}>{f.codeHint}</Muted>
      <Outline onPress={() => { void Share.share({ message: f.shareText(code) }) }} style={{ marginTop: 12 }}>{f.shareCode}</Outline>

      <Text style={{ color: c.muted, fontFamily: fonts.body, fontSize: 14, marginTop: 20, marginBottom: 6 }}>{f.friendCode}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Field value={input} onChange={v => setInput(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
            autoCapitalize="characters" maxLength={6} style={{ textAlign: 'center', fontSize: 22, letterSpacing: 5 }} />
        </View>
        <Primary onPress={send} disabled={input.length !== 6} busy={busy} style={{ width: 96 }}>{f.send}</Primary>
      </View>
      {note && <Text style={{ marginTop: 8, color: note.bad ? c.red : c.leaf, fontFamily: fonts.body, fontSize: 14 }}>{note.text}</Text>}

      <Section title={f.requests}>
        {requests.length === 0 ? <Muted style={{ fontSize: 14 }}>{f.noneNow}</Muted> : requests.map(r => (
          <Card key={r.id} radius={16} style={{ gap: 8 }}>
            <Body>{r.displayName}</Body>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Primary onPress={() => { void act({ action: 'accept', personId: r.id }) }} height={40} style={{ flex: 1 }}>{f.accept}</Primary>
              <Outline onPress={() => { void act({ action: 'decline', personId: r.id }) }} height={40} style={{ flex: 1 }}>{f.decline}</Outline>
            </View>
            <Pressable onPress={() => onBlock(r)}><Muted small>{sr.social.block} · {sr.social.report}</Muted></Pressable>
          </Card>
        ))}
      </Section>

      {sent.length > 0 && (
        <Section title={f.sent}>
          {sent.map(p => (
            <PersonRow key={p.id} name={p.displayName} action={f.cancelRequest} onAction={() => { void act({ action: 'remove', personId: p.id }) }} />
          ))}
        </Section>
      )}

      <Section title={f.list}>
        {friends.length === 0 ? <Muted style={{ fontSize: 14 }}>{f.noFriends}</Muted> : friends.map(p => (
          <PersonRow key={p.id} name={p.displayName} action="⋯" onAction={() => personMenu(p)} />
        ))}
      </Section>

      {blocked.length > 0 && (
        <Section title={f.blocked}>
          {blocked.map(p => (
            <PersonRow key={p.id} name={p.displayName} action={f.unblock} onAction={() => { void act({ action: 'unblock', personId: p.id }) }} />
          ))}
        </Section>
      )}
    </Sheet>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { c } = useKit()
  return (
    <View style={{ marginTop: 22, gap: 8 }}>
      <Text style={{ color: c.primary, fontFamily: fonts.display, fontSize: 19 }}>{title}</Text>
      {children}
    </View>
  )
}

function PersonRow({ name, action, onAction }: { name: string; action: string; onAction: () => void }) {
  const { c } = useKit()
  return (
    <Card radius={16} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 }}>
      <Body style={{ flex: 1 }}>{name}</Body>
      <Pressable onPress={() => { tap(); onAction() }} hitSlop={8} style={{ paddingHorizontal: 8, paddingVertical: 6 }}>
        <Text style={{ color: c.muted, fontFamily: fonts.body, fontSize: 14 }}>{action}</Text>
      </Pressable>
    </Card>
  )
}
