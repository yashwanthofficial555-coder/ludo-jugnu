import type { Metadata } from "next";
import LocalGame from "@/components/game/LocalGame";

export const metadata: Metadata = { title: "Play" };

export default function PlayPage() {
  return <LocalGame />;
}
