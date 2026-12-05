# PanelCatalogueOfLife (`panel:catalogue-of-life`)

Overview tab (any rank), card "Catalogue of Life". Shows how the Catalogue of
Life (COL, latest release: dataset `3LR` on ChecklistBank) treats the name of the page, and
whether that agrees with Syrphidae of Italy.

- **Lookup**: `GET https://api.checklistbank.org/dataset/3LR/match/nameusage` with the name and
  its authorship. When COL only returns a higher taxon (e.g. the genus) that is treated as no
  match; then the **original combination** is tried (e.g. *Musca conica* for *Brachyopa
  conica*), and the card says "Found in COL under the original combination …".
- **Verdict pill**: *agrees with SoI* (green) or *differs from SoI* — same status (accepted /
  synonym) and the same valid name — or *not in COL*. Then "Accepted as …" or "Synonym of …"
  with the authorship, the classification (subfamily › tribe › genus) and the source with the
  COL release, e.g. "COL26.11, from Systema Dipterorum 7.3."
- **Synonyms** (species): "Synonyms: N in COL, M in SoI", then three collapsible groups —
  **only in COL**, **same name, different year** (with both years), **only in SoI**. Names are
  matched on epithet + year, so different combinations of the same name count as the same
  synonym; "the same names" when the lists agree.
- **Open in COL ↗** links the COL page of the name.

Read-only, public API, no key; one or two requests per page. English and Italian.
Layout: `config/taxa_page.yml`.
