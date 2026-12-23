// Čeklista za predsednika i zamenika predsednika biračkog odbora, po fazama dana.
// Sadržaj je prenet iz dokumenta "Čeklista za predsednika i zamenika BO".
// Štiklirane stavke se pamte po id-u `${faza.id}-${grupa}-${redni}`, pa ne menjati
// redosled stavki kad čeklista krene u upotrebu.

export interface CekStavka {
  tekst: string;
  /** Istaknuto u originalnom dokumentu. */
  vazno?: boolean;
  /** Prikaz uz stavku: kartice materijala za predaju. */
  prikaz?: 'materijal';
}

export interface CekGrupa {
  naslov?: string;
  opis?: string;
  stavke: CekStavka[];
}

export interface CekFaza {
  id: string;
  /** Kratak naziv za tab. */
  tab: string;
  naslov: string;
  opis?: string;
  rokovi?: { datum: string; tekst: string }[];
  grupe: CekGrupa[];
  /** Redosled provere svakog birača ispod stavki. */
  redosled?: boolean;
}

export const CEK_FAZE: CekFaza[] = [
  {
    id: 'dan-pre',
    tab: 'Dan pre',
    naslov: 'Dan pre: preuzimanje materijala',
    opis: 'Obavezno u konsultaciji sa članom LIK-a.',
    rokovi: [
      { datum: '24. 12.', tekst: 'Naš član LIK-a vam upućuje poziv za termin primopredaje izbornog materijala.' },
      { datum: '25. 12.', tekst: 'Rok za preuzimanje izbornog materijala.' },
    ],
    grupe: [
      {
        stavke: [
          { tekst: 'Sadržaj vreće i broj listića odgovaraju zapisniku' },
          { tekst: 'UV lampe i sprej rade' },
          { tekst: 'U biračkom spisku nema nikakvih oznaka' },
          { tekst: 'Zapisnik o primopredaji potpisan, vreća zatvorena, serijski broj zatvornice upisan' },
          {
            tekst:
              'Dogovoreno gde materijal noći i ko ga u nedelju ujutru preuzima (biće potreban prevoz automobilom zbog količine stvari)',
          },
        ],
      },
    ],
  },
  {
    id: 'jutro',
    tab: 'Jutro',
    naslov: 'Jutro, pre otvaranja',
    grupe: [
      {
        stavke: [
          { tekst: 'Prisutna su najmanje tri člana BO' },
          { tekst: 'Proverena rešenja članova i zamenika i akreditacije posmatrača' },
          { tekst: 'Prisustvo članova BO upisano u evidenciju' },
          { tekst: 'Broj na zatvornici upoređen sa zapisnikom, presečena i sačuvana', vazno: true },
          { tekst: 'Ponovo provereni birački spisak, broj listića, materijal, UV lampe i sprej' },
          { tekst: 'Paravani i kabine postavljeni otvorom okrenutim ka članovima BO' },
          { tekst: 'Popunjen početni deo zapisnika' },
        ],
      },
    ],
  },
  {
    id: 'prvi-birac',
    tab: 'Prvi birač',
    naslov: 'Prvi birač',
    grupe: [
      {
        stavke: [
          { tekst: 'Provereno da prvi birač nije član BO sa tog biračkog mesta' },
          { tekst: 'Kutija pokazana prazna, a kontrolni list popunjen, potpisan i ubačen u nju' },
          { tekst: 'Tek posle toga kutija zatvorena i zapečaćena velikim nalepnicama i jemstvenikom' },
          { tekst: 'Popunjen odgovarajući deo zapisnika' },
        ],
      },
    ],
  },
  {
    id: 'glasanje',
    tab: 'Glasanje',
    naslov: 'Tokom glasanja',
    grupe: [
      {
        stavke: [
          { tekst: 'Pravila iz podsetnika postavljena i važe za sve' },
          { tekst: 'Svaki birač prolazi isti redosled (ispod)' },
          { tekst: 'Jedan član BO vodi evidenciju izašlih birača' },
        ],
      },
    ],
    redosled: true,
  },
  {
    id: 'van-bm',
    tab: 'Van BM',
    naslov: 'Glasanje van biračkog mesta',
    grupe: [
      {
        stavke: [
          {
            tekst:
              'Birači se za glasanje van BM prijavljuju LIK-u (tri dana pred izbore i na dan izbora do 11:00 h)',
          },
          { tekst: 'Od LIK-a dobijen zvaničan spisak prijavljenih (mora da ima pečat i potpis)' },
          { tekst: 'Potvrde za glasanje van BM popunjene i provereno da su ljudi upisani u BS' },
          { tekst: 'Komisija sastavljena od članova, predstavnika tri različita kandidata' },
          { tekst: 'Provera potvrda nakon glasanja van BM se vrši kada nije gužva na BM ili posle 20 h' },
          {
            tekst:
              'Potvrde proverene: redni brojevi zaokruženi i upisano u BS „glasao van BM“, a u zapisnik na kraju dana upisan broj glasača van BM',
          },
          { tekst: 'Listići ubačeni u kutiju tako da se ne vidi glas' },
          { tekst: 'Popunjen deo zapisnika za glasanje van BM i brojevi se slažu' },
        ],
      },
    ],
  },
  {
    id: 'zatvaranje',
    tab: 'Zatvaranje',
    naslov: 'Zatvaranje i rezultati',
    grupe: [
      {
        naslov: 'Pre otvaranja kutije',
        stavke: [
          { tekst: 'Prostorija zaključana, ako je moguće' },
          { tekst: 'Utvrđen broj zaokruženih i potpisanih birača u spisku i broj neupotrebljenih listića' },
          { tekst: 'Oko stola koji je namešten za brojanje nema gužve' },
          { tekst: 'Spisak i vreća sa sačuvanom zatvornicom na vidnom i sigurnom mestu' },
          { tekst: 'Prebrojani i spakovani neupotrebljeni listići' },
        ],
      },
      {
        naslov: 'Brojanje',
        opis: 'Obeležavati koverte u kojima pakujete glasačke listiće imenom opštine i brojem BM za koje ste zaduženi.',
        stavke: [
          { tekst: 'Kontrolni list izvađen, zapečaćen u kovertu i ostavljen na vidnom mestu' },
          { tekst: 'Prebrojani (jedan po jedan) nevažeći i važeći listići' },
          { tekst: 'Nevažeći u koverti, koja se ne pečati odmah' },
          { tekst: 'Važeći razvrstani po kandidatima i prebrojani' },
        ],
      },
      {
        naslov: 'Zapisnik',
        opis: 'Zapisnik je zvaničan dokument, potrudite se da u njemu ne pravite greške tokom popunjavanja.',
        stavke: [
          { tekst: 'Prvo kontrolni formular i provera zbirova, pa zapisnik', vazno: true },
          { tekst: 'Zapisnik potpuno popunjen, primedbe (ukoliko ih ima) priložene' },
          { tekst: 'Potpisali su ga najmanje tri člana BO', vazno: true },
          { tekst: 'Uzet četvrti primerak zapisnika' },
        ],
      },
    ],
  },
  {
    id: 'predaja',
    tab: 'Predaja',
    naslov: 'Pakovanje i predaja',
    grupe: [
      {
        naslov: 'Pakovanje',
        stavke: [
          { tekst: 'Svi listići i kontrolni list u propisanim, označenim i zapečaćenim kovertama' },
          { tekst: 'Razdvojeno šta ide u vreću, a šta van nje; zatvornica i evidencije sačuvane' },
        ],
      },
      {
        naslov: 'Pre polaska u opštinu',
        stavke: [
          { tekst: 'Treći primerak zapisnika ističe se na biračkom mestu' },
          { tekst: 'Ceo materijal fizički proveren:', prikaz: 'materijal' },
        ],
      },
      {
        naslov: 'Predaja',
        stavke: [
          { tekst: 'Vreća je sve vreme u vašim rukama do LIK-a' },
          { tekst: 'Posle provere materijala vreća zatvorena sigurnosnom zatvornicom' },
          { tekst: 'Zapisnik o primopredaji popunjen i potpisan, broj zatvornice upisan' },
          { tekst: 'Primerak zapisnika preuzet' },
        ],
      },
    ],
  },
];

export const CEK_REDOSLED = ['UV lampa', 'Identitet', 'Potpis', 'Sprej', 'Listić'];

export const CEK_MATERIJAL = [
  { naziv: 'Vreća', stanje: 'spakovana' },
  { naziv: 'Van vreće', stanje: 'izdvojeno' },
  { naziv: 'Zapisnik', stanje: 'popunjen i potpisan' },
  { naziv: 'Koverte', stanje: 'zatvorene i zapečaćene gde treba' },
];

export const CEK_PODSETNIK = {
  pravila: [
    'Bez mobilnih telefona na biračkom mestu.',
    'Birača u prostoriji ima koliko i paravana.',
    'UV lampa je stalno upaljena.',
    'Spisak se ne prelistava, olovka je pričvršćena.',
    'Imena i redni brojevi birača ne čitaju se naglas.',
    'Posmatrači ne učestvuju u radu BO.',
  ],
  policija: [
    'Neko iznosi glasački listić',
    'Kutija je razbijena',
    'Fizički obračun',
    'Veći incident na biračkom mestu',
  ],
  lik: [
    'Fali izborni materijal ili kontrolni list',
    'Višak ili manjak listića pri otvaranju',
    'Vodi se paralelna evidencija',
  ],
  zapisnik: [
    'Nijedno polje ne ostaje prazno: kosa crta, a kod brojeva nula.',
    'Greška se ne briše: precrta se, upiše tačan podatak i potpiše onaj ko je ispravio.',
  ],
  stab: 'Kad zovete policiju ili LIK, uvek obavestite i štab.',
  nepredvidjeno:
    'Ukoliko dođe do situacije koju ovaj priručnik nije predvideo, javite se svom opštinskom izbornom štabu i lokalnoj izbornoj komisiji.',
};

export const PODSETNIK_ID = 'podsetnik';

export function stavkaId(faza: CekFaza, grupa: number, i: number): string {
  return `${faza.id}-${grupa}-${i}`;
}

export function stavkeFaze(faza: CekFaza): string[] {
  return faza.grupe.flatMap((g, gi) => g.stavke.map((_, i) => stavkaId(faza, gi, i)));
}

const storageKey = (opstina: string) => `gnd.bo-ceklista.${opstina}`;

export function ucitajCeklistu(opstina: string): Set<string> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(storageKey(opstina)) ?? '[]');
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

export function sacuvajCeklistu(opstina: string, stavke: Set<string>): void {
  try {
    localStorage.setItem(storageKey(opstina), JSON.stringify([...stavke]));
  } catch {
    // Privatni režim ili pun storage: čeklista radi do zatvaranja stranice.
  }
}
