"use client";

import { useState } from "react";
import type { WikiGraphHandle } from "./WikiGraph";
import SearchInput from "@/components/SearchInput";
import { getNormalizedId } from "@/lib/helpers";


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
    <div className="w-full flex flex-col md:flex-row gap-3 p-4 bg-white/5 backdrop-blur rounded-lg border border-white/10">
      <div className="flex-1 space-y-2">
        {selectedPages.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {selectedPages.map((page) => (
              <button
                key={getNormalizedId(page)}
                onClick={() => removePage(page)}
                className="px-3 py-1 rounded-full bg-blue-600/80 hover:bg-blue-500 text-xs text-white border border-blue-300/30"
                title="Remove"
              >
                {page} ×
              </button>
            ))}
          </div>
        )}

        <SearchInput
          value={input}
          onChange={setInput}
          onAdd={addPage}
          hideSuggestionsSignal={hideSuggestionsSignal}
        />
      </div>

      <button
        onClick={() => void handleGo()}
        className="px-4 py-2 rounded bg-blue-600 hover:bg-blue-700 transition"
      >
        Go
      </button>

      <button
        onClick={handleRandom}
        className="px-4 py-2 rounded bg-purple-600 hover:bg-purple-700 transition"
      >
        Random
      </button>

      <button
        onClick={handleClear}
        className="px-4 py-2 rounded bg-red-600 hover:bg-red-700 transition"
      >
        Clear
      </button>

      <button
        onClick={() => graphRef.current?.saveGraph()}
        className="bg-purple-600 hover:bg-purple-700 px-3 py-2 rounded"
      >
        Save Graph
      </button>
    </div>
  );
}
