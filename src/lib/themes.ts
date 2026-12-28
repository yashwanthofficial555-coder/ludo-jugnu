import type { ThemeId } from "./settings";

export interface BoardTheme {
  label: string;
  frame: string;
  frameEdge: string;
  cell: string;
  line: string;
  center: string;
  star: string;
}

export const THEMES: Record<ThemeId, BoardTheme> = {
  festive: {
    label: "Festive",
    frame: "#3b1d63",
    frameEdge: "#f7c65b",
    cell: "#fff8e8",
    line: "#d8c49a",
    center: "#fff1c9",
    star: "#c99a2e",
  },
  midnight: {
    label: "Midnight",
    frame: "#05081a",
    frameEdge: "#5eead4",
    cell: "#1c2342",
    line: "#3a4574",
    center: "#111736",
    star: "#7dd3fc",
  },
  wood: {
    label: "Teak",
    frame: "#5a3418",
    frameEdge: "#d9a066",
    cell: "#f1d7a8",
    line: "#a9763f",
    center: "#e6c28a",
    star: "#7a4a1f",
  },
};
