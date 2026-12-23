import { useState } from 'react';
import type { BirackoMesto } from '../lib/predsednicki2026';
import { BoDialog } from './BoDialog';

/** Filter po biračkim mestima: dugme nalik select-u + lista sa više izbora, po naseljima. */
export function BirackaMestaPicker({
  mesta,
  selected,
  onChange,
}: {
  /** Ponuđena mesta (već sužena na izabrano naselje). */
  mesta: BirackoMesto[];
  selected: number[];
  onChange: (brojevi: number[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const sel = new Set(selected);
  const naselja = [...new Set(mesta.map((m) => m.naselje))];

  const set = (brojevi: number[], on: boolean) => {
    const next = new Set(sel);
    for (const b of brojevi) if (on) next.add(b);
    else next.delete(b);
    onChange([...next].sort((a, b) => a - b));
  };

  const text =
    selected.length === 0
      ? 'Sva biračka mesta'
      : selected.length <= 3
        ? `BM ${selected.join(', ')}`
        : `Izabrano: ${selected.length}`;

  return (
    <>
      <button
        type="button"
        className={`ms-field-input bo-pick-btn ${selected.length ? 'is-set' : ''}`}
        aria-haspopup="dialog"
        aria-label={`Biračka mesta: ${text}`}
        onClick={() => setOpen(true)}
      >
        {text}
      </button>
      {open && (
        <BoDialog label="Izbor biračkih mesta" className="bo-pick-dialog" onClose={() => setOpen(false)}>
          <header className="bo-pick-head">
            <h2>Izaberite biračka mesta</h2>
            <button className="bo-dialog-x" onClick={() => setOpen(false)} aria-label="Zatvori">
              ✕
            </button>
          </header>
          <div className="bo-pick-list">
            {naselja.map((n) => {
              const inN = mesta.filter((m) => m.naselje === n);
              const all = inN.every((m) => sel.has(m.broj));
              return (
                <fieldset key={n} className="bo-pick-group">
                  <legend>{n}</legend>
                  {inN.length > 1 && (
                    <button className="cek-link" onClick={() => set(inN.map((m) => m.broj), !all)}>
                      {all ? 'Poništi sva' : 'Izaberi sva'}
                    </button>
                  )}
                  {inN.map((m) => (
                    <label key={m.broj} className="bo-pick-row">
                      <input
                        type="checkbox"
                        checked={sel.has(m.broj)}
                        onChange={(e) => set([m.broj], e.target.checked)}
                      />
                      <span className="bo-pick-num">{m.broj}</span>
                      <span>{m.naziv}</span>
                    </label>
                  ))}
                </fieldset>
              );
            })}
          </div>
          <footer className="cek-foot">
            <button className="bo-btn" disabled={selected.length === 0} onClick={() => onChange([])}>
              Prikaži sva
            </button>
            <button className="bo-btn is-primary" onClick={() => setOpen(false)}>
              Gotovo{selected.length > 0 && ` (${selected.length})`}
            </button>
          </footer>
        </BoDialog>
      )}
    </>
  );
}
