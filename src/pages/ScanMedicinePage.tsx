import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  FileCheck2,
  HelpCircle,
  Info,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { SAMPLE_PACKAGE_PRESETS } from '../data/sampleData';
import {
  ExtractedOcrFields,
  MedicineRecord,
  NavSection,
  ScanHistoryItem,
} from '../types/medicine';
import { verifyMedicineAgainstReference } from '../utils/verification';
import { SafeImage } from '../components/SafeImage';

interface ScanMedicinePageProps {
  onSaveMedicine: (record: MedicineRecord, scanItem: ScanHistoryItem) => void;
  onLogScan: (scanItem: ScanHistoryItem) => void;
  onNavigate: (section: NavSection) => void;
  saveThumbnails: boolean;
}

const EMPTY_EXTRACTED: ExtractedOcrFields = {
  isClear: true,
  clarityReason: null,
  medicineName: '',
  brandName: '',
  genericName: '',
  strength: '',
  manufacturer: '',
  batchNumber: '',
  mfgDate: '',
  expDate: '',
  confidenceNote: '',
};

function fieldOrNotDetected(value?: string | null): string {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : 'Not detected';
}

async function urlToBase64(url: string): Promise<{ base64: string; mimeType: string; dataUrl: string }> {
  const response = await fetch(url);
  const blob = await response.blob();
  const mimeType = blob.type || 'image/jpeg';
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      const base64 = dataUrl.split(',')[1] || '';
      resolve({ base64, mimeType, dataUrl });
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function compressDataUrlForThumbnail(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 480;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export function ScanMedicinePage({
  onSaveMedicine,
  onLogScan,
  onNavigate,
  saveThumbnails,
}: ScanMedicinePageProps) {
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [imageBase64, setImageBase64] = useState<string>('');
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string>('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string>('');
  const [analysisMode, setAnalysisMode] = useState<'live-ai' | 'demo-mode' | null>(null);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [extracted, setExtracted] = useState<ExtractedOcrFields>(EMPTY_EXTRACTED);
  const [currentScanId, setCurrentScanId] = useState<string | null>(null);
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => setAiConfigured(Boolean(data.aiConfigured)))
      .catch(() => setAiConfigured(false));
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const verification = useMemo(() => {
    return verifyMedicineAgainstReference({
      medicineName: extracted.medicineName,
      brandName: extracted.brandName,
      genericName: extracted.genericName,
      strength: extracted.strength,
      manufacturer: extracted.manufacturer,
    });
  }, [
    extracted.medicineName,
    extracted.brandName,
    extracted.genericName,
    extracted.strength,
    extracted.manufacturer,
  ]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera capture is not supported in this browser. Please upload an image instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      setCameraError(
        'Camera access was denied or unavailable. Grant camera permission or upload a medicine package photo.'
      );
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 960;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const base64 = dataUrl.split(',')[1] || '';

    stopCamera();
    setPreviewUrl(dataUrl);
    setImageBase64(base64);
    setImageMimeType('image/jpeg');
    setSelectedPresetId(null);
    setHasAnalyzed(false);
    setAnalysisMode(null);
    setAnalysisError('');
    setSavedRecordId(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      setAnalysisError('Please upload a PNG, JPEG, or WebP medicine package image.');
      return;
    }

    stopCamera();
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      const base64 = dataUrl.split(',')[1] || '';
      setPreviewUrl(dataUrl);
      setImageBase64(base64);
      setImageMimeType(file.type === 'image/jpg' ? 'image/jpeg' : file.type);
      setSelectedPresetId(null);
      setHasAnalyzed(false);
      setAnalysisMode(null);
      setAnalysisError('');
      setSavedRecordId(null);
    };
    reader.readAsDataURL(file);
  };

  const handleSelectSamplePreset = async (presetId: string) => {
    const preset = SAMPLE_PACKAGE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    stopCamera();
    setAnalysisError('');
    setHasAnalyzed(false);
    setAnalysisMode(null);
    setSavedRecordId(null);
    setSelectedPresetId(presetId);
    setPreviewUrl(preset.imageUrl);

    try {
      const { base64, mimeType } = await urlToBase64(preset.imageUrl);
      setImageBase64(base64);
      setImageMimeType(mimeType);
    } catch {
      setImageBase64('');
    }
  };

  const handleRemoveImage = () => {
    setPreviewUrl('');
    setImageBase64('');
    setSelectedPresetId(null);
    setHasAnalyzed(false);
    setAnalysisMode(null);
    setAnalysisError('');
    setExtracted(EMPTY_EXTRACTED);
    setSavedRecordId(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const runDemoFallback = async (reasonMessage?: string) => {
    const preset = SAMPLE_PACKAGE_PRESETS.find((p) => p.id === selectedPresetId);
    if (preset) {
      const demoFields: ExtractedOcrFields = { ...preset.demoExtracted };
      setExtracted(demoFields);
      setAnalysisMode('demo-mode');
      setHasAnalyzed(true);
      setAnalysisError(reasonMessage || '');

      const thumb = saveThumbnails ? preset.imageUrl : undefined;
      const scanVerification = verifyMedicineAgainstReference(demoFields);
      const scanId = `scan-${Date.now()}`;
      setCurrentScanId(scanId);
      onLogScan({
        id: scanId,
        scannedAt: new Date().toISOString(),
        analysisMode: 'demo-mode',
        imageThumbnail: thumb,
        extracted: demoFields,
        verification: scanVerification,
      });
      return;
    }

    // Custom uploaded image when AI is not configured -> Do NOT invent fields!
    const emptyUnverified: ExtractedOcrFields = {
      isClear: true,
      clarityReason: null,
      medicineName: 'Not detected',
      brandName: 'Not detected',
      genericName: 'Not detected',
      strength: 'Not detected',
      manufacturer: 'Not detected',
      batchNumber: 'Not detected',
      mfgDate: 'Not detected',
      expDate: 'Not detected',
      confidenceNote:
        'Demo Mode active without server AI key: no automated OCR ran on this custom image. Enter visible package details manually below.',
    };
    setExtracted(emptyUnverified);
    setAnalysisMode('demo-mode');
    setHasAnalyzed(true);
    setAnalysisError(
      reasonMessage ||
        'Live AI OCR is unavailable (server GEMINI_API_KEY not configured). Demo Mode cannot read custom uploads automatically—please fill in visible fields manually or test a sample package.'
    );
  };

  const handleAnalyze = async () => {
    if (!previewUrl) return;
    setIsAnalyzing(true);
    setAnalysisError('');
    setSavedRecordId(null);

    try {
      let base64ToSend = imageBase64;
      let mimeToSend = imageMimeType;

      if (!base64ToSend && previewUrl) {
        const converted = await urlToBase64(previewUrl);
        base64ToSend = converted.base64;
        mimeToSend = converted.mimeType;
      }

      const response = await fetch('/api/scan-medicine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64ToSend,
          mimeType: mimeToSend,
        }),
      });

      const data = await response.json();

      if (response.status === 503 && data?.error === 'AI_NOT_CONFIGURED') {
        await runDemoFallback();
        return;
      }

      if (!response.ok) {
        setAnalysisError(data?.message || 'Unable to analyze medicine package image.');
        return;
      }

      const raw = data.extracted || {};
      const formatted: ExtractedOcrFields = {
        isClear: Boolean(raw.isClear),
        clarityReason: raw.clarityReason || null,
        medicineName: fieldOrNotDetected(raw.medicineName),
        brandName: fieldOrNotDetected(raw.brandName),
        genericName: fieldOrNotDetected(raw.genericName),
        strength: fieldOrNotDetected(raw.strength),
        manufacturer: fieldOrNotDetected(raw.manufacturer),
        batchNumber: fieldOrNotDetected(raw.batchNumber),
        mfgDate: fieldOrNotDetected(raw.mfgDate),
        expDate: fieldOrNotDetected(raw.expDate),
        rawMfgText: raw.rawMfgText || null,
        rawExpText: raw.rawExpText || null,
        confidenceNote: raw.confidenceNote || 'AI packaging extraction completed.',
      };

      setExtracted(formatted);
      setAnalysisMode('live-ai');
      setHasAnalyzed(true);

      const thumb = saveThumbnails
        ? selectedPresetId
          ? previewUrl
          : await compressDataUrlForThumbnail(previewUrl)
        : undefined;
      const scanVerification = verifyMedicineAgainstReference(formatted);
      const scanId = `scan-${Date.now()}`;
      setCurrentScanId(scanId);
      onLogScan({
        id: scanId,
        scannedAt: new Date().toISOString(),
        analysisMode: 'live-ai',
        imageThumbnail: thumb,
        extracted: formatted,
        verification: scanVerification,
      });
    } catch {
      setAnalysisError('Network error while connecting to the analysis service. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFieldChange = (key: keyof ExtractedOcrFields, value: string) => {
    setExtracted((prev) => ({
      ...prev,
      [key]: value,
    }));
    setSavedRecordId(null);
  };

  const handleSaveToMedicines = async () => {
    const cleanName =
      extracted.medicineName && extracted.medicineName !== 'Not detected'
        ? extracted.medicineName.trim()
        : extracted.brandName && extracted.brandName !== 'Not detected'
          ? extracted.brandName.trim()
          : '';

    if (!cleanName) {
      setAnalysisError('Please provide a Medicine Name before saving to My Medicines.');
      return;
    }

    const now = new Date().toISOString();
    const recordId = `med-${Date.now()}`;
    const thumb = saveThumbnails
      ? selectedPresetId
        ? previewUrl
        : previewUrl.startsWith('data:')
          ? await compressDataUrlForThumbnail(previewUrl)
          : previewUrl
      : undefined;

    const record: MedicineRecord = {
      id: recordId,
      medicineName: cleanName,
      brandName: fieldOrNotDetected(extracted.brandName),
      genericName: fieldOrNotDetected(extracted.genericName),
      strength: fieldOrNotDetected(extracted.strength),
      manufacturer: fieldOrNotDetected(extracted.manufacturer),
      batchNumber: fieldOrNotDetected(extracted.batchNumber),
      mfgDate: fieldOrNotDetected(extracted.mfgDate),
      expDate: fieldOrNotDetected(extracted.expDate),
      verificationStatus: verification.status,
      verificationSource: verification.referenceSource
        ? `${verification.referenceSource}${verification.referenceCode ? ` (${verification.referenceCode})` : ''}`
        : undefined,
      imageThumbnail: thumb,
      addedAt: now,
      updatedAt: now,
    };

    const scanItem: ScanHistoryItem = {
      id: currentScanId || `scan-saved-${Date.now()}`,
      scannedAt: now,
      analysisMode: analysisMode || 'demo-mode',
      imageThumbnail: thumb,
      extracted,
      verification,
      savedMedicineId: recordId,
    };

    onSaveMedicine(record, scanItem);
    setSavedRecordId(recordId);
    setAnalysisError('');
  };

  return (
    <div className="space-y-6">
      {/* Intro & Mode Status */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#123047]">
            AI Medicine Package Scanner
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Upload or capture packaging to extract label details, compare with trusted references, and track expiry.
          </p>
        </div>
        <div className="text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
          {aiConfigured === true && (
            <span className="inline-flex items-center gap-1.5 text-[#0F766E]">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>AI Vision OCR Ready</span>
            </span>
          )}
          {aiConfigured === false && (
            <span className="inline-flex items-center gap-1.5 text-amber-700">
              <Info className="w-4 h-4" aria-hidden="true" />
              <span>Demo Mode (No Server AI Key)</span>
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Image Upload / Camera / Samples */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-[#123047]">
                1. Package Image Input
              </h3>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => stopCamera()}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                    !cameraActive
                      ? 'bg-white text-[#123047] shadow-xs'
                      : 'text-slate-600 hover:text-[#123047]'
                  }`}
                >
                  Upload
                </button>
                <button
                  type="button"
                  onClick={startCamera}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1 ${
                    cameraActive
                      ? 'bg-white text-[#123047] shadow-xs'
                      : 'text-slate-600 hover:text-[#123047]'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Camera</span>
                </button>
              </div>
            </div>

            {cameraError && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                {cameraError}
              </div>
            )}

            {cameraActive ? (
              <div className="space-y-3">
                <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-slate-900 border border-slate-200">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="flex-1 py-2.5 px-4 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <Camera className="w-4 h-4" aria-hidden="true" />
                    <span>Capture Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="py-2.5 px-4 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : previewUrl ? (
              <div className="space-y-3">
                <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
                  <SafeImage
                    src={previewUrl}
                    alt="Medicine package preview"
                    className="w-full h-full object-contain bg-slate-50"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Replace</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAnalyze}
                    disabled={isAnalyzing}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Analyzing...</span>
                      </>
                    ) : (
                      <span>Analyze Medicine</span>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full aspect-[4/3] rounded-lg border-2 border-dashed border-slate-300 hover:border-[#0D9488] hover:bg-[#ECFDF5]/40 transition-colors flex flex-col items-center justify-center p-6 text-center cursor-pointer"
              >
                <div className="w-11 h-11 rounded-full bg-teal-50 text-[#0D9488] flex items-center justify-center mb-3">
                  <Upload className="w-5 h-5" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold text-[#123047]">
                  Upload Medicine Package Image
                </p>
                <p className="mt-1 text-xs text-slate-500 max-w-xs">
                  Select a clear photo showing the medicine name, strength, batch number, and expiry date (PNG, JPG, WebP).
                </p>
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* Sample Packages for Hackathon Demo */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 space-y-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#123047]">
                Quick Demo Samples
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Load a sample package photo to demonstrate OCR extraction and verification.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {SAMPLE_PACKAGE_PRESETS.map((preset) => {
                const isSelected = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectSamplePreset(preset.id)}
                    className={`text-left rounded-lg border p-2 transition-colors ${
                      isSelected
                        ? 'border-[#0D9488] bg-[#ECFDF5]/60'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="aspect-[4/3] rounded-md overflow-hidden bg-slate-100 mb-2">
                      <SafeImage
                        src={preset.imageUrl}
                        alt={preset.label}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="text-xs font-semibold text-[#123047] truncate">{preset.label}</p>
                    <p className="text-[11px] text-slate-500 truncate">{preset.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Extracted Fields + Reference Verification */}
        <div className="lg:col-span-7 space-y-5">
          {analysisError && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{analysisError}</span>
            </div>
          )}

          {!hasAnalyzed && !isAnalyzing ? (
            <div className="bg-white rounded-xl border border-slate-200/80 p-10 text-center space-y-3">
              <FileCheck2 className="w-10 h-10 text-[#0D9488]/70 mx-auto" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-[#123047]">
                Ready to Extract Packaging Details
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Upload a photo, capture with your camera, or pick a sample package on the left, then click{' '}
                <span className="font-medium text-[#123047]">Analyze Medicine</span>.
              </p>
            </div>
          ) : isAnalyzing ? (
            <div className="bg-white rounded-xl border border-slate-200/80 p-8 space-y-4">
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 text-[#0D9488] animate-spin" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#123047]">
                    Reading Packaging Text...
                  </h3>
                  <p className="text-xs text-slate-500">
                    Extracting medicine name, strength, batch code, MFG, and EXP dates.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-14 rounded-lg bg-slate-100 animate-pulse" />
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Unclear image warning */}
              {!extracted.isClear && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-rose-900">
                      Image Unclear — Please Upload a Clearer Photo
                    </p>
                    <p className="text-xs text-rose-800">
                      {extracted.clarityReason ||
                        'Text on the packaging could not be read reliably. Try better lighting and keep the expiry panel in focus.'}
                    </p>
                  </div>
                </div>
              )}

              {/* Demo Mode transparency notice */}
              {analysisMode === 'demo-mode' && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-700">
                  <Info className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <span className="font-semibold text-[#123047]">Demo Mode Active:</span>{' '}
                    Server Gemini API key is not configured. Sample preset extraction is shown for demonstration—no external AI verification call occurred.
                  </div>
                </div>
              )}

              {/* Editable Extracted OCR Card */}
              <div className="bg-white rounded-xl border border-slate-200/80 p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#123047]">
                      2. Extracted Information (Editable)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {extracted.confidenceNote || 'Review and correct any OCR fields before saving.'}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-slate-500 whitespace-nowrap">
                    {analysisMode === 'live-ai' ? 'Source: AI Vision OCR' : 'Source: Demo Mode'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Medicine Name
                    </label>
                    <input
                      type="text"
                      value={extracted.medicineName}
                      onChange={(e) => handleFieldChange('medicineName', e.target.value)}
                      className="w-full h-9 px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Brand Name
                    </label>
                    <input
                      type="text"
                      value={extracted.brandName}
                      onChange={(e) => handleFieldChange('brandName', e.target.value)}
                      className="w-full h-9 px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Generic Name
                    </label>
                    <input
                      type="text"
                      value={extracted.genericName}
                      onChange={(e) => handleFieldChange('genericName', e.target.value)}
                      className="w-full h-9 px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Strength
                    </label>
                    <input
                      type="text"
                      value={extracted.strength}
                      onChange={(e) => handleFieldChange('strength', e.target.value)}
                      className="w-full h-9 px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Manufacturer
                    </label>
                    <input
                      type="text"
                      value={extracted.manufacturer}
                      onChange={(e) => handleFieldChange('manufacturer', e.target.value)}
                      className="w-full h-9 px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Batch Number
                    </label>
                    <input
                      type="text"
                      value={extracted.batchNumber}
                      onChange={(e) => handleFieldChange('batchNumber', e.target.value)}
                      className="w-full h-9 px-3 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Manufacturing Date (MFG)
                      {extracted.rawMfgText && (
                        <span className="ml-1.5 text-[11px] font-mono text-slate-400">
                          ({extracted.rawMfgText})
                        </span>
                      )}
                    </label>
                    <input
                      type="text"
                      value={extracted.mfgDate}
                      onChange={(e) => handleFieldChange('mfgDate', e.target.value)}
                      placeholder="YYYY-MM-DD or Not detected"
                      className="w-full h-9 px-3 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Expiry Date (EXP)
                      {extracted.rawExpText && (
                        <span className="ml-1.5 text-[11px] font-mono text-slate-400">
                          ({extracted.rawExpText})
                        </span>
                      )}
                    </label>
                    <input
                      type="text"
                      value={extracted.expDate}
                      onChange={(e) => handleFieldChange('expDate', e.target.value)}
                      placeholder="YYYY-MM-DD or Not detected"
                      className="w-full h-9 px-3 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
                    />
                  </div>
                </div>
              </div>

              {/* Medicine Reference Verification Card */}
              <div className="bg-white rounded-xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {verification.status === 'matched' && (
                      <ShieldCheck className="w-5 h-5 text-[#0D9488] shrink-0" aria-hidden="true" />
                    )}
                    {verification.status === 'partial' && (
                      <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
                    )}
                    {verification.status === 'unverified' && (
                      <HelpCircle className="w-5 h-5 text-slate-500 shrink-0" aria-hidden="true" />
                    )}
                    <div>
                      <h3 className="font-display text-base font-semibold text-[#123047]">
                        3. Reference Verification:{' '}
                        <span
                          className={
                            verification.status === 'matched'
                              ? 'text-[#0F766E]'
                              : verification.status === 'partial'
                                ? 'text-amber-700'
                                : 'text-slate-600'
                          }
                        >
                          {verification.status === 'matched'
                            ? 'Matched'
                            : verification.status === 'partial'
                              ? 'Partial Match'
                              : 'Unverified'}
                        </span>
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">{verification.summary}</p>
                    </div>
                  </div>
                </div>

                {/* Field Comparison Table */}
                <div className="overflow-x-auto border border-slate-200/80 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-medium">
                        <th className="py-2 px-3">Field</th>
                        <th className="py-2 px-3">Extracted</th>
                        <th className="py-2 px-3">Reference</th>
                        <th className="py-2 px-3 text-right">Check</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {verification.comparisons.map((row) => (
                        <tr key={row.field}>
                          <td className="py-2 px-3 font-medium text-[#123047]">{row.field}</td>
                          <td className="py-2 px-3 text-slate-700">{row.extracted}</td>
                          <td className="py-2 px-3 text-slate-600">{row.reference}</td>
                          <td className="py-2 px-3 text-right whitespace-nowrap">
                            {row.status === 'matched' ? (
                              <span className="font-medium text-[#0F766E]">Matched</span>
                            ) : row.status === 'mismatch' ? (
                              <span className="font-medium text-rose-700">Differs</span>
                            ) : (
                              <span className="text-slate-400">Not matched</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {verification.referenceSource && (
                  <div className="text-xs text-slate-600 space-y-1">
                    <p>
                      <span className="font-semibold text-[#123047]">Reference Source:</span>{' '}
                      {verification.referenceSource}
                      {verification.referenceCode && (
                        <span className="font-mono text-slate-500"> · {verification.referenceCode}</span>
                      )}
                    </p>
                    {verification.referenceDescription && (
                      <p className="text-slate-500 leading-relaxed">
                        {verification.referenceDescription}
                      </p>
                    )}
                  </div>
                )}

                {/* Mandatory Safety Limitation Banner */}
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-600 leading-relaxed">
                  <span className="font-semibold text-[#123047]">Safety Notice:</span> Matching printed label text against a reference database does not verify physical authenticity or guarantee that a product is genuine. Always consult a licensed pharmacist or relevant regulatory authority if you suspect counterfeit or tampered medicine.
                </div>

                {/* Save Action */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  {savedRecordId ? (
                    <div className="w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3.5 rounded-lg bg-[#ECFDF5] border border-[#0D9488]/25">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F766E]">
                        <Check className="w-4.5 h-4.5" aria-hidden="true" />
                        Saved to My Medicines &amp; Expiry Alerts
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onNavigate('medicines')}
                          className="px-3.5 py-1.5 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold transition-colors"
                        >
                          View in My Medicines
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveImage}
                          className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                          Scan Another
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:text-[#123047] hover:bg-slate-50 transition-colors"
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveToMedicines}
                        className="px-6 py-2.5 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors"
                      >
                        Save to My Medicines
                      </button>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
