"use client";

/**
 * Progress (Notchset) v1.0.0 · Beautiful UI
 * Docs: https://beautiful-ui.dev/components/progress
 * MIT licensed: free to use, change and share.
 */

import * as React from "react";
import { Progress as ProgressPrimitive } from "@base-ui/react/progress";
import { cn } from "@/lib/utils";
import { NOTCHSET_ROOT, withClass } from "@/lib/beautiful-ui/notchset/instrument";
import { type ProgressStage, ProgressFace, ProgressIndeterminateBar, valueText } from "@/lib/beautiful-ui/notchset/progress";

/*
 * Notchset Progress (Base UI build). shadcn's Progress (value 0–100, or null while waiting) in Notchset:
 * a ruler whose fill settles on each update, stage nodes that pop once passed, ticks that ink, stage
 * labels with the scanner on the current one, and a rolling percentage. Null is a stretching segment.
 * Update it at most once a second, so every number can finish its roll.
 */

function Progress({
  value: valueProp,
  stages,
  ticks,
  label,
  status,
  statusSignal,
  paused,
  className,
  max = 100,
  children,
  ...props
}: Omit<ProgressPrimitive.Root.Props, "value"> & {
  /** 0–100, or null for indeterminate. Omitted is 0, as in shadcn. */
  value?: number | null;
  /** Boundaries (the % each stage ends at). */
  stages?: readonly ProgressStage[];
  ticks?: number;
  label?: React.ReactNode;
  /** The line under the label (announced). */
  status?: React.ReactNode;
  statusSignal?: boolean;
  /** Stops the scanner on the current stage. */
  paused?: boolean;
}) {
  // The visible label names the progressbar, unless the caller names it themselves.
  const labelId = React.useId();
  const value = valueProp === undefined ? 0 : valueProp;
  // One percentage for everything drawn and read, whatever max is (value 25 of max 50 is 50%).
  const pct = value == null || !(max > 0) ? null : Math.min(100, Math.max(0, (value / max) * 100));
  const named = label != null && props["aria-label"] === undefined && props["aria-labelledby"] === undefined;
  return (
    <ProgressPrimitive.Root
      {...NOTCHSET_ROOT}
      data-slot="progress"
      value={value}
      max={max}
      getAriaValueText={() => valueText(pct, stages)}
      aria-busy={value == null || undefined}
      className={cn("text-foreground", className)}
      aria-labelledby={named ? labelId : undefined}
      // The primitive can set its own aria-labelledby from a Label part we don't use: a text label is
      // also given as aria-label, so the progressbar always has a name.
      aria-label={named && typeof label === "string" ? label : undefined}
      {...props}
    >
      {children ?? (pct == null ? (
        <>
          {named && (
            <span id={labelId} className="sr-only">
              {label}
            </span>
          )}
          <ProgressIndeterminateBar />
        </>
      ) : (
        <ProgressFace value={pct} stages={stages} ticks={ticks} label={label} status={status} statusSignal={statusSignal} paused={paused} labelId={named ? labelId : undefined} />
      ))}
    </ProgressPrimitive.Root>
  );
}

/*
 * shadcn's Base UI parts, for composing your own layout: <Progress value={v}><ProgressLabel/><ProgressValue/>
 * <ProgressTrack><ProgressIndicator/></ProgressTrack></Progress>. Children replace the instrument face.
 */
function ProgressTrack({ className, ...props }: ProgressPrimitive.Track.Props) {
  return <ProgressPrimitive.Track data-slot="progress-track" className={withClass("relative block h-[3px] w-full overflow-hidden bg-[var(--notchset-rule,var(--border))]", className)} {...props} />;
}
function ProgressIndicator({ className, ...props }: ProgressPrimitive.Indicator.Props) {
  return <ProgressPrimitive.Indicator data-slot="progress-indicator" className={withClass("block h-full bg-foreground transition-[width] duration-(--notchset-travel) ease-(--notchset-ease-glide)", className)} {...props} />;
}
function ProgressLabel({ className, ...props }: ProgressPrimitive.Label.Props) {
  return <ProgressPrimitive.Label data-slot="progress-label" className={withClass("font-mono text-[11px] font-medium tracking-[0.1em] uppercase", className)} {...props} />;
}
function ProgressValue({ className, ...props }: ProgressPrimitive.Value.Props) {
  return <ProgressPrimitive.Value data-slot="progress-value" className={withClass("ms-auto font-mono text-[11px] text-muted-foreground tabular-nums", className)} {...props} />;
}

export { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue };
