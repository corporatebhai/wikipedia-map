import type { DataSet } from "vis-data";
import type { GraphNode, GraphEdge } from "@/types/graph";
import LZString from "lz-string";

/* ---------------- Serialize ---------------- */

export const serializeGraph = (
  nodes: DataSet<GraphNode>,
  edges: DataSet<GraphEdge>
): string => {
  const cleanNodes = nodes.get().map((n) => ({
    id: n.id,
    label: n.label,
    value: n.value,
    level: n.level,
    color: n.color,
    parent: n.parent,
    x: n.x,
    y: n.y,
  }));

  const cleanEdges = edges.get().map((e) => ({
    id: e.id,
    from: e.from,
    to: e.to,
    color: e.color,
    level: e.level,
    selectionWidth: e.selectionWidth,
    hoverWidth: e.hoverWidth,
    width: e.width,
  }));

  const payload = {
    nodes: cleanNodes,
    edges: cleanEdges,
  };

  const json = JSON.stringify(payload);

  return LZString.compressToEncodedURIComponent(json);
};

/* ---------------- Deserialize ---------------- */

export const deserializeGraph = (
  encoded: string
): { nodes: GraphNode[]; edges: GraphEdge[] } => {
  try {
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    if (!json) return { nodes: [], edges: [] };

    const parsed = JSON.parse(json);

    const nodes: GraphNode[] = Array.isArray(parsed.nodes)
      ? parsed.nodes.map((n: Partial<GraphNode>) => ({
          id: String(n.id ?? ""),
          label: String(n.label ?? ""),
          value: typeof n.value === "number" ? n.value : 1,
          level: typeof n.level === "number" ? n.level : 0,
          color:
            n.color && typeof n.color === "object"
              ? n.color
              : { background: "#ffffff", border: "#ffffff" },
          parent: typeof n.parent === "string" ? n.parent : undefined,
          x: typeof n.x === "number" ? n.x : undefined,
          y: typeof n.y === "number" ? n.y : undefined,
        }))
      : [];

    const edges: GraphEdge[] = Array.isArray(parsed.edges)
      ? parsed.edges.map((e: Partial<GraphEdge>) => ({
          id: typeof e.id === "string" ? e.id : undefined,
          from: String(e.from ?? ""),
          to: String(e.to ?? ""),
          color:
            e.color && typeof e.color === "object"
              ? e.color
              : { color: "#d1d5db" },
          level: typeof e.level === "number" ? e.level : 1,
          selectionWidth:
            typeof e.selectionWidth === "number" ? e.selectionWidth : 2,
          hoverWidth: typeof e.hoverWidth === "number" ? e.hoverWidth : 0,
          width: typeof e.width === "number" ? e.width : undefined,
        }))
      : [];

    return { nodes, edges };
  } catch {
    return { nodes: [], edges: [] };
  }
};
