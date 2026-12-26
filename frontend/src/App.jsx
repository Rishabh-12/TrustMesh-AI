import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Box,
  Building2,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Eye,
  GitBranch,
  LogOut,
  Menu,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  X,
} from 'lucide-react'
import GlassCard from './components/GlassCard'
import BrandLogo from './components/BrandLogo'
import StatusBadge from './components/StatusBadge'
import { Magnetic, MagneticButton } from '@/components/core/magnetic'
import { getDashboardSummary } from './api/trustmeshApi'
import { useAuth } from './context/useAuth'
import AgentCopilotDrawer from './components/AgentCopilotDrawer'
import { formatTimestamp } from './utils/formatters'
import DatasetIntegrityView from './views/DatasetIntegrityView'
import IncidentManagementView from './views/IncidentManagementView'
import InferenceExplorerView from './views/InferenceExplorerView'
import LoginView from './views/LoginView'
import InsightsView from './views/InsightsView'
import ModelRegistryView from './views/ModelRegistryView'

const NAV_TABS = [
  {
    id: 'overview',
    label: 'Overview',
    icon: Activity,
    subtitle:
      'Central telemetry across registered datasets, RSA-signed AI models, WatchService file monitors, and incidents.',
    status: 'HEALTHY',
  },
  {
    id: 'insights',
    label: 'Insights',
    icon: BarChart3,
    subtitle:
      'Explore inference drift, compare model versions, track incident trends, and inspect dataset changes.',
    status: 'HEALTHY',
  },
  {
    id: 'datasets',
    label: 'Dataset Integrity',
    icon: Database,
    subtitle:
      'Register baseline datasets, verify SHA-256 Merkle roots, and inspect perceptual dHash file diffs.',
    status: 'VERIFIED',
  },
  {
    id: 'models',
    label: 'Model Registry',
    icon: Box,
    subtitle:
      'Register AI model artifacts, sign with RSA-2048, manage WatchService monitors, and verify integrity.',
    status: 'APPROVED',
  },
  {
    id: 'lineage',
    label: 'Inference Monitoring',
    icon: GitBranch,
    subtitle:
      'Monitor simulated inference logs, inspect Java PSI drift baselines, and trace cryptographic provenance.',
    status: 'TRUSTED',
  },
  {
    id: 'incidents',
    label: 'Incident Management',
    icon: ShieldAlert,
    subtitle:
      'Track, investigate, filter, and resolve dataset, model, WatchService, and drift incidents.',
    status: 'HEALTHY',
  },
]

const EMPTY_SUMMARY = {
  verifiedDatasets: 0,
  totalDatasets: 0,
  totalModels: 0,
  approvedModels: 0,
  flaggedModels: 0,
  activeMonitors: 0,
  totalVerificationChecks: 0,
  openIncidents: 0,
  monitoredInferences: 0,
  tamperingAlerts: 0,
  driftNotices: 0,
  incidents: [],
  verificationHistory: [],
  modelIntegrityTrends: [],
  activityTimeline: [],
  monitors: [],
  health: {
    datasetMerkleVerificationRate: 0,
    modelSignatureCoverage: 0,
    inferenceBaselineStability: 0,
  },
}

const HERO_STRIPES = [
  [36, 0, 350, 600, -4, 12],
  [62, 54, 292, 566, 4, 10],
  [88, 0, 414, 600, -3, 13],
  [114, 98, 360, 592, 4, 11],
  [140, 34, 402, 568, -4, 13],
  [166, 0, 272, 600, 3, 10],
  [192, 112, 350, 582, -3, 12],
  [218, 28, 425, 600, 4, 11],
  [244, 72, 304, 558, -4, 13],
  [270, 0, 384, 600, 3, 10],
].map(([y, start, step, end, offset, thickness]) =>
  `M${start} ${y} H${step} V${y + offset} H${end} V${y + offset + thickness} H${step} V${y + thickness} H${start} Z`
)

function LiquidStripeHero() {
  const hostRef = useRef(null)
  const pathRef = useRef(null)
  const fillRef = useRef(null)

  useEffect(() => {
    const host = hostRef.current
    const liquidPath = pathRef.current
    const liquidFill = fillRef.current
    if (!host || !liquidPath || !liquidFill) return undefined

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const point = { x: 306, y: 160 }
    const target = { x: 306, y: 160 }
    const velocity = { x: 0, y: 0 }
    let inside = false
    let visible = true
    let presence = 0
    let frame = 0
    let last = 0

    const buildOrganicPath = (x, y, vx, vy, presence, time) => {
      const speed = Math.min(Math.hypot(vx, vy), 28)
      const angle = Math.atan2(vy, vx)
      const rx = (74 + speed * 0.72) * presence
      const ry = (55 + speed * 0.24) * presence
      const tailLength = Math.min(speed * 7.5, 210) * presence
      const points = []
      const count = 36
      for (let index = 0; index < count; index += 1) {
        const theta = (index / count) * Math.PI * 2
        const lobes = 1 + 0.2 * Math.sin(theta * 3 + x * 0.012 + time * 0.00045) + 0.075 * Math.cos(theta * 5 - y * 0.01 - time * 0.0003)
        const trailing = Math.pow(Math.max(0, -Math.cos(theta - angle)), 1.7)
        const px = x + Math.cos(theta) * rx * lobes - Math.cos(angle) * tailLength * trailing
        const py = y + Math.sin(theta) * ry * lobes - Math.sin(angle) * tailLength * trailing
        points.push([Math.max(0, Math.min(600, px)), Math.max(0, Math.min(320, py))])
      }
      const mids = points.map((value, index) => {
        const next = points[(index + 1) % points.length]
        return [(value[0] + next[0]) / 2, (value[1] + next[1]) / 2]
      })
      return `M${mids[mids.length - 1][0].toFixed(1)} ${mids[mids.length - 1][1].toFixed(1)} ` +
        points.map(([px, py], index) => `Q${px.toFixed(1)} ${py.toFixed(1)} ${mids[index][0].toFixed(1)} ${mids[index][1].toFixed(1)}`).join(' ') + 'Z'
    }

    const render = (time) => {
      if (!visible) { frame = 0; return }
      const elapsed = Math.min((time - (last || time)) / 16.67, 2)
      last = time
      const previousX = point.x
      const previousY = point.y
      const ease = reducedMotion ? 1 : 0.115 * elapsed
      point.x += (target.x - point.x) * ease
      point.y += (target.y - point.y) * ease
      velocity.x = (point.x - previousX) * 0.68 + velocity.x * 0.32
      velocity.y = (point.y - previousY) * 0.68 + velocity.y * 0.32
      presence += ((inside ? 1 : 0) - presence) * Math.min(1, 0.09 * elapsed)
      liquidPath.setAttribute('d', buildOrganicPath(point.x, point.y, velocity.x, velocity.y, presence, time))
      liquidFill.setAttribute('opacity', String(presence))
      const settled = Math.abs(target.x - point.x) + Math.abs(target.y - point.y) < 0.12 && Math.hypot(velocity.x, velocity.y) < 0.12
      if ((!reducedMotion && inside) || !settled || Number(liquidFill.getAttribute('opacity')) > 0.01) frame = window.requestAnimationFrame(render)
      else frame = 0
    }

    const schedule = () => { if (!frame && visible) frame = window.requestAnimationFrame(render) }
    const locate = (event) => {
      const bounds = host.getBoundingClientRect()
      target.x = Math.max(0, Math.min(600, ((event.clientX - bounds.left) / bounds.width) * 600))
      target.y = Math.max(0, Math.min(320, ((event.clientY - bounds.top) / bounds.height) * 320))
    }
    const onEnter = (event) => { inside = true; locate(event); schedule() }
    const onMove = (event) => { inside = true; locate(event); schedule() }
    const onLeave = () => { inside = false; schedule() }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && inside) schedule()
      else if (!visible && frame) { cancelAnimationFrame(frame); frame = 0 }
    }, { threshold: 0 })
    observer.observe(host)
    host.addEventListener('pointerenter', onEnter)
    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerleave', onLeave)

    return () => {
      observer.disconnect()
      host.removeEventListener('pointerenter', onEnter)
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className="tm-liquid-hero" ref={hostRef} aria-hidden="true">
      <svg viewBox="0 0 600 320" preserveAspectRatio="none" focusable="false">
        <defs>
          <clipPath id="tm-liquid-shape"><path ref={pathRef} d="M0 0h0v0H0z" /></clipPath>
        </defs>
        <g className="tm-hero-stripes" fill="#0B1433">
          {HERO_STRIPES.map((stripe, index) => <path d={stripe} key={index} />)}
        </g>
        <g ref={fillRef} className="tm-liquid-stripes" fill="#E5534A" clipPath="url(#tm-liquid-shape)" opacity="0">
          {HERO_STRIPES.map((stripe, index) => <path d={stripe} key={index} />)}
        </g>
        <use href="#tm-liquid-shape" fill="none" />
      </svg>
    </div>
  )
}

function toNumber(value, fallback = 0) {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

function clampPercent(value) {
  return Math.max(0, Math.min(100, toNumber(value, 0)))
}

function resolveIncidentKind(rawType) {
  const normalized = String(rawType ?? '').trim().toUpperCase()
  if (normalized.includes('DRIFT') || normalized.includes('SHIFT')) {
    return 'DRIFT'
  }
  if (normalized.includes('REMEDIATION')) {
    return 'REMEDIATION'
  }
  return 'TAMPER'
}

function normalizeIncidents(rawList) {
  if (!Array.isArray(rawList)) return []
  return rawList.map((item, idx) => ({
    id: item.id ?? item.incidentId ?? idx + 1,
    kind: resolveIncidentKind(
      item.kind ?? item.incidentType ?? item.category ?? item.type
    ),
    severity: item.severity ?? 'HIGH',
    status: String(item.status ?? (item.resolved ? 'RESOLVED' : 'OPEN')).toUpperCase(),
    title: item.title ?? item.summary ?? 'Security incident detected',
    source: item.source ?? item.targetEntityType ?? 'TrustMesh Monitor',
    detail: item.detail ?? item.description ?? '',
    timestamp: item.timestamp ?? item.detectedAt ?? item.createdAt ?? '',
  }))
}

function normalizeDashboardSummary(raw) {
  if (!raw || typeof raw !== 'object') {
    return EMPTY_SUMMARY
  }

  const healthSource = raw.pipelineHealth ?? raw.health ?? {}
  const incidentsSource = raw.incidents ?? raw.recentIncidents ?? []

  return {
    verifiedDatasets: toNumber(raw.verifiedDatasets),
    totalDatasets: toNumber(raw.totalDatasets),
    totalModels: toNumber(raw.totalModels),
    approvedModels: toNumber(raw.approvedModels),
    flaggedModels: toNumber(raw.flaggedModels),
    activeMonitors: toNumber(raw.activeMonitors),
    totalVerificationChecks: toNumber(raw.totalVerificationChecks),
    openIncidents: toNumber(raw.openIncidents),
    monitoredInferences: toNumber(raw.monitoredInferences ?? raw.totalInferences),
    tamperingAlerts: toNumber(raw.tamperingAlerts ?? raw.tamperAlerts),
    driftNotices: toNumber(raw.driftNotices ?? raw.driftAlerts),
    incidents: normalizeIncidents(incidentsSource),
    verificationHistory: Array.isArray(raw.verificationHistory)
      ? raw.verificationHistory
      : [],
    modelIntegrityTrends: Array.isArray(raw.modelIntegrityTrends)
      ? raw.modelIntegrityTrends
      : [],
    activityTimeline: Array.isArray(raw.activityTimeline)
      ? raw.activityTimeline
      : [],
    monitors: Array.isArray(raw.monitors) ? raw.monitors : [],
    health: {
      datasetMerkleVerificationRate: clampPercent(
        healthSource.datasetMerkleVerificationRate
      ),
      modelSignatureCoverage: clampPercent(healthSource.modelSignatureCoverage),
      inferenceBaselineStability: clampPercent(
        healthSource.inferenceBaselineStability
      ),
    },
  }
}

function buildKpiCards(summary) {
  return [
    {
      label: 'Registered Datasets',
      targetTab: 'datasets',
      value: summary.totalDatasets.toLocaleString(),
      icon: Database,
      meta: (
        <span className="text-[#24484b]">
          <span className="font-mono font-bold text-[#134E3A]">
            {summary.verifiedDatasets} verified
          </span>{' '}
          with SHA-256 Merkle root
        </span>
      ),
    },
    {
      label: 'Registered AI Models',
      targetTab: 'models',
      value: summary.totalModels.toLocaleString(),
      icon: Cpu,
      meta: (
        <span className="flex items-center gap-2">
          <span className="text-[#134E3A] font-mono font-bold">
            {summary.approvedModels} verified
          </span>
          <span className="text-[#132a2c]/35">·</span>
          <span className="text-[#8F2220] font-mono font-bold">
            {summary.flaggedModels} flagged
          </span>
        </span>
      ),
    },
    {
      label: 'Verified Models',
      targetTab: 'models',
      value: summary.approvedModels.toLocaleString(),
      icon: ShieldCheck,
      meta: <span className="text-[#24484b]">RSA-2048 signed baseline</span>,
    },
    {
      label: 'Flagged Models',
      targetTab: 'models',
      value: summary.flaggedModels.toLocaleString(),
      icon: Box,
      meta: (
        <span className="text-[#8F2220] font-semibold">
          Integrity mismatch or unapproved
        </span>
      ),
    },
    {
      label: 'Active File Monitors',
      targetTab: 'models',
      value: summary.activeMonitors.toLocaleString(),
      icon: Eye,
      meta: <span className="text-[#24484b]">Java NIO WatchService</span>,
    },
    {
      label: 'Verification Checks',
      targetTab: 'datasets',
      value: summary.totalVerificationChecks.toLocaleString(),
      icon: CheckCircle2,
      meta: <span className="text-[#24484b]">Dataset, model &amp; monitor checks</span>,
    },
    {
      label: 'Open Incidents',
      targetTab: 'incidents',
      value: summary.openIncidents.toLocaleString(),
      icon: ShieldAlert,
      meta: (
        <span className="flex items-center gap-2">
          <span className="text-[#8F2220] font-mono font-bold">
            {summary.tamperingAlerts} integrity
          </span>
          <span className="text-[#132a2c]/35">·</span>
          <span className="text-[#7A3E06] font-mono font-bold">
            {summary.driftNotices} drift
          </span>
        </span>
      ),
    },
    {
      label: 'Drift Alerts',
      targetTab: 'lineage',
      value: summary.driftNotices.toLocaleString(),
      icon: TrendingUp,
      meta: (
        <span className="text-[#24484b]">
          Across{' '}
          <span className="font-mono font-bold text-[#132a2c]">
            {summary.monitoredInferences}
          </span>{' '}
          inference events
        </span>
      ),
    },
  ]
}

function buildHealthMetrics(summary) {
  return [
    {
      label: 'Dataset Merkle Integrity',
      value: summary.totalDatasets > 0 ? summary.health.datasetMerkleVerificationRate : null,
      barClass: 'bg-[#1D6B52]',
      caption: 'Registered datasets matching baseline SHA-256 Merkle root',
    },
    {
      label: 'RSA-2048 Model Coverage',
      value: summary.totalModels > 0 ? summary.health.modelSignatureCoverage : null,
      barClass: 'bg-[#132a2c]',
      caption: 'AI model artifacts signed and approved by authorized approver',
    },
    {
      label: 'Inference Baseline Stability',
      value: summary.monitoredInferences > 0 ? summary.health.inferenceBaselineStability : null,
      barClass: 'bg-[#C7771A]',
      caption: 'Inference events within configured Z-score and PSI thresholds',
    },
  ]
}

function IncidentRow({ incident }) {
  const isDrift = incident.kind === 'DRIFT'
  const Icon = isDrift ? TrendingUp : ShieldAlert

  const containerClasses = isDrift
    ? 'border-[#E6B265] border-l-4 border-l-[#C7771A] bg-[#FEF4E1]/90'
    : 'border-[#EAA3A1] border-l-4 border-l-[#B63E3A] bg-[#FDECEC]/90'

  const iconClasses = isDrift ? 'text-[#7A3E06]' : 'text-[#8F2220]'

  return (
    <article
      className={`rounded-2xl border p-4 transition-colors ${containerClasses}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-white/80 border border-white">
            <Icon className={`h-3.5 w-3.5 stroke-[1.75] ${iconClasses}`} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold text-[#132a2c]">
                #{incident.id}
              </span>
              <span className="text-[#132a2c]/35">·</span>
              <span className="text-sm font-bold text-[#24484b]">
                {incident.source}
              </span>
              <StatusBadge status={incident.status} />
            </div>
            <p className="mt-1 text-base font-bold text-[#132a2c]">
              {incident.title}
            </p>
            {incident.detail && (
              <p className="mt-1 text-sm font-mono text-[#132a2c]/90 leading-relaxed break-all">
                {incident.detail}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-2 shrink-0">
          <StatusBadge status={incident.kind} />
          <span className="font-mono text-xs text-[#24484b]">
            {formatTimestamp(incident.timestamp)}
          </span>
        </div>
      </div>
    </article>
  )
}

function VerificationHistoryChart({ points }) {
  if (!Array.isArray(points) || points.length === 0) {
    return (
      <div className="rounded-2xl border border-white/60 bg-[#e6f2f3]/65 px-4 py-8 text-center text-sm text-[#24484b]">
        No verification checks recorded yet. Register or verify a dataset or model to populate historical check trends.
      </div>
    )
  }

  const maxTotal = Math.max(
    1,
    ...points.map((pt) => toNumber(pt.matches) + toNumber(pt.mismatches))
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-4 text-xs font-semibold text-[#24484b]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#1D6B52]" />
          Verified Match
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#B63E3A]" />
          Integrity Mismatch
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7 gap-3 items-end min-h-[150px] pt-2">
        {points.slice(-14).map((pt, idx) => {
          const matches = toNumber(pt.matches)
          const mismatches = toNumber(pt.mismatches)
          const matchHeight = Math.round((matches / maxTotal) * 100)
          const mismatchHeight = Math.round((mismatches / maxTotal) * 100)

          return (
            <div
              key={`${pt.label}-${idx}`}
              className="flex flex-col items-center gap-2 rounded-xl bg-[#e6f2f3]/75 border border-white/65 px-2 py-3"
            >
              <div className="w-full h-24 flex items-end justify-center gap-1.5">
                <div
                  title={`${matches} matched`}
                  className="w-3.5 rounded-t-md bg-[#1D6B52] transition-all duration-300"
                  style={{ height: `${Math.max(matches > 0 ? 12 : 4, matchHeight)}%` }}
                />
                <div
                  title={`${mismatches} mismatched`}
                  className="w-3.5 rounded-t-md bg-[#B63E3A] transition-all duration-300"
                  style={{
                    height: `${Math.max(mismatches > 0 ? 12 : 4, mismatchHeight)}%`,
                  }}
                />
              </div>
              <div className="text-center">
                <div className="font-mono text-[11px] font-bold text-[#132a2c]">
                  {matches}/{mismatches}
                </div>
                <div className="font-mono text-[10px] text-[#24484b] truncate max-w-[72px]">
                  {pt.label}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function OverviewDashboard({
  summary,
  backendError,
  sseConnected,
  preview,
  isLoading,
  onRefresh,
  onNavigate,
}) {
  const kpiCards = buildKpiCards(summary)
  const healthMetrics = buildHealthMetrics(summary)
  const kpiSpring = { bounce: 0.1 }
  const revealRootRef = useRef(null)
  const [previewLoading, setPreviewLoading] = useState(preview)

  useEffect(() => {
    if (!preview) {
      setPreviewLoading(false)
      return undefined
    }
    const timer = window.setTimeout(() => setPreviewLoading(false), 900)
    return () => window.clearTimeout(timer)
  }, [preview])

  useEffect(() => {
    const root = revealRootRef.current
    if (!root) return undefined
    const targets = [...root.querySelectorAll('[data-reveal]')]
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach((target) => { target.dataset.revealState = 'visible' })
      return undefined
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.dataset.revealState = 'visible'
        observer.unobserve(entry.target)
      })
    }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' })
    targets.forEach((target, index) => {
      if (target.dataset.revealState === 'visible') return
      target.dataset.revealState = 'hidden'
      target.style.setProperty('--reveal-delay', String(Math.min(index % 5, 4) * 65) + 'ms')
      observer.observe(target)
    })
    return () => observer.disconnect()
  }, [summary])

  const showLoadingText = isLoading || previewLoading

  return (
    <div
      ref={revealRootRef}
      className="overview-dashboard space-y-8"
      onPointerMove={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect()
        event.currentTarget.style.setProperty('--cursor-x', `${event.clientX - bounds.left}px`)
        event.currentTarget.style.setProperty('--cursor-y', `${event.clientY - bounds.top}px`)
      }}
    >
      {/* Live Backend & WatchService Stream Bar */}
      <div data-reveal className="tm-overview-status flex flex-wrap items-center justify-between gap-3 text-sm text-[#24484b]">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: preview ? 'var(--tm-coral)' : backendError ? 'var(--tm-red)' : 'var(--tm-green)' }} />
            <span className="font-bold text-[#132a2c]">
              {preview
                ? 'Local Design Preview · No Session'
                : backendError
                ? 'Backend Request Failed'
                : 'Spring Boot Backend Connected'}
            </span>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
              sseConnected
                ? 'bg-[#1D6B52]/12 text-[#1D6B52] border-[#1D6B52]/35'
                : 'bg-[#e6f2f3]/80 text-[#24484b] border-white/70'
            }`}
          >
            <Eye className="h-3 w-3" />
            <span>
              {preview
                ? 'Live stream disabled in preview'
                : sseConnected
                ? 'WatchService SSE Live'
                : 'WatchService Standby'}
            </span>
          </span>
        </div>

        <MagneticButton
          onClick={onRefresh}
          disabled={isLoading || preview}
          className="clay-button inline-flex items-center px-4 py-2 rounded-2xl text-sm font-bold text-[#132a2c] disabled:opacity-50"
          innerClassName="inline-flex items-center gap-1.5"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 stroke-[2] ${isLoading ? 'animate-spin' : ''}`}
          />
          <span>Refresh</span>
        </MagneticButton>
      </div>

      {showLoadingText && (
        <div className="tm-loading-note" role="status" aria-live="polite">
          <span className="tm-loading-indicator" aria-hidden="true" />
          <span>Loading live integrity signals</span>
          <span className="tm-loading-dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span>
        </div>
      )}

      {backendError && (
        <div
          data-reveal
          role="alert"
          className="rounded-2xl border border-[#EAA3A1] bg-[#FDF1F0] px-4 py-3 text-xs font-semibold text-[#B63E3A] flex items-center gap-2"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{backendError}</span>
        </div>
      )}

      {/* 8 Real Backend KPI Tiles */}
      <div className="tm-metric-grid grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {kpiCards.map((card, index) => {
          const Icon = card.icon
          return (
            <Magnetic
              key={card.label}
              intensity={0.14}
              springOptions={kpiSpring}
              actionArea="self"
              range={260}
              className="h-full"
            >
              <button
                type="button"
                data-reveal
                style={{ '--reveal-delay': String(Math.min(index, 5) * 55) + 'ms' }}
                onClick={() => onNavigate(card.targetTab)}
                className="w-full h-full text-left cursor-pointer focus:outline-none group"
              >
                <GlassCard className="tm-metric-panel p-5 h-full transition-transform duration-150 group-hover:-translate-y-0.5">
                  <Magnetic
                    intensity={0.07}
                    springOptions={kpiSpring}
                    actionArea="parent"
                    range={260}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#24484b] tracking-wide uppercase">
                        {card.label}
                      </span>
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#e6f2f3]/80 border border-white/60 text-[#132a2c]">
                        <Icon className="h-4 w-4 stroke-[1.75]" />
                      </div>
                    </div>
                    <div className="tm-metric-value mt-3 text-2xl font-bold font-mono tracking-tight text-[#132a2c]">
                      {card.value}
                    </div>
                    <div className="mt-2 text-xs">{card.meta}</div>
                  </Magnetic>
                </GlassCard>
              </button>
            </Magnetic>
          )
        })}
      </div>

      {/* Verification History Graph & Model Integrity Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-[12fr_8fr] gap-6 items-start">
        <GlassCard
          reveal
          title="Verification History Graph"
          subtitle="Matches vs. integrity mismatches across dataset, model, and WatchService checks"
        >
          <VerificationHistoryChart points={summary.verificationHistory} />
        </GlassCard>

        <GlassCard
          reveal
          title="Model Integrity Trends"
          subtitle="Per-model verification ratio and current approval posture"
        >
          {summary.modelIntegrityTrends.length === 0 ? (
            <div className="rounded-2xl border border-white/60 bg-[#e6f2f3]/65 px-4 py-8 text-center text-sm text-[#24484b]">
              No registered models yet. Register and verify a model in Model Registry.
            </div>
          ) : (
            <div className="space-y-3">
              {summary.modelIntegrityTrends.map((trend) => {
                const total = trend.matchCount + trend.mismatchCount
                const passRate =
                  total > 0 ? Math.round((trend.matchCount / total) * 100) : 100

                return (
                  <div
                    key={trend.modelVersionId}
                    className="rounded-2xl bg-[#e6f2f3]/75 border border-white/65 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-sm font-bold text-[#132a2c] truncate">
                          {trend.modelName}
                        </span>
                        <span className="ml-2 rounded-lg bg-white/75 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#24484b]">
                          {trend.versionTag}
                        </span>
                      </div>
                      <StatusBadge status={trend.approvalStatus} />
                    </div>
                    <div className="flex items-center justify-between text-xs font-mono text-[#24484b]">
                      <span>
                        Matches: <strong className="text-[#1D6B52]">{trend.matchCount}</strong> ·
                        Mismatches:{' '}
                        <strong className="text-[#B63E3A]">{trend.mismatchCount}</strong>
                      </span>
                      <span>{passRate}% pass</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#132a2c]/15 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          trend.mismatchCount > 0 ? 'bg-[#C7771A]' : 'bg-[#1D6B52]'
                        }`}
                        style={{ width: `${passRate}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Live WatchService Monitoring Status & Recent Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <GlassCard
          reveal
          title="Live Monitoring Status (WatchService)"
          subtitle="Real-time filesystem monitors guarding registered model directories"
          action={
            <button
              type="button"
              onClick={() => onNavigate('models')}
              className="text-xs font-bold text-[#132a2c] hover:underline"
            >
              Manage Monitors →
            </button>
          }
        >
          {summary.monitors.length === 0 ? (
            <div className="rounded-2xl border border-white/60 bg-[#e6f2f3]/65 px-4 py-6 text-center text-sm text-[#24484b]">
              No WatchService directory monitors configured yet. Start monitoring from{' '}
              <span className="font-semibold text-[#132a2c]">Model Registry</span>.
            </div>
          ) : (
            <div className="space-y-3">
              {summary.monitors.map((mon) => (
                <div
                  key={mon.id}
                  className="rounded-2xl bg-[#e6f2f3]/75 border border-white/65 p-3.5 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#132a2c]">
                        {mon.modelName} ({mon.versionTag})
                      </span>
                      <StatusBadge status={mon.status} />
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-[#24484b] truncate">
                      {mon.directoryPath}/{mon.targetFileName}
                    </p>
                  </div>
                  <div className="text-right font-mono text-[11px] text-[#24484b]">
                    <div>
                      Events: <strong>{mon.eventsCount}</strong> · Alerts:{' '}
                      <strong className="text-[#B63E3A]">{mon.mismatchCount}</strong>
                    </div>
                    <div>Checked: {formatTimestamp(mon.lastCheckedAt)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard
          reveal
          title="Recent Activity Timeline"
          subtitle="Chronological stream of verifications, WatchService events, and incidents"
        >
          {summary.activityTimeline.length === 0 ? (
            <div className="rounded-2xl border border-white/60 bg-[#e6f2f3]/65 px-4 py-6 text-center text-sm text-[#24484b]">
              No verification or monitoring activity recorded yet.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
              {summary.activityTimeline.map((item, idx) => (
                <div
                  key={`${item.category}-${idx}`}
                  className="rounded-xl bg-[#e6f2f3]/75 border border-white/65 px-3.5 py-2.5 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Clock className="h-3.5 w-3.5 mt-1 shrink-0 text-[#24484b]" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-mono font-bold uppercase text-[#24484b]">
                          {item.category}
                        </span>
                        <span className="text-xs font-bold text-[#132a2c] truncate">
                          {item.title}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#24484b] truncate">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <StatusBadge status={item.status} />
                    <span className="font-mono text-[10px] text-[#24484b]">
                      {formatTimestamp(item.timestamp)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Bottom 65% / 35% Two-Column Split: Recent Incidents + Pipeline Scorecard */}
      <div className="grid grid-cols-1 lg:grid-cols-[13fr_7fr] gap-6 items-start">
        <GlassCard
          reveal
          title="Recent Security & Drift Incidents"
          subtitle="Clear separation between integrity mismatches and statistical inference drift"
          action={
            <button
              type="button"
              onClick={() => onNavigate('incidents')}
              className="clay-pill rounded-2xl bg-[#e6f2f3] border border-white/65 px-3 py-1 font-mono text-xs font-bold text-[#132a2c] hover:bg-white transition-colors"
            >
              {summary.incidents.length} alerts · Manage →
            </button>
          }
        >
          <div className="space-y-3">
            {summary.incidents.length === 0 ? (
              <div className="rounded-2xl border border-white/60 bg-[#e6f2f3]/65 px-4 py-6 text-center text-sm text-[#24484b]">
                No incidents recorded yet. Upload a dataset in{' '}
                <span className="font-semibold text-[#132a2c]">
                  Dataset Integrity
                </span>{' '}
                or run a model/inference check.
              </div>
            ) : (
              summary.incidents.map((incident) => (
                <IncidentRow key={incident.id} incident={incident} />
              ))
            )}
          </div>
        </GlassCard>

        <GlassCard
          reveal
          title="Pipeline Integrity Scorecard"
          subtitle="Calculated from live PostgreSQL/H2 verification records"
        >
          <div className="space-y-4">
            {healthMetrics.map((metric) => (
              <div
                key={metric.label}
                className="rounded-2xl bg-[#e6f2f3]/75 border border-white/60 p-4 space-y-2.5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-bold text-[#132a2c]">
                    {metric.label}
                  </span>
                  <span className="font-mono text-sm font-bold text-[#132a2c]">
                    {metric.value === null
                      ? 'No data available'
                      : `${metric.value.toFixed(1)}%`}
                  </span>
                </div>
                <div
                  className="h-2.5 w-full rounded-full bg-[#132a2c]/15 overflow-hidden"
                  role="progressbar"
                  aria-label={metric.label}
                  aria-valuenow={metric.value ?? 0}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${metric.barClass}`}
                    style={{ width: `${metric.value ?? 0}%` }}
                  />
                </div>
                <p className="text-sm text-[#24484b]">{metric.caption}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  )
}

export default function App() {
  const { user, token, isAuthenticated, logout } = useAuth()
  const isDesignPreview =
    import.meta.env.VITE_DESIGN_PREVIEW === 'true' ||
    (import.meta.env.DEV &&
      new URLSearchParams(window.location.search).get('preview') === 'overview')
  const [activeTab, setActiveTab] = useState('overview')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [summary, setSummary] = useState(EMPTY_SUMMARY)
  const [backendError, setBackendError] = useState(null)
  const [sseConnected, setSseConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(() => !isDesignPreview)

  const handleRefresh = useCallback(async () => {
    if (!isAuthenticated) return
    setIsLoading(true)
    try {
      const data = await getDashboardSummary()
      setSummary(normalizeDashboardSummary(data))
      setBackendError(null)
    } catch (err) {
      setSummary(EMPTY_SUMMARY)
      setBackendError(
        err?.response?.data?.message ||
          err?.message ||
          'Unable to load telemetry from Spring Boot backend.'
      )
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (!isAuthenticated) return undefined
    let cancelled = false

    getDashboardSummary()
      .then((data) => {
        if (cancelled) return
        setSummary(normalizeDashboardSummary(data))
        setBackendError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setSummary(EMPTY_SUMMARY)
        setBackendError(
          err?.response?.data?.message ||
            err?.message ||
            'Unable to load telemetry from Spring Boot backend.'
        )
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [activeTab, isAuthenticated, user?.orgId, user?.orgSlug])

  useEffect(() => {
    if (!isAuthenticated || !token) return undefined
    const controller = new AbortController()

    async function subscribeSse() {
      try {
        const res = await fetch('/api/monitor/events', {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        })
        if (!res.ok || !res.body) return
        setSseConnected(true)
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const frames = buffer.split('\n\n')
          buffer = frames.pop() ?? ''
          if (
            frames.some(
              (f) =>
                f.includes('monitor-event') ||
                f.includes('monitor-status') ||
                f.includes('dashboard-update')
            )
          ) {
            handleRefresh()
          }
        }
      } catch {
        setSseConnected(false)
      }
    }

    subscribeSse()
    return () => {
      controller.abort()
      setSseConnected(false)
    }
  }, [isAuthenticated, token, handleRefresh])

  if (!isAuthenticated && !isDesignPreview) {
    return <LoginView />
  }

  const currentTab =
    NAV_TABS.find((tab) => tab.id === activeTab) ?? NAV_TABS[0]

  const hasAnyRecords =
    summary.totalDatasets > 0 ||
    summary.totalModels > 0 ||
    summary.monitoredInferences > 0 ||
    summary.openIncidents > 0 ||
    summary.incidents.length > 0

  const hasUnresolvedIntegrityFailure =
    summary.openIncidents > 0 ||
    summary.tamperingAlerts > 0 ||
    summary.flaggedModels > 0 ||
    summary.totalDatasets > summary.verifiedDatasets

  const headerStatus = !hasAnyRecords
    ? null
    : hasUnresolvedIntegrityFailure
    ? 'ATTENTION_REQUIRED'
    : summary.driftNotices > 0
    ? 'DRIFT_DETECTED'
    : activeTab === 'overview'
    ? 'TRUSTED'
    : currentTab.status

  return (
      <div className="tm-shell min-h-screen bg-[#e4eff0] text-[#132a2c] flex flex-col md:flex-row">
      {/* Mobile Header Bar */}
      <div className="tm-mobile-header md:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between bg-[#659da0] border-b border-white/25">
        <div className="flex items-center"><BrandLogo variant="compact" className="tm-mobile-brand-logo" /></div>
        <button
          type="button"
          onClick={() => setMobileNavOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 border border-white/40 text-white"
        >
          {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile Nav Backdrop */}
      {mobileNavOpen && (
        <div
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
          className="fixed inset-0 z-20 bg-[#132a2c]/25 backdrop-blur-[2px] md:hidden"
        />
      )}

      {/* Fixed Left Muted-Teal Navigation Rail (#659da0) */}
      <aside
        className={`tm-rail fixed inset-y-0 left-0 z-30 w-64 bg-[#659da0] border-r border-white/25 shadow-[4px_0_24px_-8px_rgba(35,68,70,0.22)] flex flex-col transition-transform duration-200 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Minimal Logo Header */}
        <div className="h-16 px-5 flex items-center border-b border-white/20"><BrandLogo variant="dark" className="tm-rail-brand-logo" /></div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3.5 py-5 space-y-2" aria-label="Primary">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = tab.id === activeTab

            return (
              <MagneticButton
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id)
                  setMobileNavOpen(false)
                }}
                aria-current={isActive ? 'page' : undefined}
                actionArea="self"
                range={200}
                outerIntensity={0.14}
                innerIntensity={0.07}
                wrapperClassName="w-full"
                innerClassName="flex items-center gap-3 w-full"
                className={`tm-nav-link w-full flex items-center px-3.5 py-3 rounded-2xl text-base transition-all border ${
                  isActive
                    ? 'bg-white/22 border-white/50 text-[#ffffff] font-bold shadow-[0_8px_18px_-5px_rgba(19,42,44,0.20),inset_0_1.5px_3px_rgba(255,255,255,0.45)]'
                    : 'bg-transparent text-[#e6f2f3] border-transparent font-normal hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 stroke-[1.75] ${
                    isActive ? 'text-white' : 'text-[#e6f2f3]'
                  }`}
                />
                <span className="truncate">{tab.label}</span>
              </MagneticButton>
            )
          })}
        </nav>

        {/* Tenant Organization & User Profile Footer */}
        {isDesignPreview ? (
          <div className="tm-preview-account">
            <span>PREVIEW ONLY</span>
          </div>
        ) : (
          <div className="px-4 py-4 border-t border-white/20 space-y-3 bg-[#578c8f]/45">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Building2 className="h-3.5 w-3.5 shrink-0 text-[#e6f2f3]" />
              <span className="truncate">{user?.orgName || 'Organization'}</span>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-bold text-white truncate">{user?.fullName}</p>
              <p className="text-[11px] font-mono text-[#e6f2f3] truncate">{user?.email}</p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <StatusBadge status={user?.role} />
              <button
                type="button"
                onClick={logout}
                title="Sign out"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/18 hover:bg-white/28 border border-white/35 px-2.5 py-1.5 text-xs font-bold text-white transition-all"
              >
                <LogOut className="h-3.5 w-3.5 stroke-[1.75]" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 md:pl-64 min-h-screen">
        {isDesignPreview && (
          <div className="tm-preview-note" role="status">Local design preview · live session and backend data are not connected</div>
        )}
        <div key={activeTab} className="tm-page-content max-w-[1600px] mx-auto px-5 sm:px-8 xl:px-12 py-7 sm:py-9 space-y-6">
          <header className={`tm-page-header flex items-start justify-between gap-4${activeTab === 'overview' ? ' tm-overview-page-header' : ''}`}>
            {activeTab === 'overview' && <LiquidStripeHero />}
            <div className="tm-page-copy">
              <h4 className="font-heading font-bold tracking-tight text-[#132a2c]">
                {currentTab.label}
              </h4>
              <p className="mt-1 text-base text-[#24484b]">
                {currentTab.subtitle}
              </p>
              {activeTab === 'overview' && (
                <div className="tm-hero-meta" aria-label="Integrity controls">
                  <span>SHA-256 / MERKLE</span>
                  <span>RSA-2048 / SIGNATURE</span>
                  <span>PSI / DRIFT</span>
                </div>
              )}
            </div>
            {headerStatus && <StatusBadge status={headerStatus} />}
          </header>

          {activeTab === 'overview' && (
            <OverviewDashboard
              summary={summary}
              backendError={backendError}
              sseConnected={sseConnected}
              isLoading={isLoading}
              preview={isDesignPreview}
              onRefresh={handleRefresh}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'insights' && (
            <InsightsView summary={summary} preview={isDesignPreview} />
          )}

          {activeTab === 'datasets' && (
            <DatasetIntegrityView onDataChanged={handleRefresh} />
          )}

          {activeTab === 'models' && (
            <ModelRegistryView onDataChanged={handleRefresh} />
          )}

          {activeTab === 'lineage' && (
            <InferenceExplorerView onDataChanged={handleRefresh} />
          )}

          {activeTab === 'incidents' && (
            <IncidentManagementView onIncidentUpdated={handleRefresh} />
          )}
        </div>
      </main>

      <AgentCopilotDrawer
        alertCount={summary.openIncidents}
        onRemediationComplete={handleRefresh}
      />
    </div>
  )
}
