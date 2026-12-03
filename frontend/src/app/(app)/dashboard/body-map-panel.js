"use client";

import { useState } from "react";
import { BACK, FRONT, MUSCLE_GROUPS, VIEW_BOX, isMappedBodyPart } from "./muscle-map-data";

const LEGEND = [
  ["fill-muted-foreground/30", "0"],
  ["fill-primary/45", "1–5"],
  ["fill-primary/70", "6–11"],
  ["fill-primary", "12+"],
];

function fillFor(bp) {
  if (!bp) return "fill-muted-foreground/15";
  const sets = bp.sets ?? 0;
  if (sets >= 12) return "fill-primary";
  if (sets >= 6) return "fill-primary/70";
  if (sets >= 1) return "fill-primary/45";
  return "fill-muted-foreground/30";
}

function MuscleFigure({ polygons, label, byMuscle, selectedId, hoverId, onHover, onSelect }) {
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox={VIEW_BOX} aria-hidden="true" className="h-auto max-h-[440px] w-full">
        {polygons.map(([muscle, points], i) => {
          const bp = byMuscle[muscle];
          const active = bp && (bp.id === selectedId || bp.id === hoverId);
          return (
            <polygon
              key={i}
              points={points}
              strokeWidth={bp?.id === selectedId ? 1.2 : 0.8}
              strokeLinejoin="round"
              className={`${fillFor(bp)} ${active ? "stroke-foreground" : "stroke-transparent"} ${
                bp ? "cursor-pointer" : ""
              } motion-safe:transition-colors motion-safe:duration-150`}
              onClick={bp ? () => onSelect(bp) : undefined}
              onPointerEnter={bp ? () => onHover(bp) : undefined}
              onPointerLeave={bp ? () => onHover(null) : undefined}
            />
          );
        })}
      </svg>
      <figcaption className="text-xs text-muted-foreground">{label}</figcaption>
    </figure>
  );
}

export default function BodyMapPanel({ bodyParts, selectedId, onSelectBodyPart }) {
  const [hovered, setHovered] = useState(null);
  const mapped = bodyParts.filter((bp) => isMappedBodyPart(bp.name));
  const other = bodyParts.filter((bp) => !isMappedBodyPart(bp.name));

  const byMuscle = {};
  for (const bp of mapped) {
    for (const muscle of MUSCLE_GROUPS[bp.name.trim().toLowerCase()]) byMuscle[muscle] = bp;
  }
  const figureProps = {
    byMuscle,
    selectedId,
    hoverId: hovered?.id ?? null,
    onHover: setHovered,
    onSelect: onSelectBodyPart,
  };

  return (
    <section aria-labelledby="body-map-heading" className="glass space-y-4 p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id="body-map-heading"
          className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground"
        >
          Body map
        </h2>
        <span className="text-xs text-muted-foreground" aria-hidden="true">
          {hovered ? `${hovered.name} · ${hovered.sets} sets` : "Tap a muscle"}
        </span>
      </div>

      <div className="rounded-md border border-border bg-background px-3 pt-4 pb-3">
        <div className="mx-auto grid max-w-md grid-cols-2 gap-4">
          <MuscleFigure polygons={FRONT} label="Front" {...figureProps} />
          <MuscleFigure polygons={BACK} label="Back" {...figureProps} />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {LEGEND.map(([fill, text]) => (
            <span key={text} className="inline-flex items-center gap-1.5">
              <svg viewBox="0 0 10 10" className="size-2.5" aria-hidden="true">
                <rect width="10" height="10" rx="2" className={fill} />
              </svg>
              <span className="tabular-nums">{text}</span>
            </span>
          ))}
          <span>sets this week</span>
        </div>
      </div>

      {other.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <span className="text-xs font-medium text-muted-foreground">Other:</span>
          {other.map((bp) => {
            const active = selectedId === bp.id;
            return (
              <button
                key={bp.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectBodyPart(bp)}
                className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary ${
                  active
                    ? "border-primary bg-primary-solid text-on-primary"
                    : "border-border bg-background text-foreground hover:bg-muted"
                }`}
              >
                <span>{bp.name}</span>
                <span className={active ? "text-on-primary/80 tabular-nums" : "text-muted-foreground tabular-nums"}>
                  {bp.sets}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {mapped.length > 0 && (
        <div className="border-t border-border pt-3">
          <p className="sr-only">Body parts list</p>
          <div className="flex flex-wrap gap-2">
            {mapped.map((bp) => {
              const active = selectedId === bp.id;
              return (
                <button
                  key={bp.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectBodyPart(bp)}
                  className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary ${
                    active
                      ? "border-primary bg-primary-solid text-on-primary"
                      : "border-border bg-background text-foreground hover:bg-muted"
                  }`}
                >
                  <span>{bp.name}</span>
                  <span
                    className={`tabular-nums ${
                      active
                        ? "text-on-primary/80"
                        : bp.sets > 0
                          ? "text-primary"
                          : "text-muted-foreground"
                    }`}
                  >
                    {bp.sets}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
