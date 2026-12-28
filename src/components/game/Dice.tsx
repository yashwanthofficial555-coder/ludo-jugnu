"use client";

import { useState } from "react";

const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const FACE_PLACEMENT: Record<number, string> = {
  1: "rotateY(0deg)",
  6: "rotateY(180deg)",
  3: "rotateY(90deg)",
  4: "rotateY(-90deg)",
  2: "rotateX(90deg)",
  5: "rotateX(-90deg)",
};

/** Cube rotation that brings each face to the front. */
const SHOW: Record<number, [number, number]> = {
  1: [0, 0],
  6: [0, 180],
  3: [0, -90],
  4: [0, 90],
  2: [-90, 0],
  5: [90, 0],
};

export default function Dice({
  value,
  rollId,
  size = 56,
  ready,
  waiting,
  onRoll,
}: {
  value: number;
  rollId: number;
  size?: number;
  ready: boolean;
  waiting?: boolean;
  onRoll: () => void;
}) {
  // Each new roll adds full turns so the cube always tumbles, even on a repeat value.
  const [spin, setSpin] = useState({ rollId, count: 0 });
  if (spin.rollId !== rollId) setSpin({ rollId, count: spin.count + 1 });
  const [rx, ry] = SHOW[value] ?? SHOW[1];
  const extra = spin.count * 720;

  return (
    <button
      type="button"
      onClick={onRoll}
      disabled={!ready}
      aria-label={ready ? "Roll dice" : `Dice shows ${value}`}
      className={`relative shrink-0 rounded-2xl p-1.5 transition ${ready ? "dice-ready cursor-pointer" : "cursor-default"}`}
    >
      <span className={`block ${waiting ? "dice-shake" : ""}`} style={{ width: size, height: size, perspective: 400 }}>
        <span
          className="relative block h-full w-full"
          style={{
            transformStyle: "preserve-3d",
            transform: `translateZ(${-size / 2}px) rotateX(${rx + extra}deg) rotateY(${ry + extra}deg)`,
            transition: "transform 620ms cubic-bezier(.2,.8,.25,1)",
          }}
        >
          {[1, 2, 3, 4, 5, 6].map((face) => (
            <span
              key={face}
              className="dice-face absolute inset-0 grid grid-cols-3 grid-rows-3 rounded-[22%] p-[12%]"
              style={{ transform: `${FACE_PLACEMENT[face]} translateZ(${size / 2}px)` }}
            >
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} className="grid place-items-center">
                  {PIPS[face].includes(i) && (
                    <span
                      className="block rounded-full"
                      style={{
                        width: face === 1 ? size * 0.22 : size * 0.16,
                        height: face === 1 ? size * 0.22 : size * 0.16,
                        background: face === 1 || face === 6 ? "#c81e3a" : "#1f1147",
                      }}
                    />
                  )}
                </span>
              ))}
            </span>
          ))}
        </span>
      </span>
    </button>
  );
}
