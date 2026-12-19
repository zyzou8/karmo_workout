import React, { ReactNode, useState } from 'react'
import { View } from 'react-native'
import Svg, { Line, Path, Text as SvgText } from 'react-native-svg'
import { dayKey, toLb, useFormory } from '../formory-store'
import { LOCALES } from '../i18n'
import { useX } from '../extra-copy'
import { useCopy } from '../shared'
import { Chip, FONT, H1, Outline, Row, T, usePalette } from '../ui'

/** Progress: weight trend first, then one chart that switches between food and training. */
export function Insight({ onBody, onAnalysis }: { onBody: () => void; onAnalysis: () => void }) {
  const [span, setSpan] = useState<4 | 12>(4)
  const [metric, setMetric] = useState<'calories' | 'protein' | 'sessions'>('calories')
  const copy = useCopy()
  const x = useX()
  const weighIns = useFormory(s => s.weighIns)
  const sessions = useFormory(s => s.sessions)
  const meals = useFormory(s => s.meals)
  const units = useFormory(s => s.units)
  const nutrition = useFormory(s => s.nutritionTarget)
  const locale = useFormory(s => s.locale)
  const html = LOCALES.find(item => item.id === locale)?.html ?? 'en'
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
      label: new Date(`${key}T12:00:00`).toLocaleDateString(html, { month: 'short', day: 'numeric' }),
      value: Math.round(value),
    }))
  }
  const weightData = byDay(weighIns.map(row => ({ at: row.at, value: shownWeight(row.weight, row.unit) })), 'last')
  const fatData = byDay(weighIns.filter(row => row.bodyFat != null).map(row => ({ at: row.at, value: row.bodyFat ?? 0 })), 'last')
  const charts = {
    calories: {
      label: copy.insight.calories, unit: 'kcal', goal: nutrition?.calories,
      data: byDay(meals.filter(meal => meal.calories != null).map(meal => ({ at: meal.at, value: meal.calories ?? 0 })), 'sum'),
    },
    protein: {
      label: copy.insight.protein, unit: 'g', goal: nutrition?.protein,
      data: byDay(meals.filter(meal => meal.protein != null).map(meal => ({ at: meal.at, value: meal.protein ?? 0 })), 'sum'),
    },
    sessions: {
      label: x.progress.workouts, unit: '', goal: undefined,
      data: byDay(sessions.map(session => ({ at: session.at, value: 1 })), 'sum'),
    },
  }
  const chart = charts[metric]

  return (
    <View>
      <H1>{copy.nav.insight}</H1>
      <Row gap={2} wrap style={{ marginTop: 16 }}>
        <Chip on={span === 4} onPress={() => setSpan(4)}>{copy.insight.w4}</Chip>
        <Chip on={span === 12} onPress={() => setSpan(12)}>{copy.insight.w12}</Chip>
      </Row>
      <ChartCard
        title={`${copy.insight.weight} · ${units.weight}`}
        empty={x.progress.weightEmpty}
        data={weightData}
        target={weightTarget}
        targetLabel={weightTarget != null ? x.progress.target(weightTarget, units.weight) : undefined}
        chips={<Chip on={false} onPress={onBody}>{copy.insight.logWeight}</Chip>}
      />
      {fatData.length > 1 && <ChartCard title={`${copy.insight.bodyFat} · %`} empty="" data={fatData} />}
      <ChartCard
        title={chart.unit ? `${chart.label} · ${chart.unit}` : chart.label}
        empty={x.progress.emptySpan}
        data={chart.data}
        target={chart.goal ?? undefined}
        targetLabel={chart.goal ? x.progress.target(chart.goal, chart.unit) : undefined}
        chips={<>
          <Chip on={metric === 'calories'} onPress={() => setMetric('calories')}>{copy.insight.calories}</Chip>
          <Chip on={metric === 'protein'} onPress={() => setMetric('protein')}>{copy.insight.protein}</Chip>
          <Chip on={metric === 'sessions'} onPress={() => setMetric('sessions')}>{x.progress.workouts}</Chip>
        </>}
      />
      <Outline onPress={onAnalysis} style={{ marginTop: 16 }}>{x.progress.bodyAnalysis}</Outline>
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
