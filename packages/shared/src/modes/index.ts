import { behavioralMode } from "./behavioral";
import { codingMode } from "./coding";
import { systemDesignMode } from "./systemDesign";
import type { ModeDefinition, ModeId } from "./types";

export * from "./types";

/** In display order. */
export const MODES: readonly ModeDefinition[] = [codingMode, behavioralMode, systemDesignMode];

export function getMode(id: ModeId): ModeDefinition {
  const mode = MODES.find((m) => m.id === id);
  if (!mode) throw new Error(`Unknown interview mode: ${id}`);
  return mode;
}

export function totalMinutes(mode: ModeDefinition): number {
  return mode.phases.reduce((sum, phase) => sum + phase.targetMinutes, 0);
}
