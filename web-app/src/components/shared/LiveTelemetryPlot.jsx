import React, { useMemo } from 'react';
import { Activity } from 'lucide-react';

/**
 * Lightweight time-series SVG plot for Absolute Trajectory Error (ATE)
 * comparing Conventional EKF vs Adaptive ResilientNav (when GT is available).
 */
export default function LiveTelemetryPlot({ snapshot }) {
  const trajGT = snapshot.trajectories?.groundTruth || [];
  const trajConv = snapshot.trajectories?.conventional || [];
  const trajAdapt = snapshot.trajectories?.adaptive || [];

  const series = useMemo(() => {
    const len = Math.min(trajGT.length, trajConv.length, trajAdapt.length, 120);
    if (len < 2) return { conv: [], adapt: [], maxErr: 0.25 };

    const gtSlice = trajGT.slice(-len);
    const convSlice = trajConv.slice(-len);
    const adaptSlice = trajAdapt.slice(-len);

    const conv = [];
    const adapt = [];
    let maxErr = 0.2;

    for (let i = 0; i < len; i++) {
      const cErr = Math.hypot(convSlice[i].x - gtSlice[i].x, convSlice[i].y - gtSlice[i].y);
      const aErr = Math.hypot(adaptSlice[i].x - gtSlice[i].x, adaptSlice[i].y - gtSlice[i].y);
      conv.push(cErr);
      adapt.push(aErr);
      if (cErr > maxErr) maxErr = cErr;
      if (aErr > maxErr) maxErr = aErr;
    }

    return { conv, adapt, maxErr: Math.ceil(maxErr * 10) / 10 };
  }, [trajGT, trajConv, trajAdapt]);

  const toPolyline = (values, width, height, maxVal) => {
    if (values.length < 2) return '';
    return values
      .map((v, i) => {
        const x = (i / (values.length - 1)) * width;
        const y = height - Math.min(1, v / maxVal) * (height - 8) - 4;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const w = 600;
  const h = 110;
  const latestConv = series.conv.length ? series.conv[series.conv.length - 1] : null;
  const latestAdapt = series.adapt.length ? series.adapt[series.adapt.length - 1] : null;

  return (
    <div className="bg-white rounded-lg border border-slate-200 p-3 space-y-2 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-sky-700" />
          <span className="font-semibold text-slate-900">
            Absolute Trajectory Error (ATE Drift vs Ground Truth)
          </span>
        </div>
        <div className="flex items-center gap-4 font-mono text-[11px]">
          <span className="text-red-600 font-medium">
            Conv: {latestConv !== null ? `${latestConv.toFixed(3)} m` : '--'}
          </span>
          <span className="text-sky-700 font-medium">
            Adapt: {latestAdapt !== null ? `${latestAdapt.toFixed(3)} m` : '--'}
          </span>
          <span className="text-slate-500">Max Y: {series.maxErr.toFixed(1)} m</span>
        </div>
      </div>

      <div className="w-full h-28 bg-slate-50 rounded border border-slate-200 overflow-hidden">
        <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="w-full h-full">
          {[0.25, 0.5, 0.75].map((frac) => (
            <line
              key={frac}
              x1="0"
              y1={h * frac}
              x2={w}
              y2={h * frac}
              stroke="#e2e8f0"
              strokeWidth="1"
            />
          ))}
          {series.conv.length >= 2 && (
            <polyline
              fill="none"
              stroke="#f87171"
              strokeWidth="2"
              points={toPolyline(series.conv, w, h, series.maxErr)}
            />
          )}
          {series.adapt.length >= 2 && (
            <polyline
              fill="none"
              stroke="#06b6d4"
              strokeWidth="2"
              points={toPolyline(series.adapt, w, h, series.maxErr)}
            />
          )}
        </svg>
      </div>
    </div>
  );
}
