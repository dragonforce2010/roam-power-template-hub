import { Button, Classes, Dialog, InputGroup } from "@blueprintjs/core";
import React from "react";
import type { Strings } from "../strings";

export class SaveController {
  pending: { name: string; resolve: (value: { name: string; category: string } | null) => void } | null = null;
  onChange: (() => void) | null = null;

  ask(name: string): Promise<{ name: string; category: string } | null> {
    return new Promise((resolve) => {
      this.pending = {
        name,
        resolve: (value) => {
          this.pending = null;
          this.onChange?.();
          resolve(value);
        },
      };
      this.onChange?.();
    });
  }
}

export function SaveDialog({ controller, t }: { controller: SaveController; t: () => Strings }) {
  const [, setVersion] = React.useState(0);
  const [name, setName] = React.useState("");
  const [category, setCategory] = React.useState("");
  React.useEffect(() => {
    controller.onChange = () => {
      setVersion((v) => v + 1);
      if (controller.pending) {
        setName(controller.pending.name);
        setCategory("");
      }
    };
    return () => {
      controller.onChange = null;
    };
  }, [controller]);
  const s = t();
  const pending = controller.pending;
  const submit = () => name.trim() && pending?.resolve({ name: name.trim(), category: category.trim() });
  return (
    <Dialog isOpen={!!pending} onClose={() => pending?.resolve(null)} title={s.saveTitle} icon="floppy-disk" className="thb-dialog">
      <div className={Classes.DIALOG_BODY}>
        <div className="thb-form">
          <label className="thb-field">
            <span>{s.saveName}</span>
            <InputGroup autoFocus value={name} onChange={(e) => setName(e.target.value)} aria-label={s.saveName} onKeyDown={(e) => e.key === "Enter" && submit()} />
          </label>
          <label className="thb-field">
            <span>{s.saveCategory}</span>
            <InputGroup value={category} onChange={(e) => setCategory(e.target.value)} aria-label={s.saveCategory} onKeyDown={(e) => e.key === "Enter" && submit()} />
          </label>
        </div>
      </div>
      <div className={Classes.DIALOG_FOOTER}>
        <div className={Classes.DIALOG_FOOTER_ACTIONS}>
          <Button text={s.cancel} onClick={() => pending?.resolve(null)} />
          <Button intent="primary" text={s.saveTitle} disabled={!name.trim()} onClick={submit} />
        </div>
      </div>
    </Dialog>
  );
}
