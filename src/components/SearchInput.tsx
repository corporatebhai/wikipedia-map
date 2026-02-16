"use client";

import React, { useEffect, useState } from "react";
import { fetchSuggestions } from "@/lib/suggestions";

type Props = {
  onSubmit: (value: string) => void;
};

export default function SearchInput({ onSubmit }: Props) {
  const [value, setValue] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [show, setShow] = useState(false);

  /* ---------------- Debounce ---------------- */

  useEffect(() => {
    const timeout = setTimeout(async () => {
      if (!value) {
        setSuggestions([]);
        return;
      }

      const results = await fetchSuggestions(value);
      setSuggestions(results);
      setShow(true);
    }, 300);

    return () => clearTimeout(timeout);
  }, [value]);

  /* ---------------- Render ---------------- */

  return (
    <div className="relative w-80">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            onSubmit(value);
            setShow(false);
          }
        }}
        placeholder="Search Wikipedia..."
        className="w-full px-4 py-2 bg-gray-900 border border-white/20 rounded-lg text-white outline-none"
      />

      {show && suggestions.length > 0 && (
        <div className="absolute w-full bg-gray-900 border border-white/20 rounded-lg mt-2 max-h-60 overflow-y-auto z-50">
          {suggestions.map((item) => (
            <div
              key={item}
              onClick={() => {
                setValue(item);
                setShow(false);
                onSubmit(item);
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
