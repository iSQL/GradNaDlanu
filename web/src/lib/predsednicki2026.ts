// Birački odbori za izbore za predsednika Republike 2026 (opština Žabari).
// Podaci žive u web/public/data/predsednicki2026.json — generisani iz rešenja
// Izborne komisije opštine Žabari objavljenih na sajtu RIK-a (OCR + ručna
// provera sumnjivih imena), sa koordinatama iz OSM adresnog registra.
// Statički fajl (ne API) jer je skup zamrznut; fetch ga drži van glavnog bundle-a.

export type PredlagacId = 'sl' | 'av' | 'nou' | 'dacic' | 'saicic';

export interface ClanOdbora {
  uloga: string;
  /** null = mesto ostalo upražnjeno ("/" u rešenju). */
  ime: string | null;
  predlagac: PredlagacId;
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
  };
  predlagaci: Record<PredlagacId, string>;
  mesta: BirackoMesto[];
}

export const PREDLAGAC_ORDER: PredlagacId[] = ['sl', 'av', 'nou', 'dacic', 'saicic'];

/** Kratke oznake i boje iz palete sajta (neutralne, ne stranačke boje). */
export const PREDLAGAC_META: Record<PredlagacId, { short: string; color: string }> = {
  sl: { short: 'Studentska lista', color: '#5B8DB8' },
  av: { short: 'A. Vučić – Srbija pobeđuje', color: '#B5532A' },
  nou: { short: 'Načelnik OU', color: '#8A8072' },
  dacic: { short: 'Predlagač I. Dačića', color: '#C29B47' },
  saicic: { short: 'Predlagač R. Saičića', color: '#6B8E5A' },
};

export function loadPredsednicki2026(): Promise<Predsednicki2026Data> {
  return fetch('/data/predsednicki2026.json').then((r) => {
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
