# PanelFieldOccurrences (`panel:field-occurrences`)

Tab **Field observations** (species pages). Records without a preserved specimen — for
example photographs verified by a curator — entered in TaxonWorks as *field occurrences*.

- **Summary line**: "Records without a preserved specimen, such as verified photographs ·
  N observations · years · N regions".
- **One card per observation**: photo, date, locality (province, region), chips for sex, life
  stage, elevation and, for iNaturalist records, the quality grade ("research grade",
  "needs ID", "casual"); then **Observer**, **Identified by** (with the year of the
  identification), **Coordinates** (link to the map), **View on iNaturalist ↗**, and the photo
  credit with its licence.
- **Photos**: iNaturalist first — when a record's `occurrenceID` is an iNaturalist UUID, the
  photo, the link and the grade are read from the iNaturalist API (one batched request,
  `/v1/observations?uuid=…`); otherwise the TaxonWorks images of the record
  (`associatedMedia`, with attribution). A UUID that iNaturalist does not know is TaxonWorks'
  own occurrenceID: no iNaturalist link then. Click a photo for the full-size viewer
  (`../_shared/ImageLightbox.vue`).
- Newest first; the first 12 are shown and **Show all N observations** opens the rest.

Data: `/otus/:id/inventory/dwc.json` (only `FieldOccurrence` records). English and Italian.
Placed in `config/taxa_page.yml` → `field_occurrences` (label "Field observations").
