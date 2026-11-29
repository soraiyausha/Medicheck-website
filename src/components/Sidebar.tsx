import {
  BellRing,
  BookOpen,
  History,
  LayoutDashboard,
  Pill,
  ScanLine,
  Settings,
  X,
} from 'lucide-react';
import { NavSection } from '../types/medicine';

interface SidebarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  activeAlertsCount: number;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'scan', label: 'Scan Medicine', icon: ScanLine },
  { id: 'medicines', label: 'My Medicines', icon: Pill },
  { id: 'alerts', label: 'Expiry Alerts', icon: BellRing },
  { id: 'info', label: 'Medicine Information', icon: BookOpen },
  { id: 'history', label: 'Scan History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeSection,
  onNavigate,
  activeAlertsCount,
  isMobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (id: NavSection) => {
    onNavigate(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80 w-64">
      <div className="flex items-center justify-between h-16 px-5 border-b border-slate-200/80 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] rounded-md"
        >
          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#0D9488] text-white shrink-0">
            <svg
              viewBox="0 0 24 24"
              className="w-4.5 h-4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 7V5a1 1 0 0 1 1-1h2" />
              <path d="M17 4h2a1 1 0 0 1 1 1v2" />
              <path d="M20 17v2a1 1 0 0 1-1 1h-2" />
              <path d="M7 20H5a1 1 0 0 1-1-1v-2" />
              <path d="M12 8v8" />
              <path d="M8 12h8" />
            </svg>
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-[#123047] whitespace-nowrap">
            MediCheck
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-[#123047] hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] ${
                isActive
                  ? 'bg-[#ECFDF5] text-[#0F766E]'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-[#123047]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4.5 h-4.5 shrink-0 ${
                    isActive ? 'text-[#0D9488]' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'alerts' && activeAlertsCount > 0 && (
                <span className="text-xs font-mono font-semibold tabular-nums text-rose-700 ml-2 shrink-0">
                  {activeAlertsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200/80">
        <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3.5">
          <p className="text-xs font-semibold text-[#123047]">Clinical Verification Notice</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Package checks compare printed text against reference records and never replace a licensed pharmacist.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:flex lg:shrink-0">{navContent}</aside>

      {/* Mobile & tablet collapsible drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#123047]/30 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">{navContent}</div>
        </div>
      )}
    </>
  );
}
