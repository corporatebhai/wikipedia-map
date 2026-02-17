"use client";

import { useEffect, useState } from "react";
import { fetchSuggestions } from "@/lib/suggestions";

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
    <div className="relative w-80">
      <input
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
        placeholder="Type page title, press Enter to add..."
        className="w-full px-4 py-2 bg-gray-900 border border-white/20 rounded-lg text-white outline-none"
      />

      {showSuggestions && (
        <div className="absolute w-full bg-gray-900 border border-white/20 rounded-lg mt-2 max-h-60 overflow-y-auto z-50">
          {suggestions.map((item) => (
            <div
              key={item}
              onClick={() => {
                onAdd(item);
                setSuggestions([]);
              }}
              className="px-4 py-2 hover:bg-gray-800 cursor-pointer text-sm text-white"
            >
              {item}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
