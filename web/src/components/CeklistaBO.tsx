import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  CEK_FAZE,
  CEK_MATERIJAL,
  CEK_PAKOVANJE,
  CEK_PODSETNIK,
  CEK_REDOSLED,
  PODSETNIK_ID,
  sacuvajCeklistu,
  stavkaId,
  stavkeFaze,
  ucitajCeklistu,
  type CekFaza,
  type CekStavka,
} from '../lib/ceklistaBO';
import { BoDialog } from './BoDialog';
import { Lampica } from './Lampica';

const TABS = [...CEK_FAZE.map((f) => f.id), PODSETNIK_ID];
const UKUPNO = CEK_FAZE.reduce((n, f) => n + stavkeFaze(f).length, 0);

function SpisakPakovanja() {
  const p = CEK_PAKOVANJE;
  const lista = (naslov: string, stavke: string[], cls: string) => (
    <section className={`cek-box ${cls}`}>
      <h5>{naslov}</h5>
      <ul>
        {stavke.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </section>
  );
  return (
    <div className="cek-pack">
      <div className="cek-call-grid">
        {lista('Ide u vreću', p.uVrecu, 'is-in')}
        {lista('Ne ide u vreću, nosi se odvojeno', p.vanVrece, 'is-out')}
      </div>
      {lista('Posle predaje LIK-u, opštinskoj upravi se vraća', p.uprava, '')}
      <p className="cek-note">{p.koverte}</p>
      <p className="cek-note">{p.nepotpisana}</p>
      <p className="cek-source">{p.izvor}</p>
    </div>
  );
}

function Podsetnik() {
  const p = CEK_PODSETNIK;
  const red = (s: CekStavka) => (
    <li key={s.tekst}>
      <span className="cek-tip-row">
        <span>{s.tekst}</span>
        <Lampica pravilo={s.prirucnik} stavka={s.tekst} />
      </span>
    </li>
  );
  return (
    <>
      <h3 className="cek-title">Podsetnik</h3>
      <section className="cek-box is-main">
        <h4>Šest pravila koja važe ceo dan</h4>
        <ol className="cek-rules">
          {p.pravila.map(red)}
        </ol>
      </section>
      <div className="cek-call-grid">
        <section className="cek-box is-police">
          <h4>
            Zovite policiju
            <a className="cek-tel" href="tel:192">
              192
            </a>
          </h4>
          <ul>
            {p.policija.map(red)}
          </ul>
        </section>
        <section className="cek-box is-lik">
          <h4>Zovite LIK</h4>
          <ul>
            {p.lik.map(red)}
          </ul>
        </section>
      </div>
      <p className="cek-note">{p.stab}</p>
      <section className="cek-box">
        <h4>Zapisnik</h4>
        <ul>
          {p.zapisnik.map(red)}
        </ul>
      </section>
      <p className="cek-note is-strong">{p.nepredvidjeno}</p>
    </>
  );
}

function Faza({
  faza,
  broj,
  done,
  toggle,
  onPodsetnik,
}: {
  faza: CekFaza;
  broj: number;
  done: Set<string>;
  toggle: (id: string) => void;
  onPodsetnik: () => void;
}) {
  return (
    <>
      <h3 className="cek-title">
        {broj}. {faza.naslov}
      </h3>
      {faza.opis && <p className="cek-lead">{faza.opis}</p>}
      {faza.rokovi && (
        <ul className="cek-dates">
          {faza.rokovi.map((r) => (
            <li key={r.datum}>
              <strong>{r.datum}</strong>
              <span>{r.tekst}</span>
            </li>
          ))}
        </ul>
      )}
      {faza.grupe.map((g, gi) => (
        <section key={gi} className="cek-group">
          {g.naslov && <h4 className="cek-group-title">{g.naslov}</h4>}
          {g.opis && <p className="cek-lead">{g.opis}</p>}
          <ul className="cek-items">
            {g.stavke.map((s, i) => {
              const id = stavkaId(faza, gi, i);
              const on = done.has(id);
              return (
                <li key={id}>
                  <div className="cek-row">
                    <label className={`cek-item ${on ? 'is-done' : ''} ${s.vazno ? 'is-key' : ''}`}>
                      <input type="checkbox" checked={on} onChange={() => toggle(id)} />
                      <span>{s.tekst}</span>
                    </label>
                    <Lampica pravilo={s.prirucnik} stavka={s.tekst} />
                  </div>
                  {s.prirucnik.odnos === 'odstupa' && (
                    <p className="cek-differs">Priručnik kaže drugačije, pogledajte lampicu.</p>
                  )}
                  {s.prikaz === 'pakovanje' && <SpisakPakovanja />}
                  {s.prikaz === 'materijal' && (
                    <ul className="cek-material">
                      {CEK_MATERIJAL.map((m) => (
                        <li key={m.naziv}>
                          <strong>{m.naziv}</strong>
                          <span>{m.stanje}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {faza.redosled && (
        <section className="cek-group">
          <h4 className="cek-group-title">Redosled provere svakog birača</h4>
          <ol className="cek-flow">
            {CEK_REDOSLED.map((k) => (
              <li key={k}>{k}</li>
            ))}
          </ol>
          <button className="cek-link" onClick={onPodsetnik}>
            Pogledaj pravila u podsetniku
          </button>
        </section>
      )}
    </>
  );
}

/** Čeklista po fazama izbornog dana; štiklirano se pamti samo na ovom uređaju. */
export default function CeklistaBO({
  opstina,
  tab,
  onTab,
  onClose,
}: {
  opstina: string;
  /** Tab iz URL-a; nepoznat ili prazan = prva faza koja nije završena. */
  tab: string;
  onTab: (id: string) => void;
  onClose: () => void;
}) {
  const [done, setDone] = useState(() => ucitajCeklistu(opstina));
  const [confirmReset, setConfirmReset] = useState(false);
  const [fallback] = useState(
    () => CEK_FAZE.find((f) => stavkeFaze(f).some((id) => !done.has(id)))?.id ?? PODSETNIK_ID,
  );
  const active = TABS.includes(tab) ? tab : fallback;
  const idx = TABS.indexOf(active);
  const faza = CEK_FAZE[idx];

  const tabsRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
    const wrap = tabsRef.current;
    const el = wrap?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (wrap && el) wrap.scrollTo({ left: el.offsetLeft - (wrap.clientWidth - el.offsetWidth) / 2 });
  }, [active]);

  const update = (next: Set<string>) => {
    setDone(next);
    sacuvajCeklistu(opstina, next);
  };
  const toggle = (id: string) => {
    const next = new Set(done);
    if (!next.delete(id)) next.add(id);
    update(next);
  };

  const onTabKey = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = TABS[(idx + d + TABS.length) % TABS.length];
    onTab(next);
    document.getElementById(`cek-tab-${next}`)?.focus({ preventScroll: true });
  };

  const gotovo = CEK_FAZE.reduce((n, f) => n + stavkeFaze(f).filter((id) => done.has(id)).length, 0);

  return (
    <BoDialog label="Čeklista za predsednika i zamenika BO" className="cek-dialog" onClose={onClose}>
      <header className="cek-head">
        <div>
          <h2>Čeklista za predsednika i zamenika BO</h2>
          <div className="cek-progress-text">
            {gotovo} od {UKUPNO} provera završeno
          </div>
        </div>
        <button className="bo-dialog-x" onClick={onClose} aria-label="Zatvori čeklistu">
          ✕
        </button>
        <div className="cek-progress" aria-hidden="true">
          <span style={{ width: `${(gotovo / UKUPNO) * 100}%` }} />
        </div>
      </header>

      <div className="cek-tabs" role="tablist" aria-label="Faze dana" ref={tabsRef} onKeyDown={onTabKey}>
        {TABS.map((id, i) => {
          const f = CEK_FAZE[i];
          const ids = f ? stavkeFaze(f) : [];
          const n = ids.filter((x) => done.has(x)).length;
          const full = !!f && n === ids.length;
          return (
            <button
              key={id}
              id={`cek-tab-${id}`}
              role="tab"
              aria-selected={id === active}
              aria-controls="cek-panel"
              tabIndex={id === active ? 0 : -1}
              className={`cek-tab ${full ? 'is-full' : ''} ${f ? '' : 'is-reminder'}`}
              onClick={() => onTab(id)}
            >
              <span className="cek-tab-num" aria-hidden="true">
                {!f ? '!' : full ? '✓' : i + 1}
              </span>
              <span className="cek-tab-name">{f ? f.tab : 'Podsetnik'}</span>
              <span className="cek-tab-count">{f ? `${n}/${ids.length}` : 'pravila'}</span>
            </button>
          );
        })}
      </div>

      <div className="cek-body" id="cek-panel" role="tabpanel" aria-labelledby={`cek-tab-${active}`} ref={bodyRef}>
        {faza ? (
          <Faza faza={faza} broj={idx + 1} done={done} toggle={toggle} onPodsetnik={() => onTab(PODSETNIK_ID)} />
        ) : (
          <Podsetnik />
        )}
        <p className="cek-source">
          Lampica pokazuje skraćeno pravilo iz Priručnika RIK-a za parlamentarne izbore 25. oktobra 2026. Siva lampica
          znači da priručnik tu stavku ne propisuje. U slučaju nedoumice pitajte LIK.
        </p>
        <div className="cek-saved">
          <span>Štiklirano se pamti samo na ovom uređaju.</span>
          {gotovo > 0 &&
            (confirmReset ? (
              <span className="cek-reset">
                Obrisati sve štiklirano?
                <button
                  className="cek-link"
                  onClick={() => {
                    update(new Set());
                    setConfirmReset(false);
                  }}
                >
                  Da, obriši
                </button>
                <button className="cek-link" onClick={() => setConfirmReset(false)}>
                  Odustani
                </button>
              </span>
            ) : (
              <button className="cek-link" onClick={() => setConfirmReset(true)}>
                Počni ispočetka
              </button>
            ))}
        </div>
      </div>

      <footer className="cek-foot">
        <button className="bo-btn" disabled={idx === 0} onClick={() => onTab(TABS[idx - 1])}>
          Prethodna
        </button>
        {idx < TABS.length - 1 ? (
          <button className="bo-btn is-primary" onClick={() => onTab(TABS[idx + 1])}>
            Sledeće: {CEK_FAZE[idx + 1]?.tab ?? 'Podsetnik'}
          </button>
        ) : (
          <button className="bo-btn is-primary" onClick={onClose}>
            Zatvori
          </button>
        )}
      </footer>
    </BoDialog>
  );
}
