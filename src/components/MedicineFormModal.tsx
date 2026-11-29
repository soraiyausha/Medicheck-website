import { useState } from 'react';
import { X } from 'lucide-react';
import { MedicineRecord } from '../types/medicine';
import { verifyMedicineAgainstReference } from '../utils/verification';

interface MedicineFormModalProps {
  initialRecord?: MedicineRecord | null;
  onClose: () => void;
  onSave: (record: MedicineRecord) => void;
}

export function MedicineFormModal({
  initialRecord,
  onClose,
  onSave,
}: MedicineFormModalProps) {
  const isEditing = Boolean(initialRecord);
  const [medicineName, setMedicineName] = useState(initialRecord?.medicineName || '');
  const [brandName, setBrandName] = useState(initialRecord?.brandName || '');
  const [genericName, setGenericName] = useState(initialRecord?.genericName || '');
  const [strength, setStrength] = useState(initialRecord?.strength || '');
  const [manufacturer, setManufacturer] = useState(initialRecord?.manufacturer || '');
  const [batchNumber, setBatchNumber] = useState(initialRecord?.batchNumber || '');
  const [mfgDate, setMfgDate] = useState(
    initialRecord?.mfgDate && initialRecord.mfgDate !== 'Not detected' ? initialRecord.mfgDate : ''
  );
  const [expDate, setExpDate] = useState(
    initialRecord?.expDate && initialRecord.expDate !== 'Not detected' ? initialRecord.expDate : ''
  );
  const [notes, setNotes] = useState(initialRecord?.notes || '');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medicineName.trim()) {
      setError('Medicine name is required.');
      return;
    }

    const verification = verifyMedicineAgainstReference({
      medicineName: medicineName.trim(),
      brandName: brandName.trim() || medicineName.trim(),
      genericName: genericName.trim(),
      strength: strength.trim(),
      manufacturer: manufacturer.trim(),
    });

    const now = new Date().toISOString();
    const saved: MedicineRecord = {
      id: initialRecord?.id || `med-${Date.now()}`,
      medicineName: medicineName.trim(),
      brandName: brandName.trim() || 'Not detected',
      genericName: genericName.trim() || 'Not detected',
      strength: strength.trim() || 'Not detected',
      manufacturer: manufacturer.trim() || 'Not detected',
      batchNumber: batchNumber.trim() || 'Not detected',
      mfgDate: mfgDate.trim() || 'Not detected',
      expDate: expDate.trim() || 'Not detected',
      verificationStatus: verification.status,
      verificationSource: verification.referenceSource
        ? `${verification.referenceSource}${verification.referenceCode ? ` (${verification.referenceCode})` : ''}`
        : undefined,
      notes: notes.trim() || undefined,
      imageThumbnail: initialRecord?.imageThumbnail,
      addedAt: initialRecord?.addedAt || now,
      updatedAt: now,
    };

    onSave(saved);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#123047]/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="med-form-title"
    >
      <div className="w-full max-w-xl bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/80">
          <h2 id="med-form-title" className="font-display text-lg font-semibold text-[#123047]">
            {isEditing ? 'Edit Medicine Record' : 'Add Medicine Manually'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#123047] hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Medicine Name <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={medicineName}
                onChange={(e) => {
                  setMedicineName(e.target.value);
                  setError('');
                }}
                placeholder="e.g., Napa 500mg"
                className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Brand Name</label>
              <input
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="e.g., Napa"
                className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Generic Name</label>
              <input
                type="text"
                value={genericName}
                onChange={(e) => setGenericName(e.target.value)}
                placeholder="e.g., Paracetamol"
                className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Strength</label>
              <input
                type="text"
                value={strength}
                onChange={(e) => setStrength(e.target.value)}
                placeholder="e.g., 500mg"
                className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Manufacturer</label>
              <input
                type="text"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                placeholder="e.g., Beximco Pharmaceuticals Ltd."
                className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Batch Number</label>
              <input
                type="text"
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
                placeholder="e.g., B240819"
                className="w-full h-10 px-3 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Manufacturing Date (MFG)
              </label>
              <input
                type="date"
                value={/^\d{4}-\d{2}-\d{2}$/.test(mfgDate) ? mfgDate : ''}
                onChange={(e) => setMfgDate(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Expiry Date (EXP)
              </label>
              <input
                type="date"
                value={/^\d{4}-\d{2}-\d{2}$/.test(expDate) ? expDate : ''}
                onChange={(e) => setExpDate(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Storage Note</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., First-aid cabinet"
                className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-[#123047] hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors"
            >
              {isEditing ? 'Save Changes' : 'Add Medicine'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
