import { TRUSTED_MEDICINE_REFERENCE } from '../data/referenceDatabase';
import { FieldComparison, ReferenceMedicine, VerificationResult } from '../types/medicine';

function normalize(val?: string | null): string {
  if (!val || val.trim().toLowerCase() === 'not detected') return '';
  return val
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeStrength(val?: string | null): string {
  if (!val || val.trim().toLowerCase() === 'not detected') return '';
  return val.toLowerCase().replace(/\s+/g, '').trim();
}

function isTokenOverlap(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b || a.includes(b) || b.includes(a)) return true;
  const tokensA = a.split(' ').filter((t) => t.length > 2);
  const tokensB = b.split(' ').filter((t) => t.length > 2);
  if (tokensA.length === 0 || tokensB.length === 0) return false;
  const shared = tokensA.filter((t) => tokensB.includes(t));
  return shared.length > 0;
}

export interface VerifiableInput {
  medicineName?: string | null;
  brandName?: string | null;
  genericName?: string | null;
  strength?: string | null;
  manufacturer?: string | null;
}

function scoreCandidate(input: VerifiableInput, ref: ReferenceMedicine): number {
  let score = 0;
  const med = normalize(input.medicineName);
  const brand = normalize(input.brandName);
  const generic = normalize(input.genericName);
  const strength = normalizeStrength(input.strength);
  const mfg = normalize(input.manufacturer);

  const refMed = normalize(ref.medicineName);
  const refBrand = normalize(ref.brandName);
  const refGeneric = normalize(ref.genericName);
  const refStrength = normalizeStrength(ref.strength);
  const refMfg = normalize(ref.manufacturer);

  if (med && (med === refMed || isTokenOverlap(med, refBrand))) score += 4;
  if (brand && (brand === refBrand || isTokenOverlap(brand, refBrand))) score += 4;
  if (generic && (generic === refGeneric || isTokenOverlap(generic, refGeneric))) score += 3;
  if (strength && refStrength && strength === refStrength) score += 2;
  if (mfg && isTokenOverlap(mfg, refMfg)) score += 2;

  return score;
}

export function verifyMedicineAgainstReference(input: VerifiableInput): VerificationResult {
  const scored = TRUSTED_MEDICINE_REFERENCE.map((ref) => ({
    ref,
    score: scoreCandidate(input, ref),
  }))
    .filter((item) => item.score >= 3)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return {
      status: 'unverified',
      matchedReferenceId: null,
      referenceSource: null,
      referenceCode: null,
      referenceManufacturer: null,
      referenceDescription: null,
      summary: 'No reliable match found in the trusted medicine reference database.',
      comparisons: [
        {
          field: 'Brand / Medicine',
          extracted: input.brandName || input.medicineName || 'Not detected',
          reference: 'No reference match',
          status: 'missing',
        },
        {
          field: 'Generic Name',
          extracted: input.genericName || 'Not detected',
          reference: 'No reference match',
          status: 'missing',
        },
        {
          field: 'Strength',
          extracted: input.strength || 'Not detected',
          reference: 'No reference match',
          status: 'missing',
        },
        {
          field: 'Manufacturer',
          extracted: input.manufacturer || 'Not detected',
          reference: 'No reference match',
          status: 'missing',
        },
      ],
    };
  }

  const best = scored[0].ref;
  const comparisons: FieldComparison[] = [];

  // 1. Brand / Medicine
  const extractedBrand = input.brandName && input.brandName !== 'Not detected'
    ? input.brandName
    : input.medicineName || 'Not detected';
  const brandNorm = normalize(extractedBrand);
  const brandMatched = Boolean(
    brandNorm && (isTokenOverlap(brandNorm, normalize(best.brandName)) || isTokenOverlap(brandNorm, normalize(best.medicineName)))
  );
  comparisons.push({
    field: 'Brand / Medicine',
    extracted: extractedBrand,
    reference: best.brandName,
    status: !brandNorm ? 'missing' : brandMatched ? 'matched' : 'mismatch',
  });

  // 2. Generic Name
  const extractedGeneric = input.genericName || 'Not detected';
  const genericNorm = normalize(extractedGeneric);
  const genericMatched = Boolean(genericNorm && isTokenOverlap(genericNorm, normalize(best.genericName)));
  comparisons.push({
    field: 'Generic Name',
    extracted: extractedGeneric,
    reference: best.genericName,
    status: !genericNorm ? 'missing' : genericMatched ? 'matched' : 'mismatch',
  });

  // 3. Strength
  const extractedStrength = input.strength || 'Not detected';
  const strengthNorm = normalizeStrength(extractedStrength);
  const strengthMatched = Boolean(
    strengthNorm &&
      (strengthNorm === normalizeStrength(best.strength) ||
        normalize(input.medicineName).includes(strengthNorm))
  );
  comparisons.push({
    field: 'Strength',
    extracted: extractedStrength,
    reference: best.strength,
    status: !strengthNorm ? 'missing' : strengthMatched ? 'matched' : 'mismatch',
  });

  // 4. Manufacturer
  const extractedMfg = input.manufacturer || 'Not detected';
  const mfgNorm = normalize(extractedMfg);
  const mfgMatched = Boolean(mfgNorm && isTokenOverlap(mfgNorm, normalize(best.manufacturer)));
  comparisons.push({
    field: 'Manufacturer',
    extracted: extractedMfg,
    reference: best.manufacturer,
    status: !mfgNorm ? 'missing' : mfgMatched ? 'matched' : 'mismatch',
  });

  const matchedCount = comparisons.filter((c) => c.status === 'matched').length;
  const mismatchCount = comparisons.filter((c) => c.status === 'mismatch').length;

  let status: 'matched' | 'partial' | 'unverified' = 'partial';
  if (matchedCount >= 3 && mismatchCount === 0 && brandMatched && strengthMatched) {
    status = 'matched';
  } else if (matchedCount === 0) {
    status = 'unverified';
  }

  const summary =
    status === 'matched'
      ? `Matched ${matchedCount} of ${comparisons.length} core reference fields against ${best.referenceSource}.`
      : `Partial match (${matchedCount} of ${comparisons.length} fields aligned). Please verify remaining package details manually.`;

  return {
    status,
    matchedReferenceId: best.id,
    referenceSource: best.referenceSource,
    referenceCode: best.referenceCode,
    referenceManufacturer: best.manufacturer,
    referenceDescription: best.description,
    summary,
    comparisons,
  };
}
