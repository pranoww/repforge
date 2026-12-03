"use client";

import { useRef, useState, useSyncExternalStore, useTransition } from "react";
import { ArrowDown, ArrowUp, Check, ChevronDown, ChevronUp, Minus } from "lucide-react";
import { deleteMeasurement, saveMeasurement } from "@/lib/data";
import ConfirmDialog from "@/components/confirm-dialog";
import {
  formatDate,
  formatDayMonth,
  formatWeight,
  getLocalDateString,
} from "@/components/format";
import MoreMenu from "@/components/more-menu";
import { btnPrimary, EmptyState, ErrorBanner, inputClass } from "@/components/ui";

const subscribe = () => () => {};

const EXTRA_FIELDS = [
  { key: "body_fat_pct", label: "Body fat (%)", placeholder: "16.5" },
  { key: "waist_cm", label: "Waist (cm)", placeholder: "80" },
  { key: "chest_cm", label: "Chest (cm)", placeholder: "100" },
  { key: "arm_cm", label: "Arm (cm)", placeholder: "36" },
  { key: "thigh_cm", label: "Thigh (cm)", placeholder: "58" },
  { key: "hip_cm", label: "Hip (cm)", placeholder: "95" },
  { key: "neck_cm", label: "Neck (cm)", placeholder: "38" },
];

function toInputStr(val) {
  return val != null ? formatWeight(val) : "";
}

function makeFormValues(entry) {
  return {
    weight_kg: toInputStr(entry?.weight_kg),
    body_fat_pct: toInputStr(entry?.body_fat_pct),
    waist_cm: toInputStr(entry?.waist_cm),
    chest_cm: toInputStr(entry?.chest_cm),
    arm_cm: toInputStr(entry?.arm_cm),
    thigh_cm: toInputStr(entry?.thigh_cm),
    hip_cm: toInputStr(entry?.hip_cm),
    neck_cm: toInputStr(entry?.neck_cm),
    notes: entry?.notes ?? "",
  };
}

function hasExtraValues(entry) {
  if (!entry) return false;
  return Boolean(entry.notes) || EXTRA_FIELDS.some((f) => entry[f.key] != null);
}

function parsePositiveDecimal(raw, label) {
  const normalized = raw.trim().replace(",", ".");
  if (!normalized) return { value: null };
  const num = Number(normalized);
  if (!Number.isFinite(num) || num <= 0) {
    return { error: `${label}: enter a number greater than 0.` };
  }
  return { value: num };
}

function BodyMeasurementForm({
  measuredOn,
  existing,
  initialExpanded,
  onChangeDate,
  weightInputRef,
}) {
  const [values, setValues] = useState(() => makeFormValues(existing));
  const [showMore, setShowMore] = useState(() => initialExpanded || hasExtraValues(existing));
  const [formError, setFormError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [isSaving, startSaveTransition] = useTransition();

  const updateField = (key, value) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
    if (formError) setFormError(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError(null);

    if (!measuredOn) {
      setFormError("Choose a date.");
      return;
    }

    const parsedWeight = parsePositiveDecimal(values.weight_kg, "Weight (kg)");
    if (parsedWeight.error) {
      setFormError(parsedWeight.error);
      return;
    }

    const payload = {
      measured_on: measuredOn,
      weight_kg: parsedWeight.value,
      notes: values.notes.trim() || null,
    };

    let hasAnyNumeric = parsedWeight.value != null;
    for (const field of EXTRA_FIELDS) {
      const parsed = parsePositiveDecimal(values[field.key], field.label);
      if (parsed.error) {
        setFormError(parsed.error);
        return;
      }
      payload[field.key] = parsed.value;
      if (parsed.value != null) hasAnyNumeric = true;
    }

    if (!hasAnyNumeric) {
      setFormError("Enter at least one measurement value.");
      return;
    }

    startSaveTransition(async () => {
      const res = await saveMeasurement(payload);
      if (res?.error) {
        setFormError(res.error);
        return;
      }
      setSaved(true);
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="glass space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
          {existing ? `Updating ${formatDayMonth(measuredOn)}` : "Log measurements"}
        </h2>
        {existing && (
          <span className="text-xs font-medium text-muted-foreground">
            Existing values loaded
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="body-weight-input" className="block text-xs font-medium text-muted-foreground">
            Weight (kg)
          </label>
          <input
            ref={weightInputRef}
            id="body-weight-input"
            type="text"
            inputMode="decimal"
            autoFocus
            placeholder="72.5"
            value={values.weight_kg}
            onChange={(e) => updateField("weight_kg", e.target.value)}
            className={`mt-1.5 min-h-12 text-xl font-bold tabular-nums ${inputClass}`}
          />
        </div>

        <div>
          <label htmlFor="body-date-input" className="block text-xs font-medium text-muted-foreground">
            Date
          </label>
          <input
            id="body-date-input"
            type="date"
            value={measuredOn}
            onChange={(e) => onChangeDate(e.target.value)}
            className={`mt-1.5 min-h-12 ${inputClass}`}
          />
        </div>
      </div>

      <div>
        <button
          type="button"
          onClick={() => setShowMore((v) => !v)}
          aria-expanded={showMore}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          {showMore ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
          <span>More measurements</span>
        </button>

        {showMore && (
          <div className="mt-3 space-y-3 border-t border-border pt-3">
            <div className="grid grid-cols-2 gap-3">
              {EXTRA_FIELDS.map((field) => (
                <div key={field.key}>
                  <label
                    htmlFor={`body-field-${field.key}`}
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    {field.label}
                  </label>
                  <input
                    id={`body-field-${field.key}`}
                    type="text"
                    inputMode="decimal"
                    placeholder={field.placeholder}
                    value={values[field.key]}
                    onChange={(e) => updateField(field.key, e.target.value)}
                    className={`mt-1.5 tabular-nums ${inputClass}`}
                  />
                </div>
              ))}
            </div>

            <div>
              <label htmlFor="body-notes-input" className="block text-xs font-medium text-muted-foreground">
                Notes (optional)
              </label>
              <input
                id="body-notes-input"
                type="text"
                placeholder="Morning fasted weigh-in"
                value={values.notes}
                onChange={(e) => updateField("notes", e.target.value)}
                className={`mt-1.5 ${inputClass}`}
              />
            </div>
          </div>
        )}
      </div>

      <ErrorBanner message={formError} />

      <div className="flex items-center justify-between gap-3">
        <button type="submit" disabled={isSaving} className={`w-full ${btnPrimary}`}>
          {isSaving ? (
            "Saving…"
          ) : saved ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Saved</span>
            </>
          ) : existing ? (
            "Update entry"
          ) : (
            "Save entry"
          )}
        </button>
      </div>
    </form>
  );
}

export default function BodyClient({ measurements, dashboardBody, serverToday }) {
  const localToday = useSyncExternalStore(subscribe, getLocalDateString, () => serverToday);
  const weightInputRef = useRef(null);

  const [manualDate, setManualDate] = useState(null);
  const [formNonce, setFormNonce] = useState(0);
  const [expandOnEdit, setExpandOnEdit] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  const activeDate = manualDate ?? localToday;
  const existing = measurements.find((m) => m.measured_on === activeDate) ?? null;

  const newestFirst = [...measurements].reverse();
  const latestWithWeight = newestFirst.find((m) => m.weight_kg != null);
  const latestWithAvg = newestFirst.find((m) => m.weight_avg_7d != null);

  const currentWeight = latestWithWeight?.weight_kg ?? dashboardBody?.current_weight_kg ?? null;
  const avgWeight = latestWithAvg?.weight_avg_7d ?? null;
  const weight30dAgo = dashboardBody?.weight_30d_ago_kg ?? null;
  const change30d =
    currentWeight != null && weight30dAgo != null
      ? Number((Number(currentWeight) - Number(weight30dAgo)).toFixed(1))
      : null;

  const ChangeIcon =
    change30d == null || change30d === 0 ? Minus : change30d > 0 ? ArrowUp : ArrowDown;
  const formattedChange =
    change30d == null
      ? "–"
      : `${change30d > 0 ? "+" : change30d < 0 ? "−" : ""}${formatWeight(Math.abs(change30d))} kg`;

  const handleEditEntry = (entry) => {
    setManualDate(entry.measured_on);
    setExpandOnEdit(hasExtraValues(entry));
    setFormNonce((n) => n + 1);
    requestAnimationFrame(() => {
      weightInputRef.current?.focus();
    });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    startDeleteTransition(async () => {
      const res = await deleteMeasurement(deleteTarget.id);
      if (res?.error) {
        setDeleteError(res.error);
        return;
      }
      if (deleteTarget.measured_on === activeDate) {
        setFormNonce((n) => n + 1);
      }
      setDeleteTarget(null);
    });
  };

  return (
    <div className="space-y-5">
      <header className="border-b border-border pb-4">
        <h1 className="font-heading text-3xl font-semibold tracking-[-0.01em] text-foreground">
          Body measurements
        </h1>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-5">
          <BodyMeasurementForm
            key={`${activeDate}-${formNonce}`}
            measuredOn={activeDate}
            existing={existing}
            initialExpanded={expandOnEdit}
            weightInputRef={weightInputRef}
            onChangeDate={(nextDate) => {
              setManualDate(nextDate || localToday);
              setExpandOnEdit(false);
            }}
          />

          <section className="glass grid grid-cols-3 gap-3 p-4 sm:p-5" aria-label="Weight summary">
            <div className="flex flex-col justify-between">
              <p className="min-h-[2rem] text-xs font-medium text-muted-foreground">
                Current weight
              </p>
              <p className="mt-2 font-sans text-lg font-extrabold leading-none tracking-tight text-foreground tabular-nums whitespace-nowrap sm:text-xl">
                {currentWeight != null ? `${formatWeight(currentWeight)} kg` : "–"}
              </p>
            </div>

            <div className="flex flex-col justify-between border-l border-border pl-3">
              <p className="min-h-[2rem] text-xs font-medium text-muted-foreground">
                7-day avg
              </p>
              <p className="mt-2 font-sans text-lg font-extrabold leading-none tracking-tight text-foreground tabular-nums whitespace-nowrap sm:text-xl">
                {avgWeight != null ? `${formatWeight(avgWeight)} kg` : "–"}
              </p>
            </div>

            <div className="flex flex-col justify-between border-l border-border pl-3">
              <p className="min-h-[2rem] text-xs font-medium text-muted-foreground">
                30-day change
              </p>
              <p className="mt-2 inline-flex items-center gap-1 font-sans text-lg font-extrabold leading-none tracking-tight text-foreground tabular-nums whitespace-nowrap sm:text-xl">
                {change30d != null && <ChangeIcon className="h-4 w-4 shrink-0" aria-hidden="true" />}
                <span>{formattedChange}</span>
              </p>
            </div>
          </section>
        </div>

        <div className="lg:col-span-7">
          {newestFirst.length === 0 ? (
            <EmptyState
              title="No measurements yet"
              description="Log your weight above to start tracking your 7-day trend."
            />
          ) : (
            <section className="glass p-4 sm:p-5" aria-label="Measurement history">
              <h2 className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
                History
              </h2>
              <ul className="mt-3 divide-y divide-border border-t border-border">
                {newestFirst.map((m) => {
                  const parts = [];
                  if (m.weight_kg != null) parts.push(`${formatWeight(m.weight_kg)} kg`);
                  if (m.weight_avg_7d != null) parts.push(`7d avg ${formatWeight(m.weight_avg_7d)} kg`);
                  if (m.body_fat_pct != null) parts.push(`${formatWeight(m.body_fat_pct)}% fat`);
                  if (m.waist_cm != null) parts.push(`Waist ${formatWeight(m.waist_cm)} cm`);
                  if (m.chest_cm != null) parts.push(`Chest ${formatWeight(m.chest_cm)} cm`);
                  if (m.arm_cm != null) parts.push(`Arm ${formatWeight(m.arm_cm)} cm`);
                  if (m.thigh_cm != null) parts.push(`Thigh ${formatWeight(m.thigh_cm)} cm`);
                  if (m.hip_cm != null) parts.push(`Hip ${formatWeight(m.hip_cm)} cm`);
                  if (m.neck_cm != null) parts.push(`Neck ${formatWeight(m.neck_cm)} cm`);

                  return (
                    <li key={m.id} className="flex items-start justify-between gap-2 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground">
                          {formatDate(m.measured_on)}
                        </p>
                        <p className="mt-0.5 text-sm text-muted-foreground tabular-nums">
                          {parts.join(" · ") || "No numeric values"}
                        </p>
                        {m.notes && (
                          <p className="mt-0.5 text-xs text-muted-foreground">{m.notes}</p>
                        )}
                      </div>

                      <MoreMenu
                        label={`Actions for ${formatDate(m.measured_on)}`}
                        items={[
                          { label: "Edit", onSelect: () => handleEditEntry(m) },
                          {
                            label: "Delete",
                            destructive: true,
                            onSelect: () => {
                              setDeleteError(null);
                              setDeleteTarget(m);
                            },
                          },
                        ]}
                      />
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete entry for ${formatDate(deleteTarget.measured_on)}?` : ""}
        description="This day's logged measurements will be permanently removed."
        confirmLabel="Delete"
        pending={isDeleting}
        error={deleteError}
        onConfirm={handleDelete}
        onClose={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
