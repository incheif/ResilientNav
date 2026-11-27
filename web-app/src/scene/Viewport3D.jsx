import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Layers, Compass, Eye, Crosshair } from 'lucide-react';
import { SceneManager } from './SceneManager';
import { DATA_SOURCE_MODES, PRESENTATION_MODES } from '../types/telemetry';

export default function Viewport3D({
  store,
  snapshot,
  presentationMode,
  heightClass = 'h-[480px]',
}) {
  const containerRef = useRef(null);
  const wrapperRef = useRef(null);
  const managerRef = useRef(null);

  const [cameraMode, setCameraMode] = useState('orbit');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showLayerMenu, setShowLayerMenu] = useState(false);
  const [layers, setLayers] = useState({
    arena: true,
    robot: true,
    lidar: true,
    trajectories: true,
    occupancyGrid: true,
    tfFrames: presentationMode === PRESENTATION_MODES.ENGINEER,
    groundTruth: true,
  });

  // Mount Three.js SceneManager once
  useEffect(() => {
    if (!containerRef.current || !store) return;
    const manager = new SceneManager(containerRef.current, store);
    managerRef.current = manager;
    manager.setLayerVisibility(layers);

    return () => {
      manager.dispose();
      managerRef.current = null;
    };
  }, [store]);

  // Sync layer visibility to SceneManager
  useEffect(() => {
    managerRef.current?.setLayerVisibility(layers);
  }, [layers]);

  // Auto-toggle TF frames when switching to Engineer mode
  useEffect(() => {
    setLayers((prev) => ({
      ...prev,
      tfFrames: presentationMode === PRESENTATION_MODES.ENGINEER,
    }));
  }, [presentationMode]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleCameraPreset = (mode) => {
    setCameraMode(mode);
    managerRef.current?.setCameraMode(mode);
  };

  const toggleFullscreen = () => {
    if (!wrapperRef.current) return;
    if (!document.fullscreenElement) {
      wrapperRef.current.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  const toggleLayer = (key) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const trajGT = snapshot.trajectories?.groundTruth || [];
  const trajConv = snapshot.trajectories?.conventional || [];
  const trajAdapt = snapshot.trajectories?.adaptive || [];
  const lastGT = trajGT[trajGT.length - 1];
  const lastConv = trajConv[trajConv.length - 1];
  const lastAdapt = trajAdapt[trajAdapt.length - 1];

  const convErr = lastGT && lastConv ? Math.hypot(lastConv.x - lastGT.x, lastConv.y - lastGT.y) : 0;
  const adaptErr = lastGT && lastAdapt ? Math.hypot(lastAdapt.x - lastGT.x, lastAdapt.y - lastGT.y) : 0;

  return (
    <div
      ref={wrapperRef}
      className={`relative w-full ${isFullscreen ? 'h-screen' : heightClass} bg-[#0a0c10] rounded-lg border border-[var(--color-rule)] overflow-hidden select-none`}
    >
      {/* Three.js WebGL Mount */}
      <div ref={containerRef} className="w-full h-full" />

      {/* Top-Left: Scene Identity & Trajectory Legend */}
      <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-2 pointer-events-none">
        <div className="px-2.5 py-1 rounded bg-[#14171f]/90 border border-[var(--color-rule)] text-[11px] flex items-center gap-2">
          <span className="font-semibold text-slate-200">3D Digital Twin</span>
          <span className="text-slate-500">·</span>
          <span className="font-mono text-slate-400">
            {snapshot.dataSource === DATA_SOURCE_MODES.DEMO ? 'DEMO' : 'ROS 2'}
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-3 px-2.5 py-1 rounded bg-[#14171f]/90 border border-[var(--color-rule)] text-[11px] font-mono">
          {layers.groundTruth && (
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-2 h-0.5 bg-emerald-400" />
              GT (Eval)
            </span>
          )}
          <span className="flex items-center gap-1.5 text-red-400">
            <span className="w-2 h-0.5 bg-red-400" />
            Conv {convErr.toFixed(3)}m
          </span>
          <span className="flex items-center gap-1.5 text-cyan-400">
            <span className="w-2 h-0.5 bg-cyan-400" />
            Adapt {adaptErr.toFixed(3)}m
          </span>
        </div>
      </div>

      {/* Top-Right: Camera Presets, Layers & Fullscreen */}
      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
        <div className="flex items-center bg-[#14171f]/90 border border-[var(--color-rule)] rounded p-0.5 text-[11px]">
          {[
            { id: 'orbit', label: '3D', icon: Compass },
            { id: 'top', label: 'Top', icon: Eye },
            { id: 'follow', label: 'Follow', icon: Crosshair },
          ].map((preset) => {
            const Icon = preset.icon;
            return (
              <button
                key={preset.id}
                onClick={() => handleCameraPreset(preset.id)}
                className={`px-2 py-1 rounded-sm flex items-center gap-1 transition-colors ${
                  cameraMode === preset.id
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative">
          <button
            onClick={() => setShowLayerMenu((v) => !v)}
            className="px-2 py-1.5 rounded bg-[#14171f]/90 border border-[var(--color-rule)] text-[11px] text-slate-300 hover:text-white flex items-center gap-1"
            title="Toggle 3D scene layers"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Layers</span>
          </button>

          {showLayerMenu && (
            <div className="absolute right-0 mt-1 w-48 rounded bg-[#14171f] border border-[var(--color-rule)] p-2 shadow-xl space-y-1 z-20 text-xs">
              {[
                { key: 'arena', label: 'Arena Walls & Obstacles' },
                { key: 'robot', label: 'URDF Robot Model' },
                { key: 'lidar', label: '2D LiDAR Scan' },
                { key: 'trajectories', label: 'Trajectories & Paths' },
                { key: 'groundTruth', label: 'Ground Truth (Eval)' },
                { key: 'occupancyGrid', label: 'Occupancy Grid (/map)' },
                { key: 'tfFrames', label: 'TF Coordinate Frames' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between px-1.5 py-1 rounded hover:bg-[var(--color-paper-2)] cursor-pointer text-[11px] text-slate-300"
                >
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={layers[item.key]}
                    onChange={() => toggleLayer(item.key)}
                    className="accent-cyan-400"
                  />
                </label>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={toggleFullscreen}
          className="p-1.5 rounded bg-[#14171f]/90 border border-[var(--color-rule)] text-slate-300 hover:text-white"
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Bottom-Left: Live Pose Readout */}
      <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded bg-[#14171f]/90 border border-[var(--color-rule)] font-mono text-[11px] text-slate-300 pointer-events-none">
        x={snapshot.telemetry.x.toFixed(2)}m · y={snapshot.telemetry.y.toFixed(2)}m · yaw=
        {((snapshot.telemetry.heading * 180) / Math.PI).toFixed(1)}°
      </div>
    </div>
  );
}
