// Real-Roam E2E for Template Hub (run: scripts/e2e/run.sh template-hub). TEST graph only.
const SLUG = "template-hub";
const PREFIX = "thb";
const API = "roamTemplateHub";

export async function run({ page, c, H, mediaDir }) {
  await H.openGraph(page);
  await H.lifecycleChecks(page, c, { slug: SLUG, prefix: PREFIX, apiName: API, expectedRoots: 3 }); // picker, save dialog, top bar

  const templates = await H.demoPage(page, {
    title: "roam/templates/Lab Demo/Clients",
    plugin: "Template Hub",
    demo: "template category page",
    blocks: ["Client kickoff", ["${input:Client} kickoff ${today}", ["Attendees:: ${input:Attendees|Ann, Bo}", "Status:: ${select:Status|Planned,Live}", "${cursor}Notes"], "Next steps"]],
  });
  // A heading is a block property in Roam, set the way the toolbar sets it (not a "## " prefix).
  await page.evaluate((uid) => window.roamAlphaAPI.data.block.update({ block: { uid, heading: 2 } }), templates.uids["${input:Client} kickoff ${today}"]);
  const target = await H.demoPage(page, { title: "Template Hub Demo", plugin: "Template Hub", demo: "insert a template with fields", blocks: ["Meeting log", ""] });
  const empty = target.uids[""];
  await page.evaluate((uid) => window.roamAlphaAPI.ui.mainWindow.openPage({ page: { uid } }), target.uid);
  await page.waitForTimeout(1200);

  await page.evaluate(([api, uid]) => void window[api].open(uid), [API, empty]);
  const open = await H.waitFor(page, () => !!document.querySelector(".thb-dialog .thb-list"), undefined, 8000);
  c.check("the gallery opens with templates listed", open);
  await page.fill(".thb-dialog input", "kickoff");
  await page.waitForTimeout(400);
  const listed = await page.evaluate(() => [...document.querySelectorAll(".thb-item-name")].map((e) => e.textContent));
  const meta = await page.evaluate(() => document.querySelector(".thb-item-meta")?.textContent ?? "");
  c.check("search finds the template under its nested category (AC-1, AC-5)", listed[0]?.startsWith("Client kickoff") && meta.includes("Lab Demo › Clients"), { listed, meta });
  const categoryBlocksHidden = await page.evaluate(() => ![...document.querySelectorAll(".thb-item-name")].some((e) => e.textContent.startsWith("Plugin::")));
  c.check("attribute blocks on category pages are not templates", categoryBlocksHidden);
  if (mediaDir) await page.screenshot({ path: `${mediaDir}/e2e-gallery.png` });
  await page.press(".thb-dialog input", "Enter");
  await H.waitFor(page, () => document.querySelectorAll(".thb-form input").length === 2, undefined, 5000);
  await page.fill(".thb-form .thb-field:nth-of-type(1) input", "Globex");
  if (mediaDir) await page.screenshot({ path: `${mediaDir}/e2e-fields.png` });
  await page.press(".thb-form .thb-field:nth-of-type(1) input", "Enter");
  await page.waitForTimeout(2500);

  const today = await page.evaluate(() => window.roamAlphaAPI.util.dateToPageTitle(new Date()));
  const result = await page.evaluate((uid) => {
    const node = window.roamAlphaAPI.pull("[:block/string :block/heading {:block/children [:block/string :block/order :block/uid]}]", [":block/uid", uid]);
    const page = window.roamAlphaAPI.pull("[{:block/page [{:block/children [:block/string :block/order]}]}]", [":block/uid", uid]);
    const siblings = (page[":block/page"][":block/children"] ?? []).sort((a, b) => a[":block/order"] - b[":block/order"]).map((b) => b[":block/string"]);
    return { string: node[":block/string"], heading: node[":block/heading"], kids: (node[":block/children"] ?? []).sort((a, b) => a[":block/order"] - b[":block/order"]).map((b) => b[":block/string"]), siblings };
  }, empty);
  c.check("the empty block became the H2 with fields and today filled (AC-2, AC-3)", result.string === `Globex kickoff [[${today}]]` && result.heading === 2, result);
  c.check("defaults and selects are applied; ${cursor} removed", JSON.stringify(result.kids) === JSON.stringify(["Attendees:: Ann, Bo", "Status:: Planned", "Notes"]), result.kids);
  c.check("following template blocks are inserted after it (AC-6)", result.siblings.includes("Next steps"), result.siblings);
  const caret = await page.evaluate(() => document.activeElement?.classList.contains("rm-block-input") ? document.activeElement.value : null);
  c.check("the caret lands where ${cursor} was", caret === "Notes", caret);
  await page.keyboard.press("Escape");
  if (mediaDir) await page.screenshot({ path: `${mediaDir}/e2e-inserted.png` });

  await page.evaluate((api) => window[api].undo(), API);
  await page.waitForTimeout(1500);
  const undone = await page.evaluate((uid) => window.roamAlphaAPI.pull("[:block/string {:block/children [:block/uid]}]", [":block/uid", uid]), empty);
  c.check("Undo restores the empty block and removes the inserted blocks (AC-4)", undone[":block/string"] === "" && !(undone[":block/children"] ?? []).length, undone);

  await H.teardownChecks(page, c, { slug: SLUG, prefix: PREFIX, apiName: API, expectedRoots: 3 });
}
