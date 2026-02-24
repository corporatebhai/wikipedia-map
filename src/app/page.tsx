"use client";

import { useRef } from "react";
import WikiGraph, { WikiGraphHandle } from "@/components/WikiGraph";
import ControlPanel from "@/components/ControlPanel";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function Home() {
  const graphRef = useRef<WikiGraphHandle>(null);

  return (
    <main className="min-h-screen px-4 py-8 text-stone-100 md:px-8">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <Card className="overflow-hidden border-amber-500/30 bg-gradient-to-r from-[#141718] via-[#1a1f22] to-[#111315]">
          <CardHeader className="gap-3">
            <Badge variant="secondary" className="w-fit text-[11px] uppercase tracking-[0.14em]">
              Deep Connections
            </Badge>
            <CardTitle className="text-3xl font-semibold tracking-tight md:text-4xl">
              Wikipedia Connection Atlas
            </CardTitle>
            <CardDescription className="max-w-2xl text-stone-300">
              Drop in multiple topics, explore link expansions, and reveal where separate knowledge trails collide.
            </CardDescription>
          </CardHeader>
        </Card>

        <ControlPanel graphRef={graphRef} />

        <Card className="border-stone-700/50 bg-[#0f1213]/80">
          <CardContent className="p-3 md:p-4">
            <WikiGraph ref={graphRef} />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
