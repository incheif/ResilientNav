import React, { useState, useEffect } from 'react';
import { Table, CheckCircle, Info, HelpCircle } from 'lucide-react';

function parseBenchmarkCsv(csvText) {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  const byScenario = new Map();
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',');
    if (cols.length < 9) continue;
    const [scenario, name, mode, rmse, maxError, yawRmse, pathLength, successRate, completionTime] = cols;
    const shortId = scenario.split('_')[0];
    if (!byScenario.has(shortId)) {
      byScenario.set(shortId, {
        id: shortId,
        scenarioKey: scenario,
        name: `${shortId}: ${name}`,
        conv: 0,
        adapt: 0,
        excl: 0,
        yawConv: 0,
        yawAdapt: 0,
        pathAdapt: 0,
        successRate: 100,
        completionTime: 0,
      });
    }
    const entry = byScenario.get(shortId);
    const valRmse = parseFloat(rmse);
    const valYaw = parseFloat(yawRmse);
    if (mode === 'conventional') {
      entry.conv = valRmse;
      entry.yawConv = valYaw;
    } else if (mode === 'adaptive') {
      entry.adapt = valRmse;
      entry.yawAdapt = valYaw;
      entry.pathAdapt = parseFloat(pathLength);
      entry.successRate = parseFloat(successRate);
      entry.completionTime = parseFloat(completionTime);
      entry.maxError = parseFloat(maxError);
    } else if (mode === 'exclusion') {
      entry.excl = valRmse;
    }
  }

  return Array.from(byScenario.values()).map((row) => {
    const winPct = row.conv > 0 ? ((row.conv - row.adapt) / row.conv) * 100 : 0;
    return {
      ...row,
      imp: `${winPct >= 0 ? '+' : ''}${winPct.toFixed(1)}%`,
    };
  });
}

export default function BenchmarkTable({ selectedScenario, onSelectScenario }) {
  const [showMetricGuide, setShowMetricGuide] = useState(false);
  const [rows, setRows] = useState([]);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let active = true;
    fetch('/data/experiment_results.csv')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((text) => {
        if (!active) return;
        setRows(parseBenchmarkCsv(text));
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="bg-[var(--color-paper-1)] rounded-lg border border-[var(--color-rule)] p-4 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--color-rule-subtle)]">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded bg-[var(--color-paper-2)] border border-[var(--color-rule)] text-cyan-400">
            <Table className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-bold text-sm text-white">
                Empirical Benchmark Matrix (30 Gazebo Trials)
              </h3>
              <span className="text-[11px] px-2 py-0.5 rounded font-mono bg-emerald-950/60 text-emerald-300 border border-emerald-800/60 flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                CSV Loaded
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Conventional EKF vs. Adaptive ResilientNav vs. Hard Exclusion
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowMetricGuide(!showMetricGuide)}
          className="btn-workbench text-xs py-1 px-2.5"
        >
          <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
          <span>{showMetricGuide ? 'Hide Guide' : 'Explain Metrics'}</span>
        </button>
      </div>

      {showMetricGuide && (
        <div className="p-3 rounded bg-[var(--color-paper-2)] border border-[var(--color-rule)] text-xs text-slate-300 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <strong className="text-white block mb-1">ATE RMSE (m)</strong>
            <span className="text-slate-400">Euclidean root-mean-square trajectory error vs ground truth. Lower is better.</span>
          </div>
          <div>
            <strong className="text-white block mb-1">Yaw RMSE (rad)</strong>
            <span className="text-slate-400">Heading error over the trial; highlights IMU bias/drift rejection.</span>
          </div>
          <div>
            <strong className="text-emerald-400 block mb-1">Accuracy Win (%)</strong>
            <span className="text-slate-400 font-mono">((Conv - Adapt) / Conv) * 100</span>
          </div>
        </div>
      )}

      {loadError ? (
        <div className="p-3 rounded bg-red-950/30 border border-red-800/60 text-xs text-red-300 font-mono">
          Failed to load /data/experiment_results.csv: {loadError}
        </div>
      ) : (
        <div className="overflow-x-auto rounded border border-[var(--color-rule)]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--color-rule)] text-slate-400 uppercase tracking-wider bg-[var(--color-paper-2)] text-[11px]">
                <th className="py-2.5 px-3 font-semibold">ID</th>
                <th className="py-2.5 px-3 font-semibold">Scenario</th>
                <th className="py-2.5 px-3 text-right font-semibold text-red-400">Conv. RMSE</th>
                <th className="py-2.5 px-3 text-right font-semibold text-cyan-300">Adapt. RMSE</th>
                <th className="py-2.5 px-3 text-right font-semibold">Excl. RMSE</th>
                <th className="py-2.5 px-3 text-right font-semibold">Yaw RMSE (C/A)</th>
                <th className="py-2.5 px-3 text-right font-semibold text-emerald-400">Win</th>
                <th className="py-2.5 px-3 text-right font-semibold">Time (s)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-rule-subtle)]">
              {rows.map((row) => {
                const isSelected = selectedScenario === row.id;
                return (
                  <tr
                    key={row.id}
                    onClick={() => row.id !== 'E6' && onSelectScenario(row.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-cyan-950/50 text-white'
                        : 'hover:bg-[var(--color-paper-2)]/60 text-slate-300'
                    }`}
                  >
                    <td className="py-2 px-3 font-mono font-bold text-cyan-400">{row.id}</td>
                    <td className="py-2 px-3 font-medium text-slate-100">{row.name.split(': ')[1]}</td>
                    <td className="py-2 px-3 text-right font-mono text-red-400">{row.conv.toFixed(4)}</td>
                    <td className="py-2 px-3 text-right font-mono font-bold text-cyan-300">{row.adapt.toFixed(4)}</td>
                    <td className="py-2 px-3 text-right font-mono text-slate-400">{row.excl.toFixed(4)}</td>
                    <td className="py-2 px-3 text-right font-mono text-slate-400">
                      {row.yawConv.toFixed(3)} / {row.yawAdapt.toFixed(3)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-bold text-emerald-400">{row.imp}</td>
                    <td className="py-2 px-3 text-right font-mono text-slate-400">{row.completionTime.toFixed(1)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="text-[11px] text-slate-400 flex flex-wrap justify-between items-center gap-2">
        <span>Click any row to load its fault scenario in the 3D Digital Twin.</span>
        <span className="font-mono">Source: results/processed/experiment_results.csv</span>
      </div>
    </div>
  );
}
