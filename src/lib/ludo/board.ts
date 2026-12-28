import type { Color } from "./types";

export type Cell = readonly [col: number, row: number];

/** The 52 shared squares, clockwise, on a 15x15 grid. Index 0 is Ruby's start. */
export const TRACK: readonly Cell[] = [
  [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
  [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0],
  [7, 0], [8, 0],
  [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
  [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6],
  [14, 7], [14, 8],
  [13, 8], [12, 8], [11, 8], [10, 8], [9, 8],
  [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14],
  [7, 14], [6, 14],
  [6, 13], [6, 12], [6, 11], [6, 10], [6, 9],
  [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  [0, 7], [0, 6],
];

export const HOME_LANES: readonly (readonly Cell[])[] = [
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
];

export const START_INDEX: readonly number[] = [0, 13, 26, 39];
export const STAR_SQUARES: readonly number[] = [8, 21, 34, 47];
export const SAFE_SQUARES: ReadonlySet<number> = new Set([...START_INDEX, ...STAR_SQUARES]);

/** Power mode tiles (mirrored in every quadrant) */
export const ROCKET_SQUARES: ReadonlySet<number> = new Set([3, 16, 29, 42]);
export const SHIELD_SQUARES: ReadonlySet<number> = new Set([10, 23, 36, 49]);
export const ROCKET_BOOST = 4;

export const COLOR_INFO: Record<Color, { name: string; main: string; dark: string; light: string }> = {
  0: { name: "Ruby", main: "#e5484d", dark: "#9f1d2a", light: "#ff9a9e" },
  1: { name: "Emerald", main: "#1fa463", dark: "#0c6239", light: "#7ee2ac" },
  2: { name: "Marigold", main: "#f5a50a", dark: "#a15c00", light: "#ffd978" },
  3: { name: "Sapphire", main: "#2f7bea", dark: "#17468f", light: "#93c0ff" },
};
