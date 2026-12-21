import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  PREDLAGAC_META,
  PREDLAGAC_ORDER,
  fold,
  loadPredsednicki2026,
  type BirackoMesto,
  type ClanOdbora,
  type PredlagacId,
  type Predsednicki2026Data,
} from '../lib/predsednicki2026';

const BirackaMestaMap = lazy(() =>
  import('../components/BirackaMestaMap').then((m) => ({ default: m.BirackaMestaMap })),
);

/** Google Maps "directions" link — na telefonu otvara aplikaciju, na računaru web. */
function googleMapsNavUrl(m: BirackoMesto): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lng}&travelmode=driving`;
}

function IconNavigate() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M14 2 2 7.2l5.2 1.6L8.8 14z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

function isPredlagac(v: string | null): v is PredlagacId {
  return !!v && (PREDLAGAC_ORDER as string[]).includes(v);
}

function PredlagacTag({ id }: { id: PredlagacId }) {
  const meta = PREDLAGAC_META[id];
  return (
    <span className="bo-tag" style={{ color: meta.color, borderColor: meta.color }}>
      <span className="bo-dot" style={{ background: meta.color }} />
      {meta.short}
    </span>
  );
}

function ClanRow({ c, match, dimmed }: { c: ClanOdbora; match: boolean; dimmed: boolean }) {
  return (
    <li className={`bo-row ${match ? 'is-match' : ''} ${dimmed ? 'is-dim' : ''}`}>
      <span className="bo-role">{c.uloga}</span>
      <span className={`bo-name ${c.ime ? '' : 'is-empty'}`}>{c.ime ?? 'nije imenovan'}</span>
      <PredlagacTag id={c.predlagac} />
    </li>
  );
}

export function Predsednicki2026Page() {
  const [data, setData] = useState<Predsednicki2026Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();

  const naselje = params.get('naselje') ?? '';
  const q = params.get('ime') ?? '';
  const pRaw = params.get('predlagac');
  const predlagac: PredlagacId | null = isPredlagac(pRaw) ? pRaw : null;
  const selBroj = Number(params.get('bm')) || null;

  const mapRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef(new Map<number, HTMLElement>());
  const pageRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);

  // Sticky blok filtera menja visinu (prelom čipova, mobilni) — izmerena visina
  // ide u --bo-sticky-h da bi sticky mapa i scroll-margin kartica stali ispod njega.
  useEffect(() => {
    const el = stickyRef.current;
    const page = pageRef.current;
    if (!el || !page) return;
    const ro = new ResizeObserver(() => {
      page.style.setProperty('--bo-sticky-h', `${Math.ceil(el.getBoundingClientRect().height)}px`);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    document.title = 'Birački odbori – Predsednički izbori 2026 · zabari.net';
    loadPredsednicki2026()
      .then(setData)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  const setParam = (key: string, value: string | null) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        // Promena filtera poništava izbor pojedinačnog BM-a.
        if (key !== 'bm') next.delete('bm');
        return next;
      },
      { replace: true },
    );
  };

  const naselja = useMemo(
    () =>
      data
        ? [...new Set(data.mesta.map((m) => m.naselje))].sort((a, b) => a.localeCompare(b, 'sr-Latn'))
        : [],
    [data],
  );

  const qf = fold(q);
  const memberMatches = (c: ClanOdbora) =>
    (!qf || (!!c.ime && fold(c.ime).includes(qf))) && (!predlagac || c.predlagac === predlagac);
  const memberFilterOn = !!qf || !!predlagac;

  const visible = useMemo(() => {
    if (!data) return [];
    return data.mesta.filter((m) => {
      if (naselje && m.naselje !== naselje) return false;
      if (memberFilterOn && ![...m.stalni, ...m.prosireni].some(memberMatches)) return false;
      return true;
    });
    // memberMatches zavisi samo od qf/predlagac
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, naselje, qf, predlagac, memberFilterOn]);

  const matchCount = useMemo(
    () =>
      memberFilterOn
        ? visible.reduce((n, m) => n + [...m.stalni, ...m.prosireni].filter(memberMatches).length, 0)
        : 0,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visible, qf, predlagac, memberFilterOn],
  );

  const selected = useMemo(
    () => visible.find((m) => m.broj === selBroj) ?? null,
    [visible, selBroj],
  );

  // Broj imenovanih po predlagaču u vidljivim BM-ovima (bez upražnjenih mesta).
  const counts = useMemo(() => {
    const c: Record<PredlagacId, number> = { sl: 0, av: 0, nou: 0, dacic: 0, saicic: 0 };
    const scope = data?.mesta.filter((m) => !naselje || m.naselje === naselje) ?? [];
    for (const m of scope) for (const x of [...m.stalni, ...m.prosireni]) if (x.ime) c[x.predlagac]++;
    return c;
  }, [data, naselje]);

  const presidents = useMemo(() => {
    const c: Record<PredlagacId, number> = { sl: 0, av: 0, nou: 0, dacic: 0, saicic: 0 };
    for (const m of visible) {
      const p = m.stalni.find((x) => x.uloga === 'Predsednik');
      if (p) c[p.predlagac]++;
    }
    return c;
  }, [visible]);

  const selectFromMap = (m: BirackoMesto) => {
    setParam('bm', String(m.broj));
    cardRefs.current.get(m.broj)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const showOnMap = (m: BirackoMesto) => {
    setParam('bm', String(m.broj));
    // Na uskim ekranima mapa je iznad liste — skroluj do nje.
    if (window.matchMedia('(max-width: 980px)').matches) {
      mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const clearAll = () => setParams(new URLSearchParams(), { replace: true });
  const anyFilter = !!naselje || !!q || !!predlagac;

  return (
    <div className="page page-bo" ref={pageRef}>
      <div className="page-shell bo-shell">
        <header className="page-head">
          <div className="bo-eyebrow">Izbori za predsednika Republike · 27. decembar 2026.</div>
          <h1>Birački odbori u opštini Žabari</h1>
          <p className="page-sub">
            Ko je imenovan na kom biračkom mestu i na čiji predlog — stalni i prošireni sastav
            svih {data ? data.mesta.length : 37} biračkih mesta, prema rešenjima Izborne komisije
            opštine Žabari od 16. decembra 2026.
          </p>
        </header>

        <div className="bo-sticky" ref={stickyRef}>
          <div className="bo-filter-bar">
            <label className="prb-filter bo-filter-place">
              <span className="bo-filter-label">Mesto</span>
              <select
                className={`ms-field-input ${naselje ? 'is-set' : ''}`}
                value={naselje}
                onChange={(e) => setParam('naselje', e.target.value || null)}
              >
                <option value="">Sva naselja</option>
                {naselja.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="prb-filter bo-filter-grow">
              <span className="bo-filter-label">Ime člana</span>
              <input
                className="ms-field-input"
                type="search"
                placeholder="npr. Petrović ili Marko Marković"
                value={q}
                onChange={(e) => setParam('ime', e.target.value || null)}
              />
            </label>
            {anyFilter && (
              <button className="bo-clear" onClick={clearAll} aria-label="Poništi filtere" title="Poništi filtere">
                <span className="bo-clear-x" aria-hidden="true">✕</span>
                <span className="bo-clear-text">Poništi filtere</span>
              </button>
            )}
          </div>

          <div className="bo-chips" role="group" aria-label="Predlagač">
            <button
              className={`prb-chip ${!predlagac ? 'is-active' : ''}`}
              onClick={() => setParam('predlagac', null)}
            >
              Svi predlagači
            </button>
            {PREDLAGAC_ORDER.map((id) => {
              const meta = PREDLAGAC_META[id];
              const active = predlagac === id;
              return (
                <button
                  key={id}
                  className={`prb-chip bo-chip ${active ? 'is-active' : ''}`}
                  style={active ? { background: meta.color, borderColor: meta.color } : undefined}
                  onClick={() => setParam('predlagac', active ? null : id)}
                  title={data?.predlagaci[id]}
                >
                  <span className="bo-dot" style={{ background: active ? '#fff' : meta.color }} />
                  {meta.short}
                  <span className="bo-chip-count">{counts[id]}</span>
                </button>
              );
            })}
          </div>

          {error && <div className="ms-error">{error}</div>}

          {data && (
            <div className="bo-summary">
              <span>
                <strong>{visible.length}</strong> od {data.mesta.length} biračkih mesta
                {memberFilterOn && (
                  <>
                    {' · '}
                    <strong>{matchCount}</strong> {matchCount === 1 ? 'član' : 'članova'} odgovara filteru
                  </>
                )}
              </span>
              <span className="bo-summary-sep" />
              <span>
                Predsednici odbora:{' '}
                {PREDLAGAC_ORDER.filter((id) => presidents[id] > 0).map((id, i) => (
                  <span key={id}>
                    {i > 0 && ', '}
                    <strong style={{ color: PREDLAGAC_META[id].color }}>{presidents[id]}</strong>{' '}
                    {PREDLAGAC_META[id].short}
                  </span>
                ))}
              </span>
            </div>
          )}
        </div>

        <div className="bo-layout">
          <div className="bo-map-col" ref={mapRef}>
            <div className="bo-map-wrap">
              <Suspense fallback={<div className="prb-map-loading">Učitavanje mape…</div>}>
                {data && (
                  <BirackaMestaMap mesta={visible} selected={selected} onSelect={selectFromMap} />
                )}
              </Suspense>
            </div>
            <p className="bo-map-note">
              Brojevi na mapi su brojevi biračkih mesta. Lokacije su po adresi iz rešenja
              (OpenStreetMap adresni registar); isprekidani okvir = približna lokacija.
            </p>
          </div>

          <div className="bo-list">
            {data === null && !error && <div className="prb-empty">Učitavanje…</div>}
            {data && visible.length === 0 && (
              <div className="prb-empty">Nema biračkih mesta koja odgovaraju filteru.</div>
            )}
            {visible.map((m) => (
              <article
                key={m.broj}
                ref={(el) => {
                  if (el) cardRefs.current.set(m.broj, el);
                  else cardRefs.current.delete(m.broj);
                }}
                className={`bo-card ${selected?.broj === m.broj ? 'is-selected' : ''}`}
              >
                <header className="bo-card-head">
                  <span className="bo-num" aria-label={`Biračko mesto ${m.broj}`}>
                    {m.broj}
                  </span>
                  <div className="bo-card-title-wrap">
                    <h2 className="bo-card-title">{m.naziv}</h2>
                    <div className="bo-card-meta">
                      {m.naselje} · {m.adresa}
                      {m.preciznost === 'priblizno' && (
                        <span className="bo-approx" title="U adresnom registru postoji samo kućni broj bez slovnog dodatka">
                          lokacija približna
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="bo-card-actions">
                    <button className="bo-map-btn" onClick={() => showOnMap(m)}>
                      Na mapi
                    </button>
                    <a
                      className="bo-nav-btn"
                      href={googleMapsNavUrl(m)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Navigacija do BM ${m.broj} u Google Maps`}
                    >
                      <IconNavigate />
                      Navigacija
                    </a>
                  </div>
                </header>

                <div className="bo-section">
                  <div className="bo-section-title">Stalni sastav</div>
                  <ul className="bo-rows">
                    {m.stalni.map((c, i) => (
                      <ClanRow key={i} c={c} match={memberFilterOn && memberMatches(c)} dimmed={memberFilterOn && !memberMatches(c)} />
                    ))}
                  </ul>
                </div>

                <div className="bo-section">
                  <div className="bo-section-title">Prošireni sastav</div>
                  {m.prosireni.length === 0 ? (
                    <div className="bo-none">Nema imenovanih.</div>
                  ) : (
                    <ul className="bo-rows">
                      {m.prosireni.map((c, i) => (
                        <ClanRow key={i} c={c} match={memberFilterOn && memberMatches(c)} dimmed={memberFilterOn && !memberMatches(c)} />
                      ))}
                    </ul>
                  )}
                </div>

                <footer className="bo-card-foot">
                  <a href={m.resenja.stalni} target="_blank" rel="noopener noreferrer">
                    Rešenje – stalni sastav (PDF)
                  </a>
                  <a href={m.resenja.prosireni} target="_blank" rel="noopener noreferrer">
                    Rešenje – prošireni sastav (PDF)
                  </a>
                </footer>
              </article>
            ))}
          </div>
        </div>

        {data && (
          <p className="bo-source">
            Izvor:{' '}
            <a href={data.meta.izvor} target="_blank" rel="noopener noreferrer">
              Republička izborna komisija – Dokumenti izbornih komisija
            </a>
            . {data.meta.napomena}
          </p>
        )}
      </div>
    </div>
  );
}
