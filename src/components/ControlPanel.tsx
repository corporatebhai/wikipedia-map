"use client";

import type { WikiGraphHandle } from "./WikiGraph";
import SearchInput from "@/components/SearchInput";


type Props = {
  graphRef: React.RefObject<WikiGraphHandle | null>;
};

export default function ControlPanel({ graphRef }: Props) {
  const handleRandom = async () => {
    await graphRef.current?.goRandom();
  };

  const handleClear = () => {
    graphRef.current?.clear();
  };

  return (
    <div className="w-full flex flex-col md:flex-row gap-3 p-4 bg-white/5 backdrop-blur rounded-lg border border-white/10">
      <SearchInput
        onSubmit={(value) => {
          graphRef.current?.go([value]);
        }}
      />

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
