import type { Metadata } from "next";
import OnlineRoom from "@/components/online/OnlineRoom";

export const metadata: Metadata = { title: "Online room" };

export default async function RoomPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <OnlineRoom key={code} code={code.toUpperCase()} />;
}
