// Shared profile options. Check the values against the backend's enums.
export const GOALS = [
  { value: 'weight_loss', label: 'Weight loss', hint: 'Lose fat, keep strength' },
  { value: 'body_recomposition', label: 'Body recomposition', hint: 'Lose fat and build muscle' },
  { value: 'weight_gain', label: 'Weight gain', hint: 'Put on weight steadily' },
  { value: 'muscle_gain', label: 'Muscle gain', hint: 'Get bigger and stronger' },
];

export const GENDERS = [
  { value: '', label: 'Prefer not to say' },
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
];

// Profiles made by the old onboarding stored "Male", "Non-binary", "Prefer not to say"... (gender is free text).
export function genderValue(raw) {
  const v = String(raw ?? '').trim().toLowerCase();
  if (v === 'non-binary') return 'other';
  return GENDERS.some((g) => g.value === v) ? v : '';
}

export const goalLabel = (value) => GOALS.find((g) => g.value === value)?.label ?? 'Not set';
