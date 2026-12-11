import { listMeasurements } from '@/lib/data';
import { shiftISO } from '@/lib/format';

export async function loadBody({ today }) {
  const res = await listMeasurements({ from: shiftISO(today, -365), to: today });
  return { today, entries: res.data ?? [], error: res.error ?? null };
}
