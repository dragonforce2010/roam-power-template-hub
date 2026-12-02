/**
 * Template variables: ${today} ${tomorrow} ${yesterday} ${date:YYYY-MM-DD} ${time} ${page}
 * ${input:Name} ${input:Name|default} ${select:Name|A,B,C} ${cursor}; \${ is a literal.
 * Only Template Hub resolves them; Roam's own ;; menu inserts them as text.
 */
import { addDays, dnpTitle, formatDate } from "./core/dates";

export interface Field {
  name: string;
  kind: "input" | "select";
  options: string[];
  defaultValue: string;
}

export interface Context {
  now: Date;
  page: string;
}

const TOKEN = /(\\?)\$\{([^}]*)\}/g;

export function fieldsOf(texts: string[]): Field[] {
  const fields: Field[] = [];
  for (const text of texts) {
    for (const match of text.matchAll(TOKEN)) {
      if (match[1]) continue;
      const m = /^(input|select):([^|]+)(?:\|(.*))?$/.exec(match[2].trim());
      if (!m) continue;
      const name = m[2].trim();
      if (fields.some((f) => f.name === name)) continue;
      const options = m[1] === "select" ? (m[3] ?? "").split(",").map((o) => o.trim()).filter(Boolean) : [];
      fields.push({ name, kind: m[1] as Field["kind"], options, defaultValue: m[1] === "select" ? (options[0] ?? "") : (m[3] ?? "").trim() });
    }
  }
  return fields;
}

export const CURSOR = "\u0000cursor\u0000";

/** Replaces variables; `${cursor}` becomes a marker the inserter turns into the caret position. */
export function fillText(text: string, values: Record<string, string>, ctx: Context): string {
  return text.replace(TOKEN, (match, escaped: string, body: string) => {
    if (escaped) return match.slice(1);
    const token = body.trim();
    if (token === "today") return `[[${dnpTitle(ctx.now)}]]`;
    if (token === "tomorrow") return `[[${dnpTitle(addDays(ctx.now, 1))}]]`;
    if (token === "yesterday") return `[[${dnpTitle(addDays(ctx.now, -1))}]]`;
    if (token === "time") return formatDate(ctx.now, "HH:mm");
    if (token === "page") return ctx.page;
    if (token === "cursor") return CURSOR;
    const date = /^date:(.+)$/.exec(token);
    if (date) return formatDate(ctx.now, date[1].trim());
    const field = /^(?:input|select):([^|]+)/.exec(token);
    if (field) return values[field[1].trim()] ?? "";
    return match;
  });
}
