import React from 'react';
import {
  Home,
  LayoutGrid,
  Box,
  Sliders,
  Activity,
  BarChart3,
  Terminal,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'studio', label: 'Simulation Studio', icon: Box },
  { id: 'faults', label: 'Fault Lab', icon: Sliders },
  { id: 'diagnostics', label: 'Sensor Diagnostics', icon: Activity },
  { id: 'benchmarks', label: 'Benchmarks', icon: BarChart3 },
  { id: 'logs', label: 'System & Logs', icon: Terminal },
];

export default function NavRail({ activeTab, onSelectTab, collapsed, onToggleCollapse }) {
  return (
    <aside
      className={`border-r border-[var(--color-rule)] bg-[var(--color-paper-1)] flex flex-col justify-between shrink-0 transition-all duration-150 ${
        collapsed ? 'w-12' : 'w-48'
      }`}
    >
      <nav className="p-1.5 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              title={collapsed ? item.label : undefined}
              className={`relative w-full flex items-center gap-2.5 px-2.5 py-2 rounded-sm text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-[var(--color-paper-2)] text-white'
                  : 'text-[var(--color-ink-dim)] hover:text-white hover:bg-[var(--color-paper-2)]/60'
              }`}
            >
              {isActive && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 bg-[var(--color-accent)] rounded-r" />
              )}
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[var(--color-accent)]' : ''}`} />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      <div className="p-1.5 border-t border-[var(--color-rule-subtle)]">
        <button
          onClick={onToggleCollapse}
          className="w-full flex items-center justify-center gap-2 px-2 py-1.5 rounded text-[11px] text-slate-400 hover:text-slate-200 hover:bg-[var(--color-paper-2)]"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
}
