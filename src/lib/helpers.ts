import type { DataSet } from "vis-data";
import type { GraphNode, GraphEdge } from "@/types/graph";

/* ---------------- Normalization ---------------- */

export const getNormalizedId = (value: string): string =>
  encodeURIComponent(value.trim().replace(/ /g, "_"));

export const unwrap = (value: string): string =>
  value.replace(/\n/g, " ");

/* ---------------- Word Wrap ---------------- */

export const wordwrap = (str: string, width: number): string =>
  str.replace(
    new RegExp(`(?![^\\n]{1,${width}}$)([^\\n]{1,${width}})\\s`, "g"),
    "$1\n"
  );

/* ---------------- Color Logic ---------------- */

const lightenHex = (hex: string, percent: number) => {
  const num = parseInt(hex.replace("#", ""), 16);
  const amt = Math.round(2.55 * percent);

  const R = (num >> 16) + amt;
  const G = ((num >> 8) & 0x00ff) + amt;
  const B = (num & 0x0000ff) + amt;

  return (
    "#" +
    (
      0x1000000 +
      (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
      (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
      (B < 255 ? (B < 1 ? 0 : B) : 255)
    )
      .toString(16)
      .slice(1)
  );
};

export const getColor = (level: number) => {
  const baseColors = ["#ff9800", "#1e88e5", "#43a047", "#8e24aa"];
  const base = baseColors[level % baseColors.length];

  return {
    background: base,
    border: lightenHex(base, -20),
  };
};

export const getEdgeColor = (level: number) => ({
  color: lightenHex("#ffffff", -10 * level),
});

/* ---------------- Graph Helpers ---------------- */

export const getSpawnPosition = (
  nodes: DataSet<GraphNode>,
  parentId: string
): [number, number] => {
  const parent = nodes.get(parentId);
  if (!parent) return [0, 0];

  const jitter = () => (Math.random() - 0.5) * 50;

  return [
    (parent.x ?? 0) + jitter(),
    (parent.y ?? 0) + jitter(),
  ];
};

export const getEdgeConnecting = (
  edges: DataSet<GraphEdge>,
  from: string,
  to: string
): GraphEdge | undefined =>
  edges.get({
    filter: (e) => e.from === from && e.to === to,
  })[0];





export function colorNodes(
  nodes: Array<GraphNode | null>,
  level: number
) {
  nodes.forEach((node) => {
    if (!node) return;

    node.color = getColor(level);
  });
}

export function edgesWidth(
  edges: Array<GraphEdge | null>,
  width: number
) {
  edges.forEach((edge) => {
    if (!edge) return;

    edge.width = width;
  });
}

