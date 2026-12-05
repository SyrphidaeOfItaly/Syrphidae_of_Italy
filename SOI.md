# Syrphidae of Italy — what is specific to this site

`README.md` introduces the project; `docs/TAXONPAGES.md` documents TaxonPages in general.
This file is the map of what Syrphidae of Italy (SoI) adds or changes, and where each part
is documented. Every folder named here has its own README.

## Languages and style

- **English and Italian.** The choice is remembered in the browser (`src/utils/soiLang.js`).
  Components use `const t = useT({ en: {...}, it: {...} })`, then `t('key', { n: 3 })`;
  missing Italian keys fall back to English. Menu labels and their descriptions are translated
  in `MENU_IT` (same file) — add a line there for every new menu entry.
- **Look.** `config/style/theme.css`: the `soi-…` classes (cards, buttons, search box, links)
  and the `--soi-…` colour variables, with a dark-mode set. Fonts: Fraunces (titles), Source
  Sans (text).

## Header, footer, home

| Part | Where | Documentation |
|---|---|---|
| Menu: Genera · Explore ▾ (Atlas, Keys, Interactions) · Bibliography · Data · What's new ▾ (News, Names added, References added) · About ▾ (About SoI, Help wanted) · Releases | `config/header.yml`, `src/components/Navbar/` | `src/components/Navbar/README.md` |
| Header (logo, version badge, EN/IT, dark mode, GitHub) and footer (citation of the page, open data, credits) | `src/components/Layout/` | `src/components/Layout/README.md` |
| Home: hero, the catalogue in numbers, subfamilies, atlas teaser, about (logo opens large), map of the site, news and cite & reuse, partners | `pages/components/Home/` | `pages/components/Home/README.markdown` |

## Pages (`pages/`)

Home, Genera (`taxa/`), Atlas, Interactions, Bibliography, Data, Names added, References
added, About, Help wanted, Releases — see `pages/README.markdown`. Modules add Keys
(`modules/keys`), interactive keys (`modules/interactiveKeys`) and News (`src/modules/news`).

## Taxon pages (`config/taxa_page.yml`)

Tabs: **Overview**, **Biological associations** (species), **Biology**, **Specimen &
Occurrence Records**, **Distribution** (species), **Field observations** (species),
**iNaturalist** (genus, species), **GBIF**. The panels, tab by tab, are in
`panels/README.md`. Panels changed in the TaxonPages core:

| Panel | Where | Documentation |
|---|---|---|
| Nomenclature (names, timeline, By name / By date, Copy all) | `src/modules/otus/components/Panel/PanelNomenclature/` | its `readme.md` |
| Nomenclature references (Copy, Copy all) | `…/Panel/PanelNomenclatureReferences/` | its `readme.md` |
| Type specimens | `…/Panel/PanelTypeSpecimen/` | its `readme.md` |
| Descendants and synonyms (synonyms open their page, Copy all) | `…/Panel/PanelDescendants/` | its `readme.md` |
| Names in the catalogue (valid, synonyms, combinations; by rank on higher taxa) | `…/Panel/PanelStats/` | its `readme.md` |
| Identification keys (built-in copy kept identical to `panels/PanelKeys`) | `…/Panel/PanelKeys/` | its `readme.md` |

**Invalid names have their own page.** Search results and links open the invalid name's
OTU instead of jumping to the valid one (`AutocompleteOtu.global.vue`, `views/Index.vue`).
The title (`src/modules/otus/components/TaxaInfo.vue`) shows a pill — valid, invalid or
unavailable — and a status block in the words of the ICZN Code, e.g. "Junior primary
homonym of *Spathius rubidus* (Rossi, 1794)" or "Nomen nudum: … not available". The wording
comes from `src/modules/otus/helpers/nameStatus.js` (see `src/modules/otus/helpers/README.md`).
Nomenclature and Type specimens then show only that name.

## News (`src/modules/news/`)

Three kinds — **Publication**, **Event**, **News** — read from a few conventions in the text
of a TaxonWorks news item (`#publication`, `#event` or a `Date:` line, `Reference:`). The
News page filters by kind; the home page shows the latest three with the same labels.
See `src/modules/news/README.md`.

## Keys (`modules/keys/`)

Guided and full views, English and Italian keys, print/PDF, figures with citations,
completeness check. The Keys page groups the key to the genera ("Start here") and one card
per genus, each with a small picture (SoI image, key figure, or a CC-licensed GBIF photo
with its credit). See `modules/keys/README.md`.

## Biological associations

One drawing component for the taxon pages and the Interactions page
(`panels/_shared/AssociationGraph.vue` + `associationGraph.js`): columns by kind of
organism (plants, prey, hoverflies, natural enemies), the relationship written on the line
on hover, "show only" for chosen taxa, and "compare two hoverflies". See
`panels/_shared/readme.md`, `panels/PanelBiologicalAssociationsGraph/readme.md` and
`pages/components/Interactions/README.markdown`.

## Releases (versioned data on Zenodo)

Data releases are made in a separate repository, **SyrphidaeOfItaly/soi-releases**: each
one is a frozen snapshot (names, references, biological associations, occurrence archive)
with a DOI on Zenodo. See that repository's `README.md`. Its `releases.json` is read once
per visit (`src/utils/soiReleases.js`, where its address is) by the **Releases page**
(`pages/releases.vue`) and by the **version badge** next to the logo
(`src/components/Layout/ReleaseBadge.vue`, e.g. "v2026.1"; hidden until the first release
exists). The code itself is cited through `CITATION.cff` and `.zenodo.json`.

## Reusable bits

- `src/components/Copy/`: copy one reference, or a whole list, as plain text (`readme.md` there).
- `panels/_shared/`: code shared by several panels (`readme.md` there).
- `pages/components/Gbif/useGbif.js`: SoI on GBIF — dataset numbers, links, citations.

## Things to know

- Hard-coded TaxonWorks ids (Syrphidae, subfamilies, Red List topic) are listed in
  `pages/README.markdown`; change them there if they change in TaxonWorks.
- `.github/workflows/deploy.yml` and `gh-pages.yml` are identical, so every push builds and
  deploys twice. Keeping only one of them is enough.
- `README.markdown` at the root (untracked) is an old copy of the TaxonPages README; the
  current one is `docs/TAXONPAGES.md`.
