// Birački odbori za izbore za predsednika Republike 2026, po opštinama
// (Žabari, Velika Plana). Podaci žive u web/public/data/predsednicki2026*.json,
// generisani iz rešenja opštinskih izbornih komisija objavljenih na sajtu RIK-a
// (OCR + ručna provera sumnjivih imena), sa koordinatama iz OSM adresnog registra.
// Statički fajlovi (ne API) jer je skup zamrznut; fetch ih drži van glavnog bundle-a.

export type PredlagacId = 'sl' | 'av' | 'nou' | 'dacic' | 'saicic' | 'karic';

export interface ClanOdbora {
  uloga: string;
  /** null = mesto ostalo upražnjeno ("/" u rešenju). */
  ime: string | null;
  predlagac: PredlagacId;
  /** Zamena po predlogu predlagača: ime iz objavljenog rešenja, dok RIK ne objavi izmenu. */
  umesto?: string;
}

export interface BirackoMesto {
  broj: number;
  naziv: string;
  naselje: string;
  adresa: string;
  lat: number;
  lng: number;
  /** 'adresa' = tačan kućni broj iz OSM-a; 'priblizno' = isti broj bez slovnog dodatka. */
  preciznost: 'adresa' | 'priblizno';
  /** Zašto je lokacija približna (prikazuje se kao tooltip). */
  napomenaLokacije?: string;
  stalni: ClanOdbora[];
  prosireni: ClanOdbora[];
  resenja: { stalni: string; prosireni: string };
}

export interface Predsednicki2026Data {
  meta: {
    naslov: string;
    datumIzbora: string;
    datumResenja: string;
    organ: string;
    izvor: string;
    napomena: string;
    /** Prikazuje se u zaglavlju kad neki članovi imaju `umesto`. */
    napomenaZamene?: string;
  };
  /** Samo predlagači koji postoje u toj opštini. */
  predlagaci: Partial<Record<PredlagacId, string>>;
  mesta: BirackoMesto[];
}

export const PREDLAGAC_ORDER: PredlagacId[] = ['sl', 'av', 'nou', 'dacic', 'saicic', 'karic'];

/** Kratke oznake i boje iz palete sajta (neutralne, ne stranačke boje). */
export const PREDLAGAC_META: Record<PredlagacId, { short: string; color: string }> = {
  sl: { short: 'Studentska lista', color: '#5B8DB8' },
  av: { short: 'A. Vučić – Srbija pobeđuje', color: '#B5532A' },
  nou: { short: 'Načelnik OU', color: '#8A8072' },
  dacic: { short: 'Predlagač I. Dačića', color: '#C29B47' },
  saicic: { short: 'Predlagač R. Saičića', color: '#6B8E5A' },
  karic: { short: 'Predlagač B. Karića', color: '#7B5E8C' },
};

export type OpstinaId = 'zabari' | 'velikaPlana';

export interface OpstinaConfig {
  id: OpstinaId;
  /** Ruta stranice. */
  path: string;
  naziv: string;
  /** Organ u genitivu, za rečenicu "prema rešenjima …". */
  organGen: string;
  dataUrl: string;
  /** Početni centar i zoom mape, pre nego što se uklopi u biračka mesta. */
  center: [number, number];
  zoom: number;
  /** Dugme "Čeklista" (lib/ceklistaBO.ts) ispod naslova. */
  ceklista?: boolean;
}

export const OPSTINE: Record<OpstinaId, OpstinaConfig> = {
  zabari: {
    id: 'zabari',
    path: '/predsednicki2026',
    naziv: 'Žabari',
    organGen: 'Izborne komisije opštine Žabari',
    dataUrl: '/data/predsednicki2026.json',
    center: [44.39, 21.235],
    zoom: 11,
    ceklista: true,
  },
  velikaPlana: {
    id: 'velikaPlana',
    path: '/predsednicki2026VP',
    naziv: 'Velika Plana',
    organGen: 'Opštinske izborne komisije opštine Velika Plana',
    dataUrl: '/data/predsednicki2026-velika-plana.json',
    center: [44.34, 21.06],
    zoom: 11,
  },
};

export const OPSTINE_ORDER: OpstinaId[] = ['zabari', 'velikaPlana'];

export function loadPredsednicki2026(opstina: OpstinaConfig): Promise<Predsednicki2026Data> {
  return fetch(opstina.dataUrl).then((r) => {
    if (!r.ok) throw new Error(`Greška ${r.status} pri učitavanju podataka`);
    return r.json() as Promise<Predsednicki2026Data>;
  });
}

const CYR: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z', и: 'i', ј: 'j',
  к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't',
  ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's',
};

/** Normalizacija za pretragu: ćirilica i latinica, sa ili bez kvačica, isto se poklapaju. */
export function fold(s: string): string {
  return s
    .toLowerCase()
    .replace(/[а-џ]/g, (c) => CYR[c] ?? c)
    .replace(/đ/g, 'dj')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
