/**
 * Template Hub — Roam Depot entry point.
 */
import React from "react";
import { Button } from "@blueprintjs/core";
import { registerBlockMenu, registerPalette, registerSlash } from "./core/commands";
import { mountReact, topbarSlot } from "./core/dom";
import { roamGraph, type TreeNode } from "./core/graph";
import { fill, resolveLanguage } from "./core/i18n";
import { startInstance, stopInstance } from "./core/lifecycle";
import { visibleText } from "./core/roam-syntax";
import { SettingsStore } from "./core/settings-store";
import { StyleSlots } from "./core/style-slots";
import { Toaster, toastCss } from "./core/toast";
import { insertTemplate, undoInsert, type InsertRecord } from "./insert";
import { SCHEMA } from "./settings";
import { STRINGS } from "./strings";
import { ROOT } from "./templates";
import type { OnloadArgs } from "./types";
import { Picker, PickerController } from "./ui/Picker";
import { SaveController, SaveDialog } from "./ui/SaveDialog";
import { settingsCss, useStoreVersion } from "./ui/settings-panel";
import { SettingsTab } from "./ui/SettingsTab";
import css from "./ui/styles.css";

export const VERSION = "1.0.0";
const INSTANCE = "__roamTemplateHub";
const API_NAME = "roamTemplateHub";
const ROOT_ATTR = "data-thb-root";

function onload({ extensionAPI }: OnloadArgs) {
  const lifecycle = startInstance(INSTANCE, "Template Hub");
  const slots = new StyleSlots("thb");
  lifecycle.track("style slots", () => slots.removeAll());
  slots.set("ui", css + toastCss("thb") + settingsCss("thb"));

  const store = new SettingsStore(extensionAPI, SCHEMA, "Template Hub");
  const t = () => STRINGS[resolveLanguage(store.get("language"))];
  const graph = roamGraph();
  const toaster = new Toaster("thb", lifecycle);
  const picker = new PickerController();
  const saver = new SaveController();
  mountReact(lifecycle, "picker", document.body.appendChild(document.createElement("div")), React.createElement(Picker, { controller: picker, graph, store, t }), ROOT_ATTR);
  mountReact(lifecycle, "save", document.body.appendChild(document.createElement("div")), React.createElement(SaveDialog, { controller: saver, t }), ROOT_ATTR);

  let last: InsertRecord | null = null;

  const undo = async () => {
    if (!last) return;
    await undoInsert(graph, last);
    last = null;
    toaster.show({ message: t().undone, timeoutMs: 2500 });
  };

  /** Opens the gallery and inserts the chosen template at the target (focused block, else the open page). */
  const run = async (preferred?: string) => {
    const s = t();
    const focused = preferred ?? window.roamAlphaAPI?.ui.getFocusedBlock()?.["block-uid"];
    const result = await picker.pick();
    if (!result) return;
    const target = focused && graph.block(focused) ? focused : await window.roamAlphaAPI?.ui.mainWindow.getOpenPageOrBlockUid();
    if (!target) {
      toaster.show({ message: s.noTarget, intent: "warning" });
      return;
    }
    try {
      const active = document.activeElement;
      if (active instanceof HTMLTextAreaElement && active.classList.contains("rm-block-input")) {
        active.blur();
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
      const view = await window.roamAlphaAPI?.ui.mainWindow.getOpenView?.();
      const page = view?.title ?? graph.block(target)?.pageTitle ?? graph.pageTitle(target) ?? "";
      last = await insertTemplate(graph, result.content, target, store.get("mode"), result.values, { now: new Date(), page });
      store.set("recents", [result.template.uid, ...store.get("recents").filter((x) => x !== result.template.uid)].slice(0, 10));
      toaster.show({ message: fill(s.inserted, { name: result.template.name }), intent: "success", actions: [{ label: s.undo, run: undo }] });
      if (last.cursor) {
        const { uid, offset } = last.cursor;
        setTimeout(() => void window.roamAlphaAPI?.ui.setBlockFocusAndSelection?.({ location: { "block-uid": uid, "window-id": "main-window" }, selection: { start: offset } }), 250);
      }
    } catch (error) {
      toaster.show({ message: fill(s.failed, { error: error instanceof Error ? error.message : String(error) }), intent: "danger" });
    }
  };

  const saveAsTemplate = async (uid: string) => {
    const s = t();
    const tree = graph.tree(uid);
    if (!tree) return;
    const answer = await saver.ask(visibleText(tree.string).slice(0, 60));
    if (!answer) return;
    const category = answer.category.replace(/^\/+|\/+$/g, "").trim();
    const pageTitle = category ? `${ROOT}/${category}` : ROOT;
    const page = graph.pageUidByTitle(pageTitle) ?? (await graph.createPage(pageTitle));
    const templateUid = await graph.createBlock(page, "last", { string: answer.name });
    const copy = async (parent: string, node: TreeNode) => {
      const child = await graph.createBlock(parent, "last", { string: node.string, ...(node.heading ? { heading: node.heading } : {}), open: node.open });
      for (const grand of node.children) await copy(child, grand);
    };
    await copy(templateUid, tree); // the block itself (copied, not moved) is the template's content
    toaster.show({ message: fill(s.saved, { name: answer.name, page: pageTitle }), intent: "success" });
  };

  const TopbarButton = () => {
    useStoreVersion(store);
    if (!store.get("topbar")) return null;
    const s = t();
    return React.createElement(Button, { minimal: true, small: true, icon: "duplicate", title: `${s.appName}: ${s.open}`, "aria-label": s.open, onClick: () => void run() });
  };
  topbarSlot(lifecycle, "thb-topbar-host", 30, (container) => mountReact(lifecycle, "topbar", container, React.createElement(TopbarButton), ROOT_ATTR));

  registerPalette(extensionAPI, lifecycle, [
    { label: "Template Hub: Insert a template", run: () => run() },
    { label: "Template Hub: Undo last template insert", run: undo },
  ]);
  registerSlash(extensionAPI, lifecycle, [
    {
      label: "Template Hub",
      run: (context) => {
        void run(context["block-uid"]);
        return "";
      },
    },
  ]);
  registerBlockMenu(lifecycle, [{ label: "Template Hub: Save as template", run: (context) => saveAsTemplate(context["block-uid"]) }]);

  void extensionAPI.settings.panel?.create({
    tabTitle: "Roam Power Template Hub",
    settings: [{ id: "thb-panel", name: "Roam Power Template Hub", action: { type: "reactComponent", component: () => React.createElement(SettingsTab, { store, t }) } }],
  });

  const publicApi = { version: VERSION, open: (target?: string) => run(target), undo, picker };
  (window as unknown as Record<string, unknown>)[API_NAME] = publicApi;
  lifecycle.track("public api", () => delete (window as unknown as Record<string, unknown>)[API_NAME]);
}

function onunload() {
  stopInstance(INSTANCE);
}

export default { onload, onunload };
