import type { GraphContext, GraphNode, GraphEdge } from "@/types/graph";

/* ---------------- Rename node ---------------- */

export function renameNode(
  ctx: GraphContext,
  oldId: string,
  newName: string,
  getNormalizedId: (v: string) => string,
  wordwrap: (v: string, n: number) => string
): string {
  const oldNode = ctx.nodes.get(oldId);
  if (!oldNode) return oldId;
  const newId = getNormalizedId(newName);

  if (newId === oldId) return oldId;

  ctx.edges.update([
    ...ctx.edges.get({ filter: e => e.from === oldId }).map(e => ({ ...e, from: newId })),
    ...ctx.edges.get({ filter: e => e.to === oldId }).map(e => ({ ...e, to: newId })),
  ]);

  if (ctx.nodes.get(newId)) {
    ctx.nodes.remove(oldId);
    ctx.nodes.update({ id: newId, label: newName });
  } else {
    ctx.nodes.remove(oldId);
    ctx.nodes.add({
      ...oldNode,
      id: newId,
      label: wordwrap(newName, oldNode.level === 0 ? 20 : 15),
    });
  }

  ctx.nodes.update(
    ctx.nodes.get({ filter: n => n.parent === oldId })
      .map(n => ({ ...n, parent: newId }))
  );

  if (ctx.selectedNode === oldId) ctx.selectedNode = newId;
  ctx.tracenodes = ctx.tracenodes.map(id => id === oldId ? newId : id);
  ctx.startpages = ctx.startpages.map(id => id === oldId ? newId : id);

  return newId;
}

/* ---------------- Expand node ---------------- */

export function expandNodeCallback(
  ctx: GraphContext,
  page: string,
  subpages: string[],
  helpers: {
    getSpawnPosition: (id: string) => [number, number];
    getNormalizedId: (v: string) => string;
    wordwrap: (v: string, n: number) => string;
    getColor: (lvl: number) => GraphNode["color"];
    getEdgeColor: (lvl: number) => GraphEdge["color"];
    getEdgeConnecting: (a: string, b: string) => GraphEdge | undefined;
  }
) {
  const node = ctx.nodes.get(page);
  if (!node) return;
  const level = node.level + 1;

  const [x, y] = helpers.getSpawnPosition(page);

  const subnodes: GraphNode[] = [];
  const newedges: GraphEdge[] = [];

  for (const subpage of subpages) {
    const subId = helpers.getNormalizedId(subpage);

    if (!ctx.nodes.get(subId)) {
      subnodes.push({
        id: subId,
        label: helpers.wordwrap(decodeURIComponent(subpage), 15),
        value: 1,
        level,
        color: helpers.getColor(level),
        parent: page,
        x,
        y,
      });
    }

    if (!helpers.getEdgeConnecting(page, subId)) {
      newedges.push({
        from: page,
        to: subId,
        color: helpers.getEdgeColor(level),
        level,
        selectionWidth: 2,
        hoverWidth: 0,
      });
    }
  }

  ctx.nodes.add(subnodes);
  ctx.edges.add(newedges);
}

/* ---------------- Traceback logic ---------------- */

export function getTraceBackNodes(ctx: GraphContext, node: string): string[] {
  let current = node;
  const path: string[] = [];
  let iterations = 0;

  while (true) {
    path.push(current);
    if (ctx.startpages.includes(current)) break;
    const parent = ctx.nodes.get(current)?.parent;
    if (!parent) return [];
    current = parent;
    if (++iterations > 100) return [];
  }

  return path;
}

export function getTraceBackEdges(
  ctx: GraphContext,
  nodes: string[],
  getEdgeConnecting: (a: string, b: string) => GraphEdge | undefined
): GraphEdge[] {
  const path: GraphEdge[] = [];
  nodes.reverse();
  for (let i = 0; i < nodes.length - 1; i++) {
    const edge = getEdgeConnecting(nodes[i], nodes[i + 1]);
    if (edge) path.push(edge);
  }
  return path;
}

/* ---------------- Highlight / reset ---------------- */

export function resetProperties(
  ctx: GraphContext,
  helpers: {
    colorNodes: (n: Array<GraphNode | null>, s: number) => void;
    edgesWidth: (e: Array<GraphEdge | null>, w: number) => void;
    getEdgeColor: (lvl: number) => GraphEdge["color"];
  }
) {
  if (!ctx.isReset) {
    ctx.selectedNode = null;

    helpers.colorNodes(ctx.tracenodes.map((id) => ctx.nodes.get(id) ?? null), 0);

    ctx.traceedges.forEach((edge) => {
      edge.color = helpers.getEdgeColor(edge.level);
    });
    helpers.edgesWidth(ctx.traceedges, 1);

    ctx.tracenodes = [];
    ctx.traceedges = [];
  }
}

export function traceBack(
  ctx: GraphContext,
  node: string,
  helpers: {
    colorNodes: (n: Array<GraphNode | null>, s: number) => void;
    edgesWidth: (e: Array<GraphEdge | null>, w: number) => void;
    getEdgeConnecting: (a: string, b: string) => GraphEdge | undefined;
    getEdgeColor: (lvl: number) => GraphEdge["color"];
  }
) {
  if (node !== ctx.selectedNode) {
    resetProperties(ctx, helpers);

    ctx.selectedNode = node;
    ctx.tracenodes = getTraceBackNodes(ctx, node);
    ctx.traceedges = getTraceBackEdges(ctx, ctx.tracenodes, helpers.getEdgeConnecting);

    helpers.colorNodes(ctx.tracenodes.map((id) => ctx.nodes.get(id) ?? null), 1);

    ctx.traceedges.forEach((edge) => {
      edge.color = { inherit: "to" };
    });
    helpers.edgesWidth(ctx.traceedges, 5);
  }
}
