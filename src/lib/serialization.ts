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
    level: n.level,
    x: n.x,
    y: n.y,
  }));

  const cleanEdges = edges.get().map((e) => ({
    id: e.id,
    from: e.from,
    to: e.to,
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

    return {
      nodes: parsed.nodes,
      edges: parsed.edges,
    };
  } catch {
    return { nodes: [], edges: [] };
  }
};
