import React from 'react';
import { Gauge, Radio, Zap, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

export default function DiagnosticsStrip({ health, activeMode }) {
  const getBadgeStyle = (status) => {
    switch (status) {
      case 'HEALTHY':
        return 'bg-emerald-950/80 text-emerald-400 border-emerald-800/60';
      case 'DEGRADED':
        return 'bg-amber-950/80 text-amber-400 border-amber-800/60';
      case 'UNRELIABLE':
        return 'bg-orange-950/80 text-orange-400 border-orange-800/60';
      case 'FAILED':
      default:
        return 'bg-red-950/80 text-red-400 border-red-800/60';
    }
  };

  const getBarColor = (score) => {
    if (score >= 0.85) return 'bg-emerald-400';
    if (score >= 0.50) return 'bg-amber-400';
    if (score >= 0.20) return 'bg-orange-400';
    return 'bg-red-500';
  };

  const sensors = [
    {
      id: 'lidar',
      name: '2D LiDAR Sensor',
      hz: '10.0 Hz',
      topic: '/scan',
      data: health.lidar,
      metricLabel: 'Valid Returns Ratio'
    },
    {
      id: 'imu',
      name: '6-Axis IMU (Gyro/Accel)',
      hz: '50.0 Hz',
      topic: '/imu/data',
      data: health.imu,
      metricLabel: 'Dynamic Plausibility'
    },
    {
      id: 'odom',
      name: 'Wheel Encoders / Odometry',
      hz: '30.0 Hz',
      topic: '/odom',
      data: health.odom,
      metricLabel: 'Slip & Disparity'
    }
  ];

  return (
    <div className="bg-[var(--color-paper-1)] rounded-lg border border-[var(--color-rule)] p-4 shadow-xl space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-[var(--color-rule-subtle)] text-xs font-mono">
        <div className="flex items-center gap-2">
          <Gauge className="w-4 h-4 text-cyan-400" />
          <span className="font-display font-semibold text-white tracking-wide uppercase">
            Online Sensor Health Monitor
          </span>
        </div>
        <span className="text-[11px] text-[var(--color-ink-muted)]">
          Statistical Gating & EMA Hysteresis
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {sensors.map((sensor) => {
          const score = sensor.data.score;
          const status = sensor.data.status;
          const covScale = sensor.data.covScale;

          return (
            <div
              key={sensor.id}
              className="bg-[var(--color-paper-2)]/70 p-3 rounded border border-[var(--color-rule)] flex flex-col justify-between space-y-2 font-mono"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-white font-display">
                    {sensor.name}
                  </div>
                  <div className="text-[10px] text-[var(--color-ink-muted)]">
                    {sensor.topic} · {sensor.hz}
                  </div>
                </div>
                <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${getBadgeStyle(status)}`}>
                  {status}
                </span>
              </div>

              {/* Progress Gauge */}
              <div className="space-y-1">
                <div className="w-full bg-[var(--color-paper)] h-2 rounded-full overflow-hidden border border-[var(--color-rule)]">
                  <div
                    className={`h-full transition-all duration-300 ${getBarColor(score)}`}
                    style={{ width: `${Math.min(100, Math.max(5, score * 100))}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-[var(--color-ink-dim)]">
                  <span>Health Score: <strong className="text-white">{score.toFixed(2)}</strong></span>
                  <span>{sensor.metricLabel}</span>
                </div>
              </div>

              {/* Covariance Inflation Output */}
              <div className="pt-2 border-t border-[var(--color-rule-subtle)] flex items-center justify-between text-[11px]">
                <span className="text-[var(--color-ink-muted)] text-[10px]">
                  R_adaptive scale:
                </span>
                <span className={`font-bold ${covScale > 10 ? 'text-amber-400' : 'text-cyan-300'}`}>
                  {covScale === Infinity ? 'GATED OUT' : `×${covScale > 999 ? '>1000' : covScale.toFixed(1)}`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
