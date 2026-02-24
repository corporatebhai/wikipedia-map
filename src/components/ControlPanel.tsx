"use client";

import { useState } from "react";
import type { WikiGraphHandle } from "./WikiGraph";
import SearchInput from "@/components/SearchInput";
import { getNormalizedId } from "@/lib/helpers";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";


type Props = {
  graphRef: React.RefObject<WikiGraphHandle | null>;
};

export default function ControlPanel({ graphRef }: Props) {
  const [input, setInput] = useState("");
  const [selectedPages, setSelectedPages] = useState<string[]>([]);
  const [hideSuggestionsSignal, setHideSuggestionsSignal] = useState(0);

  const addPage = (value: string) => {
    const page = value.trim();
    if (!page) return;

    const id = getNormalizedId(page);
    setSelectedPages((prev) => {
      if (prev.some((p) => getNormalizedId(p) === id)) {
        return prev;
      }
      return [...prev, page];
    });
    setInput("");
  };

  const removePage = (value: string) => {
    const id = getNormalizedId(value);
    setSelectedPages((prev) =>
      prev.filter((p) => getNormalizedId(p) !== id)
    );
  };

  const handleGo = async () => {
    const typedPages = input
      .split(/[,\n;]/g)
      .map((p) => p.trim())
      .filter(Boolean);

    const pages = Array.from(
      new Map(
        [...selectedPages, ...typedPages].map((page) => [
          getNormalizedId(page),
          page,
        ])
      ).values()
    );

    if (pages.length === 0 || !graphRef.current) return;

    await graphRef.current.go(pages);
    setInput("");
    setHideSuggestionsSignal((n) => n + 1);
  };

  const handleRandom = async () => {
    await graphRef.current?.goRandom();
  };

  const handleClear = () => {
    setInput("");
    setSelectedPages([]);
    graphRef.current?.clear();
  };

  return (
    <Card className="border-stone-700/40 bg-[#0d0f11]/70">
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
          <div className="flex-1">
            <SearchInput
              value={input}
              onChange={setInput}
              onAdd={addPage}
              hideSuggestionsSignal={hideSuggestionsSignal}
            />
          </div>

          <div className="grid grid-cols-2 gap-2 lg:flex lg:flex-nowrap">
            <Button
              onClick={() => void handleGo()}
              className="bg-stone-100 text-stone-900 hover:bg-stone-200"
            >
              Map Links
            </Button>
            <Button onClick={handleRandom} variant="secondary">
              Random Seed
            </Button>
            <Button onClick={handleClear} variant="destructive">
              Reset
            </Button>
            <Button onClick={() => graphRef.current?.saveGraph()} variant="outline">
              Save Graph
            </Button>
          </div>
        </div>

        <p className="text-xs uppercase tracking-[0.12em] text-stone-400">
          Enter multiple topics and map how they intersect
        </p>

        {selectedPages.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {selectedPages.map((page) => (
              <Badge
                key={getNormalizedId(page)}
                className="cursor-pointer bg-[#1d2124] text-stone-100 border-stone-600/60 hover:bg-[#2b3136]"
                onClick={() => removePage(page)}
                title="Remove topic"
              >
                {page} ×
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
