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

/* -------------------------------------------------- */
/* Component                                          */
/* -------------------------------------------------- */

const WikiGraph = forwardRef<WikiGraphHandle>((_, ref) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const networkRef = useRef<Network | null>(null);

  const [progress, setProgress] = useState<number | null>(null);

  const nodes = useMemo(() => new DataSet<GraphNode>(), []);
  const edges = useMemo(() => new DataSet<GraphEdge>(), []);
  const ctxRef = useRef<GraphContext | null>(null);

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

  /* -------------------------------------------------- */
  /* Expand Node                                       */
  /* -------------------------------------------------- */

  const expandNode = useCallback(async (nodeId: string) => {
    const decoded = decodeURIComponent(nodeId.replace(/_/g, " "));

    const result = await getSubPages(decoded, getNormalizedId);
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
  }, [edges, getCtx, nodes]);

  /* -------------------------------------------------- */
  /* Imperative API                                    */
  /* -------------------------------------------------- */

  const clear = () => {
    const ctx = getCtx();
    nodes.clear();
    edges.clear();
    ctx.startpages = [];
    ctx.selectedNode = null;
  };

  const go = async (inputs: string[]) => {
    const ctx = getCtx();
    clear();

    for (const input of inputs) {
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
  }, [edges, nodes]);

  /* -------------------------------------------------- */
  /* Render                                             */
  /* -------------------------------------------------- */

  return (
    <div className="relative w-full h-[85vh] border border-white/20 rounded-lg overflow-hidden">
      <div ref={containerRef} className="w-full h-full" />

      {progress !== null && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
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
    </div>
  );
});

WikiGraph.displayName = "WikiGraph";

export default WikiGraph;
