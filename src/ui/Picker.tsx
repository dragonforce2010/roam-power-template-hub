import { Button, Classes, Dialog, HTMLSelect, InputGroup } from "@blueprintjs/core";
import React from "react";
import type { Graph, TreeNode } from "../core/graph";
import { fill } from "../core/i18n";
import type { SettingsStore } from "../core/settings-store";
import type { Settings } from "../settings";
import type { Strings } from "../strings";
import { collectTemplates, label, searchTemplates, type Template } from "../templates";
import { fieldsOf, type Field } from "../variables";
import { useStoreVersion } from "./settings-panel";

export type PickResult = { template: Template; content: TreeNode[]; values: Record<string, string> } | null;

export class PickerController {
  pending: ((result: PickResult) => void) | null = null;
  onChange: (() => void) | null = null;

  pick(): Promise<PickResult> {
    this.pending?.(null);
    return new Promise((resolve) => {
      this.pending = (result) => {
        this.pending = null;
        this.onChange?.();
        resolve(result);
      };
      this.onChange?.();
    });
  }
}

function texts(nodes: TreeNode[]): string[] {
  return nodes.flatMap((n) => [n.string, ...texts(n.children)]);
}

function Preview({ nodes, t, limit = 20 }: { nodes: TreeNode[]; t: Strings; limit?: number }) {
  let shown = 0;
  const total = texts(nodes).length;
  const render = (list: TreeNode[]): React.ReactNode =>
    list.length ? (
      <ul>
        {list.map((n) => {
          if (shown >= limit) return null;
          shown++;
          return (
            <li key={n.uid} className={n.heading ? `thb-h${n.heading}` : undefined}>
              <span>{n.string || " "}</span>
              {render(n.children)}
            </li>
          );
        })}
      </ul>
    ) : null;
  return (
    <div className="thb-preview">
      {render(nodes)}
      {total > limit && <p className="thb-muted">{fill(t.more, { n: total - limit })}</p>}
    </div>
  );
}

function FieldForm({ fields, values, set, submit }: { fields: Field[]; values: Record<string, string>; set: (name: string, value: string) => void; submit: () => void }) {
  return (
    <div className="thb-form">
      {fields.map((field, index) => (
        <label key={field.name} className="thb-field">
          <span>{field.name}</span>
          {field.kind === "select" ? (
            <HTMLSelect value={values[field.name] ?? field.defaultValue} options={field.options.map((o) => ({ value: o, label: o }))} onChange={(e) => set(field.name, e.target.value)} aria-label={field.name} />
          ) : (
            <InputGroup
              autoFocus={index === 0}
              value={values[field.name] ?? field.defaultValue}
              aria-label={field.name}
              onChange={(e) => set(field.name, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) submit();
              }}
            />
          )}
        </label>
      ))}
    </div>
  );
}

export function Picker({ controller, graph, store, t }: { controller: PickerController; graph: Graph; store: SettingsStore<Settings>; t: () => Strings }) {
  useStoreVersion(store);
  const [, setVersion] = React.useState(0);
  React.useEffect(() => {
    controller.onChange = () => setVersion((v) => v + 1);
    return () => {
      controller.onChange = null;
    };
  }, [controller]);
  const isOpen = controller.pending !== null;
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState("");
  const [active, setActive] = React.useState(0);
  const [form, setForm] = React.useState<{ template: Template; content: TreeNode[]; fields: Field[] } | null>(null);
  const [values, setValues] = React.useState<Record<string, string>>({});
  const templates = React.useMemo(() => (isOpen ? collectTemplates(graph) : []), [isOpen, graph]);
  React.useEffect(() => {
    if (isOpen) {
      setQuery("");
      setActive(0);
      setForm(null);
      setValues({});
    }
  }, [isOpen]);
  const s = t();
  const favorites = store.get("favorites");
  const categories = [...new Set(templates.map((x) => x.category[0] ?? s.general))];
  const filtered = searchTemplates(templates, query, favorites, store.get("recents")).filter((x) => !category || (category === "★" ? favorites.includes(x.uid) : (x.category[0] ?? s.general) === category));
  const current = filtered[Math.min(active, filtered.length - 1)];
  const currentContent = current ? (graph.tree(current.uid)?.children ?? []) : [];
  const close = () => controller.pending?.(null);
  const choose = (template: Template | undefined) => {
    if (!template) return;
    const content = graph.tree(template.uid)?.children ?? [];
    const fields = fieldsOf(texts(content));
    if (fields.length) {
      setForm({ template, content, fields });
      setValues(Object.fromEntries(fields.map((f) => [f.name, f.defaultValue])));
    } else controller.pending?.({ template, content, values: {} });
  };
  const toggleFavorite = (uid: string) => store.set("favorites", favorites.includes(uid) ? favorites.filter((x) => x !== uid) : [uid, ...favorites]);
  const tabs = ["", ...(favorites.length ? ["★"] : []), ...categories];

  return (
    <Dialog isOpen={isOpen} onClose={close} title={form ? fill(s.fillTitle, { name: form.template.name }) : s.appName} icon="duplicate" className="thb-dialog" canOutsideClickClose>
      {form ? (
        <>
          <div className={Classes.DIALOG_BODY}>
            <FieldForm fields={form.fields} values={values} set={(name, value) => setValues((v) => ({ ...v, [name]: value }))} submit={() => controller.pending?.({ template: form.template, content: form.content, values })} />
          </div>
          <div className={Classes.DIALOG_FOOTER}>
            <div className={Classes.DIALOG_FOOTER_ACTIONS}>
              <Button text={s.back} onClick={() => setForm(null)} />
              <Button intent="primary" text={s.insert} onClick={() => controller.pending?.({ template: form.template, content: form.content, values })} />
            </div>
          </div>
        </>
      ) : (
        <div className={`${Classes.DIALOG_BODY} thb-body`}>
          <div className="thb-left">
            <InputGroup
              autoFocus
              leftIcon="search"
              placeholder={s.search}
              value={query}
              aria-label={s.search}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, filtered.length - 1));
                else if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
                else if (e.key === "Enter") choose(current);
                else if (e.key === "Tab") {
                  const next = tabs[(tabs.indexOf(category) + (e.shiftKey ? tabs.length - 1 : 1)) % tabs.length];
                  setCategory(next);
                  setActive(0);
                } else return;
                e.preventDefault();
              }}
            />
            <div className="thb-tabs" role="tablist">
              {tabs.map((tab) => (
                <button type="button" key={tab || "all"} role="tab" aria-selected={category === tab} className={`thb-tab${category === tab ? " thb-tab--active" : ""}`} onClick={() => setCategory(tab)}>
                  {tab === "" ? s.all : tab === "★" ? s.favorites : tab}
                </button>
              ))}
            </div>
            {!templates.length ? (
              <p className="thb-muted">{s.empty}</p>
            ) : !filtered.length ? (
              <p className="thb-muted">{fill(s.noMatch, { q: query })}</p>
            ) : (
              <ul className="thb-list" role="listbox">
                {filtered.map((template, index) => (
                  <li key={template.uid} role="option" aria-selected={template === current} className={`thb-item${template === current ? " thb-item--active" : ""}`} onMouseEnter={() => setActive(index)} onClick={() => choose(template)}>
                    <div className="thb-item-name">
                      {template.name}
                      {favorites.includes(template.uid) && <span className="thb-star">★</span>}
                    </div>
                    <div className="thb-item-meta">{[label(template).replace(` › ${template.name}`, "").replace(template.name, "") || s.general, template.firstLine].filter(Boolean).join(" · ")}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="thb-right">
            {current && (
              <>
                <div className="thb-preview-head">
                  <span>{s.preview}</span>
                  <Button minimal small icon={favorites.includes(current.uid) ? "star" : "star-empty"} aria-label={favorites.includes(current.uid) ? s.unfavorite : s.favorite} title={favorites.includes(current.uid) ? s.unfavorite : s.favorite} onClick={() => toggleFavorite(current.uid)} />
                </div>
                {currentContent.length ? <Preview nodes={currentContent} t={s} /> : <p className="thb-muted">{s.emptyTemplate}</p>}
                {fieldsOf(texts(currentContent)).length > 0 && (
                  <p className="thb-muted">
                    {s.variables}: {fieldsOf(texts(currentContent)).map((f) => f.name).join(", ")}
                  </p>
                )}
                <Button intent="primary" icon="add" text={s.insert} onClick={() => choose(current)} />
              </>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}
