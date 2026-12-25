"use client";

import { useDemo } from "./demoStore";

/**
 * Whether the demo is running the first release with BICMA (lib/bicma.ts).
 * Screens ask this once and choose their words; they never mix the two
 * worlds.
 */
export const useBicma = () => useDemo().harness.release === "bicma";
