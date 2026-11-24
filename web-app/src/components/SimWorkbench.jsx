import React, { useRef, useEffect, useState } from 'react';
import { Crosshair, Eye, Compass, Navigation, Info, AlertTriangle, ShieldCheck, MapPin, MousePointerClick } from 'lucide-react';

export default function SimWorkbench({
  telemetry,
  trajGT,
  trajConv,
  trajAdapt,
  faults,
  activeMode
}) {
  const canvasRef = useRef(null);
  const [userObstacles, setUserObstacles] = useState([
    { x: -1.2, y: -0.8, r: 0.35 }
  ]);
  const [showFeatureInfo, setShowFeatureInfo] = useState(false);

  // Compute live drift metrics
  const lastGT = trajGT.length > 0 ? trajGT[trajGT.length - 1] : { x: 0, y: 0 };
  const lastConv = trajConv.length > 0 ? trajConv[trajConv.length - 1] : { x: 0, y: 0 };
  const lastAdapt = trajAdapt.length > 0 ? trajAdapt[trajAdapt.length - 1] : { x: 0, y: 0 };

  const convError = Math.hypot(lastConv.x - lastGT.x, lastConv.y - lastGT.y);
  const adaptError = Math.hypot(lastAdapt.x - lastGT.x, lastAdapt.y - lastGT.y);

  // Handle canvas click to place/remove dynamic obstacle
  const handleCanvasClick = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const scale = rect.width / 11.0;
    const worldX = (clickX - rect.width / 2.0) / scale;
    const worldY = -(clickY - rect.height / 2.0) / scale;

    // Check if clicked near an existing obstacle to remove it
    const existingIndex = userObstacles.findIndex(ob => Math.hypot(ob.x - worldX, ob.y - worldY) < 0.6);
    if (existingIndex >= 0) {
      setUserObstacles(userObstacles.filter((_, idx) => idx !== existingIndex));
    } else {
      if (Math.abs(worldX) < 4.2 && Math.abs(worldY) < 4.2) {
        setUserObstacles([...userObstacles.slice(-4), { x: worldX, y: worldY, r: 0.4 }]);
      }
    }
  };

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
    ctx.fillStyle = '#060913';
    ctx.fillRect(0, 0, width, height);

    // Subtle 1m coordinate grid with coordinate markers
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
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

    // Origin crosshair (0,0)
    const orig = toScreen(0, 0);
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.25)';
    ctx.lineWidth = 1.5 * dpr;
    ctx.beginPath();
    ctx.moveTo(orig.x - 8 * dpr, orig.y);
    ctx.lineTo(orig.x + 8 * dpr, orig.y);
    ctx.moveTo(orig.x, orig.y - 8 * dpr);
    ctx.lineTo(orig.x, orig.y + 8 * dpr);
    ctx.stroke();

    // Draw 10m x 10m arena boundary walls
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3.5 * dpr;
    const w1 = toScreen(-4.8, -4.8);
    const w2 = toScreen(4.8, 4.8);
    ctx.strokeRect(w1.x, w2.y, w2.x - w1.x, w1.y - w2.y);

    // Internal partition walls (simulating indoor rooms)
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.5 * dpr;
    ctx.beginPath();
    const d1 = toScreen(-2.0, 1.8);
    const d2 = toScreen(2.5, 1.8);
    ctx.moveTo(d1.x, d1.y);
    ctx.lineTo(d2.x, d2.y);
    ctx.stroke();

    // Static obstacles
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2 * dpr;
    
    // Pillar 1
    const ob1 = toScreen(2.2, -1.8);
    const ob1_size = 0.8 * scale;
    ctx.fillRect(ob1.x, ob1.y, ob1_size, ob1_size);
    ctx.strokeRect(ob1.x, ob1.y, ob1_size, ob1_size);

    // Pillar 2
    const ob2 = toScreen(-2.5, -2.5);
    ctx.beginPath();
    ctx.arc(ob2.x, ob2.y, 0.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // User-placed custom obstacles
    userObstacles.forEach(ob => {
      const p = toScreen(ob.x, ob.y);
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath();
      ctx.arc(p.x, p.y, ob.r * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pin indicator
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3 * dpr, 0, Math.PI * 2);
      ctx.fill();
    });

    // Helper: draw trajectory trail
    const drawTrail = (trail, strokeColor, dash = []) => {
      if (trail.length < 2) return;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.5 * dpr;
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
    drawTrail(trajGT, '#10b981', [6, 4]);          // Green: Ground Truth
    drawTrail(trajConv, '#f87171');                // Red: Conventional EKF
    drawTrail(trajAdapt, '#06b6d4');               // Cyan: Adaptive ResilientNav

    // Robot Screen Position
    const rPos = toScreen(telemetry.x, telemetry.y);

    // 2D LiDAR Ray Simulation with dropout and noise
    if (faults.lidar_dropout < 0.98) {
      const beams = 56;
      const stepAngle = (Math.PI * 2) / beams;
      ctx.lineWidth = 1 * dpr;

      for (let i = 0; i < beams; i++) {
        // Dropout simulation: skip rays randomly
        if (Math.random() < faults.lidar_dropout) continue;

        const rayAngle = telemetry.heading + i * stepAngle;
        let rayLen = 2.5 + Math.sin(rayAngle * 2.5) * 0.7;
        
        // Raycast against user obstacles
        userObstacles.forEach(ob => {
          const dx = ob.x - telemetry.x;
          const dy = ob.y - telemetry.y;
          const dist = Math.hypot(dx, dy);
          const angleToOb = Math.atan2(dy, dx);
          const angleDiff = Math.abs(Math.atan2(Math.sin(rayAngle - angleToOb), Math.cos(rayAngle - angleToOb)));
          if (angleDiff < 0.25 && dist < rayLen) {
            rayLen = Math.max(0.4, dist - ob.r);
          }
        });

        // Add noise perturbation
        if (faults.lidar_noise > 0) {
          rayLen += (Math.random() - 0.5) * faults.lidar_noise * 1.6;
        }

        const bEnd = toScreen(
          telemetry.x + Math.cos(rayAngle) * rayLen,
          telemetry.y + Math.sin(rayAngle) * rayLen
        );

        ctx.strokeStyle = faults.lidar_noise > 0.2 ? 'rgba(245, 158, 11, 0.25)' : 'rgba(6, 182, 212, 0.22)';
        ctx.beginPath();
        ctx.moveTo(rPos.x, rPos.y);
        ctx.lineTo(bEnd.x, bEnd.y);
        ctx.stroke();
      }
    }

    // Robot Footprint Body (Differential-Drive Chassis)
    ctx.fillStyle = '#0284c7';
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2.5 * dpr;
    ctx.beginPath();
    ctx.arc(rPos.x, rPos.y, 10 * dpr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Wheels
    const leftWheelAngle = telemetry.heading + Math.PI / 2;
    const rightWheelAngle = telemetry.heading - Math.PI / 2;
    const wheelOffset = 9 * dpr;

    const drawWheel = (angle) => {
      const wx = rPos.x + Math.cos(angle) * wheelOffset;
      const wy = rPos.y - Math.sin(angle) * wheelOffset;
      ctx.fillStyle = faults.wheel_slip > 0.3 ? '#f59e0b' : '#334155';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath();
      ctx.arc(wx, wy, 3.5 * dpr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };
    drawWheel(leftWheelAngle);
    drawWheel(rightWheelAngle);

    // Heading Vector Indicator
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3 * dpr;
    ctx.beginPath();
    ctx.moveTo(rPos.x, rPos.y);
    ctx.lineTo(
      rPos.x + Math.cos(telemetry.heading) * 18 * dpr,
      rPos.y - Math.sin(telemetry.heading) * 18 * dpr
    );
    ctx.stroke();

  }, [telemetry, trajGT, trajConv, trajAdapt, faults, userObstacles]);

  return (
    <div className="bg-[var(--color-paper-1)] rounded-xl border border-[var(--color-rule)] p-5 shadow-2xl space-y-4 font-mono">
      
      {/* Top Header & Visual Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--color-rule-subtle)]">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-md bg-cyan-950/60 border border-cyan-800/60 text-cyan-400">
            <Crosshair className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-base text-white tracking-wide">
                Interactive Simulation Arena
              </span>
              <span className="text-xs text-slate-400 font-mono">
                (10m &times; 10m REP-105 Coordinate Plane)
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Real-time 2D differential-drive kinematics with LiDAR raycasting & live sensor fault response
            </p>
          </div>
        </div>

        {/* Feature Info Toggle */}
        <button
          onClick={() => setShowFeatureInfo(!showFeatureInfo)}
          className="text-xs px-2.5 py-1.5 rounded border border-[var(--color-rule)] text-slate-300 hover:text-white hover:border-gray-500 bg-[var(--color-paper-2)] flex items-center gap-1.5 transition-colors"
        >
          <Info className="w-3.5 h-3.5 text-cyan-400" />
          <span>{showFeatureInfo ? 'Hide Details' : 'Feature Guide'}</span>
        </button>
      </div>

      {/* Feature Guide Banner (Collapsible) */}
      {showFeatureInfo && (
        <div className="p-4 rounded-lg bg-[var(--color-paper-2)] border border-cyan-900/50 text-xs text-slate-300 space-y-2 leading-relaxed">
          <div className="font-bold text-cyan-400 text-sm flex items-center gap-1.5 font-display">
            <ShieldCheck className="w-4 h-4" />
            How to read this Arena Viewport:
          </div>
          <p>
            • <strong className="text-emerald-400">Green Dashed Trajectory (Ground Truth):</strong> The true simulated robot position in Gazebo without measurement error.
          </p>
          <p>
            • <strong className="text-red-400">Red Trajectory (Conventional EKF):</strong> Standard ROS 2 Kalman filter behavior. When faults (like wheel slip or sensor noise) occur, it blindly trusts corrupted measurements and drifts away from the true position.
          </p>
          <p>
            • <strong className="text-cyan-400">Cyan Trajectory (Adaptive ResilientNav):</strong> Our adaptive algorithm. It detects degraded sensor streams, inflates covariance, and preserves localization stability.
          </p>
          <p className="text-amber-300 flex items-center gap-1 pt-1">
            <MousePointerClick className="w-3.5 h-3.5" />
            Interactive Tip: Click anywhere inside the arena to drop custom obstacles and see the LiDAR beams react! Click an obstacle again to remove it.
          </p>
        </div>
      )}

      {/* Real-time Trajectory Legend & Live Drift Comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div className="p-2.5 rounded-lg bg-[var(--color-paper-2)] border border-emerald-900/50 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
              <span className="w-3 h-1 bg-emerald-400 inline-block border-b border-dashed border-emerald-400"></span>
              Ground Truth (True Path)
            </span>
            <span className="text-[11px] text-emerald-400/90 font-mono">0.00m Error</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1">
            Actual physics coordinates in world frame
          </span>
        </div>

        <div className="p-2.5 rounded-lg bg-[var(--color-paper-2)] border border-red-900/50 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-red-400 font-bold">
              <span className="w-3 h-1 bg-red-400 inline-block"></span>
              Conventional EKF (Baseline)
            </span>
            <span className="text-xs font-bold text-red-400 font-mono">
              Drift: {convError.toFixed(2)}m
            </span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1">
            Standard filter: trusts noisy/slipping sensors
          </span>
        </div>

        <div className="p-2.5 rounded-lg bg-[var(--color-paper-2)] border border-cyan-900/60 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-cyan-300 font-bold">
              <span className="w-3 h-1 bg-cyan-400 inline-block"></span>
              Adaptive ResilientNav (Ours)
            </span>
            <span className="text-xs font-bold text-cyan-300 font-mono">
              Drift: {adaptError.toFixed(2)}m
            </span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1">
            Online adaptive covariance downweights bad data
          </span>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div
        onClick={handleCanvasClick}
        className="relative w-full aspect-[4/3] max-h-[460px] rounded-lg border border-[var(--color-rule)] overflow-hidden cursor-crosshair group shadow-inner"
      >
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Live Coordinate & Telemetry Stamp */}
        <div className="absolute bottom-3 left-3 bg-[var(--color-paper-1)]/95 backdrop-blur-md px-3.5 py-2 rounded-lg border border-[var(--color-rule)] text-xs font-mono text-slate-300 flex flex-wrap items-center gap-4 shadow-lg">
          <span>X: <strong className="text-white text-sm">{telemetry.x.toFixed(2)}</strong> m</span>
          <span>Y: <strong className="text-white text-sm">{telemetry.y.toFixed(2)}</strong> m</span>
          <span>Heading: <strong className="text-white text-sm">{(telemetry.heading * 180 / Math.PI).toFixed(0)}&deg;</strong></span>
          <span className="text-cyan-400 font-semibold border-l border-[var(--color-rule)] pl-3 hidden md:inline">
            Frame: odom &rarr; base_footprint
          </span>
        </div>

        {/* Interactive Click Prompt Overlay */}
        <div className="absolute top-3 right-3 bg-[var(--color-paper-1)]/90 backdrop-blur-sm px-2.5 py-1 rounded text-[11px] text-slate-400 border border-[var(--color-rule)] flex items-center gap-1.5 pointer-events-none opacity-80 group-hover:opacity-100 transition-opacity">
          <MousePointerClick className="w-3.5 h-3.5 text-cyan-400" />
          <span>Click to place obstacles</span>
        </div>
      </div>

    </div>
  );
}
