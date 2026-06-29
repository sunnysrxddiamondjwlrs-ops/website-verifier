import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/cn';

const links = [
  { to: '/', label: 'Dashboard', icon: '▦', end: true },
  { to: '/validator', label: 'Website Validator', icon: '✓', end: false },
  { to: '/import', label: 'Excel Import', icon: '⇪', end: false },
  { to: '/history', label: 'History', icon: '⟲', end: false },
  { to: '/settings', label: 'Settings', icon: '⚙', end: false },
];

export function Sidebar() {
  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-6 dark:border-slate-800 dark:bg-slate-900 md:flex">
      <div className="mb-8 flex items-center gap-2 px-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 font-bold text-white">
          S
        </span>
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">SRX Suite</p>
          <p className="text-xs text-slate-400">Validation workspace</p>
        </div>
      </div>

      <nav className="flex flex-col gap-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
                isActive
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
              )
            }
          >
            <span className="w-4 text-center">{link.icon}</span>
            {link.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
