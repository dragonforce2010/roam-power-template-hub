import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import extension from "../src/index";
import { SettingsStore } from "../src/core/settings-store";
import { SCHEMA } from "../src/settings";
import { STRINGS } from "../src/strings";
import { Picker, PickerController, type PickResult } from "../src/ui/Picker";
import { FakeGraph } from "./shared/fake-graph";
import { fakeRoam, flush, resetDom, roamShell } from "./shared/fake-roam";

beforeEach(() => {
  resetDom();
  roamShell();
});
afterEach(() => extension.onunload());

const type = async (input: HTMLInputElement, value: string) => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
};
const key = async (el: Element, k: string) => {
  await act(async () => {
    el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
    await flush();
  });
};

describe("picker", () => {
  it("searches, previews, asks for fields once, and resolves with values (AC-3, AC-7, AC-8)", async () => {
    const g = new FakeGraph();
    g.page("roam/templates/Work", ["Client call", ["## ${input:Client} call", "Owner ${input:Owner|Ann}", "${select:Status|Open,Closed}", "again ${input:Client}"]]);
    g.page("roam/templates", ["Daily", ["Top 3"]]);
    const controller = new PickerController();
    const root = document.body.appendChild(document.createElement("div"));
    await act(async () => {
      ReactDOM.render(<Picker controller={controller} graph={g} store={new SettingsStore(fakeRoam().api, SCHEMA, "t")} t={() => STRINGS.en} />, root);
    });
    let result: PickResult = null;
    await act(async () => {
      void controller.pick().then((r) => (result = r));
      await flush();
    });
    expect([...root.querySelectorAll(".thb-item-name")].map((e) => e.textContent)).toEqual(["Client call", "Daily"]);
    const search = root.querySelector<HTMLInputElement>("input")!;
    await type(search, "client");
    expect(root.querySelector(".thb-preview")!.textContent).toContain("${input:Client} call");
    await key(search, "Enter");
    const inputs = root.querySelectorAll<HTMLInputElement>(".thb-form input");
    expect(inputs).toHaveLength(2); // Client asked once, Owner; Status is a select
    expect(inputs[1].value).toBe("Ann");
    await type(inputs[0], "Globex");
    await key(inputs[0], "Enter");
    expect(result).toMatchObject({ values: { Client: "Globex", Owner: "Ann", Status: "Open" } });
    expect((result as unknown as { template: { name: string } }).template.name).toBe("Client call");
    ReactDOM.unmountComponentAtNode(root);
  });

  it("closing the form writes nothing", async () => {
    const g = new FakeGraph();
    g.page("roam/templates", ["T", ["${input:X}"]]);
    const controller = new PickerController();
    const root = document.body.appendChild(document.createElement("div"));
    await act(async () => {
      ReactDOM.render(<Picker controller={controller} graph={g} store={new SettingsStore(fakeRoam().api, SCHEMA, "t")} t={() => STRINGS.en} />, root);
    });
    let result: PickResult | undefined;
    await act(async () => {
      void controller.pick().then((r) => (result = r));
      await flush();
    });
    await key(root.querySelector("input")!, "Enter");
    await act(async () => {
      (root.querySelector(".stub-close") as HTMLButtonElement).click();
      await flush();
    });
    expect(result).toBeNull();
    expect(g.writes).toEqual([]);
    ReactDOM.unmountComponentAtNode(root);
  });
});

describe("lifecycle", () => {
  it("registers the slash command, palette, menu and top-bar button once; cleans up", async () => {
    const roam = fakeRoam();
    extension.onload(roam.args);
    extension.onload(roam.args);
    await flush();
    expect(roam.slash.has("Template Hub")).toBe(true);
    expect(roam.commands.size).toBe(2);
    expect(roam.menus.blockContextMenu.has("Template Hub: Save as template")).toBe(true);
    expect(document.querySelectorAll(".thb-topbar-host")).toHaveLength(1);
    expect(roam.stored.size).toBe(0);
    extension.onunload();
    expect(document.querySelectorAll("[data-thb-root], .thb-topbar-host, style[data-thb-style]")).toHaveLength(0);
    expect(roam.slash.size + roam.commands.size + roam.menus.blockContextMenu.size).toBe(0);
  });
});
