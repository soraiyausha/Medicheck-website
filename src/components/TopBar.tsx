import { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, Menu, ScanLine, Search, Settings } from 'lucide-react';
import { MedicineRecord, NavSection, UserSettings } from '../types/medicine';
import { formatDisplayDate, formatRelativeDays, getDaysUntilExpiry } from '../utils/dateUtils';
import { SafeImage } from './SafeImage';

interface TopBarProps {
  activeSection: NavSection;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  onOpenMobileMenu: () => void;
  onNavigate: (section: NavSection) => void;
  alertMedicines: MedicineRecord[];
  settings: UserSettings;
}

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Dashboard',
  scan: 'Scan Medicine',
  medicines: 'My Medicines',
  alerts: 'Expiry Alerts',
  info: 'Medicine Information',
  history: 'Scan History',
  settings: 'Settings',
};

export function TopBar({
  activeSection,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onOpenMobileMenu,
  onNavigate,
  alertMedicines,
  settings,
}: TopBarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit();
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-1 rounded-lg text-slate-600 hover:text-[#123047] hover:bg-slate-100 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <span className="lg:hidden font-display text-base font-bold text-[#123047] whitespace-nowrap">
            MediCheck
          </span>
          <span className="lg:hidden text-slate-300" aria-hidden="true">
            /
          </span>
          <h1 className="font-display text-base sm:text-lg font-semibold text-[#123047] truncate">
            {SECTION_TITLES[activeSection]}
          </h1>
        </div>
      </div>

      <form
        onSubmit={handleFormSubmit}
        className="hidden md:flex items-center flex-1 max-w-md relative"
      >
        <Search
          className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search medicines, generics, or manufacturers..."
          aria-label="Search medicines"
          className="w-full h-9 pl-9 pr-3 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg text-[#123047] placeholder:text-slate-400 focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15 transition-colors"
        />
      </form>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Notifications dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label={`Expiry notifications (${alertMedicines.length})`}
            className="relative flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#123047] hover:bg-slate-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
          >
            <Bell className="w-4.5 h-4.5" />
            {alertMedicines.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-rose-600 text-white text-[10px] font-mono font-semibold tabular-nums">
                {alertMedicines.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <span className="text-sm font-semibold text-[#123047]">Expiry Alerts</span>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {alertMedicines.length} active
                </span>
              </div>
              {alertMedicines.length === 0 ? (
                <div className="p-5 text-center text-xs text-slate-500">
                  No active expiry alerts right now.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {alertMedicines.slice(0, 5).map((med) => {
                    const days = getDaysUntilExpiry(med.expDate);
                    return (
                      <li key={med.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            onNavigate('alerts');
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-[#123047] truncate">
                              {med.medicineName}
                            </span>
                            <span
                              className={`text-xs font-mono tabular-nums shrink-0 ${
                                days !== null && days <= 7 ? 'text-rose-700 font-semibold' : 'text-amber-700'
                              }`}
                            >
                              {formatRelativeDays(days)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Expires {formatDisplayDate(med.expDate, settings.dateFormat)}
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <div className="p-2.5 bg-slate-50 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    onNavigate('alerts');
                  }}
                  className="w-full py-1.5 text-xs font-medium text-[#0D9488] hover:text-[#0F766E] transition-colors"
                >
                  Open Expiry Alert Center
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User profile menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
          >
            <div className="w-7 h-7 rounded-md overflow-hidden shrink-0 bg-slate-100">
              <SafeImage
                src="/src/assets/images/avatar_user_profile_1795199239360.jpg"
                alt={settings.profile.name}
                className="w-full h-full object-cover"
              />
            </div>
            <span className="hidden sm:inline text-xs font-medium text-[#123047] max-w-[130px] truncate">
              {settings.profile.name}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-slate-100">
                <p className="text-sm font-semibold text-[#123047] truncate">
                  {settings.profile.name}
                </p>
                <p className="text-xs text-slate-500 truncate">{settings.profile.role}</p>
              </div>
              <div className="p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onNavigate('scan');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#123047] rounded-lg transition-colors"
                >
                  <ScanLine className="w-4 h-4 text-[#0D9488]" />
                  <span>Scan New Medicine</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onNavigate('settings');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#123047] rounded-lg transition-colors"
                >
                  <Settings className="w-4 h-4 text-slate-500" />
                  <span>Account & Preferences</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
