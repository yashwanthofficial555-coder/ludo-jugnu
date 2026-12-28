"use client";

import {
  COLOR_INFO,
  HOME_LANES,
  ROCKET_SQUARES,
  SHIELD_SQUARES,
  STAR_SQUARES,
  START_INDEX,
  TRACK,
  type Cell,
} from "@/lib/ludo/board";
import { absSquare } from "@/lib/ludo/engine";
import type { Color, GameState } from "@/lib/ludo/types";
import type { BoardTheme } from "@/lib/themes";

type Point = [number, number];

const COLORS: Color[] = [0, 1, 2, 3];
const YARD_ORIGIN: Point[] = [[0, 0], [9, 0], [9, 9], [0, 9]];
const YARD_SPOTS: Point[] = [[2, 2], [4, 2], [2, 4], [4, 4]];
const SPARKLE =
  "M0,-0.34 C0.05,-0.09 0.09,-0.05 0.34,0 C0.09,0.05 0.05,0.09 0,0.34 C-0.05,0.09 -0.09,0.05 -0.34,0 C-0.09,-0.05 -0.05,-0.09 0,-0.34 Z";

function rotate([x, y]: Point, turns: number): Point {
  let p: Point = [x, y];
  for (let i = 0; i < turns; i++) p = [15 - p[1], p[0]];
  return p;
}

const center = (cell: Cell): Point => [cell[0] + 0.5, cell[1] + 0.5];

function tokenPoint(color: Color, index: number, progress: number): Point {
  if (progress === -1) {
    const [ox, oy] = YARD_ORIGIN[color];
    const [sx, sy] = YARD_SPOTS[index];
    return [ox + sx, oy + sy];
  }
  if (progress <= 50) return center(TRACK[absSquare(color, progress)]);
  if (progress <= 55) return center(HOME_LANES[color][progress - 51]);
  const spread = (index - 1.5) * 0.36;
  if (color === 0) return [6.6, 7.5 + spread];
  if (color === 1) return [7.5 + spread, 6.6];
  if (color === 2) return [8.4, 7.5 + spread];
  return [7.5 + spread, 8.4];
}

function stackLayout(n: number, i: number): { dx: number; dy: number; scale: number } {
  if (n <= 1) return { dx: 0, dy: 0, scale: 1 };
  if (n === 2) return { dx: i === 0 ? -0.21 : 0.21, dy: 0, scale: 0.8 };
  if (n <= 4) return { dx: i % 2 ? 0.21 : -0.21, dy: i < 2 ? -0.2 : 0.22, scale: 0.68 };
  return { dx: ((i % 3) - 1) * 0.3, dy: (Math.floor(i / 3) - (Math.ceil(n / 3) - 1) / 2) * 0.3, scale: 0.46 };
}

export function PawnShape({ color }: { color: Color }) {
  const info = COLOR_INFO[color];
  return (
    <>
      <ellipse cx="0" cy="0.3" rx="0.36" ry="0.13" fill="#000" opacity="0.28" />
      <ellipse cx="0" cy="0.23" rx="0.32" ry="0.14" fill={info.dark} stroke="#fff" strokeWidth="0.055" />
      <path
        d="M-0.25 0.2 C-0.15 0.07 -0.11 -0.04 -0.11 -0.16 L0.11 -0.16 C0.11 -0.04 0.15 0.07 0.25 0.2 Q0 0.31 -0.25 0.2 Z"
        fill={`url(#pawn-${color})`}
        stroke="#fff"
        strokeWidth="0.045"
      />
      <circle cx="0" cy="-0.25" r="0.2" fill={`url(#pawn-${color})`} stroke="#fff" strokeWidth="0.055" />
      <circle cx="-0.07" cy="-0.32" r="0.052" fill="#fff" opacity="0.85" />
    </>
  );
}

export function PawnDefs() {
  return (
    <defs>
      {COLORS.map((c) => (
        <radialGradient key={c} id={`pawn-${c}`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor={COLOR_INFO[c].light} />
          <stop offset="55%" stopColor={COLOR_INFO[c].main} />
          <stop offset="100%" stopColor={COLOR_INFO[c].dark} />
        </radialGradient>
      ))}
    </defs>
  );
}

interface BoardProps {
  game: GameState;
  shown: number[][];
  theme: BoardTheme;
  turns: number;
  activePlayer: number;
  /** player whose tokens the legal moves belong to */
  owner: number;
  movable: number[];
  onToken: (token: number) => void;
}

export default function Board({ game, shown, theme, turns, activePlayer, owner, movable, onToken }: BoardProps) {
  const inPlay = new Set(game.players.map((p) => p.color));
  const activeColor = game.phase === "over" ? null : game.players[activePlayer]?.color;

  const rect = (x: number, y: number, w: number, h: number) => {
    const [cx, cy] = rotate([x + w / 2, y + h / 2], turns);
    const [rw, rh] = turns % 2 ? [h, w] : [w, h];
    return { x: cx - rw / 2, y: cy - rh / 2, width: rw, height: rh };
  };
  const poly = (points: Point[]) => points.map((p) => rotate(p, turns).join(",")).join(" ");
  const angle = (from: Cell, to: Cell) => {
    const a = rotate(center(from), turns);
    const b = rotate(center(to), turns);
    return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  };

  // Work out where every token is drawn, grouping those that share a square.
  const tokens = game.players.flatMap((player, pi) =>
    player.tokens.map((_, ti) => {
      const progress = shown[pi]?.[ti] ?? player.tokens[ti];
      const [x, y] = rotate(tokenPoint(player.color, ti, progress), turns);
      return { pi, ti, color: player.color, progress, x, y, shield: player.shields[ti] };
    }),
  );
  const groups = new Map<string, typeof tokens>();
  for (const t of tokens) {
    const key = t.progress >= 0 && t.progress < 56 ? `${t.x.toFixed(1)},${t.y.toFixed(1)}` : `${t.pi}-${t.ti}`;
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  const placed = tokens.map((t) => {
    const key = t.progress >= 0 && t.progress < 56 ? `${t.x.toFixed(1)},${t.y.toFixed(1)}` : `${t.pi}-${t.ti}`;
    const group = groups.get(key)!;
    const layout = stackLayout(group.length, group.indexOf(t));
    const baseScale = t.progress === -1 ? 1.35 : t.progress === 56 ? 0.82 : 1.24;
    // Lone pawns stand slightly tall so their base sits inside the square.
    const lift = group.length === 1 && t.progress >= 0 && t.progress < 56 ? -0.07 : 0;
    return { ...t, x: t.x + layout.dx, y: t.y + layout.dy + lift, scale: baseScale * layout.scale };
  });

  return (
    <svg viewBox="-0.55 -0.55 16.1 16.1" className="h-full w-full select-none" role="img" aria-label="Ludo board">
      <PawnDefs />
      <rect x="-0.52" y="-0.52" width="16.04" height="16.04" rx="0.75" fill={theme.frame} />
      <rect x="-0.48" y="-0.48" width="15.96" height="15.96" rx="0.72" fill="none" stroke={theme.frameEdge} strokeWidth="0.07" />
      {Array.from({ length: 11 }, (_, i) => 0.5 + i * 1.4).flatMap((v, i) =>
        ([[v, -0.25], [15.25, v], [15 - v, 15.25], [-0.25, 15 - v]] as Point[]).map(([x, y], side) => (
          <circle
            key={`${i}-${side}`}
            cx={x}
            cy={y}
            r="0.09"
            fill={theme.frameEdge}
            className="twinkle"
            style={{ animationDelay: `${((i + side) % 5) * 0.4}s` }}
          />
        )),
      )}
      <rect x="0" y="0" width="15" height="15" rx="0.25" fill={theme.cell} />

      {/* Yards */}
      {COLORS.map((c) => {
        const [ox, oy] = YARD_ORIGIN[c];
        const info = COLOR_INFO[c];
        return (
          <g key={c} opacity={inPlay.has(c) ? 1 : 0.4}>
            <rect {...rect(ox + 0.06, oy + 0.06, 5.88, 5.88)} rx="0.55" fill={info.main} />
            <rect {...rect(ox + 0.8, oy + 0.8, 4.4, 4.4)} rx="1.3" fill={theme.cell} stroke={info.dark} strokeWidth="0.1" />
            {YARD_SPOTS.map(([sx, sy], i) => {
              const [x, y] = rotate([ox + sx, oy + sy], turns);
              return (
                <g key={i}>
                  <circle cx={x} cy={y} r="0.68" fill={info.main} opacity="0.22" />
                  <circle cx={x} cy={y} r="0.68" fill="none" stroke={info.main} strokeWidth="0.1" strokeDasharray="0.2 0.12" />
                </g>
              );
            })}
            {activeColor === c && (
              <rect
                {...rect(ox + 0.14, oy + 0.14, 5.72, 5.72)}
                rx="0.5"
                fill="none"
                stroke="#fff"
                strokeWidth="0.2"
                className="yard-glow"
              />
            )}
          </g>
        );
      })}

      {/* Shared track */}
      {TRACK.map((cell, i) => {
        const startColor = START_INDEX.indexOf(i) as Color | -1;
        const [cx, cy] = rotate(center(cell), turns);
        return (
          <g key={i}>
            <rect
              {...rect(cell[0], cell[1], 1, 1)}
              fill={startColor >= 0 ? COLOR_INFO[startColor as Color].main : theme.cell}
              stroke={theme.line}
              strokeWidth="0.04"
            />
            {startColor >= 0 && (
              <path
                d="M-0.26 0 L0.22 0 M0.02 -0.2 L0.24 0 L0.02 0.2"
                transform={`translate(${cx} ${cy}) rotate(${angle(cell, TRACK[(i + 1) % 52])})`}
                stroke="#fff"
                strokeWidth="0.12"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            )}
            {STAR_SQUARES.includes(i) && <path d={SPARKLE} transform={`translate(${cx} ${cy}) scale(1.15)`} fill={theme.star} />}
            {game.mode === "power" && (ROCKET_SQUARES.has(i) || SHIELD_SQUARES.has(i)) && (
              <g>
                <circle cx={cx} cy={cy} r="0.42" fill={ROCKET_SQUARES.has(i) ? "#7c3aed" : "#0891b2"} />
                <text x={cx} y={cy + 0.03} fontSize="0.52" textAnchor="middle" dominantBaseline="central">
                  {ROCKET_SQUARES.has(i) ? "🚀" : "🛡️"}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* Home lanes and entry arrows */}
      {COLORS.map((c) => {
        const entry = TRACK[(START_INDEX[c] + 50) % 52];
        const [ex, ey] = rotate(center(entry), turns);
        return (
          <g key={c}>
            {HOME_LANES[c].map((cell, i) => (
              <rect
                key={i}
                {...rect(cell[0], cell[1], 1, 1)}
                fill={COLOR_INFO[c].main}
                opacity={inPlay.has(c) ? 1 : 0.4}
                stroke={theme.cell}
                strokeWidth="0.07"
              />
            ))}
            <path
              d="M-0.18 -0.2 L0.14 0 L-0.18 0.2"
              transform={`translate(${ex} ${ey}) rotate(${angle(entry, HOME_LANES[c][0])})`}
              stroke={COLOR_INFO[c].main}
              strokeWidth="0.13"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </g>
        );
      })}

      {/* Centre */}
      <polygon points={poly([[6, 6], [7.5, 7.5], [6, 9]])} fill={COLOR_INFO[0].main} />
      <polygon points={poly([[6, 6], [9, 6], [7.5, 7.5]])} fill={COLOR_INFO[1].main} />
      <polygon points={poly([[9, 6], [9, 9], [7.5, 7.5]])} fill={COLOR_INFO[2].main} />
      <polygon points={poly([[6, 9], [9, 9], [7.5, 7.5]])} fill={COLOR_INFO[3].main} />
      <rect x="6" y="6" width="3" height="3" fill="none" stroke={theme.frameEdge} strokeWidth="0.1" />
      {Array.from({ length: 8 }, (_, i) => (
        <ellipse key={i} cx="7.5" cy="7.05" rx="0.16" ry="0.36" fill={theme.center} opacity="0.9" transform={`rotate(${i * 45} 7.5 7.5)`} />
      ))}
      <circle cx="7.5" cy="7.5" r="0.33" fill={theme.frame} stroke={theme.frameEdge} strokeWidth="0.09" />
      <circle cx="7.5" cy="7.5" r="0.12" fill="#fde68a" className="twinkle" />

      {/* Tokens: rendered in a stable order so movement transitions stay smooth */}
      {placed.map((t) => (
        <g
          key={`${t.pi}-${t.ti}`}
          style={{
            transform: `translate(${t.x}px, ${t.y}px) scale(${t.scale})`,
            transition: `transform ${t.progress === -1 ? 480 : 130}ms ease-out`,
          }}
        >
          <g key={t.progress} className={t.progress >= 0 ? "token-hop" : undefined}>
            <PawnShape color={t.color} />
          </g>
          {t.shield && <circle r="0.47" cy="-0.04" fill="#67e8f9" fillOpacity="0.22" stroke="#06b6d4" strokeWidth="0.07" />}
        </g>
      ))}

      {/* Tap targets for legal moves */}
      {placed
        .filter((t) => t.pi === owner && movable.includes(t.ti))
        .map((t) => (
          <g
            key={`hit-${t.ti}`}
            transform={`translate(${t.x} ${t.y})`}
            className="cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label={`Move token ${t.ti + 1}`}
            onClick={() => onToken(t.ti)}
            onKeyDown={(e) => e.key === "Enter" && onToken(t.ti)}
          >
            <circle r="0.56" fill="transparent" />
            <circle r="0.5" fill="none" stroke="#111827" strokeWidth="0.14" className="token-ring" />
            <circle r="0.5" fill="none" stroke="#fff" strokeWidth="0.07" className="token-ring" />
            <path d="M-0.17 -0.86 L0.17 -0.86 L0 -0.6 Z" fill="#fff" stroke="#111827" strokeWidth="0.06" className="token-bob" />
          </g>
        ))}
    </svg>
  );
}
