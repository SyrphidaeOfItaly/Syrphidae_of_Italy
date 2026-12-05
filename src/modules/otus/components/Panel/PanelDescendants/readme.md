# PanelDescendants (`panel:descendants`) — "Descendants and synonyms"

Overview tab, right column.

- **Genus and higher**: the tree of the valid taxa below this one (`DescendantsTree.vue`), each
  with its synonyms under it.
- **Species (no descendants)**: the card is titled **Synonyms (n)** and lists the synonyms of
  the name.

Synonyms (`DescendantsSynonymList.vue`) are listed **oldest first**, each as "= *Name* Author,
year", and each **opens its own page** (the invalid name's OTU, with its own nomenclatural
history and status), when it has one.

**Copy all** (header): copies the list as plain text — each name, then its synonyms, oldest
first, as "= Name Author, year" (`@/components/Copy/CopyAllButton.vue`).

Data: `/otus/:id/inventory/taxonomy.json` — `descendants`, `nomenclatural_synonyms` and
`nomenclatural_synonyms_otu_id` (the synonyms' OTUs, used for the links). English and Italian
("Taxa inclusi e sinonimi").
