# Grant CRM – prototip demonstrues

CRM për konsulencë grantesh, me portal për klientë dhe partnerë. Të gjitha të dhënat janë fiktive.

**Teknologjitë:** React + TypeScript + Tailwind, Node.js + Express, PostgreSQL (Docker) + Prisma.

## Nisja

Duhen Node.js 22+ dhe Docker Desktop. Herën e parë (në Windows, nga PowerShell):

```
npm run setup
npm run dev
```

Hap http://localhost:5173. Më pas mjafton `npm run dev`.

| Komanda | Çfarë bën |
|---|---|
| `npm run db:seed` | **Fshin të dhënat** dhe rikthen gjendjen fillestare të demos |
| `npm run db:save` | Ruan databazën te `databaza/grant-crm.sql` |
| `npm run db:load` | **Zëvendëson të dhënat** me ato të skedarit; gjendja e mëparshme ruhet në të njëjtën dosje |
| `npm test` | Teston API-në dhe kufizimet e qasjes (kërkon databazën me të dhëna demo) |
| `npm run typecheck` | Kontrollon tipet |

Portet: 5173 (ndërfaqja), 4100 (API), 5450 (PostgreSQL).

## Bartja në kompjuter tjetër

`npm run setup` krijon databazën, tabelat dhe të dhënat demo, prandaj për demon mjafton projekti. Për të bartur edhe të dhënat që ke shtuar vetë:

1. Në kompjuterin e parë: `npm run db:save`.
2. Në kompjuterin tjetër, brenda projektit: `npm run setup`.
3. Kopjo skedarin te `databaza/grant-crm.sql` dhe ekzekuto `npm run db:load`.
4. Nise me `npm run dev`.

Skedari përmban të dhënat e klientëve, prandaj nuk ruhet në git. `npm run setup` e rikthen databazën te demoja: përdore vetëm herën e parë.

## Versioni demonstrues pa server

Për ta shfaqur ndërfaqen si faqe statike (p.sh. në Vercel), pa server dhe pa databazë:

| Komanda | Çfarë bën |
|---|---|
| `npm run demo` | E ndërton dhe e hap te http://localhost:5180 |
| `npm run demo:data` | Rikrijon të dhënat shembull te `client/src/demo/data.json`, nga një databazë e përkohshme |

Vizitori zgjedh një rol dhe i sheh të gjitha faqet; ndryshimet nuk ruhen. Datat lëvizin vetë, që afatet të mbeten të sakta. Në Vercel zgjidhet `client` si Root Directory; pjesa tjetër lexohet nga `client/vercel.json`. Ndërtimi normal nuk e përmban këtë pjesë.

## Llogaritë demo

Fjalëkalimi për të gjitha: `Demo2026!`

| Roli | Email |
|---|---|
| Super Administrator | super@demo.test |
| Administrator | admin@demo.test |
| Konsulent | konsulent@demo.test |
| Klient | klient@demo.test |
| Partner | partner@demo.test |

## Ideja

Një CRM i zakonshëm tregon të dhëna. Ky përgjigjet në pyetjen e konsulentit: **kë duhet ta kontaktoj sot, për cilin grant dhe pse?**

| Faqja | Çfarë ka të veçantë |
|---|---|
| Hyrja | Vizitori plotëson një fjali dhe sheh menjëherë cilat thirrje i përshtaten, pa llogari |
| Sot | Radhë pune e renditur sipas ngutshmërisë, me arsyen dhe pikët për çdo rresht |
| Bizneset | Çdo biznes përballë çdo thirrjeje të hapur; qeliza tregon përputhjen ose aplikimin |
| Dosja e biznesit | Një vijë kohore: bisedat e kaluara, sot, afatet që vijnë |
| Shitjet | Faza përballë heshtjes: shihen bisedat që po ftohen |
| Java | Detyrat në shtatë ditët që vijnë, me tërheqje nga një ditë në tjetrën |
| Grantet | Koha e mbetur për çdo thirrje; sita tregon te cili kriter bie secili biznes |
| Klienti | Lëviz shumën e investimit dhe sheh cilat thirrje e mbulojnë |
| Partneri | Kodi i ftesës dhe rruga e çdo referimi |

### Si renditet radha e punës

Rregullat janë te `server/src/domain/priority.ts`, pa AI. Pikët janë gjithmonë shuma e arsyeve që shfaqen.

| Arsyeja | Pikë bazë | Shtesa |
|---|---|---|
| Detyrë me vonesë | 50 | 5 për çdo ditë, deri në 25 |
| Kërkesë e re ose mesazh pa përgjigje i klientit | 45 | 5 për çdo ditë, deri në 25 |
| Aplikim i padorëzuar, afati brenda 21 ditësh | 40 | 2 për çdo ditë më afër afatit |
| Biznes i ri pa asnjë kontakt | 30 | 4 për çdo ditë, deri në 20 |
| Plotëson kriteret, pa aplikim | 25 | deri në 30 për afatin, 15 kur përputhet shuma |
| Bisedë pa vazhdim prej 7 ditësh | 20 | 1 për çdo ditë, deri në 25; 15 për ofertë, 8 për takim |

Çdo biznes del një herë. Kur ka një detyrë të planifikuar, ofertat dhe kujtesat për bisedë nuk përsëriten.

## Rrjedha e propozuar për prezantim (rreth 8 minuta)

1. **Pa u kyçur:** ndrysho fjalinë në faqen e hyrjes dhe shih si ndryshojnë thirrjet.
2. **Administratori, Sot:** shpjego pse rreshti i parë është i pari, pastaj zgjidhe dhe shih si vjen tjetri.
3. **Bizneset:** kliko një qelizë "Përshtatet" dhe regjistro interesimin.
4. **Shitjet:** trego bisedat që po ftohen dhe tërhiq një biznes në fazën tjetër.
5. **Grantet:** hap një thirrje dhe kliko një hap të sitës. Te "Shto thirrje", numri i bizneseve ndryshon ndërsa zgjedh kriteret.
6. **Klienti** (dritare private): lëviz shumën e investimit dhe aktivizo "Qasja e partnerit". Shkruaji konsulentit te biseda: mesazhi del te "Sot" i stafit. Te **partneri**, detajet hapen vetëm tani.
7. Ndrysho statusin e një aplikimi si staf. Klienti e sheh brenda 30 sekondash.

## Çfarë mbulon

Hyrja me role, radha e punës dhe statistikat, bizneset me importim CSV, fazat e shitjes, detyrat, grantet me përputhje sipas rregullave, portali i klientit dhe portali i partnerit.

- **Njoftime** brenda aplikacionit për stafin, klientët dhe partnerët (pa email apo SMS).
- **Rikujtime për afatet:** 21, 7 dhe 2 ditë para mbylljes, çdo klient njoftohet një herë për hap. Serveri i kontrollon në nisje dhe çdo orë.
- **Bisedë në portal** mes klientit dhe konsulentit; mesazhet ruhen edhe në historikun e biznesit.
- **Kontaktet e autorizuara** i menaxhon vetë klienti; çdo ndryshim ruhet në historik.
- **Kanalet:** telefonatë, email, SMS, Viber, WhatsApp, Messenger, Instagram, LinkedIn, rrjet tjetër social dhe takim.
- **Filtrim** sipas sektorit, komunës, madhësisë, interesimit dhe statusit.
- **Partnerët** shtohen nga administratori, me kod referimi dhe llogari.
- **Historik ndryshimesh** për çdo biznes: çfarë ndryshoi, nga cila vlerë në cilën dhe kur.
- **Eksportim CSV** sipas filtrave; skedari mund të importohet përsëri.
- **Kërkim i shpejtë** nga çdo faqe e stafit me Ctrl+K.

Qasja kontrollohet në server. Klienti merr vetëm biznesin e vet; partneri merr vetëm referimet e veta dhe status të kufizuar, derisa klienti të japë autorizim.

## Arkitektura e serverit

| Shtresa | Përgjegjësia |
|---|---|
| `routes` + `middleware` | Lidh adresat me controllers; kyçja, roli, CORS dhe gabimet |
| `controllers` | Pranon kërkesën HTTP, validon formën e të dhënave, kthen përgjigjen |
| `services` | Rregullat e biznesit; nuk njeh as HTTP-në, as Prisma-n |
| `repositories` | E vetmja shtresë që flet me databazën |

`domain` mban rregullat e pastra (p.sh. përputhjen e granteve) dhe `validation` skemat zod. `test/layers.test.ts` dështon nëse një shtresë anashkalon tjetrën.

## Siguria

- **JWT:** access token 15 minuta, refresh token 7 ditë, me sekrete të ndryshme dhe në cookie `httpOnly`. Refresh token ndërrohet në çdo përdorim; ripërdorimi i një tokeni të vjetër mbyll gjithë sesionin.
- **Rolet:** kontrollohen në server për çdo endpoint të mbrojtur.
- **Fjalëkalimet:** ruhen vetëm si hash bcrypt.
- **Validimi:** çdo hyrje kalon nga zod; Prisma përdor pyetje të parametrizuara kundër SQL injection.
- **CORS:** lejohen vetëm origjinat në `CORS_ORIGINS`.
- **Sekretet:** vetëm në `server/.env`, që nuk ruhet në git. Shabllon: `server/.env.example`.

Nëse fshin `server/.env` por jo databazën, gjenerohet fjalëkalim i ri që nuk përputhet me të vjetrin. Ruaje `.env` ose rikrijo edhe databazën.

## Fazat e ardhshme

- Njoftime me email dhe SMS, menaxhim i llogarive të stafit
- Dokumente, kontrata, fatura, pagesa, abonime dhe komisione
- Fushata dhe integrim me SMS, email, Viber dhe WhatsApp
- AI për përmbledhje thirrjesh dhe propozime, me verifikim nga stafi
- Lidhje me të dhënat e ARBK-së
- Para përdorimit real: heqja e llogarive demo, kufizim i tentimeve të kyçjes, verifikim i emailit, rivendosje e fjalëkalimit, kopje rezervë dhe publikim me HTTPS
