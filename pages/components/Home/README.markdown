# Home — `/`

Page: `pages/home.vue`, which only stacks these sections in order. To reorder or
hide a section, edit `home.vue`.

| # | Component | What it shows | Data |
|---|---|---|---|
| 1 | `HomeHero.vue` | Title, "the reference catalogue … for **N species** recorded from the peninsula and its islands (M in the whole catalogue)", name search, quick links (genera table, atlas, identification keys), and a slideshow of "plates": plate I is the *Scaeva* photograph (`../images/scaeva.jpg`, © Serena Magagnoli), then the museum specimens; it moves on every 7 s (not with reduced motion), and the dots pick a plate | `useSoiStats` (`italy.species`, `family.species`), `useSoiImages` |
| 2 | `HomeLedger.vue` | "The catalogue in numbers", counted live: **species in Italy** of all species in SoI (with a progress bar), **genera in Italy** of all genera in SoI (bar), synonyms and other invalid species names, references, specimens, georeferenced localities | `useSoiStats` |
| 3 | `HomeSubfamilies.vue` | The four subfamilies with their share of the valid species (stacked bar) and counts | `useSoiStats` (`SUBFAMILIES`) |
| 4 | `HomeAtlasTeaser.vue` | Small Atlas map, records per month, peak month, link to `/atlas` | `../Atlas/useAtlas.js` |
| 5 | `HomeAbout.vue` | Why the catalogue (pollinators, pest control, bioindicators), links to About and Atlas. The SoI logo is a button: it opens large in a lightbox captioned "Syrphidae of Italy logo" ("Logo di Syrphidae of Italy"); Esc or a click closes it | static text |
| 6 | `HomeExplore.vue` | "Map of the site": SoI at the root, one branch per menu entry, the entries of each drop-down as leaves with their description | `header_links` from `config/header.yml` (via `__APP_ENV__`), labels through `menuLabel` — a new menu entry appears here by itself |
| 7 | `HomeNewsCite.vue` | Last 3 news with their kind (Publication / Event / News, `NewsLabel`); "Cite and reuse": the GBIF open-data card (`../Gbif/GbifOpenData.vue`), two citations with copy buttons (the website, from `config/project.yml`; the GBIF occurrence dataset, from GBIF), and the GBIF literature widget | `/news?per=3` read with `parseNewsBody` (`src/modules/news`); `../Gbif/useGbif.js`; `../GbifCitation` |
| 8 | `HomePartners.vue` | Partner logos (TaxonWorks, Species File Group, GBIF, Dolomiti Bellunesi National Park…) | list in the file; logos in `public/images/` |

Not used at the moment (kept for later): `HomeGallery.vue` (grid of diagnostic
characters, uses `useSoiImages().gallery`) and `ItalyMark.vue` (small outline of Italy
from `../Atlas/italyRegions.js`). Add `<HomeGallery />` to `home.vue` to bring the
gallery back.

## useSoiStats.js

`useSoiStats()` → shared reactive state, loaded once per visit:

- `family`: `species` (valid species of Syrphidae in SoI), `genera`, `invalid` (invalid
  species names) — from the `pagination-total` header of `/taxon_names` (descendants of
  Syrphidae, by rank and validity), so always current;
- `italy`: `species`, `genera`, `ids` — the valid species (and their genera) **with at least
  one occurrence in Italy**: every Darwin Core occurrence with `country = Italy`
  (`/dwc_occurrences.json`, pages of 1,000) — asserted distributions in Italy or an Italian
  region, specimens and literature records — matched by name to the valid species; records
  filed under a synonym count for the valid species. Species in SoI without any Italian
  occurrence (e.g. species expected in Italy and included in the keys, or non-Italian species
  in Italian collections) are not counted. The number grows as distributions are entered;
- `subfamilies[name]`: `species`, `genera`;
- `stats`: the project `/stats` (references, specimens, georeferences…); `loaded`.

Hard-coded here: `SYRPHIDAE` (taxon name 1095229, OTU 945664) and `SUBFAMILIES`
(name, author, TaxonWorks ids, colour, one-line description EN/IT). `fmt(n)` formats numbers.

## useSoiImages.js

`useSoiImages()` → `{ plates, gallery, loaded }`, loaded once.

- **Plates** (hero): depictions on *specimens* whose caption contains "habitus" and
  that have a figure label; the label ("Eristalis tenax. Male…") gives the name, which
  is looked up to link the species page. First 6.
- **Gallery**: 8 random photographs (JPEG, ≥ 900 px wide) depicted on species (OTU)
  pages. The body part comes from the file name (`PARTS`: "addome", "wing", "faccia"…).

So: to put a specimen on the home page, depict it on the specimen in TaxonWorks with a
caption containing "habitus" and a figure label starting with the species name.
