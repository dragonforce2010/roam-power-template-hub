/**
 * Inserts a template's content at the target: an empty target is replaced by the first
 * block; otherwise blocks go after it (or under it). Fresh uids, properties copied, one Undo.
 */
import type { Graph, TreeNode } from "./core/graph";
import { CURSOR, fillText, type Context } from "./variables";

export type InsertMode = "after" | "children";

export interface InsertRecord {
  targetUid: string;
  targetIsPage: boolean;
  before: string;
  beforeHeading: number | null;
  reused: boolean;
  roots: string[];
  cursor: { uid: string; offset: number } | null;
}

export async function insertTemplate(graph: Graph, content: TreeNode[], targetUid: string, mode: InsertMode, values: Record<string, string>, ctx: Context): Promise<InsertRecord> {
  const isPage = graph.isPage(targetUid);
  const target = isPage ? null : graph.block(targetUid);
  if (!isPage && !target) throw new Error("The target block no longer exists.");
  const record: InsertRecord = { targetUid, targetIsPage: isPage, before: target?.string ?? "", beforeHeading: target?.heading ?? null, reused: false, roots: [], cursor: null };

  const write = async (parent: string, order: number | "last", node: TreeNode, existing?: string): Promise<string> => {
    const filled = fillText(node.string, values, ctx);
    const offset = filled.indexOf(CURSOR);
    const text = filled.split(CURSOR).join("");
    const props = { ...(node.heading ? { heading: node.heading } : {}), ...(node.viewType ? { viewType: node.viewType } : {}), ...(node.textAlign ? { textAlign: node.textAlign } : {}), open: node.open };
    let uid: string;
    if (existing) {
      uid = existing;
      await graph.updateBlock(uid, { string: text, ...props });
    } else uid = await graph.createBlock(parent, order, { string: text, ...props });
    if (offset >= 0 && !record.cursor) record.cursor = { uid, offset };
    for (const child of node.children) {
      const childUid = await write(uid, "last", child);
      if (existing) record.roots.push(childUid);
    }
    return uid;
  };

  if (isPage) {
    for (const node of content) record.roots.push(await write(targetUid, "last", node));
    return record;
  }
  let rest = content;
  if (target && !target.string.trim() && content.length) {
    record.reused = true;
    await write("", "last", content[0], targetUid);
    rest = content.slice(1);
  } else if (mode === "children") {
    for (const node of content) record.roots.push(await write(targetUid, "last", node));
    return record;
  }
  let order = target!.order + 1;
  for (const node of rest) record.roots.push(await write(target!.parentUid!, order++, node));
  return record;
}

export async function undoInsert(graph: Graph, record: InsertRecord): Promise<void> {
  for (const uid of [...record.roots].reverse()) if (graph.block(uid)) await graph.deleteBlock(uid);
  if (record.reused && graph.block(record.targetUid)) await graph.updateBlock(record.targetUid, { string: record.before, heading: record.beforeHeading ?? 0 });
}
