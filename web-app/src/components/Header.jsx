import React from 'react';
import { Activity, BookOpen, RotateCcw, Play, Pause, ShieldCheck, HelpCircle } from 'lucide-react';

export default function Header({
  isSimRunning,
  onTogglePlay,
  onReset,
  activeMode,
  onSelectMode,
  onOpenGuide
}) {
  return (
    <header className="border-b border-[var(--color-rule)] bg-[var(--color-paper-1)]/95 backdrop-blur-md sticky top-0 z-40 px-4 py-3.5 shadow-md font-mono">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
        
        {/* Brand & Stack Identity */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg border border-cyan-500/50 bg-cyan-950/40 text-cyan-400 font-bold text-sm tracking-wider shadow-inner">
            RN
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-display font-bold text-lg tracking-tight text-white">
                ResilientNav
              </span>
              <span className="text-xs px-2 py-0.5 rounded font-mono bg-cyan-950/90 text-cyan-300 border border-cyan-800/80 font-medium">
                ROS 2 Jazzy · Fault-Tolerant SLAM
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block mt-0.5">
              Adaptive Sensor Fusion & Real-Time Covariance Conditioning under Sensor Failures
            </p>
          </div>
        </div>

        {/* Operational Fusion Mode Switcher with Tooltips/Descriptions */}
        <div className="flex items-center gap-1.5 bg-[var(--color-paper-2)] p-1.5 rounded-lg border border-[var(--color-rule)] text-sm">
          <div className="text-xs text-slate-400 font-medium px-2 hidden lg:block">
            Fusion Mode:
          </div>
          <button
            onClick={() => onSelectMode('conventional')}
            title="Standard EKF with static covariance - blind trust in degraded sensors"
            className={`px-3 py-1.5 rounded transition-all text-xs font-semibold ${
              activeMode === 'conventional'
                ? 'bg-red-500/25 text-red-300 border border-red-500/40 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-[var(--color-paper-3)]'
            }`}
          >
            Conventional (Standard EKF)
          </button>
          <button
            onClick={() => onSelectMode('adaptive')}
            title="Our method: dynamically conditions measurement covariance according to sensor health"
            className={`px-3 py-1.5 rounded transition-all text-xs font-semibold ${
              activeMode === 'adaptive'
                ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-500/50 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-[var(--color-paper-3)]'
            }`}
          >
            ★ Adaptive (ResilientNav)
          </button>
          <button
            onClick={() => onSelectMode('exclusion')}
            title="Hard threshold cutoff - drops sensors when health < 0.20"
            className={`px-3 py-1.5 rounded transition-all text-xs font-semibold ${
              activeMode === 'exclusion'
                ? 'bg-amber-500/25 text-amber-300 border border-amber-500/40 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-[var(--color-paper-3)]'
            }`}
          >
            Hard Exclusion
          </button>
        </div>

        {/* Global Controls & Explainer Trigger */}
        <div className="flex items-center gap-2.5 text-xs">
          
          {/* Guide Explainer Button */}
          <button
            onClick={onOpenGuide}
            className="btn-workbench text-xs text-cyan-300 border-cyan-700/60 hover:border-cyan-500 bg-cyan-950/40 px-3 py-2 flex items-center gap-1.5"
            title="Open comprehensive project and architecture guide"
          >
            <BookOpen className="w-4 h-4 text-cyan-400" />
            <span className="font-semibold">How It Works</span>
          </button>

          <button
            onClick={onTogglePlay}
            className={`btn-workbench text-xs px-3.5 py-2 flex items-center gap-1.5 ${
              isSimRunning
                ? 'border-amber-600/50 text-amber-300 hover:bg-amber-950/20'
                : 'btn-primary-workbench text-slate-900 font-bold'
            }`}
          >
            {isSimRunning ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pause Sim</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Resume Sim</span>
              </>
            )}
          </button>

          <button
            onClick={onReset}
            className="btn-workbench text-xs px-3 py-2 text-slate-300 hover:text-white flex items-center gap-1.5"
            title="Clear all trajectory trails and reset robot pose"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

      </div>
    </header>
  );
}
