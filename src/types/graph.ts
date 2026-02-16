import type { DataSet } from "vis-data";

export type NodeColor = {
  background: string;
  border: string;
};

export type GraphNode = {
  id: string;
  label: string;
  value: number;
  level: number;
  color: NodeColor;
  parent?: string;
  x?: number;
  y?: number;
};

export type GraphEdgeColor =
  | { color: string }
  | { inherit: "to" };

export type GraphEdge = {
  id?: string;
  from: string;
  to: string;
  color: GraphEdgeColor;
  level: number;
  selectionWidth: number;
  hoverWidth: number;
  width?: number;
};

export type GraphContext = {
  nodes: DataSet<GraphNode>;
  edges: DataSet<GraphEdge>;

  selectedNode: string | null;
  tracenodes: string[];
  traceedges: GraphEdge[];
  startpages: string[];

  isReset: boolean;
};
