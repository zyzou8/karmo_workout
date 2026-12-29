import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ActionSheetIOS, Alert, Platform, Pressable, Share, View } from 'react-native'
import { useFormory } from '../formory-store'
import { uiCopy } from '../ui-copy'
import { recordSummary, workoutSummary } from '../helpers'
import { useCopy } from '../shared'
import { extraCopy, useX } from '../extra-copy'
import { Chip, ExerciseArt, Grid, H1, Input, Kicker, MealIcon, Outline, Press, Primary, Row, Sheet, Surface, T, usePalette } from '../ui'
import { fetchSocial, socialAction, type SocialAction, type SocialFeed, type SocialFriend, type SocialPost, type SocialRank } from '../../lib/social'

type X = ReturnType<typeof extraCopy>
const errorText = (x: X, e: unknown, fallback: string) => {
  const base = x.friends.errors[(e as Error)?.message] ?? fallback
  const detail = (e as { detail?: string })?.detail
  return detail ? `${base}\n(${detail})` : base
}

/** Report / block, required by App Store review for content from other people. */
function moderate(x: X, person: { id: string; displayName: string }, postId: string | undefined, after: () => void) {
  const f = x.friends
  const report = () => Alert.alert(f.reportTitle, f.reportBody, [
    ...f.reasons.map((reason, i) => ({
      text: reason,
      // The server gets the English reason so moderators read one language.
      onPress: () => { void socialAction({ action: 'report', personId: person.id, postId, reason: extraCopy('en').friends.reasons[i] ?? reason }).then(() => Alert.alert(f.thanks)).catch(() => {}) },
    })),
    { text: x.common.cancel, style: 'cancel' as const },
  ])
  const block = () => Alert.alert(f.blockTitle(person.displayName), f.blockBody, [
    { text: x.common.cancel, style: 'cancel' },
    { text: f.block, style: 'destructive', onPress: () => { void socialAction({ action: 'block', personId: person.id }).then(after).catch(() => {}) } },
  ])
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions({ title: person.displayName, options: [f.report, f.block, x.common.cancel], destructiveButtonIndex: 1, cancelButtonIndex: 2 },
      i => { if (i === 0) report(); if (i === 1) block() })
  } else {
    Alert.alert(person.displayName, undefined, [{ text: f.report, onPress: report }, { text: f.block, style: 'destructive', onPress: block }, { text: x.common.cancel, style: 'cancel' }])
  }
}

/** Friends sheet (prototype `FriendsSheet`). */
export function FriendsSheet({ onClose }: { onClose: () => void }) {
  const p = usePalette()
  const self = useFormory(s => s.socialSelf)
  const x = useX()
  const f = x.friends
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [feed, setFeed] = useState<SocialFeed | null>(null)

  const load = useCallback(async () => { try { setFeed(await fetchSocial()) } catch { /* keep last */ } }, [])
  useEffect(() => {
    void load()
    const timer = setInterval(() => void load(), 4000)
    return () => clearInterval(timer)
  }, [load])

  async function run(body: SocialAction, fallback: string) {
    try {
      const next = await socialAction(body)
      setFeed(next)
      return next
    } catch (e) {
      setError(errorText(x, e, fallback))
      return null
    }
  }

  async function send() {
    setBusy(true); setError(''); setNote('')
    const result = await run({ action: 'add', code }, f.failed)
    setBusy(false)
    if (!result) return
    setCode('')
    setNote(result.status === 'accepted' ? f.friendsNow : f.sent)
  }

  const requests = feed?.requests ?? []
  const friends = feed?.friends ?? []
  const blocked = feed?.blocked ?? []

  return (
    <Sheet title={f.title} onClose={onClose}>
      <Kicker>{f.yourCode}</Kicker>
      <T size="4xl" tone="primary" selectable style={{ marginTop: 4, letterSpacing: 6.5 }}>{self?.code ?? '······'}</T>
      {self?.code ? <Outline onPress={() => { void Share.share({ message: f.shareMsg(self.code) }) }} style={{ marginTop: 12 }}>{f.share}</Outline> : null}
      <T size="sm" tone="muted" style={{ marginTop: 20 }}>{f.addCode}</T>
      <Row gap={2} style={{ marginTop: 4 }}>
        <Input value={code} onChangeText={v => setCode(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} autoCapitalize="characters" autoCorrect={false}
          style={{ flex: 1, minWidth: 0, textAlign: 'center', fontSize: 20, letterSpacing: 4 }} />
        <Press onPress={() => void send()} disabled={busy || !self || code.length !== 6}
          style={{ height: 56, borderRadius: 16, backgroundColor: p.primary, paddingHorizontal: 16, justifyContent: 'center' }}>
          <T tone="primaryFg">{x.common.send}</T>
        </Press>
      </Row>
      {error ? <T size="sm" tone="leaf" style={{ marginTop: 8 }}>{error}</T> : null}
      {note ? <T size="sm" tone="muted" style={{ marginTop: 8 }}>{note}</T> : null}

      {requests.length > 0 && (<>
      <T size="lg" tone="primary" display style={{ marginTop: 20 }}>{f.requests}</T>
      {(
        <View style={{ marginTop: 8, gap: 8 }}>
          {requests.map(request => (
            <Surface key={request.id} radius={16} style={{ paddingVertical: 12 }}>
              <Pressable onLongPress={() => moderate(x, request, undefined, load)}><T>{request.displayName}</T></Pressable>
              <Grid cols={2} gap={2} style={{ marginTop: 8 }}>
                <Primary height={40} onPress={() => { void run({ action: 'accept', personId: request.id }, f.failed) }}><T size="sm" tone="primaryFg">{f.accept}</T></Primary>
                <Outline height={40} onPress={() => { void run({ action: 'decline', personId: request.id }, f.failed) }}><T size="sm">{f.decline}</T></Outline>
              </Grid>
            </Surface>
          ))}
        </View>
      )}
      </>)}

      <T size="lg" tone="primary" display style={{ marginTop: 20 }}>{f.list}</T>
      {friends.length === 0 ? <T size="sm" tone="muted" style={{ marginTop: 8 }}>{f.none}</T> : (
        <View style={{ marginTop: 8, gap: 8 }}>
          {friends.map(friend => (
            <Row key={friend.id} style={{ justifyContent: 'space-between', borderRadius: 16, backgroundColor: p.surface, paddingHorizontal: 16, paddingVertical: 8 }}>
              <Pressable onLongPress={() => moderate(x, friend, undefined, load)} style={{ flex: 1 }}><T>{friend.displayName}</T></Pressable>
              <Press onPress={() => { void run({ action: 'remove', personId: friend.id }, f.failed) }} style={{ height: 40, paddingHorizontal: 8, justifyContent: 'center' }}>
                <T size="sm" tone="muted">{f.remove}</T>
              </Press>
            </Row>
          ))}
        </View>
      )}

      {blocked.length > 0 && (
        <>
          <T size="lg" tone="primary" display style={{ marginTop: 20 }}>{f.blocked}</T>
          <View style={{ marginTop: 8, gap: 8 }}>
            {blocked.map(person => (
              <Row key={person.id} style={{ justifyContent: 'space-between', borderRadius: 16, backgroundColor: p.surface, paddingHorizontal: 16, paddingVertical: 8 }}>
                <T>{person.displayName}</T>
                <Press onPress={() => { void run({ action: 'unblock', personId: person.id }, f.failed) }} style={{ height: 40, paddingHorizontal: 8, justifyContent: 'center' }}>
                  <T size="sm" tone="muted">{f.unblock}</T>
                </Press>
              </Row>
            ))}
          </View>
        </>
      )}
    </Sheet>
  )
}

/** Social tab (prototype `Social`). */
export function Social({ refresh, onAdd }: { refresh: number; onAdd: () => void }) {
  const p = usePalette()
  const self = useFormory(s => s.socialSelf)
  const sessions = useFormory(s => s.sessions)
  const meals = useFormory(s => s.meals)
  const [section, setSection] = useState<'wall' | 'rank'>('wall')
  const [metric, setMetric] = useState<'calories' | 'protein' | 'workouts'>('calories')
  const [posts, setPosts] = useState<SocialPost[]>([])
  const [rank, setRank] = useState<SocialRank[]>([])
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!self) return
    let stop = false
    async function load() {
      try {
        const next = await fetchSocial()
        if (!stop) { setPosts(next.posts); setRank(next.rank) }
      } catch { /* offline: keep what is shown */ }
    }
    void load()
    const timer = setInterval(() => void load(), 8000)
    return () => { stop = true; clearInterval(timer) }
  }, [self, sessions.length, meals.length, refresh, tick])

  const wall = posts.filter(post => post.kind === 'workout' || post.kind === 'achievement' || post.kind === 'meal')
  const ranked = [...rank].sort((a, b) => b[metric] - a[metric] || a.displayName.localeCompare(b.displayName))
  const copy = useCopy()
  const chrome = uiCopy(useFormory(s => s.locale)).chrome
  const metricUnit = metric === 'calories' ? 'kcal' : metric === 'protein' ? 'g' : ''
  const segBtn = (on: boolean) => ({ height: 44, borderRadius: 16, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: on ? p.primary : p.surface })

  return (
    <View>
      <H1>{copy.nav.social}</H1>
      <Grid cols={2} gap={2} style={{ marginTop: 16 }}>
        <Press onPress={() => setSection('wall')} style={segBtn(section === 'wall')}><T size="sm" tone={section === 'wall' ? 'primaryFg' : 'fg'}>{copy.social.wall}</T></Press>
        <Press onPress={() => setSection('rank')} style={segBtn(section === 'rank')}><T size="sm" tone={section === 'rank' ? 'primaryFg' : 'fg'}>{copy.social.rank}</T></Press>
      </Grid>
      {section === 'wall' ? (
        <View style={{ marginTop: 16, gap: 12 }}>
          {wall.length === 0 && (
            <View style={{ minHeight: 288, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
              <T size="sm" tone="muted" center>{copy.social.empty}</T>
              <Press onPress={onAdd} style={{ marginTop: 16, height: 48, borderRadius: 16, backgroundColor: p.primary, paddingHorizontal: 20, justifyContent: 'center' }}>
                <T tone="primaryFg">{chrome.addFriends}</T>
              </Press>
            </View>
          )}
          {wall.map(post => <FeedCard key={post.id} post={post} onChanged={() => setTick(n => n + 1)} />)}
        </View>
      ) : (
        <View style={{ marginTop: 16 }}>
          <Row gap={2} wrap>
            <Chip on={metric === 'calories'} onPress={() => setMetric('calories')}>{copy.social.calories}</Chip>
            <Chip on={metric === 'protein'} onPress={() => setMetric('protein')}>{copy.social.protein}</Chip>
            <Chip on={metric === 'workouts'} onPress={() => setMetric('workouts')}>{copy.social.workouts}</Chip>
          </Row>
          <View style={{ marginTop: 12, gap: 8 }}>
            {ranked.map((row, index) => (
              <Row key={row.personId} gap={3} style={{ borderRadius: 16, backgroundColor: p.surface, paddingHorizontal: 16, paddingVertical: 12 }}>
                <T size="lg" tone="primary" style={{ width: 24 }}>{index + 1}</T>
                <T style={{ flex: 1 }}>{row.personId === self?.id ? copy.social.you : row.displayName}</T>
                <T size="sm" tone="muted">{row[metric]}{metricUnit ? ` ${metricUnit}` : ''}</T>
              </Row>
            ))}
          </View>
        </View>
      )}
    </View>
  )
}

function FeedCard({ post, onChanged }: { post: SocialPost; onChanged: () => void }) {
  const p = usePalette()
  const copy = useCopy()
  const x = useX()
  const parts = post.summary.split(' · ')
  const name = parts[0] ?? ''
  const detail = parts.slice(1).join(' · ')
  const menu = () => {
    if (post.mine) {
      Alert.alert(x.friends.deletePost, undefined, [
        { text: x.common.cancel, style: 'cancel' },
        { text: x.common.delete, style: 'destructive', onPress: () => { void socialAction({ action: 'deletePost', postId: post.id }).then(onChanged).catch(() => {}) } },
      ])
    } else {
      moderate(x, { id: post.personId, displayName: post.displayName }, post.id, onChanged)
    }
  }
  return (
    <Pressable onLongPress={menu} accessibilityHint={x.friends.longPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 24, backgroundColor: p.surface, padding: 12 }}>
      {post.kind === 'meal' ? <MealIcon icon={post.icon} type={name} /> : <ExerciseArt name={name} size={64} />}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Row style={{ alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
          <T size="sm" tone="primary" lines={1} style={{ flexShrink: 1 }}>{post.displayName}</T>
          <T size="xs" tone="muted">{x.labels.ago(Math.max(0, Math.round((Date.now() - new Date(post.createdAt).getTime()) / 60000)))}</T>
        </Row>
        {post.kind === 'achievement' && <T size="xs" kicker style={{ marginTop: 4, letterSpacing: 0.3 }}>{copy.social.record}</T>}
        <T size="2xl" leading="none" style={{ marginTop: 4 }}>{detail || name}</T>
        {detail ? <T size="sm" tone="muted" lines={1} style={{ marginTop: 4 }}>{name}</T> : null}
      </View>
    </Pressable>
  )
}

/** Keeps your social profile and posts in step with your log (prototype `SocialSync`). */
export function SocialSync() {
  const self = useFormory(s => s.socialSelf)
  const setSocialSelf = useFormory(s => s.setSocialSelf)
  const sessions = useFormory(s => s.sessions)
  const meals = useFormory(s => s.meals)
  const profile = useFormory(s => s.profile)
  const seen = useRef(new Set<string>())

  useEffect(() => {
    let cancel = false
    const name = profile.name.trim() || 'Member'
    void (async () => {
      try {
        let feed = await fetchSocial()
        if (feed.me.displayName !== name) feed = await socialAction({ action: 'profile', displayName: name })
        if (cancel) return
        const me = feed.me
        if (!self || self.id !== me.id || self.code !== me.code || self.since !== me.since) {
          setSocialSelf({ id: me.id, code: me.code, since: me.since })
        }
      } catch { /* offline; try again next time */ }
    })()
    return () => { cancel = true }
  }, [self, profile.name, setSocialSelf])

  useEffect(() => {
    if (!self) return
    const jobs: { sourceId: string; kind: 'workout' | 'achievement' | 'meal'; summary: string; calories?: number; protein?: number; at: string; icon?: string }[] = []
    const older = [...sessions].sort((a, b) => a.at.localeCompare(b.at))
    for (const session of sessions) {
      if (session.at < self.since) continue
      jobs.push({ sourceId: `workout:${session.id}`, kind: 'workout', summary: workoutSummary(session), at: session.at })
      const prior = older.filter(row => row.exercise === session.exercise && row.at < session.at)
      const record = recordSummary(session, prior)
      if (record) jobs.push({ sourceId: `record:${session.id}`, kind: 'achievement', summary: record, at: session.at })
    }
    for (const meal of meals) {
      if (meal.at < self.since) continue
      // Wait for the meal's own icon (a few seconds), unless it got stuck.
      if (meal.iconPending && Date.now() - Date.parse(meal.at) < 2 * 60 * 1000) continue
      jobs.push({
        sourceId: `meal:${meal.id}`,
        kind: 'meal',
        summary: `${meal.type} · ${meal.name || 'Meal'}${meal.calories ? ` · ${Math.round(meal.calories)} kcal` : ''}`,
        calories: Math.round(meal.calories ?? 0),
        protein: Math.round(meal.protein ?? 0),
        at: meal.at,
        ...(meal.icon ? { icon: meal.icon } : {}),
      })
    }
    const fresh = jobs.filter(job => !seen.current.has(job.sourceId))
    if (!fresh.length) return
    fresh.forEach(job => seen.current.add(job.sourceId))
    void socialAction({ action: 'publish', items: fresh } as unknown as SocialAction).catch(() => {
      fresh.forEach(job => seen.current.delete(job.sourceId))
    })
  }, [self, sessions, meals])

  return null
}

export type { SocialFriend }
