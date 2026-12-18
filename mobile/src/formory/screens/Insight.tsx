import React, { ReactNode, useState } from 'react'
import { View } from 'react-native'
import Svg, { Line, Path, Text as SvgText } from 'react-native-svg'
import { dayKey, sessionBurn, toLb, useFormory, weightKg } from '../formory-store'
import { uiCopy } from '../ui-copy'
import { useCopy } from '../shared'
import { Chip, FONT, H1, Kicker, Row, T, usePalette } from '../ui'

/** Insight (prototype `Insight`). */
export function Insight({ onBody }: { onBody: () => void }) {
  const p = usePalette()
  const [span, setSpan] = useState<4 | 12>(4)
  const [food, setFood] = useState<'calories' | 'protein' | 'carbs' | 'fat'>('calories')
  const [train, setTrain] = useState<'sessions' | 'volume' | 'burn'>('sessions')
  const copy = useCopy()
  const weighIns = useFormory(s => s.weighIns)
  const sessions = useFormory(s => s.sessions)
  const meals = useFormory(s => s.meals)
  const units = useFormory(s => s.units)
  const profile = useFormory(s => s.profile)
  const nutrition = useFormory(s => s.nutritionTarget)
  const chrome = uiCopy(useFormory(s => s.locale)).chrome
  const cutoff = Date.now() - span * 7 * 24 * 60 * 60 * 1000
  const weightTarget =
    nutrition?.weight != null && nutrition.weightUnit
      ? Math.round(units.weight === 'lb' ? toLb(nutrition.weight, nutrition.weightUnit) : nutrition.weightUnit === 'kg' ? nutrition.weight : nutrition.weight / 2.20462)
      : undefined
  const inSpan = (at: string) => new Date(at).getTime() >= cutoff
  const shownWeight = (weight: number, unit: 'lb' | 'kg') => (units.weight === 'lb' ? toLb(weight, unit) : unit === 'kg' ? weight : weight / 2.20462)
  function byDay(rows: { at: string; value: number }[], mode: 'sum' | 'last') {
    const ordered = rows.filter(row => inSpan(row.at)).sort((a, b) => a.at.localeCompare(b.at))
    const totals = new Map<string, number>()
    for (const row of ordered) {
      const key = dayKey(row.at)
      totals.set(key, mode === 'last' ? row.value : (totals.get(key) ?? 0) + row.value)
    }
    return [...totals.entries()].map(([key, value]) => ({
      label: new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      value: Math.round(value),
    }))
  }
  const weightData = byDay(weighIns.map(row => ({ at: row.at, value: shownWeight(row.weight, row.unit) })), 'last')
  const fatRows = weighIns.filter(row => row.bodyFat != null)
  const fatData = byDay(fatRows.map(row => ({ at: row.at, value: row.bodyFat ?? 0 })), 'last')
  const latestWeigh = weighIns[0]
  const body = latestWeigh ? weightKg(latestWeigh.weight, latestWeigh.unit) : weightKg(Number(profile.weight), units.weight)
  const sessionData = byDay(sessions.map(session => ({ at: session.at, value: 1 })), 'sum')
  const volumeData = byDay(sessions.map(session => ({
    at: session.at,
    value: session.sets.reduce((sum, set) => {
      if (set.minutes != null) return sum
      const load = set.reps * toLb(set.weight, session.unit)
      return sum + (units.weight === 'lb' ? load : load / 2.20462)
    }, 0),
  })), 'sum')
  const burnData = byDay(sessions.map(session => ({ at: session.at, value: sessionBurn(session, body) })), 'sum')

  const foodMeta = {
    calories: { title: `${copy.insight.calories} · kcal`, unit: 'kcal', empty: 'calories' },
    protein: { title: `${copy.insight.protein} · g`, unit: 'g', empty: 'protein' },
    carbs: { title: `${copy.insight.carbs} · g`, unit: 'g', empty: 'carbs' },
    fat: { title: `${copy.insight.fat} · g`, unit: 'g', empty: 'fat' },
  } as const
  const foodChart = foodMeta[food]
  const foodGoal = nutrition?.[food]
  const foodData = byDay(meals.filter(meal => meal[food] != null).map(meal => ({ at: meal.at, value: meal[food] ?? 0 })), 'sum')
  const sessionCount = sessionData.reduce((total, point) => total + point.value, 0)
  const trainMeta = {
    sessions: { title: copy.insight.sessions, empty: copy.home.none, data: sessionData },
    volume: { title: `${copy.insight.volume} · ${units.weight}`, empty: copy.home.none, data: volumeData },
    burn: { title: copy.insight.burn, empty: copy.home.none, data: burnData },
  } as const

  const latestWeight = [...weighIns].filter(row => inSpan(row.at)).sort((a, b) => b.at.localeCompare(a.at))[0]
  const weightLine = !latestWeight
    ? copy.insight.weightNone
    : weightTarget == null
      ? copy.insight.weightNoTarget
      : Math.round(shownWeight(latestWeight.weight, latestWeight.unit)) < weightTarget
        ? copy.insight.weightUnder
        : Math.round(shownWeight(latestWeight.weight, latestWeight.unit)) > weightTarget
          ? copy.insight.weightOver
          : copy.insight.weightOn
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
  const proteinDays = new Map<string, number>()
  if (nutrition?.protein) {
    for (const meal of meals) {
      if (new Date(meal.at).getTime() < weekAgo || meal.protein == null) continue
      const key = dayKey(meal.at)
      proteinDays.set(key, (proteinDays.get(key) ?? 0) + meal.protein)
    }
  }
  const proteinHits = [...proteinDays.values()].filter(value => nutrition?.protein != null && value >= nutrition.protein).length
  const proteinLine = !nutrition?.protein ? '' : proteinDays.size === 0 ? copy.insight.proteinNone : copy.insight.proteinHit(proteinHits)

  return (
    <View>
      <Kicker>{copy.nav.insight}</Kicker>
      <H1>{copy.insight.title}</H1>
      <T tone="muted" style={{ marginTop: 8 }}>{copy.insight.day}</T>
      <Row gap={2} wrap style={{ marginTop: 16 }}>
        <Chip on={span === 4} onPress={() => setSpan(4)}>{copy.insight.w4}</Chip>
        <Chip on={span === 12} onPress={() => setSpan(12)}>{copy.insight.w12}</Chip>
      </Row>
      <View style={{ marginTop: 16, borderRadius: 16, backgroundColor: p.surface, paddingHorizontal: 16, paddingVertical: 12 }}>
        <T size="sm" leading="relaxed">{weightLine}{proteinLine ? ` ${proteinLine}` : ''}</T>
      </View>
      <ChartCard
        title={`${copy.insight.weight} · ${units.weight}`}
        empty={weightTarget != null ? `Target ${weightTarget} ${units.weight}. Log a weigh-in to see the line.` : 'Log a weigh-in to see weight here.'}
        data={weightData}
        target={weightTarget}
        targetLabel={weightTarget != null ? `Target ${weightTarget} ${units.weight}` : undefined}
        chips={<Chip on={false} onPress={onBody}>{copy.insight.logWeight}</Chip>}
      />
      {fatData.length > 0 && <ChartCard title={`${copy.insight.bodyFat} · %`} empty="" data={fatData} />}
      <ChartCard
        title={trainMeta[train].title}
        empty={trainMeta[train].empty}
        data={trainMeta[train].data}
        sparse={train === 'sessions' && sessionData.length < 2 ? chrome.sessionsToday(sessionCount) : undefined}
        chips={<>
          <Chip on={train === 'sessions'} onPress={() => setTrain('sessions')}>{copy.insight.sessions}</Chip>
          <Chip on={train === 'volume'} onPress={() => setTrain('volume')}>{copy.insight.volume}</Chip>
          <Chip on={train === 'burn'} onPress={() => setTrain('burn')}>{copy.insight.burn}</Chip>
        </>}
      />
      <ChartCard
        title={foodChart.title}
        empty={foodGoal != null ? `Target ${foodGoal} ${foodChart.unit}. Log a meal with ${foodChart.empty} to see the line.` : `Log a meal with ${foodChart.empty} to see it here.`}
        data={foodData}
        target={foodGoal}
        targetLabel={foodGoal != null ? `Target ${foodGoal} ${foodChart.unit}` : undefined}
        chips={<>
          {(['calories', 'protein', 'carbs', 'fat'] as const).map(key => (
            <Chip key={key} on={food === key} onPress={() => setFood(key)}>{copy.insight[key]}</Chip>
          ))}
        </>}
      />
    </View>
  )
}

function ChartCard({ title, empty, data, note, target, targetLabel, chips, sparse }: {
  title: string; empty: string; data: { label: string; value: number }[]; note?: string; target?: number; targetLabel?: string; chips?: ReactNode; sparse?: string
}) {
  const p = usePalette()
  const [width, setWidth] = useState(0)
  const marks = data.map(point => point.value)
  if (target != null) marks.push(target)
  const low = marks.length ? Math.min(...marks) : 0
  const high = marks.length ? Math.max(...marks) : 0
  const pad = Math.max(5, (high - low) * 0.2)
  const H = 160, AXIS = 20, plotH = H - AXIS
  const min = low - pad, max = high + pad
  const x = (i: number) => (data.length <= 1 ? width / 2 : 6 + (i * (width - 12)) / (data.length - 1))
  const y = (v: number) => plotH - ((v - min) / (max - min || 1)) * plotH
  const pts = data.map((d, i) => [x(i), y(d.value)] as const)
  // Smooth (monotone-ish) curve through the points, like Recharts' type="monotone".
  const line = pts.reduce((path, [px, py], i) => {
    if (i === 0) return `M${px},${py}`
    const [qx, qy] = pts[i - 1]
    const cx = (qx + px) / 2
    return `${path} C${cx},${qy} ${cx},${py} ${px},${py}`
  }, '')
  const area = pts.length ? `${line} L${pts[pts.length - 1][0]},${plotH} L${pts[0][0]},${plotH} Z` : ''
  const every = data.length <= 8 ? 1 : Math.ceil(data.length / 6)

  return (
    <View style={{ marginTop: 16, borderRadius: 24, backgroundColor: p.surface, padding: 16 }}>
      <T size="lg" tone="primary" display>{title}</T>
      {chips && <Row gap={2} wrap style={{ marginTop: 12 }}>{chips}</Row>}
      {data.length === 0 || sparse ? (
        <T size="sm" tone="muted" style={{ marginTop: 8 }}>{sparse && data.length > 0 ? sparse : empty}</T>
      ) : (
        <View style={{ marginTop: 12, height: H }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
          {width > 0 && (
            <Svg width={width} height={H}>
              {pts.length > 1 ? (
                <>
                  <Path d={area} fill={p.sage} />
                  <Path d={line} fill="none" stroke={p.leaf} strokeWidth={2} />
                </>
              ) : (
                <Line x1={pts[0][0] - 1} y1={pts[0][1]} x2={pts[0][0] + 1} y2={pts[0][1]} stroke={p.leaf} strokeWidth={6} strokeLinecap="round" />
              )}
              {target != null && <Line x1={0} x2={width} y1={y(target)} y2={y(target)} stroke={p.primary} strokeDasharray="4 4" strokeWidth={2} />}
              {data.map((d, i) => (i % every === 0 || i === data.length - 1) && (
                <SvgText key={i} x={x(i)} y={H - 4} fontSize={11} fill={p.muted} fontFamily={FONT.sans}
                  textAnchor={data.length === 1 ? 'middle' : i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'}>{d.label}</SvgText>
              ))}
            </Svg>
          )}
        </View>
      )}
      {targetLabel && data.length > 0 && <T size="xs" tone="primary" style={{ marginTop: 8 }}>{targetLabel}</T>}
      {note && data.length > 0 && <T size="xs" tone="muted" style={{ marginTop: 4 }}>{note}</T>}
    </View>
  )
}
