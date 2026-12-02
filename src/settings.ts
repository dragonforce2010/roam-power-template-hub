import { LANGUAGE_SETTINGS } from "./core/i18n";
import { def } from "./core/settings-store";

export const MODES = ["after", "children"] as const;
const isList = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === "string");

export const SCHEMA = {
  mode: def.choice("thb-mode", "after", MODES),
  topbar: def.bool("thb-topbar", true),
  favorites: def.json<string[]>("thb-favorites", [], isList),
  recents: def.json<string[]>("thb-recents", [], isList),
  language: def.choice("thb-language", "auto", LANGUAGE_SETTINGS),
};

export type Settings = typeof SCHEMA;
