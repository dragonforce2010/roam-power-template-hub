import React from "react";
import { LANGUAGE_SETTINGS } from "../core/i18n";
import type { SettingsStore } from "../core/settings-store";
import { MODES, type Settings } from "../settings";
import type { Strings } from "../strings";
import { ErrorBoundary } from "./error-boundary";
import { SettingsPanel } from "./settings-panel";

export function SettingsTab({ store, t }: { store: SettingsStore<Settings>; t: () => Strings }) {
  return (
    <ErrorBoundary name="Template Hub settings">
      <SettingsPanel
        store={store}
        prefix="thb"
        intro={t().settingsIntro}
        fields={() => {
          const s = t();
          return [
            { kind: "select", name: "mode", label: s.mode, options: MODES.map((v) => ({ value: v, label: s[v] })) },
            { kind: "switch", name: "topbar", label: s.topbar },
            { kind: "select", name: "language", label: s.language, options: LANGUAGE_SETTINGS.map((v) => ({ value: v, label: v === "auto" ? s.langAuto : v === "en" ? "English" : "简体中文" })) },
          ];
        }}
      />
    </ErrorBoundary>
  );
}
