import { getDashboard, getProfile, getSplit, listBodyParts, listMeasurements } from '@/lib/data';

/** Data for /profile. */
export async function loadProfile({ today }) {
  const [profile, split, parts, dash, todayM] = await Promise.all([
    getProfile(),
    getSplit(),
    listBodyParts(),
    getDashboard({ today }),
    listMeasurements({ from: today, to: today }),
  ]);
  return {
    today,
    error: profile.error ?? null,
    profile: profile.data ?? null,
    split: split.data ?? null,
    bodyParts: parts.data ?? [],
    todayEntry: (todayM.data ?? []).find((m) => m.measured_on === today) ?? null,
    currentKg: dash.data?.body?.current_weight_kg ?? null,
    kg30dAgo: dash.data?.body?.weight_30d_ago_kg ?? null,
  };
}

export async function loadSplitEditor() {
  const [split, parts] = await Promise.all([getSplit(), listBodyParts()]);
  return { split: split.data ?? null, bodyParts: parts.data ?? [] };
}

export async function loadProfileEdit({ today }) {
  const profile = await getProfile();
  return { today, profile: profile.data ?? null };
}
