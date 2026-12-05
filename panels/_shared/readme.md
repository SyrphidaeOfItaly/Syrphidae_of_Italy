# _shared

Not a panel — no `main.js`, so the taxonpages panel loader ignores this directory (same convention as `panels/_gbifShared/`). Holds components shared by multiple panels, imported by relative path.

| File | What | Section |
|---|---|---|
| `AssociationGraph.vue` | The biological-associations network (taxon pages and Interactions page) | below |
| `associationGraph.js` | Loading associations and turning them into the network | below |
| `associationBus.js` | Shared hover / reference state between the associations table and the network | below |
| `ontology.js` | Relationships and life stages → Relation Ontology / Uberon terms | below |
| `assertedDistributionTags.js` | Keywords on asserted distributions | below |
| `imageCitations.js` | Citations of images | below |
| `DwcTable.vue` | Full Darwin Core record of a specimen or field observation | below |
| `ImageLightbox.vue` | The fullscreen image viewer | below |
| `RecordList.vue` | Short list of SoI records | below |
| `italyAreas.js`, `ItalyAreaMap.vue` | TaxonWorks area → Italian region; small map of Italy with regions highlighted | below |
| `otuNames.js`, `specimenRef.js` | Small lookups (OTU names; specimen behind an association) | below |
| `panel-tokens.css` | `--pp-` colour tokens of the custom panels | below |

## assertedDistributionTags.js

`fetchAssertedDistributionTags(ids, { signal } = {})` → one batched `GET /tags?tag_object_type=AssertedDistribution&tag_object_id[]=…&per=500`, resolving to `Map<assertedDistributionId, keywordName[]>` (empty Map on error or empty input).

**Depended on by:**

| Panel | File | Use |
|---|---|---|
| PanelMapV2 | `../PanelMapV2/store/useDistributionStore.js` | popup keyword pills; an `Adventive` keyword also drives the hatched polygon styling |
| PanelAssertedDistributions | `../PanelAssertedDistributions/PanelAssertedDistributions.vue` | yellow keyword pills in the area cell |

## imageCitations.js

`fetchImageCitations(imageIds)` → batched, chunked, paginated
`GET /citations?citation_object_type=Image&citation_object_id[]=…&extend[]=source`,
resolving to `Map<imageId, Citation[]>` (empty Map on error / empty input).
`groupCitationsByImage(rows)` is the pure grouping step, unit-tested in
`imageCitations.test.js`.

Exists because **no image endpoint serialises citations** — `extend[]=citations`
is a silent no-op on `/otus/:id/inventory/images` and `/images` (verified against
sfg, 2026-09; the TW commit that adds it to `/images/:id` is unmerged). This is
the only way to read an image's full citation list.

`imageIdFromOriginalPng(str)` — `"/api/v1/images/847941/scale_to_box/…"` → `847941`.
**`/otus/:id/inventory/images` and a key lead's `figures[]` both key the image by
id upstream but omit it from the object**, so `original_png` is the only carrier
that survives; an external (iNat / GBIF) image has no `original_png`, so `null`
also reads as "not a TaxonWorks image, no citations to fetch". `ImageLightbox`
resolves the id this way (`twImageId`), and `PanelGallery`/`normalizeKeyImage`
now pass `original_png` through instead of dropping it.

`@/utils/request` is imported *dynamically* inside `fetchImageCitations` so the
unit test can import the pure helpers without resolving the `@/` alias.

**Depended on by:** `./ImageLightbox.vue` (lazy, per visible image + neighbours).

## DwcTable.vue

Modal showing the full DarwinCore record for a CollectionObject or FieldOccurrence: institution (resolved to full name via GRSciColl), identification, collection event, location, coordinates (with OpenStreetMap link), biological associations, and associated media thumbnails. Fetches `/collection_objects/:id/dwc` or `/field_occurrences/:id/dwc`.

Exposes `show({ id, type })` via `defineExpose`, where `type` is `'CollectionObject'` or `'FieldOccurrence'` (see `@/constants/objectTypes`). Callers hold a `ref` to the component and call `.show(...)` from a click handler; the modal renders itself (a `VModal`).

**Depended on by:**

| Panel | File | Trigger |
|---|---|---|
| PanelMapV2 | `../PanelMapV2/PanelMapV2.vue` | Clicking a Collection Object / Field Occurrence row in a map marker popup |
| PanelMapV2 | `../PanelMapV2/components/Search/OtuSearch.vue` | Clicking a row in the OTU search overlay's map popup |
| PanelGallery (via ImageLightbox) | `./ImageLightbox.vue` | Clicking the ⓘ button on a CO/FO depiction in the lightbox — rendered inside a fixed-position overlay, so the `<DwcTable>` usage is wrapped in `<Teleport to="body">` |
| PanelSpecimenOccurrences | `../PanelSpecimenOccurrences/components/SingleSpeciesOccurrences.vue` | Clicking the ⓘ button on a record row |
| PanelBiologicalAssociationsV2 | `../PanelBiologicalAssociationsV2/PanelBiologicalAssociationsV2.vue` | Clicking the ⓘ button next to a subject/object specimen in the associations table (including an `AnatomicalPart` that wraps a CO/FO — see `resolveSpecimenRef` in that panel's `makeBiologicalAssociation.js`) |

DwcTable itself **opens `./ImageLightbox.vue`** (async import) when a media thumbnail is clicked, passing `:show-info-button="false"` so that lightbox can't re-open a DwcTable (recursion).

If you change this file, sanity-check every call site above — none of them keep their own copy.

**`associatedMedia` URL format**: pipe-separated absolute URLs like `https://sfg.taxonworks.org/api/v1/images/aa7639596f6a04744668dbec7c7493a3` (hex fingerprint, not numeric ID). Fetched via `makeAPIRequest` by extracting the path with `/\/api\/v1(.+)/` and calling `makeAPIRequest.get(m[1], { params: { extend: ['attribution', 'source'] } })`; the response has `{ id, thumb, original, medium, attribution, source }` at the top level.

## ImageLightbox.vue

The one fullscreen image viewer for the whole project (a fork of the package `@/components/ImageViewer` — the richer version that resolves DWC data and links to the specimen modal). Formerly `PanelGallery/GalleryViewer.vue`; moved here 2026-08-30.

Fixed, full-viewport overlay (`fixed inset-0 z-[10000]`, no internal Teleport — wrap it in `<Teleport to="body">` when mounting from inside another fixed overlay). Renders: the current image, prev/next controls, a per-image metadata block, and a thumbnail strip. Keyboard: ←/→ navigate, Esc closes, Tab is focus-trapped.

**Props**

| Prop | Type | Default | |
|---|---|---|---|
| `images` | Array | required | the full list (see image shape below) |
| `index` | Number | required | index of the shown image |
| `next` | Boolean | `false` | a next image exists |
| `previous` | Boolean | `false` | a previous image exists |
| `showInfoButton` | Boolean | `true` | show the ⓘ button that opens `DwcTable` for a CO/FO depiction, and render the nested `DwcTable`. Pass `false` when mounting from within a `DwcTable` to stop the recursion. |

**Emits:** `close`, `next`, `previous`, `selectIndex(i)` — the parent owns `index` and the list.

**Image object shape** (all keys optional except a URL to show):

```ts
{
  id:          number | string,
  thumb:       string,
  medium:      string,
  original:    string,          // shown at full size
  attribution: { label: string },
  source:      { label: string },   // may contain <a> HTML
  citations:   Citation[],          // optional — if a caller already has them.
                                    // Otherwise the lightbox self-fetches per
                                    // image via imageCitations.js (no endpoint
                                    // serialises them).
  depictions:  Depiction[],         // Otu / CollectionObject / FieldOccurrence — drives the name block + ⓘ
  figure_label: string,             // plain image with no Otu/CO/FO depiction: shown bold …
  caption:      string,             // … plain text, run through the name-italiciser, beneath the label
  captionHtml:  string              // … OR pre-sanitised HTML (keys, URL-linkified) rendered verbatim — wins over `caption`
}
```

If `depictions` has an Otu / CO / FO entry the block shows the parsed taxon name (CO/FO also fetch `/…/dwc` for type status + the ⓘ button). Otherwise, if `figure_label` / `caption` / `captionHtml` are set, they render as a bold-label + caption block. Attribution / source / citations always render below when present.

**Citations** are fetched by the lightbox itself (`imageCitations.js`, lazily for the shown image ± 1) unless the caller already put a non-empty `citations` array on the image object. Rendered as `Image citation: <short ref>` (`Image citations:` when >1); the short ref is a `<button>` that opens the `Reference` modal. The modal body is `source.cached` (else the short ref) run through `sanitizeAndLinkifyHtml` from `@/utils` — the same helper the vanilla citation renderers use (`ModalCitations.vue`, `PanelCitationsRow.vue`); it strips unsafe tags and turns the trailing "Available at https://…" into a link. There is no reusable *reference modal* in the package — `ModalCitations.vue` is bound to a `biologicalAssociation`. The modal is a **direct child**, not `<Teleport>`ed — VModal's overlay is only `z-[2000]` and would sit behind this `z-[10000]` viewer from `<body>`; as a child it stacks inside the viewer's context (same as the ⓘ `DwcTable`). While it is open the viewer ignores keys so Escape/←/→ act on the modal.

**Depended on by:**

| Panel | File | Images |
|---|---|---|
| PanelGallery | `../PanelGallery/PanelGallery.vue` | OTU inventory images → subordinate-taxa → iNaturalist fallback (`showInfoButton` on) |
| PaneliNaturalist | `../PaneliNaturalist/PaneliNaturalist.vue` | curated iNaturalist taxon photos |
| PanelBiologicalAssociationsV2 | `../PanelBiologicalAssociationsV2/PanelBiologicalAssociationsV2.vue` | BA plates (`figure_label` / `caption`, no depiction structure) |
| PanelSpecimenOccurrences | `../PanelSpecimenOccurrences/components/SingleSpeciesOccurrences.vue` | specimen `associatedMedia` (depictions carry CO/FO type) |
| DwcTable | `./DwcTable.vue` | the modal's own `associatedMedia` strip (`showInfoButton` off) |
| keys module | `../../modules/keys/components/LeadFigures.vue` | lead figures / "+N more images" — taxon-image fallback carries full `depictions` / `attribution` / `source` / `citations`; a key's own figure uses `captionHtml` |

If you change this file, check all six call sites — the contract is `images` + `index` + the four events; keep it stable.

## RecordList.vue

A short list of SoI occurrence records (DwC rows, e.g. from `/otus/:id/inventory/dwc.json`),
newest first, 25 at a time. Prop: `records`.

- **Specimens and field observations** — date and locality are a button that opens the
  full record inside SoI (`./DwcTable.vue`, ⓘ).
- **Literature records** (`AssertedDistribution`) — "Literature" and the reference, linked to
  the Bibliography page searched for its author and year.
- Elevation, sex, collector, collection and catalog number in grey; **GBIF ↗** opens the same
  record on GBIF (`openRecordOnGbif`).

**Depended on by:** `../PanelBiology` (records at an altitude tick), `../PanelDistribution`
(records of a region). The Data page (`pages/data.vue`) opens `DwcTable` directly.

## AssociationGraph.vue

The network drawing of biological associations: one column per kind of organism, hoverflies
in the middle — plants (flowers visited, host plants) and prey on the left, natural enemies
on the right. Used by `../PanelBiologicalAssociationsGraph` (one taxon, `currentOtuId`) and by
`pages/interactions.vue` (the whole project). SVG drawn by the component; no chart library.

**Props**

| Prop | Default | |
|---|---|---|
| `graph` | required | the result of `buildGraph()` (below) |
| `currentOtuId` | `null` | the page's own taxon, drawn as the focus |
| `showReferences` | `true` | numbered list of the sources under the drawing |
| `searchable` | `false` | "Find a taxon…" box (highlights a name and its food chain) |
| `fileName` | `'hoverfly-associations'` | base name of the PNG / SVG / CSV downloads |
| `pickable` | `false` | turn the search into "show only": Enter or "+ Show only" adds the taxon to `picked`; also enables "⇄ Compare two hoverflies" |
| `picked` | `[]` | `v-model:picked` — the taxa shown (`[{ key, name, italic }]`); the parent builds the smaller network to draw |
| `pool` | `null` | the whole network, when `graph` is only a part of it: the search and the comparison look for names here |

**Emits:** `update:picked`.

What it does: legend chips switch each relationship on and off; pointing at a name or a line
highlights its connections and writes the relationship on the lines, read from the side
pointed at (`VERBS`: "visits the flowers of" / "flowers visited by", "feeds on" / "host plant
of", "preys on" / "prey of", "parasitoid of" / "host of"); clicking a name opens its page;
**Group by family** folds names of one family (automatic above 25 names in a column);
**↓ PNG** (2×), **↓ SVG** and **↓ CSV** downloads with legend and credit line. Column titles:
when `graph.byKind` is true, the left columns are titled by kind ("Plants", "Prey", or "Prey
and insects on these plants"), and the plants column has "Flowers visited" / "Host plants"
headings inside it. English and Italian throughout.

## associationGraph.js

- `fetchAssociations(params, { max })` — all `/biological_associations` of the project (or of
  an `otu_query`), with `extend[]=subject,object,biological_relationship,taxonomy`.
- `fetchAssociationsOf(otuIds)`, `withPartnerAssociations(rows)` — the partners' own
  associations that do not involve other hoverflies (e.g. the host plants of the aphids a
  hoverfly eats).
- `buildGraph(rows, { focalOtuId })` → `{ columns: [{ level, nodes }], links, byKind, … }`.
  Hoverflies (family Syrphidae) are level 0; every relationship reads "consumer —
  relationship — resource", so a resource sits one level below its consumer. With hoverflies
  present (`byKind`), columns are **by kind of organism**: plants at −2, prey and plant
  feeders at −1, natural enemies at +1, their enemies at +2. A taxon reached at two levels on
  the same side is drawn once, in the outer column.
- `fetchReferences(ids)` — the sources of the associations, numbered.
- `RELATIONSHIP_SLOTS` / `slotOf(label)` — relationship → colour (fixed by name);
  `RELATIONSHIP_IT` / `relationshipLabel(label, italian)` — Italian names; `nameParts(entity)`.

## associationBus.js

Reactive state shared by the Biological associations table and the network on a taxon page,
so they work as one: `hover` (pointing at a row highlights its link in the network, and back),
`pinnedSource` (a reference picked in either is highlighted in both), `sourceNumbers` (the
same reference number in both). `sameName(a, b)` compares names case-insensitively.

## ontology.js

Maps SoI relationships to the **Relation Ontology** (the vocabulary GloBI uses) and life
stages to **Uberon**, so each association reads as a standard statement, e.g. *Episyrphus
balteatus* [larval stage] — preys on (RO_0002439) → *Aphis fabae*. A URI entered on the term
in TaxonWorks (controlled vocabulary term → URI) always wins over this list. Used by
`../PanelBiologicalAssociationsTable`.

## italyAreas.js and ItalyAreaMap.vue

`regionOf(name)`: a TaxonWorks geographic area name → the Italian region on the SoI map
(`'*'` for the whole of Italy, `null` outside Italy); spellings ("Sicily" = "Sicilia") through
`REGION_ALIASES` in `pages/components/Atlas/useAtlas.js`. `italyAreas.js` is used by `../PanelDistribution`
and `../PanelBiologicalAssociationsTable`. `ItalyAreaMap.vue` draws a small map of Italy with
given regions highlighted — in the associations table, where an association was recorded.

## otuNames.js and specimenRef.js

- `otuNames.js` — names for a few OTU ids, cached for the page's lifetime (labels of filters).
  Used by `../PanelMapV2` and `../PanelSpecimenOccurrences`.
- `specimenRef.js` — resolves an association subject/object to the specimen it refers to
  (directly, or through an anatomical part such as a nidus or an egg). Used by `DwcTable.vue`
  and `../PanelSpecimenOccurrences`.

## panel-tokens.css

Colour tokens (`--pp-…`) used only by the custom panels, kept out of the site palette so a
panel copied to another TaxonPages project keeps working; a host can retint them in its own
`:root` / `.dark`.

