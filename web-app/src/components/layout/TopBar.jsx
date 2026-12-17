import React from 'react';
import { Play, Pause, RotateCcw, BookOpen } from 'lucide-react';
import {
  DATA_SOURCE_MODES,
  PRESENTATION_MODES,
  CONNECTION_STATUS,
  FUSION_MODES,
} from '../../types/telemetry';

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
  const isLive = dataSource === DATA_SOURCE_MODES.LIVE_ROS;
  const isConnected = connectionStatus === CONNECTION_STATUS.CONNECTED;

  return (
    <header className="h-11 border-b border-[var(--color-rule)] bg-[var(--color-paper-1)] px-4 flex items-center justify-between gap-4 shrink-0 select-none">
      {/* Left: Brand + Minimal Data Mode Pill */}
      <div className="flex items-center gap-3">
        <button
          onClick={onGoHome}
          className="flex items-center gap-2 hover:opacity-85 transition-opacity"
          title="ResilientNav Home"
        >
          <span className="w-2 h-2 rounded-full bg-[var(--color-accent)]" />
          <span className="font-display font-bold text-sm tracking-tight text-[var(--color-ink)]">
            ResilientNav
          </span>
        </button>

        <button
          onClick={() =>
            onChangeDataSource(isLive ? DATA_SOURCE_MODES.DEMO : DATA_SOURCE_MODES.LIVE_ROS)
          }
          className="text-[11px] font-mono px-2 py-0.5 rounded-sm border border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-dim)] hover:text-[var(--color-ink)] transition-colors flex items-center gap-1.5"
          title="Click to switch between Demo simulation and Live ROS 2"
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isLive ? (isConnected ? 'bg-emerald-400' : 'bg-slate-500') : 'bg-amber-400'
            }`}
          />
          <span>{isLive ? `ROS 2 (${connectionStatus})` : 'Demo Mode'}</span>
        </button>
      </div>

      {/* Right: Essential Controls Only */}
      <div className="flex items-center gap-2 text-xs">
        {/* Compact Fusion Mode Select */}
        <select
          value={activeMode}
          onChange={(e) => onSelectMode(e.target.value)}
          className="bg-[var(--color-paper)] border border-[var(--color-rule)] rounded-sm px-2 py-1 text-[11px] text-[var(--color-ink-dim)] focus:outline-none focus:border-[var(--color-accent)] cursor-pointer"
          title="Select sensor fusion mode"
        >
          <option value={FUSION_MODES.ADAPTIVE}>Fusion: Adaptive</option>
          <option value={FUSION_MODES.CONVENTIONAL}>Fusion: Conventional</option>
          <option value={FUSION_MODES.EXCLUSION}>Fusion: Exclusion</option>
        </select>

        <button
          onClick={() =>
            onChangePresentationMode(
              presentationMode === PRESENTATION_MODES.OPERATOR
                ? PRESENTATION_MODES.ENGINEER
                : PRESENTATION_MODES.OPERATOR
            )
          }
          className={`px-2 py-1 rounded-sm border text-[11px] transition-colors ${
            presentationMode === PRESENTATION_MODES.ENGINEER
              ? 'border-[var(--color-accent)]/50 text-[var(--color-accent)] bg-[var(--color-paper-2)]'
              : 'border-[var(--color-rule)] text-[var(--color-ink-dim)] hover:text-[var(--color-ink)]'
          }`}
          title="Toggle technical engineer details"
        >
          {presentationMode === PRESENTATION_MODES.ENGINEER ? 'Engineer' : 'Operator'}
        </button>

        {!isLive && (
          <button
            onClick={onTogglePlay}
            className="btn-workbench py-1 px-2 text-[11px]"
            title={isSimRunning ? 'Pause' : 'Play'}
          >
            {isSimRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
        )}

        <button onClick={onReset} className="btn-workbench py-1 px-2 text-[11px]" title="Reset">
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onOpenGuide}
          className="btn-workbench py-1 px-2 text-[11px] text-[var(--color-ink-dim)]"
          title="Guide & Equations"
        >
          <BookOpen className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
}
