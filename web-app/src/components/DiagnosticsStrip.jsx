import React, { useState } from 'react';
import { Gauge, Radio, Zap, AlertTriangle, CheckCircle2, XCircle, Info, ChevronDown, ChevronUp } from 'lucide-react';

export default function DiagnosticsStrip({ health, activeMode }) {
  const [showMathDetails, setShowMathDetails] = useState(false);

  const getBadgeStyle = (status) => {
    switch (status) {
      case 'HEALTHY':
        return 'bg-emerald-950/90 text-emerald-300 border-emerald-700/80';
      case 'DEGRADED':
        return 'bg-amber-950/90 text-amber-300 border-amber-700/80';
      case 'UNRELIABLE':
        return 'bg-orange-950/90 text-orange-300 border-orange-700/80';
      case 'FAILED':
      default:
        return 'bg-red-950/90 text-red-300 border-red-700/80';
    }
  };

  const getBarColor = (score) => {
    if (score >= 0.85) return 'bg-emerald-400';
    if (score >= 0.50) return 'bg-amber-400';
    if (score >= 0.20) return 'bg-orange-400';
    return 'bg-red-500';
  };

  const getInterpretation = (score, id) => {
    if (score >= 0.85) return 'Nominal fidelity; measurements trusted at full weight.';
    if (score >= 0.50) {
      if (id === 'odom') return 'Wheel slip detected; covariance scaled to reduce position overshoot.';
      if (id === 'lidar') return 'Moderate beam noise or dropout; measurement noise inflated.';
      return 'IMU yaw drift detected; angular velocity variance scaled.';
    }
    if (score >= 0.20) return 'Severe degradation; sensor influence strongly attenuated in EKF.';
    return 'Critical failure; sensor measurements gated out for safety.';
  };

  const sensors = [
    {
      id: 'lidar',
      name: '2D LiDAR Laser Scanner',
      hz: '10.0 Hz',
      topic: '/scan',
      data: health.lidar,
      metricLabel: 'Valid Returns Ratio & Beam Innovation',
      physicalMeaning: 'Detects packet drops, laser occlusion, dust/fog scattering, and scan disparity.'
    },
    {
      id: 'imu',
      name: '6-Axis IMU (Gyroscope & Accel)',
      hz: '50.0 Hz',
      topic: '/imu/data',
      data: health.imu,
      metricLabel: 'Angular Plausibility & Innovation Gating',
      physicalMeaning: 'Detects thermal gyro drift, bias spikes, and high-frequency chassis vibrations.'
    },
    {
      id: 'odom',
      name: 'Wheel Encoders (Odometry)',
      hz: '30.0 Hz',
      topic: '/odom',
      data: health.odom,
      metricLabel: 'Slip Ratio & Disparity with IMU',
      physicalMeaning: 'Detects mechanical wheel slip on slick surfaces and false linear speed reports.'
    }
  ];

  return (
    <div className="bg-[var(--color-paper-1)] rounded-xl border border-[var(--color-rule)] p-5 shadow-2xl space-y-4 font-mono">
      
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--color-rule-subtle)]">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-md bg-cyan-950/60 border border-cyan-800/60 text-cyan-400">
            <Gauge className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-base text-white tracking-wide">
                Online Sensor Health & Diagnostics Layer
              </span>
              <span className="text-xs px-2 py-0.5 rounded font-mono bg-cyan-950/90 text-cyan-300 border border-cyan-800/80">
                Mode: {activeMode.toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Real-time statistical health scoring (0.00 – 1.00) & dynamic covariance scaling (R_adaptive)
            </p>
          </div>
        </div>

        {/* Math explanation button */}
        <button
          onClick={() => setShowMathDetails(!showMathDetails)}
          className="text-xs px-2.5 py-1.5 rounded border border-[var(--color-rule)] text-slate-300 hover:text-white hover:border-gray-500 bg-[var(--color-paper-2)] flex items-center gap-1.5 transition-colors"
        >
          <Info className="w-3.5 h-3.5 text-cyan-400" />
          <span>{showMathDetails ? 'Hide Math Formulation' : 'How Health Is Computed'}</span>
          {showMathDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Explanatory Math Banner (Collapsible) */}
      {showMathDetails && (
        <div className="p-4 rounded-lg bg-[var(--color-paper-2)] border border-cyan-900/60 text-xs text-slate-300 space-y-2.5 leading-relaxed">
          <div className="font-bold text-cyan-400 text-sm font-display flex items-center gap-1.5">
            <Zap className="w-4 h-4" />
            Mathematical Health & Covariance Adaptation Model:
          </div>
          <p>
            <strong>1. Exponential Moving Average (EMA) Health Smoothing:</strong> Raw statistical evaluators (valid beam ratio, velocity disparity) produce instantaneous score \(s(t)\). To prevent jerky oscillations, health is smoothed via:
            <code className="block mt-1 p-2 rounded bg-[var(--color-paper-1)] text-cyan-300 font-mono text-xs border border-[var(--color-rule)]">
              H_k = α · s(t) + (1 - α) · H_(k-1)  (where α = 0.20 for dampening)
            </code>
          </p>
          <p>
            <strong>2. Dynamic Covariance Multiplier:</strong> In conventional EKF, measurement covariance \(R\) is constant. In ResilientNav, \(R\) is dynamically conditioned:
            <code className="block mt-1 p-2 rounded bg-[var(--color-paper-1)] text-cyan-300 font-mono text-xs border border-[var(--color-rule)]">
              R_adaptive = R_nominal × S_k,   where S_k = 1.0 + β · (1.0 - H_k)²
            </code>
            When \(H_k \to 1.0\), \(S_k = 1.0\) (full nominal trust). As \(H_k\) drops toward 0.20, \(S_k\) inflates up to \(50\times\) or \(1000\times\), safely downweighting degraded data without matrix singularity.
          </p>
        </div>
      )}

      {/* 3 Sensor Diagnostic Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {sensors.map((sensor) => {
          const score = sensor.data.score;
          const status = sensor.data.status;
          const covScale = sensor.data.covScale;

          return (
            <div
              key={sensor.id}
              className="bg-[var(--color-paper-2)]/90 p-4 rounded-xl border border-[var(--color-rule)] flex flex-col justify-between space-y-3 font-mono shadow-md"
            >
              {/* Title & Badge */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-white font-display">
                    {sensor.name}
                  </h4>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Topic: <code className="text-cyan-300">{sensor.topic}</code> · {sensor.hz}
                  </div>
                </div>
                <span className={`px-2.5 py-1 text-xs font-bold rounded-md border ${getBadgeStyle(status)} shrink-0`}>
                  {status}
                </span>
              </div>

              {/* Physical Meaning Description */}
              <p className="text-xs text-slate-400 leading-snug">
                {sensor.physicalMeaning}
              </p>

              {/* Progress Gauge */}
              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between items-baseline text-xs">
                  <span className="text-slate-400">Health Index (0 – 1):</span>
                  <span className="text-base font-bold text-white font-mono">
                    {score.toFixed(2)}
                  </span>
                </div>

                <div className="w-full bg-[var(--color-paper)] h-2.5 rounded-full overflow-hidden border border-[var(--color-rule)]">
                  <div
                    className={`h-full transition-all duration-300 ${getBarColor(score)}`}
                    style={{ width: `${Math.min(100, Math.max(4, score * 100))}%` }}
                  />
                </div>

                <div className="text-[11px] text-slate-400 truncate">
                  Evaluator: {sensor.metricLabel}
                </div>
              </div>

              {/* Covariance Inflation Output & Meaning */}
              <div className="pt-2.5 border-t border-[var(--color-rule-subtle)] space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium">
                    R_cov Multiplier:
                  </span>
                  <span className={`text-sm font-bold font-mono ${covScale > 10 ? 'text-amber-400' : 'text-cyan-300'}`}>
                    {activeMode === 'conventional' ? '×1.0 (Fixed)' : covScale === Infinity ? 'GATED OUT (∞)' : `×${covScale > 999 ? '>1000' : covScale.toFixed(1)}`}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 italic">
                  {getInterpretation(score, sensor.id)}
                </div>
              </div>

            </div>
          );
        })}
      </div>

    </div>
  );
}
