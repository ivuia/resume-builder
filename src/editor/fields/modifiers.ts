import type { Modifier } from '@dnd-kit/core';

/** Locks dragging to the vertical axis (used for single-column lists). */
export const restrictToVerticalAxis: Modifier = ({ transform }) => ({ ...transform, x: 0 });
