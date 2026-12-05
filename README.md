# Syrphidae of Italy (SoI)

**The open catalogue of Italian hoverflies (Diptera: Syrphidae).**
Live site: **https://syrphidaeitaly.com** · Data on GBIF: [doi:10.15468/faryxm](https://doi.org/10.15468/faryxm) · Code: MIT · Data: CC0 1.0

SoI brings together, in one place and always up to date, what is known about the
hoverflies of Italy: names and synonyms with their nomenclatural history, type material,
literature, museum and field records, distribution in the Italian regions, biology and
ecology (flight season, altitude, habitat, larval biology, flowers visited, prey and
natural enemies), identification keys and photographs. Every statement is linked to the
source (and page) that supports it.

This repository holds the **website**. The data live in the SoI project in
[TaxonWorks](https://taxonworks.org); the site reads them live through the TaxonWorks
API and holds no data of its own.

```
Literature, collections, field work ─▶ TaxonWorks (SoI project, curated) ─┬─▶ this website (TaxonPages, live API)
                                                                         ├─▶ GBIF (Darwin Core, harvested automatically)
                                                                         └─▶ data releases on Zenodo (soi-releases, DOI per version)
```

## What the site offers

| Section | Address | |
|---|---|---|
| Home | `/#/` | Search, the catalogue in numbers (species and genera recorded in Italy out of those in SoI), subfamilies, atlas teaser, map of the site, news, how to cite |
| Genera | `/#/taxa` | All genera, with Italian and world species counts, realms and keys; one page per genus |
| Explore › Atlas | `/#/atlas` | Records per Italian region, species per region, flight season of the fauna, European Red List |
| Explore › Keys | `/#/keys` | Key to the Italian genera and keys to the species of each genus (guided or full, English/Italian, printable) |
| Explore › Interactions | `/#/interactions` | Every biological association as one network; show only chosen taxa; compare two hoverflies |
| Bibliography | `/#/bibliography` | All the literature, searchable, with exports (CSV, BibTeX, RIS) |
| Data | `/#/data` | Occurrence explorer (species, records, map) with Darwin Core download |
| What's new | `/#/news`, `/#/newtaxa`, `/#/newreferences` | Publications, events and news; latest names and references |
| About | `/#/about`, `/#/help-wanted` | The project, the team, the data flow to GBIF; what is still missing |
| Releases | `/#/releases` | Frozen, citable versions of the catalogue (Zenodo DOIs) |
| Taxon pages | `/#/otus/:id/overview` | Tabs: Overview, Biological associations, Biology, Specimen & Occurrence Records, Distribution, Field observations, iNaturalist, GBIF |

Everything is in **English and Italian** and works in light and dark mode.

## How this repository is built

SoI is a [TaxonPages](https://github.com/SpeciesFileGroup/taxonpages) site. The `setup`
branch (this one) holds the SoI configuration, pages, panels and modules; at deploy the
GitHub Action takes TaxonPages from `main`, copies `setup` over it, builds and publishes
to GitHub Pages.

| Folder | What | Documentation |
|---|---|---|
| `config/` | Site settings: API and project token (`api.yml`), menu (`header.yml`), taxon page layout (`taxa_page.yml`), project and citation (`project.yml`), styles (`style/theme.css`) | below and `SOI.md` |
| `pages/` | The custom pages (one `.vue` per route) and their components | `pages/README.markdown` |
| `panels/` | The panels of the taxon pages | `panels/README.md` and one `readme.md` per panel |
| `modules/` | Identification keys (`keys`, `interactiveKeys`) | their `README.md` |
| `src/` | TaxonPages core, with SoI changes to the header, footer, news, taxon page panels and helpers | `SOI.md` |
| `public/` | Images and static files | — |
| `docs/TAXONPAGES.md` | The general TaxonPages documentation (configuration, panels, deployment) | — |

**`SOI.md` is the map of everything specific to SoI** — start there when you need to change
something.

## Run it locally

Requirements: Node.js 20.

```bash
git clone https://github.com/SyrphidaeOfItaly/Syrphidae_of_Italy.git
cd Syrphidae_of_Italy
git checkout setup
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

Restart the dev server after changing `config/*.yml` or adding a page (routes and
configuration are read at start-up). The site uses hash routing, so addresses look like
`http://localhost:5173/#/atlas`.

## Deploy

Pushing to `setup` (or `main`) runs `.github/workflows/deploy.yml`: it checks out `main`,
copies `setup` over it, builds and publishes to GitHub Pages, which serves
syrphidaeitaly.com. Nothing else is needed. Run a full `npm run build` locally before
pushing, to catch errors before they reach the live site.

The TaxonWorks token in `config/api.yml` is the **public** project token (read-only, public
data only). Any other key or secret goes in the repository secrets, never in a file.

## Data releases

Versioned snapshots of the data (names, references, biological associations, occurrence
archive) are made in the separate repository
[SyrphidaeOfItaly/soi-releases](https://github.com/SyrphidaeOfItaly/soi-releases), each
archived on Zenodo with its own DOI. The site reads its `releases.json` for the Releases page
and the version badge next to the logo.

## How to cite

- **The website**: Sommaggio D, Dal Pos D (2026). Syrphidae of Italy (SoI). https://syrphidaeitaly.com (accessed *date*). Every page gives its own citation in the footer.
- **The occurrence data**: Sommaggio D, Dal Pos D (2026). Syrphidae of Italy (SoI). Occurrence dataset https://doi.org/10.15468/faryxm accessed via GBIF.org on *date*.
- **A frozen version of the data**: the DOI of the release you used (Releases page).
- **This code**: see `CITATION.cff` (each code release has its own DOI on Zenodo).

## Contributing

Corrections and new data are welcome: write to the curators (About page) or use
*Report a problem* in the footer. The Help wanted page lists what is still missing
(photographs, Italian records, ecological data, interactions). Code issues and pull
requests: GitHub Issues of this repository.

## Credits and licence

Curators: Daniele Sommaggio and Davide Dal Pos. Built on TaxonWorks and TaxonPages
(Species File Group, University of Illinois). Code under the **MIT** licence (`LICENSE`);
data under **CC0 1.0**; images under the licence shown with each one.
