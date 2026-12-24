// Čeklista za predsednika i zamenika predsednika biračkog odbora, po fazama dana.
// Sadržaj je prenet iz dokumenta "Čeklista za predsednika i zamenika BO".
// Dopune i pravila iza lampica su iz RIK-ovog Priručnika za rad biračkih odbora 2026.
// Štiklirane stavke se pamte po id-u `${faza.id}-${grupa}-${redni ili id stavke}`. Stavke bez
// `id` ne preraspoređivati; nove dodavati uvek sa `id`, tada mogu na bilo koje mesto.

/** Šta o stavci kaže RIK-ov priručnik (skraćeno), prikazuje se iza lampice. */
export interface CekPravilo {
  /** Strana u priručniku; nema je kad priručnik stavku ne pominje. */
  str?: string;
  tekst: string;
  odnos?: 'odstupa' | 'nema';
}

export interface CekStavka {
  /** Samo stavke dodate naknadno: stalan ključ, da se redni brojevi starih ne pomere. */
  id?: string;
  tekst: string;
  /** Istaknuto u originalnom dokumentu. */
  vazno?: boolean;
  prirucnik: CekPravilo;
  /** Prikaz uz stavku: kartice materijala za predaju ili spisak za pakovanje. */
  prikaz?: 'materijal' | 'pakovanje';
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
          {
            tekst: 'Sadržaj vreće i broj listića odgovaraju zapisniku',
            prirucnik: { str: '17 i 18', tekst: 'Preuzima se sav materijal iz zapisnika o primopredaji. Listića treba da bude koliko i birača u izvodu, plus birači iz posebnog izvoda za Vojsku Srbije ako postoji.' },
          },
          {
            tekst: 'UV lampe i sprej rade',
            prirucnik: { str: '16 i 21', tekst: 'Materijal sadrži dva spreja, dve UV lampe i baterije. Za početak glasanja neophodni su bar jedan sprej i jedna UV lampa.' },
          },
          {
            tekst: 'U biračkom spisku nema nikakvih oznaka',
            prirucnik: { tekst: 'Priručnik ne traži izričito proveru oznaka u spisku. Kaže da se uz izvod proveri i spisak naknadnih promena, ako je dostavljen (str. 12 i 27).', odnos: 'nema' },
          },
          {
            tekst: 'Zapisnik o primopredaji potpisan, vreća zatvorena, serijski broj zatvornice upisan',
            prirucnik: { str: '18', tekst: 'Vreća se pečati plavom zatvornicom u prisustvu članova BO, a serijski broj se upisuje u zapisnik o primopredaji.' },
          },
          {
            id: 'nalepnica',
            tekst: 'Preuzeta glasačka kutija, a na vreći je nalepnica sa opštinom i brojem BM',
            prirucnik: { str: '18 i 19', tekst: 'Pre pečaćenja se na vreću lepi nalepnica sa nazivom opštine i brojem BM. LIK uz vreću predaje i glasačku kutiju.' },
          },
          {
            id: 'makaze',
            tekst: 'Makaze ostavljene van vreće',
            prirucnik: { str: '18', tekst: 'Makaze ne idu u vreću, jer se njima na dan glasanja seče zatvornica.' },
          },
          {
            id: 'telefon',
            tekst: 'Dobijen telefon osobe koja u nedelju otvara objekat',
            prirucnik: { str: '19', tekst: 'LIK pri primopredaji daje broj telefona osobe koja je dužna da na dan glasanja otvori objekat.' },
          },
          {
            tekst:
              'Dogovoreno gde materijal noći i ko ga u nedelju ujutru preuzima (biće potreban prevoz automobilom zbog količine stvari)',
            prirucnik: { tekst: 'Priručnik ne uređuje prevoz i čuvanje preko noći. Kaže samo da se zapečaćena vreća ne otvara pre okupljanja BO na biračkom mestu (str. 19).', odnos: 'nema' },
          },
          {
            id: 'zapecacena',
            tekst: 'Vreća ostaje zapečaćena do okupljanja BO u nedelju',
            prirucnik: { str: '19', tekst: 'Zapečaćena vreća se ne sme otvarati pre nego što se BO na dan glasanja okupi na biračkom mestu.' },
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
          {
            id: 'okupljanje',
            tekst: 'BO okupljen na biračkom mestu najkasnije u 6:00',
            prirucnik: { str: '20', tekst: 'Na dan glasanja BO se sastaje najkasnije u 6:00 na biračkom mestu.' },
          },
          {
            tekst: 'Prisutna su najmanje tri člana BO',
            prirucnik: { str: '20', tekst: 'Priručnik ne pominje broj tri. Član BO ili njegov zamenik treba da bude prisutan od okupljanja do popunjavanja zapisnika.', odnos: 'nema' },
          },
          {
            tekst: 'Proverena rešenja članova i zamenika i akreditacije posmatrača',
            prirucnik: { str: '12 i 14', tekst: 'U materijalu su rešenje o imenovanju BO, njegove izmene i spisak akreditovanih posmatrača, po kojem se proverava ko sme da bude prisutan.' },
          },
          {
            tekst: 'Prisustvo članova BO upisano u evidenciju',
            prirucnik: { str: '29', tekst: 'Predsednik ceo dan vodi računa da se članovi i zamenici upisuju u evidenciju, po kojoj se isplaćuje naknada. Upis u evidenciju ne zamenjuje potpis na zapisniku.' },
          },
          {
            tekst: 'Broj na zatvornici upoređen sa zapisnikom, presečena i sačuvana',
            vazno: true,
            prirucnik: { str: '21', tekst: 'Predsednik makazama seče zatvornicu, mora da je sačuva i posle glasanja preda LIK-u. Sadržaj vreće se zatim poredi sa zapisnikom o primopredaji.' },
          },
          {
            tekst: 'Ponovo provereni birački spisak, broj listića, materijal, UV lampe i sprej',
            prirucnik: { str: '21', tekst: 'Materijal se poredi sa zapisnikom o primopredaji. Ako nešto nedostaje, odmah se obaveštava LIK.' },
          },
          {
            id: 'koverte-100',
            tekst: 'Koverte sa po 100 listića nisu otvarane, otvorena je samo ona sa manje',
            prirucnik: { str: '21', tekst: 'Broje se koverte sa po 100 listića bez otvaranja i listići u koverti sa manje od 100. Sledeća koverta se otvara tek kad se prethodna potroši.' },
          },
          {
            tekst: 'Kartonski paravani okrenuti otvorom ka zidu, a kabine tako da niko ne vidi listić',
            prirucnik: { str: '24', tekst: 'Kartonski paravani se postavljaju otvorom ka zidu, sa razmakom od najmanje jednog metra. Kabine se postavljaju tako da niko, pa ni članovi BO, ne može da vidi kako birač popunjava listić.' },
          },
          {
            id: 'istaknuto',
            tekst: 'Istaknuti oznake BM, lista kandidata, posteri i zastava, a na kutiji je oznaka',
            prirucnik: { str: '22 i 24', tekst: 'Oznaka BM stoji na ulazu u objekat i u prostoriju, lista kandidata i posteri ispred prostorije, a državna zastava u njoj. Na kutiju se lepi njena oznaka.' },
          },
          {
            id: 'propaganda',
            tekst: 'Uklonjen propagandni materijal iz prostorije i neposredno ispred BM',
            prirucnik: { str: '25 i 26', tekst: 'Materijal uklanja BO, a ako ne može, obaveštava LIK. O tome se stara sve vreme glasanja.' },
          },
          {
            id: 'zaduzenja',
            tekst: 'Podeljena zaduženja, određeni poverenici za glasanje van BM i član za kontrolni formular',
            prirucnik: { str: '26 i 27', tekst: 'Dogovara se ko vodi UV lampu, identitet, izvod, sprej, listiće i kutiju. Određuju se i tri poverenika za glasanje van BM i član za kontrolni formular. Članovi mogu da se smenjuju.' },
          },
          {
            tekst: 'Popunjen početni deo zapisnika',
            prirucnik: { str: '27 i 28', tekst: 'Pre otvaranja se popunjavaju tačke 1 do 4: broj BM, opština, datum i broj upisanih birača. Dopisani birači se dodaju, izbrisani oduzimaju, a birači iz posebnog izvoda Vojske uračunavaju.' },
          },
          {
            id: 'kartice',
            tekst: 'Svi članovi nose identifikacione kartice na vidnom mestu',
            prirucnik: { str: '29', tekst: 'Kartice se nose sve vreme dok su članovi na biračkom mestu.' },
          },
          {
            id: 'otvaranje',
            tekst: 'Biračko mesto otvoreno u 7:00 i vreme upisano u zapisnik',
            prirucnik: { str: '29', tekst: 'Biračko mesto se otvara u 7:00 i neprekidno je otvoreno do 20:00. Vreme otvaranja se odmah upisuje u tačku 5 zapisnika.' },
          },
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
          {
            id: 'provera',
            tekst: 'Prvom biraču provereni prst UV lampom, identitet i upis u spisak',
            prirucnik: { str: '30', tekst: 'Pre provere kutije prvom biraču se UV lampom proverava prst, utvrđuje identitet i proverava da je upisan u izvod.' },
          },
          {
            tekst: 'Provereno da prvi birač nije član BO sa tog biračkog mesta',
            prirucnik: { str: '30', tekst: 'Kutija se ne može proveravati pred biračem koji je član BO na tom mestu, koji je već glasao, nema važeću ispravu ili nije upisan u izvod.' },
          },
          {
            tekst: 'Kutija pokazana prazna, a kontrolni list popunjen, potpisan i ubačen u nju',
            prirucnik: { str: '30', tekst: 'Pred prvim biračem se utvrđuje da je kutija ispravna i prazna, popunjava se i potpisuje kontrolni list, pa se ubacuje u kutiju.' },
          },
          {
            id: 'potpisi',
            tekst: 'Kontrolni list potpisali prvi birač i svi prisutni članovi i zamenici',
            prirucnik: { str: '30 i 62', tekst: 'Potpisuju ga svi prisutni članovi i zamenici i prvi birač. Ako list nije u kutiji, nije popunjen ili nema potpis prvog birača i bar jednog člana, glasanje se poništava.' },
          },
          {
            tekst: 'Tek posle toga kutija zatvorena i zapečaćena velikim nalepnicama i jemstvenikom',
            prirucnik: { str: '30', tekst: 'Kutija se pečati jemstvenikom i isključivo nalepnicama sa grbom Republike Srbije. Manje nalepnice za koverte ne smeju da se koriste.' },
          },
          {
            tekst: 'Popunjen odgovarajući deo zapisnika',
            prirucnik: { str: '30', tekst: 'Upisuju se ime i prezime prvog birača (tačka 6) i njegov broj u izvodu iz biračkog spiska (tačka 7).' },
          },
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
          {
            tekst: 'Pravila iz podsetnika postavljena i važe za sve',
            prirucnik: { str: '56 do 59', tekst: 'BO se stara o redu na biračkom mestu i sme da prekine glasanje dok se red ne uspostavi. Prekid i razlog se upisuju u zapisnik.' },
          },
          {
            tekst: 'Svaki birač prolazi isti redosled (ispod)',
            prirucnik: { str: '33', tekst: 'Redosled je: UV lampa, identitet, provera upisa i potpis u izvodu, sprej, uručivanje listića, poučavanje birača.' },
          },
          {
            id: 'poucavanje',
            tekst: 'Biraču objašnjeno kako se glasa, a jedan član prati da ubaci presavijen listić',
            prirucnik: { str: '40 i 42', tekst: 'Birač se poučava da je glasanje tajno, da sam bira paravan ili kabinu i da listić presavije. Jedan član se stara da listić završi u kutiji.' },
          },
          {
            tekst: 'Jedan član BO vodi evidenciju izašlih birača',
            prirucnik: { str: '59', tekst: 'Izlaznost sme da se beleži samo crticama na posebnom papiru, a broj mora biti dostupan svim članovima BO. Spiskovi ko je izašao, van izvoda, nisu dozvoljeni.' },
          },
          {
            id: 'posmatraci',
            tekst: 'Posmatrači upisani u zapisnik o posmatračima čim dođu',
            prirucnik: { str: '78 i 79', tekst: 'Upisuju se ime, organizacija, primedbe i vreme odlaska. Posmatrač sam upisuje svoje primedbe i potpisuje ih.' },
          },
          {
            id: 'prekid',
            tekst: 'Ako je bilo prekida, trajanje i razlog upisani u zapisnik',
            prirucnik: { str: '59', tekst: 'Prekid i razlog idu u tačke 8.1 i 8.2. Ako prekid ili kašnjenje otvaranja traje duže od jednog sata, glasanje se produžava za toliko vremena.' },
          },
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
            prirucnik: { str: '43', tekst: 'Birač se može javiti LIK-u najranije 72 sata pre dana glasanja i najkasnije do 11:00 na dan glasanja, ali i direktno biračkom odboru na dan glasanja do 11:00.', odnos: 'odstupa' },
          },
          {
            id: 'prijava-bo',
            tekst: 'Zabeležene i prijave koje je primio sam birački odbor, do 11:00',
            prirucnik: { str: '43', tekst: 'Birač na dan glasanja može do 11:00 da se prijavi i direktno biračkom odboru.' },
          },
          {
            tekst: 'Od LIK-a dobijen zvaničan spisak prijavljenih (mora da ima pečat i potpis)',
            prirucnik: { str: '43', tekst: 'LIK vodi evidenciju prijavljenih i blagovremeno obaveštava BO. Pečat i potpis na spisku priručnik ne pominje.', odnos: 'nema' },
          },
          {
            tekst: 'Potvrde za glasanje van BM popunjene i provereno da su ljudi upisani u BS',
            prirucnik: { str: '43', tekst: 'Proverava se da je birač upisan u izvod i da se nalazi na području biračkog mesta. Broj se tada još ne zaokružuje. Potvrda se popunjava pre odlaska kod birača.' },
          },
          {
            tekst: 'Komisija sastavljena od članova, predstavnika tri različita kandidata',
            prirucnik: { str: '26 i 45', tekst: 'Tri poverenika su članovi ili zamenici koje su predložila tri različita predlagača, a najmanje jedan mora biti sa opozicione liste.', odnos: 'odstupa' },
          },
          {
            id: 'materijal',
            tekst: 'Spremljen materijal: lista kandidata, UV lampa, sprej, potvrde, listići, posebne i službene koverte, pribor i nalepnice',
            prirucnik: { str: '45', tekst: 'Za svakog birača treba listić, popunjena potvrda, poseban koverat za listić i službeni koverat za potvrdu i poseban koverat.' },
          },
          {
            id: 'potpis-pre',
            tekst: 'Birač potpisao potvrdu pre spreja i uručivanja listića',
            prirucnik: { str: '46', tekst: 'Potpis na potvrdi zamenjuje potpis u izvodu. Bez njega se smatra da birač nije glasao.' },
          },
          {
            tekst: 'Provera potvrda nakon glasanja van BM se vrši kada nije gužva na BM ili posle 20 h',
            prirucnik: { str: '48', tekst: 'Poverenici odmah po povratku predaju službene koverte predsedniku, koji ih otvara i proverava da li je potvrda u njima i da li je potpisana.', odnos: 'odstupa' },
          },
          {
            tekst:
              'Potvrde proverene: redni brojevi zaokruženi i upisano u BS „glasao van BM“, a u zapisnik na kraju dana upisan broj glasača van BM',
            prirucnik: { str: '48 i 49', tekst: 'Tek kad se utvrdi da je potvrda potpisana, zaokružuje se broj i upisuje napomena „glasao van b.m.“. Broj birača ide u tačku 14, a broj potpisanih potvrda u tačku 14.1 zapisnika.' },
          },
          {
            tekst: 'Listići ubačeni u kutiju tako da se ne vidi glas',
            prirucnik: { str: '48', tekst: 'Predsednik otvara poseban koverat i presavijen listić ubacuje u kutiju tako da se ne vidi za koga je birač glasao.' },
          },
          {
            id: 'nepotpisane',
            tekst: 'Koverat uz nepotpisanu potvrdu nije otvoren i ide uz neupotrebljene listiće',
            prirucnik: { str: '48', tekst: 'Ako potvrda nije potpisana, u izvod se ne upisuje da je birač glasao, a zapečaćen koverat se predaje u koverti sa neupotrebljenim listićima.' },
          },
          {
            tekst: 'Popunjen deo zapisnika za glasanje van BM i brojevi se slažu',
            prirucnik: { str: '49', tekst: 'Upisuju se broj birača koji su glasali van BM (tačka 14) i broj popunjenih i potpisanih potvrda (tačka 14.1).' },
          },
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
          {
            id: 'red-20h',
            tekst: 'Glasali svi koji su se u 20:00 zatekli u redu',
            prirucnik: { str: '60', tekst: 'Određeni član utvrđuje koliko birača je u redu, staje iza poslednjeg i čeka da svi glasaju.' },
          },
          {
            tekst: 'Prostorija zaključana, ako je moguće',
            prirucnik: { str: '60', tekst: 'Kad poslednji birač glasa i izađe, BO zaključava prostoriju i počinje utvrđivanje rezultata. Priručnik ne predviđa izuzetak.' },
          },
          {
            tekst: 'Utvrđen broj zaokruženih i potpisanih birača u spisku i broj neupotrebljenih listića',
            prirucnik: { str: '62', tekst: 'Izašli birači su zbir potpisa u izvodu, u spisku naknadnih promena i u posebnom izvodu, plus napomene o glasanju van BM. Broj ide u rubriku 11.1 kontrolnog formulara.' },
          },
          {
            id: 'van-bm-zbir',
            tekst: 'U broj izašlih uračunati i oni sa napomenom „glasao van BM“',
            prirucnik: { str: '62', tekst: 'Izašli su svi potpisi i sve napomene o glasanju van BM, u izvodu, spisku promena i posebnom izvodu.' },
          },
          {
            tekst: 'Oko stola koji je namešten za brojanje nema gužve',
            prirucnik: { tekst: 'Priručnik ne govori o rasporedu oko stola. Kaže da utvrđivanju rezultata moraju da prisustvuju svi članovi BO ili njihovi zamenici (str. 61).', odnos: 'nema' },
          },
          {
            tekst: 'Spisak i vreća sa sačuvanom zatvornicom na vidnom i sigurnom mestu',
            prirucnik: { str: '21', tekst: 'Zatvornica mora da se sačuva i preda LIK-u posle glasanja. Mesto čuvanja spiska i vreće priručnik ne propisuje.' },
          },
          {
            tekst: 'Prebrojani i spakovani neupotrebljeni listići',
            prirucnik: { str: '73 i 79', tekst: 'Broj neupotrebljenih listića ide u tačku 12 zapisnika. Koverte se, po priručniku, pakuju kad se završi popunjavanje zapisnika.' },
          },
          {
            id: 'kutija-ispravna',
            tekst: 'Pre otvaranja provereno da je kutija zapečaćena i ispravna',
            prirucnik: { str: '62', tekst: 'Kutija se otvara tek kad se utvrdi broj izašlih i proveri da je sve vreme bila zapečaćena i ispravna.' },
          },
        ],
      },
      {
        naslov: 'Brojanje',
        opis: 'Obeležavati koverte u kojima pakujete glasačke listiće imenom opštine i brojem BM za koje ste zaduženi.',
        stavke: [
          {
            id: 'list-potpisan',
            tekst: 'Kontrolni list nađen u kutiji, popunjen i potpisan',
            prirucnik: { str: '62', tekst: 'Bez kontrolnog lista, ili bez potpisa prvog birača i bar jednog člana BO, LIK po službenoj dužnosti poništava glasanje na tom mestu.' },
          },
          {
            tekst: 'Kontrolni list izvađen, zapečaćen u kovertu i ostavljen na vidnom mestu',
            prirucnik: { str: '62 i 79', tekst: 'Prvo se proverava da je list u kutiji, popunjen i potpisan, i to se upisuje u tačke 10 i 10.1. U kovertu se pakuje posle popunjavanja zapisnika. Kontrolni list se ne broji kao listić.' },
          },
          {
            id: 'svi-listici',
            tekst: 'Prebrojani svi listići iz kutije, pre razvrstavanja',
            prirucnik: { str: '62', tekst: 'Ukupan broj listića iz kutije ide u rubriku 11.2. Ako ih je više od izašlih birača, mora se proveriti kako je do toga došlo.' },
          },
          {
            tekst: 'Prebrojani (jedan po jedan) nevažeći i važeći listići',
            prirucnik: { str: '62 i 63', tekst: 'Redosled je: svi listići iz kutije (11.2), razvrstavanje, nevažeći (11.3), pa važeći (11.4).' },
          },
          {
            tekst: 'Nevažeći u koverti, koja se ne pečati odmah',
            prirucnik: { str: '79', tekst: 'Koverte se pakuju i pečate nalepnicom kad se završi popunjavanje zapisnika. Na koverti pišu sadržaj, opština i broj BM.' },
          },
          {
            tekst: 'Važeći razvrstani po kandidatima i prebrojani',
            prirucnik: { str: '63', tekst: 'Važeći listići se razvrstavaju i broje, a rezultat ide u rubriku 11.5. Važi svaki listić iz kojeg se sigurno vidi za koga je birač glasao, i kad na njemu ima komentara.' },
          },
        ],
      },
      {
        naslov: 'Zapisnik',
        opis: 'Zapisnik je zvaničan dokument, potrudite se da u njemu ne pravite greške tokom popunjavanja.',
        stavke: [
          {
            tekst: 'Prvo kontrolni formular i provera zbirova, pa zapisnik',
            vazno: true,
            prirucnik: { str: '70', tekst: 'Zbir glasova jednak je broju važećih. Važeći i nevažeći zajedno su broj listića u kutiji. Listića ne sme biti više od izašlih, ni izašlih više od upisanih birača. Tek onda se popunjava zapisnik.' },
          },
          {
            tekst: 'Zapisnik potpuno popunjen, primedbe (ukoliko ih ima) priložene',
            prirucnik: { str: '74', tekst: 'Nijedna rubrika sa rezultatima ne sme ostati prazna. Član sa primedbama predaje posebnu ispravu, koja se upisuje u tačku 16.1 i ide LIK-u uz zapisnik.' },
          },
          {
            id: 'kraj-rada',
            tekst: 'Upisani datum i vreme završetka rada',
            prirucnik: { str: '77', tekst: 'Na kraju se upisuju datum i vreme kad je BO završio popunjavanje zapisnika. To nije isto što i vreme zatvaranja iz tačke 9.' },
          },
          {
            tekst: 'Potpisali su ga najmanje tri člana BO',
            vazno: true,
            prirucnik: { str: '77', tekst: 'Zapisnik potpisuju svi članovi BO ili zamenici odsutnih članova. To je njihova zakonska obaveza.', odnos: 'odstupa' },
          },
          {
            tekst: 'Uzet četvrti primerak zapisnika',
            prirucnik: { str: '78', tekst: 'Prvi i drugi primerak idu LIK-u, treći se ističe na biračkom mestu. Preostala tri dobijaju članovi koje su predložili podnosioci sa najviše glasova na tom BM, a neuručeni idu LIK-u.', odnos: 'odstupa' },
          },
          {
            id: 'zapisnik-posmatraci',
            tekst: 'Popunjen zapisnik o posmatračima, ako ih je bilo',
            prirucnik: { str: '78 i 79', tekst: 'Prva dva primerka idu uz prvi i drugi primerak zapisnika o radu, a preostala četiri dobijaju posmatrači prisutni na kraju rada.' },
          },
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
          {
            tekst: 'Svi listići i kontrolni list u propisanim, označenim i zapečaćenim kovertama',
            prirucnik: { str: '79', tekst: 'U posebne koverte idu kontrolni list, neupotrebljeni, važeći i nevažeći listići, i potvrde za glasanje van BM. Na svakoj pišu sadržaj, opština i broj BM, i svaka se pečati nalepnicom.' },
          },
          {
            tekst: 'Razdvojeno šta ide u vreću, a šta van nje; zatvornica i evidencije sačuvane',
            prirucnik: { str: '79 do 83', tekst: 'U vreću idu koverte sa listićima i kontrolnim listom, stara zatvornica i zavezana kesa sa priborom. Zapisnici, izvod, potvrde i evidencije ne idu u vreću.' },
            prikaz: 'pakovanje',
          },
        ],
      },
      {
        naslov: 'Pre polaska u opštinu',
        stavke: [
          {
            tekst: 'Treći primerak zapisnika ističe se na biračkom mestu',
            prirucnik: { str: '78 i 80', tekst: 'Treći primerak se ističe na biračkom mestu, na javni uvid, kad se popuni zapisnik i spakuje materijal.' },
          },
          { tekst: 'Ceo materijal fizički proveren:',
        prirucnik: { str: '81 i 82', tekst: 'Spisak svega što se predaje LIK-u, a šta opštinskoj upravi, nalazi se iznad, u delu Pakovanje.' }, prikaz: 'materijal' },
        ],
      },
      {
        naslov: 'Predaja',
        stavke: [
          {
            id: 'ko-predaje',
            tekst: 'Materijal LIK-u predaje predsednik ili njegov zamenik',
            prirucnik: { str: '80', tekst: 'Po zakonu materijal predaje predsednik BO ili njegov zamenik, a primopredaji mogu da prisustvuju svi članovi.' },
          },
          {
            tekst: 'Vreća je sve vreme u vašim rukama do LIK-a',
            prirucnik: { str: '81', tekst: 'Materijal se LIK-u dostavlja bez odlaganja. Za izbore 25. oktobra rok je bio do 8:00 narednog dana, a za ove izbore rok proverite sa LIK-om.' },
          },
          {
            tekst: 'Posle provere materijala vreća zatvorena sigurnosnom zatvornicom',
            prirucnik: { str: '82', tekst: 'Vreću belom zatvornicom pečati LIK posle primopredaje, u prisustvu članova BO koji su predali materijal. U njoj mora biti i zatvornica od pre glasanja.' },
          },
          {
            tekst: 'Zapisnik o primopredaji popunjen i potpisan, broj zatvornice upisan',
            prirucnik: { str: '81 i 82', tekst: 'O primopredaji posle glasanja sastavlja se poseban zapisnik, u koji se upisuje serijski broj bele zatvornice.' },
          },
          {
            tekst: 'Primerak zapisnika preuzet',
            prirucnik: { str: '83', tekst: 'Primerak zapisnika o primopredaji ne stavlja se u vreću. Kome tačno pripada BO primerak, priručnik ne navodi.' },
          },
          {
            id: 'uprava',
            tekst: 'Kutija, paravani, lampe, sprejevi i kartice predati opštinskoj upravi',
            prirucnik: { str: '82', tekst: 'Posle predaje LIK-u ostali materijal preuzima opštinska uprava, zajedno sa po jednim primerkom evidencija o prisutnosti.' },
          },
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

// Iz RIK-ovog "Priručnika za rad biračkih odbora 2026", poglavlja 10.5 i 11 (str. 79 do 83).
// Priručnik je izdat za parlamentarne izbore 25. 10. 2026, zato izvor piše i na stranici.
export const CEK_PAKOVANJE = {
  uVrecu: [
    'Koverta sa Kontrolnim listom za proveru ispravnosti glasačke kutije',
    'Koverta sa neupotrebljenim glasačkim listićima',
    'Koverta sa važećim glasačkim listićima',
    'Koverta sa nevažećim glasačkim listićima',
    'Sigurnosna zatvornica kojom je vreća bila zapečaćena pre glasanja',
    'Zavezana kesa ili manja vreća: sprejevi, UV lampe i kancelarijski materijal, uključujući makaze',
  ],
  vanVrece: [
    'Zapisnik o radu biračkog odbora, prvi (originalni) i drugi primerak, sa posebnim ispravama sa primedbama ako ih ima',
    'Zapisnik o posmatračima, prvi (originalni) i drugi primerak',
    'Izvod iz biračkog spiska, sa spiskom naknadnih promena i posebnim izvodom za Vojsku Srbije ako postoje',
    'Koverta sa potvrdama o izbornom pravu za glasanje van biračkog mesta, potpisanim i nepotpisanim',
    'Evidencije o prisutnosti članova i zamenika, po jedan primerak za stalni i prošireni sastav',
    'Primerak zapisnika o primopredaji posle glasanja, kad se sačini u LIK-u',
  ],
  uprava: [
    'Glasačka kutija',
    'Kartonski paravani i paravani u obliku kabine',
    'Sprejevi, UV lampe, pribor za pisanje i makaze (iz zavezane kese)',
    'Identifikacione kartice članova sa štipaljkama',
    'Po još jedan primerak evidencija o prisutnosti',
  ],
  koverte:
    'Na svakoj koverti piše sadržaj, naziv opštine i broj biračkog mesta. Sve koverte se pečate nalepnicom.',
  nepotpisana:
    'Ako potvrda za glasanje van BM nije potpisana, koverat sa tim listićem se ne otvara, već ide u kovertu sa neupotrebljenim listićima.',
  izvor:
    'Prema Priručniku za rad biračkih odbora RIK-a, izdatom za parlamentarne izbore 25. oktobra 2026. (str. 48 i 79 do 83). U slučaju nedoumice pitajte LIK.',
};

export const CEK_PODSETNIK: Record<'pravila' | 'policija' | 'lik' | 'zapisnik', CekStavka[]> & {
  stab: string;
  nepredvidjeno: string;
} = {
  pravila: [
    {
      tekst: 'Bez mobilnih telefona na biračkom mestu.',
      prirucnik: { str: '56 do 59', tekst: 'Priručnik ne zabranjuje telefon potpuno. Posmatrač koji ga koristi može biti udaljen, a niko ne sme neovlašćeno da snima ili da javlja ko je glasao.' },
    },
    {
      tekst: 'Birača u prostoriji ima koliko i paravana.',
      prirucnik: { str: '41 i 56', tekst: 'U prostoriji sme biti najviše onoliko birača koliko ima mesta za tajno glasanje, računajući paravane i kabine.' },
    },
    {
      tekst: 'UV lampa je stalno upaljena.',
      prirucnik: { tekst: 'Priručnik ne traži da lampa bude stalno upaljena, već da se svakom biraču prvo proveri prst (str. 33).', odnos: 'nema' },
    },
    {
      tekst: 'Spisak se ne prelistava, olovka je pričvršćena.',
      prirucnik: { tekst: 'Priručnik ovo ne pominje. Izvodom rukuje samo član zadužen za to (str. 37).', odnos: 'nema' },
    },
    {
      tekst: 'Imena i redni brojevi birača ne čitaju se naglas.',
      prirucnik: { tekst: 'Priručnik ne pominje čitanje naglas. Zabranjeno je neovlašćeno javljanje ko je izašao na izbore (str. 59).', odnos: 'nema' },
    },
    {
      tekst: 'Posmatrači ne učestvuju u radu BO.',
      prirucnik: { str: '57 i 58', tekst: 'Posmatrači prate svaku fazu rada, ali ne smeju da ometaju BO. U tom slučaju BO može da ih udalji i odmah obaveštava LIK.' },
    },
  ],
  policija: [
    {
      tekst: 'Neko iznosi glasački listić',
      prirucnik: { str: '42', tekst: 'Ako birač nije ubacio listić u kutiju, obaveštavaju se i policija i LIK.' },
    },
    {
      tekst: 'Kutija je razbijena',
      prirucnik: { tekst: 'Priručnik ovaj slučaj ne opisuje posebno. Kutija mora sve vreme da bude zapečaćena i ispravna (str. 62).', odnos: 'nema' },
    },
    {
      tekst: 'Fizički obračun',
      prirucnik: { str: '59', tekst: 'Policija ulazi samo na poziv predsednika BO, kad su narušeni red i mir. BO može da prekine glasanje dok se red ne uspostavi.' },
    },
    {
      tekst: 'Veći incident na biračkom mestu',
      prirucnik: { str: '59', tekst: 'Policija ulazi samo na poziv predsednika BO. Prekid glasanja i razlog upisuju se u zapisnik.' },
    },
  ],
  lik: [
    {
      tekst: 'Fali izborni materijal ili kontrolni list',
      prirucnik: { str: '21 i 22', tekst: 'Ako nešto nedostaje, odmah se obaveštava LIK. Bez kontrolnog lista, kutije, izvoda, spreja ili UV lampe glasanje ne može da počne.' },
    },
    {
      tekst: 'Višak ili manjak listića pri otvaranju',
      prirucnik: { str: '21 i 22', tekst: 'O manjku se obaveštava LIK, ali netačan broj listića nije razlog da se biračko mesto ne otvori.' },
    },
    {
      tekst: 'Vodi se paralelna evidencija',
      prirucnik: { str: '59', tekst: 'Spiskovi ko je izašao ili nije izašao, van izvoda iz biračkog spiska, narušavaju red. Dozvoljene su samo crtice za izlaznost.' },
    },
  ],
  zapisnik: [
    {
      tekst: 'Nijedno polje ne ostaje prazno: kosa crta, a kod brojeva nula.',
      prirucnik: { str: '74', tekst: 'Kod glasova se upisuje nula ili povlaka. Kosu crtu priručnik ne pominje.' },
    },
    {
      tekst: 'Greška se ne briše: precrta se, upiše tačan podatak i potpiše onaj ko je ispravio.',
      prirucnik: { str: '76', tekst: 'Pogrešan podatak se precrtava, pored se upisuje ispravan i potpisuje se onaj ko je ispravio.' },
    },
  ],
  stab: 'Kad zovete policiju ili LIK, uvek obavestite i štab.',
  nepredvidjeno:
    'Ukoliko dođe do situacije koju ovaj priručnik nije predvideo, javite se svom opštinskom izbornom štabu i lokalnoj izbornoj komisiji.',
};

export const PODSETNIK_ID = 'podsetnik';

export function stavkaId(faza: CekFaza, grupa: number, i: number): string {
  const { stavke } = faza.grupe[grupa];
  const kljuc = stavke[i].id ?? stavke.slice(0, i).filter((s) => !s.id).length;
  return `${faza.id}-${grupa}-${kljuc}`;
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
