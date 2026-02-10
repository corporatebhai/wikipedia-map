"use client";

import { useEffect, useRef, useState } from "react";
import { fetchNearbyPages, GeoSearchResult } from "@/lib/wikipedia";

const WikipediaMap = () => {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [data, setData] = useState<GeoSearchResult[]>([]);
  const [selected, setSelected] = useState<GeoSearchResult | null>(null);

  // Fetch data ONCE
  useEffect(() => {
    fetchNearbyPages(37.786971, -122.399677).then(setData);
  }, []);

  // Render map imperatively
  useEffect(() => {
    if (!mapRef.current || data.length === 0) return;

    const mapEl = mapRef.current;
    mapEl.innerHTML = ""; // clear old render

    data.forEach((item) => {
      const node = document.createElement("div");

      node.className =
        "absolute w-2 h-2 rounded-full bg-blue-400 cursor-pointer hover:scale-125 transition";

      // Example positioning logic (same idea as your original code)
      node.style.left = `${item.lon % 100}%`;
      node.style.top = `${item.lat % 100}%`;

      node.onclick = () => setSelected(item);

      mapEl.appendChild(node);
    });
  }, [data]);

  return (
    <div className="space-y-4">
      <div
        ref={mapRef}
        className="relative w-full h-[70vh] rounded-lg border border-white/20 overflow-hidden"
      />

      {selected && (
        <div className="text-sm bg-white/5 p-3 rounded-lg">
          <strong>{selected.title}</strong>
          <div>Lat: {selected.lat}</div>
          <div>Lon: {selected.lon}</div>
        </div>
      )}
    </div>
  );
};

export default WikipediaMap;
