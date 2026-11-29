import { useMemo, useState } from 'react';
import { BookOpen, Building2, FileText, Info, Search, ShieldCheck } from 'lucide-react';
import { TRUSTED_MEDICINE_REFERENCE } from '../data/referenceDatabase';
import { ReferenceMedicine } from '../types/medicine';

interface MedicineInfoPageProps {
  initialQuery?: string;
}

export function MedicineInfoPage({ initialQuery = '' }: MedicineInfoPageProps) {
  const [query, setQuery] = useState(initialQuery);
  const [selectedId, setSelectedId] = useState<string>(TRUSTED_MEDICINE_REFERENCE[0].id);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TRUSTED_MEDICINE_REFERENCE;
    return TRUSTED_MEDICINE_REFERENCE.filter((item) =>
      [item.medicineName, item.brandName, item.genericName, item.manufacturer, item.category]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [query]);

  const selected: ReferenceMedicine | null =
    filtered.find((item) => item.id === selectedId) || filtered[0] || null;

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#123047]">
              Trusted Medicine Reference Lookup
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Search verified medicine entries by brand name, generic compound, or manufacturer.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums whitespace-nowrap">
            {TRUSTED_MEDICINE_REFERENCE.length} reference entries
          </span>
        </div>

        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by medicine name (e.g., Napa, Seclo), generic (Paracetamol), or manufacturer..."
            className="w-full h-10 pl-10 pr-4 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
          />
        </div>
      </div>

      {/* Non-Prescriptive Disclaimer */}
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5 text-xs text-slate-600">
        <Info className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <span className="font-semibold text-[#123047]">Informational Reference Only:</span>{' '}
          MediCheck displays neutral formulary reference facts for label verification. It does not provide medical diagnoses, prescribe treatments, or recommend dosages. Consult a licensed physician or pharmacist for medical advice.
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 p-10 text-center space-y-2">
          <BookOpen className="w-9 h-9 text-slate-300 mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#123047]">
            No reference record found for &ldquo;{query}&rdquo;
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            This medicine is currently unverified or unavailable in the local reference catalog. Consult an official national drug formulary or a licensed pharmacist.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Reference Catalog List */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/80 divide-y divide-slate-100 max-h-[580px] overflow-y-auto">
            {filtered.map((item) => {
              const isSelected = selected?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left p-4 transition-colors ${
                    isSelected ? 'bg-[#ECFDF5]/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#123047]">
                      {item.medicineName}
                    </span>
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      {item.strength}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {item.genericName} · {item.manufacturer}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Selected Detail Sheet */}
          {selected && (
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/80 p-6 space-y-5">
              <div className="pb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-[#0D9488]">{selected.category}</p>
                  <h3 className="mt-1 font-display text-2xl font-bold text-[#123047]">
                    {selected.medicineName}
                  </h3>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Generic: <span className="font-medium text-[#123047]">{selected.genericName}</span>
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] whitespace-nowrap">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Verified Reference</span>
                </span>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Brand Name</dt>
                  <dd className="mt-0.5 font-medium text-[#123047]">{selected.brandName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Strength &amp; Form</dt>
                  <dd className="mt-0.5 font-medium text-[#123047] tabular-nums">
                    {selected.strength} · {selected.dosageForm}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-slate-500 flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Registered Manufacturer</span>
                  </dt>
                  <dd className="mt-0.5 font-medium text-[#123047]">{selected.manufacturer}</dd>
                </div>
              </dl>

              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div>
                  <h4 className="text-xs font-semibold text-[#123047] flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#0D9488]" aria-hidden="true" />
                    <span>General Description</span>
                  </h4>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    {selected.description}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-[#123047]">Storage Guidance</h4>
                  <p className="mt-1 text-xs text-slate-600">{selected.storageGuidance}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  <span className="font-medium text-[#123047]">Official Source:</span>{' '}
                  {selected.referenceSource}
                </span>
                <span className="font-mono">{selected.referenceCode}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
