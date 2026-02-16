"use client";

import { useRef } from "react";
import WikiGraph, { WikiGraphHandle } from "@/components/WikiGraph";
import ControlPanel from "@/components/ControlPanel";

export default function Home() {
  const graphRef = useRef<WikiGraphHandle>(null);

  return (
    <main className="min-h-screen bg-black text-white p-6 space-y-6">
      <h1 className="text-3xl font-bold">
        Wikipedia Map
      </h1>

      <ControlPanel graphRef={graphRef} />

      <WikiGraph ref={graphRef} />
    </main>
  );
}
