import type { Network } from "vis-network";
import type { GraphContext, GraphNode, GraphEdge } from "@/types/graph";
import {
  traceBack,
  resetProperties,
} from "@/lib/graph";

export function bindNetworkEvents(
  network: Network,
  ctx: GraphContext,
  helpers: {
    expandNode: (id: string) => void | Promise<void>;
    unwrap: (v: string) => string;
    colorNodes: (n: Array<GraphNode | null>, s: number) => void;
    edgesWidth: (e: Array<GraphEdge | null>, w: number) => void;
    getEdgeConnecting: (a: string, b: string) => GraphEdge | undefined;
    getEdgeColor: (lvl: number) => GraphEdge["color"];
  }
) {
  const isTouchDevice =
    typeof window !== "undefined" &&
    ("ontouchstart" in window || navigator.maxTouchPoints > 0);

  /* ---------------- Expand ---------------- */

  const expandEvent = (params: { nodes: string[] }) => {
    if (params.nodes.length) {
      const page = params.nodes[0];
      helpers.expandNode(page);
    }
  };

  /* ---------------- Trace ---------------- */

  const mobileTraceEvent = (params: { nodes: string[] }) => {
    if (params.nodes.length) {
      const page = params.nodes[0];
      traceBack(ctx, page, {
        colorNodes: helpers.colorNodes,
        edgesWidth: helpers.edgesWidth,
        getEdgeConnecting: helpers.getEdgeConnecting,
        getEdgeColor: helpers.getEdgeColor,
      });
    } else {
      resetProperties(ctx, {
        colorNodes: helpers.colorNodes,
        edgesWidth: helpers.edgesWidth,
        getEdgeColor: helpers.getEdgeColor,
      });
    }
  };

  /* ---------------- Open Wiki ---------------- */

  const openPageEvent = (params: { nodes: string[] }) => {
    if (params.nodes.length) {
      const nodeid = params.nodes[0];
      const node = ctx.nodes.get(nodeid);
      if (!node) return;

      // If node is an array, get the first element
      const singleNode = Array.isArray(node) ? node[0] : node;
      if (!singleNode) return;

      const page = encodeURIComponent(
        helpers.unwrap(singleNode.label)
      );

      const url = `https://en.wikipedia.org/wiki/${page}`;
      window.open(url, "_blank");
    }
  };

  /* ---------------- Device-specific bindings ---------------- */

  if (isTouchDevice) {
    network.on("click", expandEvent);
    network.on("hold", mobileTraceEvent);
  } else {
    network.on("click", expandEvent);
    network.on("selectNode", expandEvent);

    network.on("hoverNode", (params: { node: string }) =>
      traceBack(ctx, params.node, {
        colorNodes: helpers.colorNodes,
        edgesWidth: helpers.edgesWidth,
        getEdgeConnecting: helpers.getEdgeConnecting,
        getEdgeColor: helpers.getEdgeColor,
      })
    );

    network.on("blurNode", () =>
      resetProperties(ctx, {
        colorNodes: helpers.colorNodes,
        edgesWidth: helpers.edgesWidth,
        getEdgeColor: helpers.getEdgeColor,
      })
    );
  }

  network.on("doubleClick", openPageEvent);
}
