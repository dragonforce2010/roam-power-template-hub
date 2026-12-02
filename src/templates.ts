/**
 * Templates come from Roam's native places — top-level blocks of `roam/templates`, blocks
 * tagged #roam/templates — plus category pages `roam/templates/<Category>/<Sub>`.
 * A template is a block: its text (minus the tag) is the name, its children the content.
 */
import type { Graph, PageInfo, TreeNode } from "./core/graph";
import { removePageRef, visibleText } from "./core/roam-syntax";

export const ROOT = "roam/templates";

export interface Template {
  uid: string;
  name: string;
  category: string[];
  firstLine: string;
  size: number;
}

const count = (node: TreeNode): number => node.children.reduce((n, c) => n + 1 + count(c), 0);

function toTemplate(graph: Graph, uid: string, category: string[]): Template | null {
  const tree = graph.tree(uid, 3);
  if (!tree || /^[^:\n`]+::/.test(tree.string)) return null; // attributes on a category page are not templates
  const name = visibleText(removePageRef(tree.string, ROOT)).trim();
  if (!name) return null;
  const full = graph.tree(uid);
  return { uid, name, category, firstLine: visibleText(tree.children[0]?.string ?? ""), size: full ? count(full) : 0 };
}

export function collectTemplates(graph: Graph, pages: PageInfo[] = graph.allPages()): Template[] {
  const out: Template[] = [];
  const seen = new Set<string>();
  const push = (t: Template | null) => {
    if (t && !seen.has(t.uid)) {
      seen.add(t.uid);
      out.push(t);
    }
  };
  const categoryPages = pages.filter((p) => p.title === ROOT || p.title.startsWith(`${ROOT}/`)).sort((a, b) => a.title.localeCompare(b.title));
  for (const page of categoryPages) {
    const category = page.title === ROOT ? [] : page.title.slice(ROOT.length + 1).split("/").map((s) => s.trim()).filter(Boolean);
    for (const block of graph.children(page.uid)) push(toTemplate(graph, block.uid, category));
  }
  const rootUid = graph.pageUidByTitle(ROOT);
  if (rootUid) for (const uid of graph.referencingBlocks(rootUid)) push(toTemplate(graph, uid, []));
  return out;
}

export const label = (t: Template) => [...t.category, t.name].join(" › ");

export function searchTemplates(templates: Template[], query: string, favorites: string[], recents: string[]): Template[] {
  const q = query.trim().toLowerCase();
  const scored = templates
    .map((t) => {
      const name = t.name.toLowerCase();
      const cat = t.category.join(" ").toLowerCase();
      let score = 99;
      if (!q) score = favorites.includes(t.uid) ? 0 : recents.includes(t.uid) ? 1 + recents.indexOf(t.uid) / 100 : 5;
      else if (name.startsWith(q)) score = 0;
      else if (name.split(/\s+/).some((w) => w.startsWith(q))) score = 1;
      else if (name.includes(q)) score = 2;
      else if (cat.includes(q)) score = 3;
      else if (t.firstLine.toLowerCase().includes(q)) score = 4;
      if (q && score < 99 && favorites.includes(t.uid)) score -= 0.5;
      return { t, score };
    })
    .filter((x) => x.score < 99);
  return scored.sort((a, b) => a.score - b.score || a.t.name.localeCompare(b.t.name) || label(a.t).localeCompare(label(b.t))).map((x) => x.t);
}
