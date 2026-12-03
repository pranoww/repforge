export const FITNESS_GOALS = [
  {
    value: "weight_loss",
    label: "Weight Loss",
    description: "Drop body fat while keeping strength",
  },
  {
    value: "body_recomposition",
    label: "Body Recomposition",
    description: "Lose fat and build muscle together",
  },
  {
    value: "weight_gain",
    label: "Weight Gain",
    description: "Add overall body mass and strength",
  },
  {
    value: "muscle_gain",
    label: "Muscle Gain",
    description: "Maximize hypertrophy and lean size",
  },
];

export const GENDER_OPTIONS = [
  { value: "Male", label: "Male" },
  { value: "Female", label: "Female" },
  { value: "Non-binary", label: "Non-binary" },
  { value: "Prefer not to say", label: "Prefer not to say" },
];

const VALID_GOALS = new Set(FITNESS_GOALS.map((g) => g.value));
const VALID_GENDERS = new Set(GENDER_OPTIONS.map((g) => g.value));

/**
 * Validates onboarding profile fields and returns field-level errors + parsed values.
 */
export function validateOnboarding(raw) {
  const name = (raw.name ?? "").trim();
  const heightRaw = (raw.height_cm ?? "").trim();
  const weightRaw = (raw.weight_kg ?? "").trim();
  const goal = (raw.goal ?? "").trim();
  const dateOfBirth = (raw.date_of_birth ?? "").trim();
  const gender = (raw.gender ?? "").trim();

  const errors = {};

  if (!name) {
    errors.name = "Enter your name.";
  } else if (name.length > 100) {
    errors.name = "Name must be 100 characters or fewer.";
  }

  const heightCm = Number(heightRaw);
  if (!heightRaw) {
    errors.height_cm = "Enter your height in cm.";
  } else if (!Number.isFinite(heightCm) || heightCm < 50 || heightCm > 300) {
    errors.height_cm = "Enter a height between 50 and 300 cm.";
  }

  const weightKg = Number(weightRaw);
  if (!weightRaw) {
    errors.weight_kg = "Enter your current weight in kg.";
  } else if (!Number.isFinite(weightKg) || weightKg < 20 || weightKg > 500) {
    errors.weight_kg = "Enter a weight between 20 and 500 kg.";
  }

  if (!goal || !VALID_GOALS.has(goal)) {
    errors.goal = "Choose a fitness goal.";
  }

  if (dateOfBirth) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
      errors.date_of_birth = "Enter a valid date of birth.";
    } else {
      const parsed = new Date(`${dateOfBirth}T00:00:00Z`);
      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);
      const [year] = dateOfBirth.split("-").map(Number);

      if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== dateOfBirth) {
        errors.date_of_birth = "Enter a valid date of birth.";
      } else if (parsed > today) {
        errors.date_of_birth = "Date of birth cannot be in the future.";
      } else if (year < 1900) {
        errors.date_of_birth = "Enter a year from 1900 onward.";
      }
    }
  }

  if (gender && !VALID_GENDERS.has(gender)) {
    errors.gender = "Select a valid gender option.";
  }

  return {
    errors,
    data: {
      name,
      height_cm: heightCm,
      weight_kg: weightKg,
      goal,
      date_of_birth: dateOfBirth || null,
      gender: gender || null,
    },
  };
}
