// Form number checks shared by onboarding, profile and body screens.

// Body weight the forms accept (the backend allows more: 0 < kg < 700).
export const BODY_WEIGHT_KG = { min: 20, max: 400 };

// Height the forms accept, in cm.
export const HEIGHT_CM = { min: 100, max: 250 };

// "72,5" -> 72.5; empty, non-numeric or out-of-range input -> null.
export function validNumber(raw, min, max) {
  const n = Number(String(raw).replace(',', '.'));
  return raw !== '' && Number.isFinite(n) && n >= min && n <= max ? n : null;
}
