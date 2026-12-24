import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { CekPravilo } from '../lib/ceklistaBO';

const NASLOV = {
  slaze: 'Iz priručnika',
  odstupa: 'Priručnik kaže drugačije',
  nema: 'Nije pravilo iz priručnika',
};

/**
 * Lampica uz stavku čekliste: na računaru se otvara prelaskom miša, na telefonu dodirom.
 * Oblačić je `fixed` da ga ne seče skrol u modalu; zatvara ga skrol, Escape ili klik sa strane.
 */
export function Lampica({ pravilo, stavka }: { pravilo: CekPravilo; stavka: string }) {
  const [open, setOpen] = useState<false | 'hover' | 'pin'>(false);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const tip = useRef<HTMLSpanElement>(null);
  const id = useId();
  const vrsta = pravilo.odnos ?? 'slaze';

  useLayoutEffect(() => {
    if (!open || !btn.current || !tip.current) return;
    const b = btn.current.getBoundingClientRect();
    const t = tip.current.getBoundingClientRect();
    const left = Math.max(12, Math.min(b.right - t.width, window.innerWidth - t.width - 12));
    const ispod = b.bottom + 6 + t.height <= window.innerHeight - 12;
    setPos({ left, top: ispod ? b.bottom + 6 : Math.max(12, b.top - t.height - 6) });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onDown = (e: PointerEvent) => {
      const n = e.target as Node;
      if (!btn.current?.contains(n) && !tip.current?.contains(n)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Prvi Escape zatvara samo oblačić, ne i ceo modal.
      e.preventDefault();
      close();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    document.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  return (
    <span
      className="cek-tip-wrap"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen((o) => o || 'hover')}
      onPointerLeave={() => setOpen((o) => (o === 'hover' ? false : o))}
    >
      <button
        ref={btn}
        type="button"
        className={`cek-lamp is-${vrsta}`}
        aria-label={`${NASLOV[vrsta]}: ${stavka}`}
        aria-expanded={!!open}
        aria-describedby={open ? id : undefined}
        onClick={() => setOpen((o) => (o === 'pin' ? false : 'pin'))}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path
            className="cek-lamp-glass"
            d="M12 2.8a6.7 6.7 0 0 0-4 12c.8.7 1.3 1.5 1.4 2.4h5.2c.1-.9.6-1.7 1.4-2.4a6.7 6.7 0 0 0-4-12Z"
          />
          <path d="M9.6 19.4h4.8M10.6 21.6h2.8" />
        </svg>
      </button>
      {open && (
        <span
          ref={tip}
          id={id}
          role="tooltip"
          className={`cek-tip is-${vrsta}`}
          style={pos ? { left: pos.left, top: pos.top } : { left: 0, top: 0, visibility: 'hidden' }}
        >
          <strong>{NASLOV[vrsta]}</strong>
          <span>{pravilo.tekst}</span>
          {pravilo.str && <small>Priručnik, str. {pravilo.str}</small>}
        </span>
      )}
    </span>
  );
}
