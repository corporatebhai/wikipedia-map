"use client";


import {
  useEffect,
  useRef,
  forwardRef,
  useImperativeHandle,
  useState,
  useMemo,
  useCallback,
} from "react";

import {
  getNormalizedId,
  colorNodes,
  edgesWidth,
  getEdgeConnecting as getEdgeConnectingHelper,
  getEdgeColor,
  unwrap,
  wordwrap,
  getColor,
  getSpawnPosition,
} from "@/lib/helpers";

import { DataSet } from "vis-data";
import { Network } from "vis-network";

import type { GraphNode, GraphEdge, GraphContext } from "@/types/graph";

import { getSubPages, getRandomArticle } from "@/lib/wikipedia";
import { expandNodeCallback } from "@/lib/graph";
import { bindNetworkEvents } from "@/lib/bindings";
import { serializeGraph, deserializeGraph } from "@/lib/serialization";

/* -------------------------------------------------- */
/* Types exposed to ControlPanel                      */
/* -------------------------------------------------- */

export type WikiGraphHandle = {
  go: (pages: string[]) => Promise<void>;
  goRandom: () => Promise<void>;
  clear: () => void;
  saveGraph: () => void;
};

const connectionKey = (a: string, b: string): string =>
  [a, b].sort().join("::");

const toTitle = (id: string): string =>
  decodeURIComponent(id).replace(/_/g, " ");

function areNodesConnectedUndirected(
  from: string,
  to: string,
  adjacency: Map<string, Set<string>>
): string[] | null {
  if (from === to) return [from];
  const visited = new Set<string>([from]);
  const queue = [from];
  const parent = new Map<string, string | null>([[from, null]]);

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) continue;

    const next = adjacency.get(current);
    if (!next) continue;

    for (const node of next) {
      if (!visited.has(node)) {
        visited.add(node);
        parent.set(node, current);
        if (node === to) {
          const path: string[] = [];
          let cursor: string | null = node;
          while (cursor) {
            path.push(cursor);
            cursor = parent.get(cursor) ?? null;
          }
          return path.reverse();
        }
        queue.push(node);
      }
    }
  }

  return null;
}

/* -------------------------------------------------- */
/* Component                                          */
/* -------------------------------------------------- */

const WikiGraph = forwardRef<WikiGraphHandle>((_, ref) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const networkRef = useRef<Network | null>(null);

  const [progress, setProgress] = useState<number | null>(null);
  const [connectionToast, setConnectionToast] = useState<{
    a: string;
    b: string;
  } | null>(null);

  const nodes = useMemo(() => new DataSet<GraphNode>(), []);
  const edges = useMemo(() => new DataSet<GraphEdge>(), []);
  const ctxRef = useRef<GraphContext | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);
  const announcedConnectionsRef = useRef<Set<string>>(new Set());

  const getCtx = useCallback((): GraphContext => {
    if (!ctxRef.current) {
      ctxRef.current = {
        nodes,
        edges,
        selectedNode: null,
        tracenodes: [],
        traceedges: [],
        startpages: [],
        isReset: false,
      };
    }
    return ctxRef.current;
  }, [edges, nodes]);

  const showConnectionToast = useCallback((a: string, b: string) => {
    setConnectionToast({ a: toTitle(a), b: toTitle(b) });
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = window.setTimeout(() => {
      setConnectionToast(null);
    }, 2000);
  }, []);

  const checkStartPageConnections = useCallback((ctx: GraphContext) => {
    if (ctx.startpages.length < 2) return;

    const adjacency = new Map<string, Set<string>>();
    const allEdges = edges.get();

    for (const edge of allEdges) {
      const fromNeighbors = adjacency.get(edge.from) ?? new Set<string>();
      fromNeighbors.add(edge.to);
      adjacency.set(edge.from, fromNeighbors);

      const toNeighbors = adjacency.get(edge.to) ?? new Set<string>();
      toNeighbors.add(edge.from);
      adjacency.set(edge.to, toNeighbors);
    }

    for (let i = 0; i < ctx.startpages.length - 1; i++) {
      for (let j = i + 1; j < ctx.startpages.length; j++) {
        const a = ctx.startpages[i];
        const b = ctx.startpages[j];
        const key = connectionKey(a, b);

        if (announcedConnectionsRef.current.has(key)) continue;
        const path = areNodesConnectedUndirected(a, b, adjacency);
        if (!path) continue;

        announcedConnectionsRef.current.add(key);
        const connectorNodeId =
          path.length > 2 ? path[Math.floor(path.length / 2)] : path[0];
        const connectorNode = nodes.get(connectorNodeId);
        if (connectorNode) {
          nodes.update({
            ...connectorNode,
            color: {
              background: "#ef4444",
              border: "#fecaca",
            },
          });
        }
        showConnectionToast(a, b);
        return;
      }
    }
  }, [edges, nodes, showConnectionToast]);

  /* -------------------------------------------------- */
  /* Expand Node                                       */
  /* -------------------------------------------------- */

  const expandNode = useCallback(async (nodeId: string) => {
    const decoded = decodeURIComponent(nodeId.replace(/_/g, " "));

    let result;
    try {
      result = await getSubPages(decoded, getNormalizedId);
    } catch {
      return;
    }
    const ctx = getCtx();

    expandNodeCallback(
      ctx,
      nodeId,
      result.links,
      {
        getSpawnPosition: () =>
          getSpawnPosition(nodes, nodeId),
        getNormalizedId,
        wordwrap,
        getColor,
        getEdgeColor,
        getEdgeConnecting: (a: string, b: string) =>
          getEdgeConnectingHelper(edges, a, b),
      }
    );

    checkStartPageConnections(ctx);
  }, [checkStartPageConnections, edges, getCtx, nodes]);

  /* -------------------------------------------------- */
  /* Imperative API                                    */
  /* -------------------------------------------------- */

  const clear = () => {
    const ctx = getCtx();
    nodes.clear();
    edges.clear();
    announcedConnectionsRef.current.clear();
    setConnectionToast(null);
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = null;
    }
    ctx.startpages = [];
    ctx.selectedNode = null;
  };

  const go = async (inputs: string[]) => {
    const ctx = getCtx();
    clear();

    const uniqueInputs = Array.from(
      new Set(inputs.map((input) => getNormalizedId(input)))
    ).map((id) => decodeURIComponent(id).replace(/_/g, " "));

    for (const input of uniqueInputs) {
      const id = getNormalizedId(input);

      nodes.add({
        id,
        label: wordwrap(input, 20),
        value: 2,
        level: 0,
        color: getColor(0),
        parent: id,
      });

      ctx.startpages.push(id);
    }

    if (networkRef.current && uniqueInputs.length > 0) {
      requestAnimationFrame(() => {
        networkRef.current?.fit({
          animation: {
            duration: 450,
            easingFunction: "easeInOutQuad",
          },
        });
      });
    }
  };

  const goRandom = async () => {
    const title = await getRandomArticle();
    await go([title]);
  };

  const saveGraph = () => {
    const encoded = serializeGraph(nodes, edges);

    const url = new URL(window.location.href);
    url.searchParams.set("graph", encoded);

    window.history.replaceState({}, "", url.toString());
  };

  useImperativeHandle(ref, () => ({
    go,
    goRandom,
    clear,
    saveGraph,
  }));

  /* -------------------------------------------------- */
  /* Initialize Network                                */
  /* -------------------------------------------------- */

  useEffect(() => {
    if (!containerRef.current) return;
    if (networkRef.current) return;
    const ctx = getCtx();

    const network = new Network(
      containerRef.current,
      { nodes, edges },
      {
        interaction: { hover: true },
        physics: {
          stabilization: {
            enabled: true,
            iterations: 1000,
          },
        },
        nodes: {
          shape: "dot",
          font: {
            color: "#ffffff",
            size: 15,
            face: "Arial",
            strokeColor: "#111827",
            strokeWidth: 3,
          },
          shadow: {
            enabled: true,
            color: "rgba(255,255,255,0.85)",
            size: 22,
            x: 0,
            y: 0,
          },
          scaling: {
            min: 20,
            max: 30,
            label: {
              min: 14,
              max: 30,
            },
          },
        },
      }
    );

    networkRef.current = network;

    /* ---------------- Progress Events ---------------- */

    network.on(
      "stabilizationProgress",
      (params: { iterations: number; total: number }) => {
        const percent = Math.round(
          (params.iterations / params.total) * 100
        );
        setProgress(percent);
      }
    );

    network.on("stabilizationIterationsDone", () => {
      setProgress(100);

      setTimeout(() => {
        setProgress(null);
      }, 500);
    });
    bindNetworkEvents(network, ctx, {
      expandNode,
      unwrap,
      colorNodes,
      edgesWidth,
      getEdgeColor,
      getEdgeConnecting: (a: string, b: string) =>
        getEdgeConnectingHelper(edges, a, b),
    });

    return () => {
      if (toastTimeoutRef.current) {
        window.clearTimeout(toastTimeoutRef.current);
      }
      network.destroy();
      networkRef.current = null;
    };
  }, [edges, expandNode, getCtx, nodes]);

  /* -------------------------------------------------- */
  /* Auto Load Serialized Graph From URL               */
  /* -------------------------------------------------- */

  useEffect(() => {
    if (!networkRef.current) return;

    const params = new URLSearchParams(window.location.search);
    const encoded = params.get("graph");

    if (!encoded) return;

    const { nodes: loadedNodes, edges: loadedEdges } =
      deserializeGraph(encoded);

    nodes.clear();
    edges.clear();

    nodes.add(loadedNodes);
    edges.add(loadedEdges);

    if (!ctxRef.current) {
      ctxRef.current = {
        nodes,
        edges,
        selectedNode: null,
        tracenodes: [],
        traceedges: [],
        startpages: [],
        isReset: false,
      };
    }
    const ctx = ctxRef.current;
    ctx.startpages = loadedNodes
      .filter((node) => node.level === 0)
      .map((node) => node.id);

    requestAnimationFrame(() => {
      networkRef.current?.fit({
        animation: {
          duration: 350,
          easingFunction: "easeInOutQuad",
        },
      });
    });
  }, [edges, nodes]);

  /* -------------------------------------------------- */
  /* Render                                             */
  /* -------------------------------------------------- */

  return (
    <div className="relative h-[78vh] w-full overflow-hidden rounded-lg border border-stone-700/40 bg-[#090b0c]">
      <div ref={containerRef} className="w-full h-full" />

      {progress !== null && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 pointer-events-none">
          <div className="w-80 bg-gray-900 p-6 rounded-xl shadow-xl border border-white/10">
            <div className="text-white text-sm mb-3 text-center">
              Stabilizing graph... {progress}%
            </div>

            <div className="w-full h-2 bg-gray-700 rounded overflow-hidden">
              <div
                className="h-full bg-blue-500 transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {connectionToast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 pointer-events-none">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-emerald-400/30 blur-xl animate-pulse" />
            <div className="relative px-5 py-3 rounded-full border border-emerald-300/60 bg-emerald-500/20 backdrop-blur-md text-emerald-100 text-sm shadow-lg">
              Connected: {connectionToast.a} + {connectionToast.b}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

WikiGraph.displayName = "WikiGraph";

export default WikiGraph;
