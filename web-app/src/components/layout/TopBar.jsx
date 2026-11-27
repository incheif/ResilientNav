import React from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  BookOpen,
  Radio,
  Cpu,
  Eye,
  Wrench,
} from 'lucide-react';
import {
  DATA_SOURCE_MODES,
  PRESENTATION_MODES,
  CONNECTION_STATUS,
  FUSION_MODES,
} from '../../types/telemetry';

const CONNECTION_BADGES = {
  [CONNECTION_STATUS.CONNECTED]: {
    label: 'Connected',
    dot: 'bg-emerald-400',
    cls: 'border-emerald-700/60 bg-emerald-950/40 text-emerald-300',
  },
  [CONNECTION_STATUS.CONNECTING]: {
    label: 'Connecting',
    dot: 'bg-amber-400 animate-pulse',
    cls: 'border-amber-700/60 bg-amber-950/40 text-amber-300',
  },
  [CONNECTION_STATUS.RECONNECTING]: {
    label: 'Reconnecting',
    dot: 'bg-amber-400 animate-pulse',
    cls: 'border-amber-700/60 bg-amber-950/40 text-amber-300',
  },
  [CONNECTION_STATUS.STALE]: {
    label: 'Stale Data',
    dot: 'bg-orange-400',
    cls: 'border-orange-700/60 bg-orange-950/40 text-orange-300',
  },
  [CONNECTION_STATUS.DISCONNECTED]: {
    label: 'Disconnected',
    dot: 'bg-slate-500',
    cls: 'border-[var(--color-rule)] bg-[var(--color-paper-2)] text-slate-400',
  },
};

export default function TopBar({
  onGoHome,
  dataSource,
  onChangeDataSource,
  connectionStatus,
  presentationMode,
  onChangePresentationMode,
  activeMode,
  onSelectMode,
  isSimRunning,
  onTogglePlay,
  onReset,
  onOpenGuide,
}) {
  const connBadge =
    CONNECTION_BADGES[connectionStatus] ||
    CONNECTION_BADGES[CONNECTION_STATUS.DISCONNECTED];

  return (
    <header className="h-11 border-b border-[var(--color-rule)] bg-[var(--color-paper-1)] px-3 flex items-center justify-between gap-3 shrink-0 select-none">
      {/* Left: Identity + Data Source Mode */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onGoHome}
          className="flex items-center gap-2 hover:opacity-85 transition-opacity"
          title="Return to ResilientNav Home"
        >
          <div className="w-7 h-7 rounded bg-[var(--color-paper-2)] border border-[var(--color-rule)] flex items-center justify-center font-mono text-xs font-bold text-cyan-400">
            RN
          </div>
          <span className="font-display font-bold text-sm tracking-tight text-white">
            ResilientNav
          </span>
        </button>

        <div className="h-4 w-px bg-[var(--color-rule)] hidden sm:block" />

        {/* Data Integrity Switcher: DEMO MODE vs LIVE ROS MODE */}
        <div
          className="flex items-center bg-[var(--color-paper)] p-0.5 rounded border border-[var(--color-rule)] text-[11px]"
          title="Switch between local synthetic demonstration and live ROS 2 rosbridge stream"
        >
          <button
            onClick={() => onChangeDataSource(DATA_SOURCE_MODES.DEMO)}
            className={`px-2 py-1 rounded-sm font-medium flex items-center gap-1.5 transition-colors ${
              dataSource === DATA_SOURCE_MODES.DEMO
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu className="w-3 h-3" />
            <span>DEMO MODE</span>
          </button>
          <button
            onClick={() => onChangeDataSource(DATA_SOURCE_MODES.LIVE_ROS)}
            className={`px-2 py-1 rounded-sm font-medium flex items-center gap-1.5 transition-colors ${
              dataSource === DATA_SOURCE_MODES.LIVE_ROS
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Radio className="w-3 h-3" />
            <span>LIVE ROS</span>
          </button>
        </div>

        {/* Explicit Connection / Data Origin Indicator */}
        {dataSource === DATA_SOURCE_MODES.DEMO ? (
          <span className="hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono border border-amber-800/50 bg-amber-950/30 text-amber-300/90">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            Synthetic Telemetry
          </span>
        ) : (
          <span
            className={`hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono border ${connBadge.cls}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${connBadge.dot}`} />
            {connBadge.label}
          </span>
        )}
      </div>

      {/* Center: Fusion Mode */}
      <div className="hidden xl:flex items-center gap-1 bg-[var(--color-paper)] p-0.5 rounded border border-[var(--color-rule)] text-[11px]">
        {[
          { id: FUSION_MODES.CONVENTIONAL, label: 'Conventional EKF', activeCls: 'bg-red-500/20 text-red-300 border border-red-500/40' },
          { id: FUSION_MODES.ADAPTIVE, label: 'Adaptive', activeCls: 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' },
          { id: FUSION_MODES.EXCLUSION, label: 'Hard Exclusion', activeCls: 'bg-amber-500/20 text-amber-300 border border-amber-500/40' },
        ].map((m) => (
          <button
            key={m.id}
            onClick={() => onSelectMode(m.id)}
            className={`px-2.5 py-1 rounded-sm font-medium transition-colors ${
              activeMode === m.id ? m.activeCls : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Right: Presentation Mode + Sim Transport */}
      <div className="flex items-center gap-2 text-xs">
        <div className="flex items-center bg-[var(--color-paper)] p-0.5 rounded border border-[var(--color-rule)] text-[11px]">
          <button
            onClick={() => onChangePresentationMode(PRESENTATION_MODES.OPERATOR)}
            className={`px-2 py-1 rounded-sm flex items-center gap-1 transition-colors ${
              presentationMode === PRESENTATION_MODES.OPERATOR
                ? 'bg-[var(--color-paper-3)] text-white font-medium'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Prioritize robot state, map, mission, and health alerts"
          >
            <Eye className="w-3 h-3" />
            <span className="hidden sm:inline">Operator</span>
          </button>
          <button
            onClick={() => onChangePresentationMode(PRESENTATION_MODES.ENGINEER)}
            className={`px-2 py-1 rounded-sm flex items-center gap-1 transition-colors ${
              presentationMode === PRESENTATION_MODES.ENGINEER
                ? 'bg-[var(--color-paper-3)] text-cyan-300 font-medium'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Expose TF frames, topics, EKF covariance, and fault parameters"
          >
            <Wrench className="w-3 h-3" />
            <span className="hidden sm:inline">Engineer</span>
          </button>
        </div>

        <button
          onClick={onTogglePlay}
          disabled={dataSource !== DATA_SOURCE_MODES.DEMO}
          className="btn-workbench py-1 px-2.5 text-[11px]"
          title={dataSource === DATA_SOURCE_MODES.DEMO ? 'Pause/Resume demo simulation' : 'Controlled by Gazebo in Live ROS mode'}
        >
          {isSimRunning ? <Pause className="w-3.5 h-3.5 text-amber-300" /> : <Play className="w-3.5 h-3.5 text-emerald-300" />}
          <span className="hidden md:inline">{isSimRunning ? 'Pause' : 'Play'}</span>
        </button>

        <button
          onClick={onReset}
          className="btn-workbench py-1 px-2 text-[11px]"
          title="Reset trajectories"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onOpenGuide}
          className="btn-workbench py-1 px-2 text-[11px] text-cyan-300"
          title="Architecture & Equations Guide"
        >
          <BookOpen className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
}
