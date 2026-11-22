import React, { useRef, useEffect } from 'react';
import { Crosshair, Eye, Compass, Navigation } from 'lucide-react';

export default function SimWorkbench({
  telemetry,
  trajGT,
  trajConv,
  trajAdapt,
  faults,
  activeMode
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Handle high-DPI displays
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    const width = canvas.width;
    const height = canvas.height;

    // Coordinate transformation: World (-5m to +5m) -> Screen Pixels
    const scale = width / 11.0;
    const toScreen = (wx, wy) => ({
      x: width / 2.0 + wx * scale,
      y: height / 2.0 - wy * scale
    });

    // Clear background
    ctx.fillStyle = '#070a13';
    ctx.fillRect(0, 0, width, height);

    // Subtle 1m coordinate grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1 * dpr;
    for (let x = -5; x <= 5; x += 1) {
      const p1 = toScreen(x, -5);
      const p2 = toScreen(x, 5);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
    for (let y = -5; y <= 5; y += 1) {
      const p1 = toScreen(-5, y);
      const p2 = toScreen(5, y);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    // Draw 10m x 10m arena walls
    ctx.strokeStyle = '#273549';
    ctx.lineWidth = 3 * dpr;
    const w1 = toScreen(-4.8, -4.8);
    const w2 = toScreen(4.8, 4.8);
    ctx.strokeRect(w1.x, w2.y, w2.x - w1.x, w1.y - w2.y);

    // Room divider wall
    ctx.strokeStyle = '#334155';
    ctx.beginPath();
    const d1 = toScreen(-1.8, 1.5);
    const d2 = toScreen(2.2, 1.5);
    ctx.moveTo(d1.x, d1.y);
    ctx.lineTo(d2.x, d2.y);
    ctx.stroke();

    // Static obstacles
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5 * dpr;
    const ob1 = toScreen(2.2, -1.8);
    const ob1_size = 0.8 * scale;
    ctx.fillRect(ob1.x, ob1.y, ob1_size, ob1_size);
    ctx.strokeRect(ob1.x, ob1.y, ob1_size, ob1_size);

    const ob2 = toScreen(-2.5, -2.5);
    ctx.beginPath();
    ctx.arc(ob2.x, ob2.y, 0.45 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Helper: draw trajectory trail
    const drawTrail = (trail, strokeColor, dash = []) => {
      if (trail.length < 2) return;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2 * dpr;
      ctx.setLineDash(dash.map(v => v * dpr));
      ctx.beginPath();
      for (let i = 0; i < trail.length; i++) {
        const pt = toScreen(trail[i].x, trail[i].y);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    };

    // Render trajectories
    drawTrail(trajGT, '#10b981', [5, 4]);          // Green: Ground Truth
    drawTrail(trajConv, '#f87171');                // Red: Conventional EKF
    drawTrail(trajAdapt, '#06b6d4');               // Cyan: Adaptive ResilientNav

    // Robot Screen Position
    const rPos = toScreen(telemetry.x, telemetry.y);

    // 2D LiDAR Ray Simulation with dropout and noise
    if (faults.lidar_dropout < 0.98) {
      const beams = 48;
      const stepAngle = (Math.PI * 2) / beams;
      ctx.lineWidth = 1 * dpr;

      for (let i = 0; i < beams; i++) {
        // Dropout simulation: skip rays randomly
        if (Math.random() < faults.lidar_dropout) continue;

        const rayAngle = telemetry.heading + i * stepAngle;
        let rayLen = 2.4 + Math.sin(rayAngle * 2.5) * 0.7;
        
        // Add noise perturbation
        if (faults.lidar_noise > 0) {
          rayLen += (Math.random() - 0.5) * faults.lidar_noise * 1.5;
        }

        const bEnd = toScreen(
          telemetry.x + Math.cos(rayAngle) * rayLen,
          telemetry.y + Math.sin(rayAngle) * rayLen
        );

        ctx.strokeStyle = faults.lidar_noise > 0.2 ? 'rgba(245, 158, 11, 0.22)' : 'rgba(6, 182, 212, 0.18)';
        ctx.beginPath();
        ctx.moveTo(rPos.x, rPos.y);
        ctx.lineTo(bEnd.x, bEnd.y);
        ctx.stroke();
      }
    }

    // Robot Footprint Body (Chassis)
    ctx.fillStyle = '#0284c7';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2 * dpr;
    ctx.beginPath();
    ctx.arc(rPos.x, rPos.y, 9 * dpr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Heading Vector Indicator
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5 * dpr;
    ctx.beginPath();
    ctx.moveTo(rPos.x, rPos.y);
    ctx.lineTo(
      rPos.x + Math.cos(telemetry.heading) * 16 * dpr,
      rPos.y - Math.sin(telemetry.heading) * 16 * dpr
    );
    ctx.stroke();

  }, [telemetry, trajGT, trajConv, trajAdapt, faults]);

  return (
    <div className="bg-[var(--color-paper-1)] rounded-lg border border-[var(--color-rule)] p-4 shadow-xl">
      {/* Top Title & Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--color-rule-subtle)] text-xs font-mono">
        <div className="flex items-center gap-2">
          <Crosshair className="w-4 h-4 text-cyan-400" />
          <span className="font-display font-semibold text-white tracking-wide uppercase">
            Interactive Arena Viewport
          </span>
          <span className="text-[10px] text-[var(--color-ink-muted)]">
            (10m &times; 10m World Frame)
          </span>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-[11px]">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-2.5 h-0.5 bg-emerald-400 inline-block border-b border-dashed border-emerald-400"></span>
            Ground Truth (Sim)
          </span>
          <span className="flex items-center gap-1.5 text-red-400">
            <span className="w-2.5 h-0.5 bg-red-400 inline-block"></span>
            Conventional EKF
          </span>
          <span className="flex items-center gap-1.5 text-cyan-300 font-semibold">
            <span className="w-2.5 h-0.5 bg-cyan-400 inline-block"></span>
            Adaptive ResilientNav
          </span>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div className="relative w-full aspect-[4/3] max-h-[440px] mt-3 rounded border border-[var(--color-rule)] overflow-hidden">
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Live Coordinate Stamp in Canvas Overlay */}
        <div className="absolute bottom-3 left-3 bg-[var(--color-paper-1)]/90 backdrop-blur px-3 py-1.5 rounded border border-[var(--color-rule)] text-[11px] font-mono text-[var(--color-ink-dim)] flex items-center gap-3">
          <span>x: <strong className="text-white">{telemetry.x.toFixed(2)}</strong>m</span>
          <span>y: <strong className="text-white">{telemetry.y.toFixed(2)}</strong>m</span>
          <span>&theta;: <strong className="text-white">{(telemetry.heading * 180 / Math.PI).toFixed(0)}&deg;</strong></span>
          <span className="text-cyan-400 font-semibold">REP-105: odom &rarr; base_footprint</span>
        </div>
      </div>
    </div>
  );
}
