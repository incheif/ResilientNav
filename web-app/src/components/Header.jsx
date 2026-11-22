import React from 'react';
import { Activity, Cpu, Radio, ShieldCheck, Terminal as TermIcon, GitBranch } from 'lucide-react';

export default function Header({ isSimRunning, onTogglePlay, onReset, activeMode, onSelectMode }) {
  return (
    <header className="border-b border-[var(--color-rule)] bg-[var(--color-paper-1)]/80 backdrop-blur-md sticky top-0 z-40 px-4 py-3">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
        
        {/* Brand & Stack Telemetry */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-8 h-8 rounded border border-cyan-500/40 bg-cyan-950/30 text-cyan-400 font-bold text-xs tracking-wider">
            RN
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-sm tracking-tight text-[var(--color-ink)]">
                ResilientNav
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded font-mono bg-cyan-950/80 text-cyan-400 border border-cyan-800/60">
                v1.0 · ROS 2 Jazzy
              </span>
            </div>
            <p className="text-[11px] text-[var(--color-ink-muted)] hidden sm:block">
              Sensor-Failure-Aware SLAM & Adaptive Measurement Covariance Conditioning
            </p>
          </div>
        </div>

        {/* Operational Fusion Mode Switcher */}
        <div className="flex items-center bg-[var(--color-paper-2)] p-1 rounded-md border border-[var(--color-rule)] text-xs">
          <button
            onClick={() => onSelectMode('conventional')}
            className={`px-3 py-1 rounded transition-colors ${
              activeMode === 'conventional'
                ? 'bg-red-500/20 text-red-400 font-semibold border border-red-500/30'
                : 'text-[var(--color-ink-dim)] hover:text-white'
            }`}
          >
            Conventional
          </button>
          <button
            onClick={() => onSelectMode('adaptive')}
            className={`px-3 py-1 rounded transition-colors ${
              activeMode === 'adaptive'
                ? 'bg-cyan-500/20 text-cyan-300 font-semibold border border-cyan-500/40 shadow-sm'
                : 'text-[var(--color-ink-dim)] hover:text-white'
            }`}
          >
            Adaptive (Ours)
          </button>
          <button
            onClick={() => onSelectMode('exclusion')}
            className={`px-3 py-1 rounded transition-colors ${
              activeMode === 'exclusion'
                ? 'bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30'
                : 'text-[var(--color-ink-dim)] hover:text-white'
            }`}
          >
            Exclusion
          </button>
        </div>

        {/* Global Controls & Heartbeat */}
        <div className="flex items-center gap-2 text-xs">
          <div className="hidden md:flex items-center gap-2 mr-2 px-2.5 py-1 rounded border border-[var(--color-rule-subtle)] bg-[var(--color-paper)] text-[11px] text-[var(--color-ink-dim)]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>GZ Harmonic 8.11 · 30Hz</span>
          </div>

          <button
            onClick={onTogglePlay}
            className={`btn-workbench ${isSimRunning ? 'border-amber-600/40 text-amber-300' : 'btn-primary-workbench'}`}
          >
            {isSimRunning ? 'Pause Engine' : 'Resume Engine'}
          </button>

          <button
            onClick={onReset}
            className="btn-workbench hover:border-gray-500"
          >
            Reset Arena
          </button>
        </div>

      </div>
    </header>
  );
}
