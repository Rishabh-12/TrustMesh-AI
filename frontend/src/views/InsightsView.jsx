import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  BarChart3,
  Database,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'
import GlassCard from '../components/GlassCard'
import StatusBadge from '../components/StatusBadge'
import {
  getDatasetHistory,
  getDatasets,
  getIncidents,
  getInferences,
  getModels,
} from '../api/trustmeshApi'
import { formatTimestamp } from '../utils/formatters'

const DAY_MS = 24 * 60 * 60 * 1000
const CHANGE_CATEGORIES = [
  { key: 'unchangedCount', label: 'Unchanged', color: 'bg-[#1D6B52]' },
  { key: 'modifiedCount', label: 'Modified', color: 'bg-[#B63E3A]' },
  { key: 'nearDuplicateCount', label: 'Near duplicate', color: 'bg-[#C7771A]' },
  { key: 'renamedCount', label: 'Renamed', color: 'bg-[#476C9B]' },
  { key: 'duplicateCount', label: 'Duplicate', color: 'bg-[#8A5AA6]' },
  { key: 'addedCount', label: 'Added', color: 'bg-[#278F88]' },
  { key: 'deletedCount', label: 'Deleted', color: 'bg-[#6B4E42]' },
]

function asList(raw, keys = []) {
  if (Array.isArray(raw)) return raw
  for (const key of keys) {
    if (Array.isArray(raw?.[key])) return raw[key]
  }
  return []
}

function numberOrZero(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function localDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getLastSevenDays() {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() - 6 + index)
    return {
      key: localDateKey(date),
      label: date.toLocaleDateString(undefined, { weekday: 'short' }),
      title: date.toLocaleDateString(),
    }
  })
}

function normalizeStatus(item) {
  return String(item?.status ?? item?.verificationStatus ?? 'TRUSTED')
    .trim()
    .toUpperCase()
}

function isUntrusted(status) {
  return status !== 'TRUSTED' && status !== 'APPROVED' && status !== 'VERIFIED'
}

function getModelKey(item) {
  const id = item?.modelVersionId ?? item?.id
  if (id !== undefined && id !== null) return String(id)
  const name = item?.modelName ?? item?.name ?? 'Unknown model'
  const version = item?.modelVersion ?? item?.versionTag ?? 'unknown'
  return `${name}::${version}`
}

function getIncidentKind(incident) {
  const category = String(
    incident?.category ?? incident?.kind ?? incident?.incidentType ?? ''
  ).toUpperCase()
  if (category.includes('DRIFT') || category.includes('SHIFT')) return 'drift'
  if (
    category.includes('TAMPER') ||
    category.includes('INTEGRITY') ||
    category.includes('DATASET')
  ) {
    return 'integrity'
  }
  return 'other'
}

function getIncidentDate(incident) {
  return incident?.detectionTimestamp ?? incident?.timestamp ?? incident?.createdAt
}

function getOpenIncidents(incidents) {
  return incidents.filter(
    (incident) =>
      !incident.resolved &&
      String(incident.status ?? 'OPEN').toUpperCase() !== 'RESOLVED'
  )
}

function Heatmap({ models, inferences, days }) {
  const rows = useMemo(() => {
    const byModel = new Map()
    models.forEach((model) => {
      const key = getModelKey(model)
      byModel.set(key, {
        key,
        label: `${model.modelName ?? model.name ?? 'Unknown model'} · ${model.versionTag ?? 'version'}`,
        cells: new Map(),
        total: 0,
      })
    })

    inferences.forEach((inference) => {
      const timestamp = new Date(inference.timestamp ?? inference.createdAt ?? '')
      if (Number.isNaN(timestamp.getTime())) return
      const dateKey = localDateKey(timestamp)
      if (!days.some((day) => day.key === dateKey)) return

      const key = getModelKey(inference)
      if (!byModel.has(key)) {
        byModel.set(key, {
          key,
          label: `${inference.modelName ?? 'Unknown model'} · ${inference.modelVersion ?? 'version'}`,
          cells: new Map(),
          total: 0,
        })
      }

      const row = byModel.get(key)
      const cell = row.cells.get(dateKey) ?? { events: 0, alerts: 0 }
      cell.events += 1
      if (isUntrusted(normalizeStatus(inference))) cell.alerts += 1
      row.cells.set(dateKey, cell)
      row.total += 1
    })

    return [...byModel.values()]
      .sort((left, right) => right.total - left.total || left.label.localeCompare(right.label))
      .slice(0, 8)
  }, [days, inferences, models])

  const cellColor = (cell) => {
    if (!cell?.events) return 'bg-[#d6e4e5]/80 text-[#46696c]'
    const alertRate = cell.alerts / cell.events
    if (alertRate >= 0.5) return 'bg-[#F3C7C4] text-[#7D211F]'
    if (alertRate > 0) return 'bg-[#F6DDB4] text-[#70430B]'
    return 'bg-[#B8D9CA] text-[#134E3A]'
  }

  return rows.length === 0 ? (
    <div className="rounded-2xl border border-white/60 bg-[#e6f2f3]/65 px-4 py-8 text-center text-sm text-[#24484b]">
      No model versions or inference events are available for this heatmap yet.
    </div>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] text-left text-xs">
        <thead>
          <tr className="text-[#24484b]">
            <th className="pb-3 pr-4 font-semibold">Model version</th>
            {days.map((day) => (
              <th key={day.key} title={day.title} className="pb-3 px-1 text-center font-semibold">
                {day.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#659da0]/20">
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row" className="py-2.5 pr-4 font-semibold text-[#132a2c]">
                <span className="block max-w-48 truncate" title={row.label}>{row.label}</span>
              </th>
              {days.map((day) => {
                const cell = row.cells.get(day.key)
                return (
                  <td key={day.key} className="px-1 py-2 text-center">
                    <div
                      title={
                        cell?.events
                          ? `${day.title}: ${cell.events} inference(s), ${cell.alerts} alert(s)`
                          : `${day.title}: no inference events`
                      }
                      aria-label={
                        cell?.events
                          ? `${row.label}, ${day.title}: ${cell.events} events, ${cell.alerts} alerts`
                          : `${row.label}, ${day.title}: no events`
                      }
                      className={`mx-auto flex h-9 min-w-12 items-center justify-center rounded-lg px-2 font-mono font-bold ${cellColor(cell)}`}
                    >
                      {cell?.events ? `${cell.alerts}/${cell.events}` : '—'}
                    </div>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[11px] font-medium text-[#24484b]">
        <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-[#B8D9CA]" />No alerts</span>
        <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-[#F6DDB4]" />Some alerts</span>
        <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-[#F3C7C4]" />At least half are alerts</span>
        <span className="text-[#46696c]">Cell value: alerts / total inferences</span>
      </div>
    </div>
  )
}

function ModelComparison({ models, inferences }) {
  const rows = useMemo(() => {
    const byModel = new Map()
    models.forEach((model) => {
      const key = getModelKey(model)
      byModel.set(key, {
        key,
        name: model.modelName ?? model.name ?? 'Unknown model',
        version: model.versionTag ?? '—',
        approval: model.approvalStatus ?? model.status ?? 'UNKNOWN',
        events: 0,
        trusted: 0,
        alerts: 0,
        confidenceTotal: 0,
        confidenceCount: 0,
      })
    })

    inferences.forEach((inference) => {
      const key = getModelKey(inference)
      if (!byModel.has(key)) {
        byModel.set(key, {
          key,
          name: inference.modelName ?? 'Unknown model',
          version: inference.modelVersion ?? '—',
          approval: 'UNKNOWN',
          events: 0,
          trusted: 0,
          alerts: 0,
          confidenceTotal: 0,
          confidenceCount: 0,
        })
      }
      const row = byModel.get(key)
      const status = normalizeStatus(inference)
      row.events += 1
      if (isUntrusted(status)) row.alerts += 1
      else row.trusted += 1
      const confidence = Number(inference.confidence ?? inference.confidenceScore)
      if (Number.isFinite(confidence)) {
        row.confidenceTotal += confidence
        row.confidenceCount += 1
      }
    })

    return [...byModel.values()].sort(
      (left, right) => right.events - left.events || left.name.localeCompare(right.name)
    )
  }, [inferences, models])

  return rows.length === 0 ? (
    <div className="rounded-2xl border border-white/60 bg-[#e6f2f3]/65 px-4 py-8 text-center text-sm text-[#24484b]">
      Register a model or log inference events to compare model versions.
    </div>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] text-left text-xs">
        <thead className="border-b border-[#659da0]/35 text-[#24484b]">
          <tr>
            <th className="pb-3 pr-4 font-semibold">Model version</th>
            <th className="pb-3 pr-4 font-semibold">Approval</th>
            <th className="pb-3 pr-4 text-right font-semibold">Events</th>
            <th className="pb-3 pr-4 text-right font-semibold">Trusted</th>
            <th className="pb-3 pr-4 text-right font-semibold">Alerts</th>
            <th className="pb-3 text-right font-semibold">Avg. confidence</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#659da0]/20">
          {rows.map((row) => (
            <tr key={row.key}>
              <td className="py-3 pr-4">
                <span className="font-semibold text-[#132a2c]">{row.name}</span>
                <span className="ml-2 font-mono text-[#24484b]">{row.version}</span>
              </td>
              <td className="py-3 pr-4"><StatusBadge status={row.approval} /></td>
              <td className="py-3 pr-4 text-right font-mono">{row.events}</td>
              <td className="py-3 pr-4 text-right font-mono text-[#1D6B52]">{row.trusted}</td>
              <td className="py-3 pr-4 text-right font-mono text-[#B63E3A]">{row.alerts}</td>
              <td className="py-3 text-right font-mono">
                {row.confidenceCount
                  ? `${((row.confidenceTotal / row.confidenceCount) * 100).toFixed(1)}%`
                  : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-[11px] text-[#46696c]">
        Comparison uses all inference records returned by the monitoring API; confidence is averaged only when present.
      </p>
    </div>
  )
}

function IncidentTrend({ incidents, days }) {
  const series = useMemo(() => {
    const rows = days.map((day) => ({ ...day, drift: 0, integrity: 0, other: 0 }))
    const byDate = new Map(rows.map((day) => [day.key, day]))
    incidents.forEach((incident) => {
      const timestamp = new Date(getIncidentDate(incident) ?? '')
      if (Number.isNaN(timestamp.getTime())) return
      const day = byDate.get(localDateKey(timestamp))
      if (!day) return
      day[getIncidentKind(incident)] += 1
    })
    return rows
  }, [days, incidents])
  const maxCount = Math.max(1, ...series.map((day) => day.drift + day.integrity + day.other))

  return incidents.length === 0 ? (
    <div className="rounded-2xl border border-white/60 bg-[#e6f2f3]/65 px-4 py-8 text-center text-sm text-[#24484b]">
      No incident records are available to chart.
    </div>
  ) : (
    <div>
      <div className="flex flex-wrap gap-4 text-[11px] font-semibold text-[#24484b]">
        <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-[#C7771A]" />Drift</span>
        <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-[#B63E3A]" />Integrity</span>
        <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-[#476C9B]" />Other</span>
      </div>
      <div className="mt-5 grid grid-cols-7 items-end gap-2">
        {series.map((day) => {
          const total = day.drift + day.integrity + day.other
          const height = total ? Math.max(8, (total / maxCount) * 100) : 3
          return (
            <div key={day.key} className="flex min-w-0 flex-col items-center gap-2">
              <span className="font-mono text-[10px] font-bold text-[#132a2c]">{total || ''}</span>
              <div
                title={`${day.title}: ${day.drift} drift, ${day.integrity} integrity, ${day.other} other`}
                className="flex w-full max-w-12 flex-col justify-end overflow-hidden rounded-t-md bg-[#d6e4e5]/60"
                style={{ height: '112px' }}
              >
                <div className="flex flex-col justify-end" style={{ height: `${height}%` }}>
                  {day.other > 0 && (
                    <div
                      className="shrink-0 bg-[#476C9B]"
                      style={{ height: `${(day.other / total) * 100}%` }}
                    />
                  )}
                  {day.integrity > 0 && (
                    <div
                      className="shrink-0 bg-[#B63E3A]"
                      style={{ height: `${(day.integrity / total) * 100}%` }}
                    />
                  )}
                  {day.drift > 0 && (
                    <div
                      className="shrink-0 bg-[#C7771A]"
                      style={{ height: `${(day.drift / total) * 100}%` }}
                    />
                  )}
                </div>
              </div>
              <span className="text-[10px] font-semibold text-[#24484b]">{day.label}</span>
            </div>
          )
        })}
      </div>
      <p className="mt-3 text-[11px] text-[#46696c]">Daily counts for the last seven calendar days.</p>
    </div>
  )
}

function DatasetChangeProfile({ datasets, selectedId, onSelect, history, loading, error }) {
  const records = Array.isArray(history) ? history.slice(0, 8) : []

  return (
    <div className="space-y-4">
      <label className="block text-xs font-semibold text-[#24484b]">
        Dataset
        <select
          value={selectedId}
          onChange={(event) => onSelect(event.target.value)}
          className="clay-input mt-1.5 block w-full rounded-xl px-3 py-2 text-sm sm:max-w-sm"
        >
          <option value="">Select a dataset</option>
          {datasets.map((dataset) => (
            <option key={dataset.id ?? dataset.datasetId} value={dataset.id ?? dataset.datasetId}>
              {dataset.name ?? dataset.datasetName ?? `Dataset ${dataset.id}`}
            </option>
          ))}
        </select>
      </label>

      {error && <p role="alert" className="text-xs font-semibold text-[#B63E3A]">{error}</p>}
      {loading ? (
        <p className="py-6 text-center text-sm text-[#24484b]">Loading dataset verification history…</p>
      ) : !selectedId ? (
        <p className="py-6 text-center text-sm text-[#24484b]">Register a dataset to inspect its change history.</p>
      ) : records.length === 0 ? (
        <p className="py-6 text-center text-sm text-[#24484b]">No batch verification runs recorded for this dataset yet.</p>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-semibold text-[#24484b]">
            {CHANGE_CATEGORIES.map((category) => (
              <span key={category.key}>
                <span className={`mr-1 inline-block h-2 w-2 rounded-sm ${category.color}`} />
                {category.label}
              </span>
            ))}
          </div>
          {records.map((record) => {
            const total = CHANGE_CATEGORIES.reduce(
              (sum, category) => sum + numberOrZero(record[category.key]),
              0
            )
            const changed = total - numberOrZero(record.unchangedCount)
            return (
              <div key={record.id} className="rounded-xl border border-white/65 bg-[#e6f2f3]/65 p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#132a2c]">
                    {record.versionTag ?? 'Verification'} · {changed} changed / {total} files
                  </span>
                  <span className="font-mono text-[#24484b]">{formatTimestamp(record.verifiedAt)}</span>
                </div>
                <div
                  className="flex h-3 overflow-hidden rounded-full bg-[#d6e4e5]"
                  role="img"
                  aria-label={CHANGE_CATEGORIES
                    .map((category) => `${category.label}: ${numberOrZero(record[category.key])}`)
                    .join(', ')}
                >
                  {CHANGE_CATEGORIES.map((category) => {
                    const count = numberOrZero(record[category.key])
                    if (!count || !total) return null
                    return (
                      <div
                        key={category.key}
                        title={`${category.label}: ${count}`}
                        className={category.color}
                        style={{ width: `${(count / total) * 100}%` }}
                      />
                    )
                  })}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10px] text-[#24484b]">
                  {CHANGE_CATEGORIES.map((category) => {
                    const count = numberOrZero(record[category.key])
                    return count > 0 ? <span key={category.key}>{category.label}: {count}</span> : null
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function buildRiskPosture({ incidents, models, inferences, summary, hasSourceErrors }) {
  const openIncidents = getOpenIncidents(incidents)
  const flaggedModels = models.filter((model) =>
    ['FLAGGED', 'QUARANTINED'].includes(
      String(model.approvalStatus ?? model.status ?? '').toUpperCase()
    )
  )
  const recentAlerts = inferences.filter((item) => {
    const timestamp = new Date(item.timestamp ?? item.createdAt ?? '')
    return (
      !Number.isNaN(timestamp.getTime()) &&
      timestamp.getTime() >= Date.now() - 7 * DAY_MS &&
      isUntrusted(normalizeStatus(item))
    )
  })
  const hasData =
    incidents.length > 0 ||
    models.length > 0 ||
    inferences.length > 0 ||
    numberOrZero(summary?.totalDatasets) > 0
  const criticalIncident = openIncidents.some(
    (incident) => String(incident.severity ?? '').toUpperCase() === 'CRITICAL'
  )

  let level = 'LOW'
  if (!hasData) level = 'NO_DATA'
  else if (criticalIncident || flaggedModels.length > 0) level = 'CRITICAL'
  else if (
    openIncidents.length > 0 ||
    recentAlerts.length > 0 ||
    (numberOrZero(summary?.totalDatasets) > 0 &&
      numberOrZero(summary?.health?.datasetMerkleVerificationRate) < 100) ||
    (numberOrZero(summary?.totalModels) > 0 &&
      numberOrZero(summary?.health?.modelSignatureCoverage) < 100)
  ) {
    level = 'ELEVATED'
  }

  const levelStyles = {
    CRITICAL: 'border-[#EAA3A1] bg-[#FDECEC] text-[#8F2220]',
    ELEVATED: 'border-[#E6B265] bg-[#FEF4E1] text-[#7A3E06]',
    LOW: 'border-[#9DCBB4] bg-[#E4F2E9] text-[#134E3A]',
    NO_DATA: 'border-[#659da0]/30 bg-[#e6f2f3]/70 text-[#24484b]',
    INCOMPLETE: 'border-[#E6B265] bg-[#FEF4E1] text-[#7A3E06]',
  }
  if (level !== 'CRITICAL' && level !== 'ELEVATED' && hasSourceErrors) {
    level = 'INCOMPLETE'
  }
  const factors = [
    { label: 'Open incidents', value: openIncidents.length },
    { label: 'Flagged / quarantined models', value: flaggedModels.length },
    { label: 'Untrusted inferences (7 days)', value: recentAlerts.length },
  ]

  return { level, levelStyles, factors, openIncidents }
}

export default function InsightsView({ summary, preview = false }) {
  const [models, setModels] = useState([])
  const [inferences, setInferences] = useState([])
  const [incidents, setIncidents] = useState([])
  const [datasets, setDatasets] = useState([])
  const [sourceErrors, setSourceErrors] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedDatasetId, setSelectedDatasetId] = useState('')
  const [datasetHistory, setDatasetHistory] = useState([])
  const [historyError, setHistoryError] = useState('')
  const [historyLoadedFor, setHistoryLoadedFor] = useState('')
  const days = useMemo(() => getLastSevenDays(), [])

  useEffect(() => {
    if (preview) {
      setModels([])
      setInferences([])
      setIncidents([])
      setDatasets([])
      setSourceErrors([])
      setIsLoading(false)
      return undefined
    }

    let cancelled = false
    const requests = [
      ['Models', getModels()],
      ['Inferences', getInferences()],
      ['Incidents', getIncidents()],
      ['Datasets', getDatasets()],
    ]

    Promise.allSettled(requests.map(([, request]) => request))
      .then((results) => {
        if (cancelled) return
        const setters = [setModels, setInferences, setIncidents, setDatasets]
        const errors = []
        results.forEach((result, index) => {
          if (result.status === 'fulfilled') {
            const keys = [
              [],
              ['inferences', 'items'],
              [],
              ['datasets', 'items'],
            ][index]
            setters[index](asList(result.value, keys))
          } else {
            setters[index]([])
            errors.push(
              `${requests[index][0]}: ${
                result.reason?.response?.data?.message ??
                result.reason?.message ??
                'Unable to load data.'
              }`
            )
          }
        })
        setSourceErrors(errors)
        const datasetResult = results[3]
        if (datasetResult.status === 'fulfilled') {
          const available = asList(datasetResult.value, ['datasets', 'items'])
          setSelectedDatasetId((current) => {
            const stillAvailable = available.some(
              (dataset) => String(dataset.id ?? dataset.datasetId) === current
            )
            return stillAvailable
              ? current
              : String(available[0]?.id ?? available[0]?.datasetId ?? '')
          })
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [preview, reloadKey])

  useEffect(() => {
    if (!selectedDatasetId) {
      setDatasetHistory([])
      setHistoryError('')
      return undefined
    }

    let cancelled = false
    setHistoryError('')
    getDatasetHistory(selectedDatasetId)
      .then((records) => {
        if (!cancelled) setDatasetHistory(asList(records))
      })
      .catch((error) => {
        if (cancelled) return
        setDatasetHistory([])
        setHistoryError(
          error?.response?.data?.message ??
            error?.message ??
            'Unable to load dataset verification history.'
        )
      })
      .finally(() => {
        if (!cancelled) setHistoryLoadedFor(selectedDatasetId)
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey, selectedDatasetId])

  const risk = useMemo(
    () =>
      buildRiskPosture({
        incidents,
        models,
        inferences,
        summary,
        hasSourceErrors: sourceErrors.length > 0,
      }),
    [incidents, inferences, models, sourceErrors.length, summary]
  )
  const isHistoryLoading =
    Boolean(selectedDatasetId) && historyLoadedFor !== selectedDatasetId

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-3xl text-sm text-[#24484b]">
          Cross-model telemetry, incident patterns, and dataset verification changes from your organization’s records.
        </p>
        <button
          type="button"
          onClick={() => {
            setIsLoading(true)
            setHistoryLoadedFor('')
            setReloadKey((key) => key + 1)
          }}
          disabled={isLoading}
          className="clay-button inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-bold disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh insights
        </button>
      </div>

      {sourceErrors.length > 0 && (
        <div role="alert" className="rounded-2xl border border-[#E6B265] bg-[#FEF4E1] px-4 py-3 text-xs text-[#7A3E06]">
          <p className="font-bold">Some insight data could not be loaded.</p>
          <ul className="mt-1 list-inside list-disc">
            {sourceErrors.map((error) => <li key={error}>{error}</li>)}
          </ul>
        </div>
      )}

      <GlassCard
        title="Organization risk posture"
        subtitle="Rule-based summary of current records; this is not a predictive risk score."
        action={
          risk.level === 'CRITICAL'
            ? <ShieldAlert className="h-5 w-5 text-[#8F2220]" />
            : risk.level === 'NO_DATA' || risk.level === 'INCOMPLETE'
              ? <AlertTriangle className="h-5 w-5 text-[#46696c]" />
              : risk.level === 'LOW'
                ? <ShieldCheck className="h-5 w-5 text-[#1D6B52]" />
                : <AlertTriangle className="h-5 w-5 text-[#7A3E06]" />
        }
      >
        <div className={`rounded-2xl border px-4 py-3 ${risk.levelStyles[risk.level]}`}>
          <div className="text-xs font-bold uppercase tracking-wide">Current posture</div>
          <div className="mt-1 text-xl font-bold">
            {risk.level === 'NO_DATA'
              ? 'Not enough data'
              : risk.level === 'INCOMPLETE'
                ? 'Partial data'
                : risk.level}
          </div>
          <p className="mt-1 text-xs">
            {risk.level === 'NO_DATA'
              ? 'Register models or datasets and record activity to establish a posture.'
              : risk.level === 'INCOMPLETE'
                ? 'Some sources failed to load; this posture may understate risk.'
              : risk.level === 'CRITICAL'
                ? 'A critical open incident or a flagged / quarantined model needs review.'
                : risk.level === 'ELEVATED'
                  ? 'Open incidents, recent untrusted inferences, or incomplete integrity coverage need attention.'
                  : 'No current high-risk conditions were found in the available records.'}
          </p>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {risk.factors.map((factor) => (
            <div key={factor.label} className="rounded-xl border border-white/65 bg-[#e6f2f3]/65 p-3">
              <div className="text-[11px] font-semibold text-[#24484b]">{factor.label}</div>
              <div className="mt-1 font-mono text-xl font-bold text-[#132a2c]">{factor.value}</div>
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassCard
        title="Inference drift heatmap"
        subtitle="Model versions by day · each cell shows untrusted inference events / total events over the last seven days."
        action={<TrendingUp className="h-5 w-5 text-[#24484b]" />}
      >
        {isLoading ? (
          <p className="py-6 text-center text-sm text-[#24484b]">Loading inference telemetry…</p>
        ) : (
          <Heatmap models={models} inferences={inferences} days={days} />
        )}
      </GlassCard>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <GlassCard
          title="Model version comparison"
          subtitle="Approval status and observed inference outcomes across registered versions."
          action={<BarChart3 className="h-5 w-5 text-[#24484b]" />}
        >
          {isLoading ? (
            <p className="py-6 text-center text-sm text-[#24484b]">Loading model telemetry…</p>
          ) : (
            <ModelComparison models={models} inferences={inferences} />
          )}
        </GlassCard>

        <GlassCard
          title="Incident trend"
          subtitle="Daily incident counts by category for the last seven calendar days."
          action={<ShieldAlert className="h-5 w-5 text-[#24484b]" />}
        >
          {isLoading ? (
            <p className="py-6 text-center text-sm text-[#24484b]">Loading incident history…</p>
          ) : (
            <IncidentTrend incidents={incidents} days={days} />
          )}
        </GlassCard>
      </div>

      <GlassCard
        title="Dataset change profile"
        subtitle="Stacked file-change counts from stored batch-verification history."
        action={<Database className="h-5 w-5 text-[#24484b]" />}
      >
        <DatasetChangeProfile
          datasets={datasets}
          selectedId={selectedDatasetId}
          onSelect={setSelectedDatasetId}
          history={datasetHistory}
          loading={isHistoryLoading}
          error={historyError}
        />
      </GlassCard>
    </div>
  )
}
