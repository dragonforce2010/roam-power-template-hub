import { beforeEach, describe, expect, it } from "vitest";
import { insertTemplate, undoInsert } from "../src/insert";
import { collectTemplates, label, searchTemplates } from "../src/templates";
import { fieldsOf, fillText } from "../src/variables";
import { FakeGraph } from "./shared/fake-graph";

let g: FakeGraph;
const ctx = { now: new Date(2026, 11, 1, 9, 5), page: "Acme" };

beforeEach(() => {
  g = new FakeGraph();
});

describe("collecting templates (FR-1, AC-1, AC-5)", () => {
  it("reads roam/templates, nested category pages and #roam/templates tagged blocks", () => {
    g.page("roam/templates", ["Daily plan", ["Top 3", "Notes"]]);
    g.page("roam/templates/Work/Meetings", ["1:1 notes", ["Agenda"], "Retro", ["Went well"]]);
    g.page("Somewhere", ["Book notes #[[roam/templates]]", ["Author::"]]);
    g.page("roam/templates/Work/Meetings", ["Plugin:: [[Template Hub]]"]);
    const all = collectTemplates(g);
    expect(all.map(label)).toEqual(["Daily plan", "Work › Meetings › 1:1 notes", "Work › Meetings › Retro", "Book notes"]);
    expect(all[0]).toMatchObject({ firstLine: "Top 3", size: 2 });
  });

  it("searches names, categories and first lines; favorites and recents first", () => {
    g.page("roam/templates/Reading", ["Book notes", ["Author::"], "Paper review", ["Abstract"]]);
    g.page("roam/templates", ["Meeting notes", ["Attendees"]]);
    const all = collectTemplates(g);
    expect(searchTemplates(all, "notes", [], []).map((t) => t.name)).toEqual(["Book notes", "Meeting notes"]);
    expect(searchTemplates(all, "read", [], []).map((t) => t.name)).toEqual(["Book notes", "Paper review"]);
    expect(searchTemplates(all, "abstract", [], []).map((t) => t.name)).toEqual(["Paper review"]);
    const paper = all.find((t) => t.name === "Paper review")!.uid;
    expect(searchTemplates(all, "", [paper], [])[0].name).toBe("Paper review");
  });
});

describe("variables (FR-5, FR-6, AC-3, AC-7)", () => {
  it("collects fields once, with defaults and select options", () => {
    const fields = fieldsOf(["Client: ${input:Client}", "Owner ${input:Owner|Ann}", "${select:Status|Todo, Doing,Done}", "again ${input:Client}", "\\${input:Literal}"]);
    expect(fields).toEqual([
      { name: "Client", kind: "input", options: [], defaultValue: "" },
      { name: "Owner", kind: "input", options: [], defaultValue: "Ann" },
      { name: "Status", kind: "select", options: ["Todo", "Doing", "Done"], defaultValue: "Todo" },
    ]);
  });

  it("fills dates, time, page, inputs and keeps escaped tokens literal", () => {
    expect(fillText("${today} ${tomorrow} ${yesterday}", {}, ctx)).toBe("[[December 1st, 2026]] [[December 2nd, 2026]] [[November 30th, 2026]]");
    expect(fillText("${date:YYYY-MM-DD ddd} ${time} on ${page}", {}, ctx)).toBe("2026-12-01 Tue 09:05 on Acme");
    expect(fillText("Hi ${input:Client|x} / ${select:Status|A,B}", { Client: "Globex", Status: "B" }, ctx)).toBe("Hi Globex / B");
    expect(fillText("price \\${input:Client} ${unknown}", {}, ctx)).toBe("price ${input:Client} ${unknown}");
  });
});

describe("inserting (FR-4, FR-4a, AC-2, AC-4, AC-6)", () => {
  const template = () => {
    g.page("roam/templates", ["Meeting", ["## ${input:Client} sync ${today}", ["Agenda", "${cursor}Notes"], "Next steps"]]);
    return g.tree(collectTemplates(g)[0].uid)!.children;
  };

  it("an empty block becomes the first template block; the rest follow; uids are new", async () => {
    const content = template();
    g.set(content[0].uid, { heading: 2 });
    const content2 = g.tree(collectTemplates(g)[0].uid)!.children;
    const p = g.page("Notes", ["before", "", "after"]);
    const target = g.children(p)[1].uid;
    const record = await insertTemplate(g, content2, target, "after", { Client: "Globex" }, ctx);
    expect(g.childTexts(p)).toEqual(["before", "## Globex sync [[December 1st, 2026]]", "Next steps", "after"]);
    expect(g.block(target)?.heading).toBe(2);
    expect(g.childTexts(target)).toEqual(["Agenda", "Notes"]);
    expect(record.cursor).toEqual({ uid: g.children(target)[1].uid, offset: 0 });
    const templateUids = new Set([...g.nodes.keys()].filter((uid) => g.pageOf(uid)?.title === "roam/templates"));
    expect(g.children(target).some((b) => templateUids.has(b.uid))).toBe(false);
    await undoInsert(g, record);
    expect(g.childTexts(p)).toEqual(["before", "", "after"]);
    expect(g.childTexts(target)).toEqual([]);
  });

  it("inserts after a non-empty block, or under it in children mode", async () => {
    const content = template();
    const p = g.page("Notes", ["my line", "after"]);
    const target = g.children(p)[0].uid;
    await insertTemplate(g, content, target, "after", { Client: "Initech" }, ctx);
    expect(g.childTexts(p)).toEqual(["my line", "## Initech sync [[December 1st, 2026]]", "Next steps", "after"]);
    const q = g.page("Other", ["host"]);
    const host = g.children(q)[0].uid;
    await insertTemplate(g, content, host, "children", {}, ctx);
    expect(g.childTexts(host)).toEqual(["##  sync [[December 1st, 2026]]", "Next steps"]);
  });

  it("appends to the page when there is no focused block", async () => {
    const content = template();
    const p = g.page("Notes", ["existing"]);
    await insertTemplate(g, content, p, "after", { Client: "X" }, ctx);
    expect(g.childTexts(p)).toEqual(["existing", "## X sync [[December 1st, 2026]]", "Next steps"]);
  });
});
