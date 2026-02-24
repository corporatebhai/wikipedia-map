"use client";

import { useEffect, useState } from "react";
import { fetchSuggestions } from "@/lib/suggestions";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Props = {
  value: string;
  onChange: (value: string) => void;
  onAdd: (value: string) => void;
  hideSuggestionsSignal?: number;
};

export default function SearchInput({
  value,
  onChange,
  onAdd,
  hideSuggestionsSignal = 0,
}: Props) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [lastInputSignal, setLastInputSignal] = useState(hideSuggestionsSignal);

  /* ---------------- Debounce ---------------- */

  useEffect(() => {
    const timeout = setTimeout(async () => {
      if (!value.trim()) {
        setSuggestions([]);
        return;
      }

      const results = await fetchSuggestions(value);
      setSuggestions(results);
    }, 300);

    return () => clearTimeout(timeout);
  }, [value]);

  /* ---------------- Render ---------------- */
  const showSuggestions =
    value.trim().length > 0 &&
    suggestions.length > 0 &&
    lastInputSignal === hideSuggestionsSignal;

  return (
    <div className="relative w-full">
      <Input
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setLastInputSignal(hideSuggestionsSignal);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            onAdd(value);
            setSuggestions([]);
          }
        }}
        placeholder="Add article and press Enter"
        className="h-11 border-stone-500/50 bg-[#16191a]/90 text-stone-100 placeholder:text-stone-400"
      />

      {showSuggestions && (
        <div className="absolute z-50 mt-2 max-h-64 w-full overflow-y-auto rounded-md border border-stone-600/60 bg-[#121416] shadow-2xl">
          {suggestions.map((item) => (
            <div
              key={item}
              onClick={() => {
                onAdd(item);
                setSuggestions([]);
              }}
              className={cn(
                "cursor-pointer border-b border-stone-800/90 px-3 py-2.5 text-sm text-stone-200 last:border-b-0",
                "hover:bg-stone-800/80 hover:text-stone-50"
              )}
            >
              {item}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
