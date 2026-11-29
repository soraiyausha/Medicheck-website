import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Edit3,
  Pill,
  Plus,
  ScanLine,
  Search,
  Trash2,
} from 'lucide-react';
import { DateFormatPreference, MedicineRecord, NavSection } from '../types/medicine';
import {
  formatDisplayDate,
  formatRelativeDays,
  getDaysUntilExpiry,
  getExpiryCategory,
  isExpiringSoonCategory,
} from '../utils/dateUtils';
import { ExpiryIndicator, VerificationIndicator } from '../components/StatusIndicators';
import { MedicineFormModal } from '../components/MedicineFormModal';

interface MyMedicinesPageProps {
  medicines: MedicineRecord[];
  dateFormat: DateFormatPreference;
  globalSearchQuery: string;
  onAddOrUpdate: (record: MedicineRecord) => void;
  onDelete: (id: string) => void;
  onNavigate: (section: NavSection) => void;
}

type FilterOption = 'all' | 'valid' | 'expiring_soon' | 'expired' | 'unverified';
type SortOption = 'exp_asc' | 'exp_desc' | 'name_asc' | 'added_desc';

export function MyMedicinesPage({
  medicines,
  dateFormat,
  globalSearchQuery,
  onAddOrUpdate,
  onDelete,
  onNavigate,
}: MyMedicinesPageProps) {
  const [localSearch, setLocalSearch] = useState(globalSearchQuery);
  const [filter, setFilter] = useState<FilterOption>('all');
  const [sortBy, setSortBy] = useState<SortOption>('exp_asc');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MedicineRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const effectiveQuery = (localSearch || globalSearchQuery).trim().toLowerCase();

  const filteredAndSorted = useMemo(() => {
    const list = medicines.filter((med) => {
      if (effectiveQuery) {
        const haystack = [
          med.medicineName,
          med.brandName,
          med.genericName,
          med.manufacturer,
          med.batchNumber,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(effectiveQuery)) return false;
      }

      const cat = getExpiryCategory(med.expDate);
      if (filter === 'valid') return cat === 'valid';
      if (filter === 'expiring_soon') return isExpiringSoonCategory(cat);
      if (filter === 'expired') return cat === 'expired';
      if (filter === 'unverified') return med.verificationStatus === 'unverified';
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'exp_asc') {
        const da = getDaysUntilExpiry(a.expDate) ?? 99999;
        const db = getDaysUntilExpiry(b.expDate) ?? 99999;
        return da - db;
      }
      if (sortBy === 'exp_desc') {
        const da = getDaysUntilExpiry(a.expDate) ?? -99999;
        const db = getDaysUntilExpiry(b.expDate) ?? -99999;
        return db - da;
      }
      if (sortBy === 'name_asc') {
        return a.medicineName.localeCompare(b.medicineName);
      }
      return new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime();
    });
  }, [medicines, effectiveQuery, filter, sortBy]);

  const filterTabs: { id: FilterOption; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'valid', label: 'Valid' },
    { id: 'expiring_soon', label: 'Expiring Soon' },
    { id: 'expired', label: 'Expired' },
    { id: 'unverified', label: 'Unverified' },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#123047]">
            My Medicine Inventory
          </h2>
          <p className="text-sm text-slate-600 mt-0.5 tabular-nums">
            Showing {filteredAndSorted.length} of {medicines.length} tracked medicines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setEditingRecord(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-[#123047] transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
            <span>Add Manually</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('scan')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <ScanLine className="w-4 h-4" aria-hidden="true" />
            <span>Scan Medicine</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-[#123047] shadow-xs'
                  : 'text-slate-600 hover:text-[#123047]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Filter by name, generic, manufacturer..."
              className="w-full h-9 pl-9 pr-3 text-xs border border-slate-200 rounded-lg bg-[#F8FAFC] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
            />
          </div>

          <div className="relative inline-flex items-center">
            <ArrowUpDown
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort medicines"
              className="h-9 pl-8 pr-7 text-xs font-medium border border-slate-200 rounded-lg bg-white text-[#123047] focus:outline-none focus:border-[#0D9488]"
            >
              <option value="exp_asc">Expiry: Soonest First</option>
              <option value="exp_desc">Expiry: Latest First</option>
              <option value="name_asc">Name: A–Z</option>
              <option value="added_desc">Recently Added</option>
            </select>
          </div>
        </div>
      </div>

      {/* Medicine List Table / Responsive Cards */}
      {filteredAndSorted.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 p-12 text-center">
          <Pill className="w-9 h-9 text-slate-300 mx-auto mb-3" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#123047]">No matching medicines found</p>
          <p className="mt-1 text-xs text-slate-500">
            {medicines.length === 0
              ? 'Your medicine list is empty. Scan a package or add a medicine manually.'
              : 'Adjust your search term or status filter to view saved medicines.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/70">
                  <th className="py-3 px-5">Medicine</th>
                  <th className="py-3 px-4">Strength</th>
                  <th className="py-3 px-4">Expiry Date</th>
                  <th className="py-3 px-4">Manufacturer</th>
                  <th className="py-3 px-4">Verification</th>
                  <th className="py-3 px-4">Expiry Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredAndSorted.map((med) => {
                  const days = getDaysUntilExpiry(med.expDate);
                  return (
                    <tr key={med.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-[#123047]">{med.medicineName}</p>
                        <p className="text-xs text-slate-500">
                          {med.genericName !== 'Not detected' ? med.genericName : 'Generic not detected'}
                          {med.batchNumber !== 'Not detected' && (
                            <span className="font-mono"> · Batch {med.batchNumber}</span>
                          )}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
                        {med.strength}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="text-xs font-mono font-medium text-[#123047] tabular-nums">
                          {formatDisplayDate(med.expDate, dateFormat)}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {formatRelativeDays(days)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 max-w-[180px] truncate">
                        {med.manufacturer}
                      </td>
                      <td className="py-3.5 px-4">
                        <VerificationIndicator status={med.verificationStatus} />
                      </td>
                      <td className="py-3.5 px-4">
                        <ExpiryIndicator expDate={med.expDate} compact />
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {confirmDeleteId === med.id ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(med.id);
                                setConfirmDeleteId(null);
                              }}
                              className="text-xs font-semibold text-rose-700 hover:underline"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-xs text-slate-500 hover:text-[#123047]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRecord(med);
                                setModalOpen(true);
                              }}
                              aria-label={`Edit ${med.medicineName}`}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#0D9488] hover:bg-slate-100 transition-colors"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(med.id)}
                              aria-label={`Delete ${med.medicineName}`}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden divide-y divide-slate-100">
            {filteredAndSorted.map((med) => (
              <div key={med.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#123047]">{med.medicineName}</p>
                    <p className="text-xs text-slate-500">
                      {med.genericName} · {med.strength}
                    </p>
                  </div>
                  <ExpiryIndicator expDate={med.expDate} compact />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span>{med.manufacturer}</span>
                  <span className="font-mono tabular-nums">
                    Exp: {formatDisplayDate(med.expDate, dateFormat)}
                  </span>
                </div>

                <div className="pt-1 flex items-center justify-between">
                  <VerificationIndicator status={med.verificationStatus} />
                  {confirmDeleteId === med.id ? (
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(med.id);
                          setConfirmDeleteId(null);
                        }}
                        className="text-xs font-semibold text-rose-700"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-xs text-slate-500"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRecord(med);
                          setModalOpen(true);
                        }}
                        className="px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 rounded-md"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(med.id)}
                        className="px-2.5 py-1 text-xs font-medium text-rose-700 border border-rose-200 rounded-md"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {modalOpen && (
        <MedicineFormModal
          initialRecord={editingRecord}
          onClose={() => {
            setModalOpen(false);
            setEditingRecord(null);
          }}
          onSave={(saved) => {
            onAddOrUpdate(saved);
            setModalOpen(false);
            setEditingRecord(null);
          }}
        />
      )}
    </div>
  );
}
