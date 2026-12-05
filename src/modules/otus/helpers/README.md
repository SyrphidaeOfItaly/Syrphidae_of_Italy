# otus helpers

## nameStatus.js

`loadNameStatus(taxonNameId)` → `{ classification, relations }` — what kind of name this is,
in the words of the ICZN Code, English and Italian. Two requests:
`/taxon_name_relationships?subject_taxon_name_id[]=…` and
`/taxon_name_classifications?taxon_name_id[]=…`.

- **classification** — from the name's own classifications (`TaxonNameClassification::Iczn::…`):
  unavailable names kept apart from available but invalid ones, e.g. "Nomen nudum: published
  without a description, so not available under the ICZN Code", "Infrasubspecific name: not
  available…", "Suppressed by the ICZN", "Nomen dubium", "Nomen oblitum". Unavailable ones
  carry `unavailable: true`.
- **relations** — from the invalidating relationships where the name is the subject, with the
  name they point to (`objectId`, `objectName`), e.g. "Junior subjective synonym of",
  "Junior primary homonym of", "Junior homonym, replaced by", "Unjustified emendation of",
  "Incorrect original spelling of", "Incorrect subsequent spelling of", "Name misapplied to",
  "Suppressed by the ICZN; see". The list `RELATIONSHIPS` is ordered most specific first;
  unknown types fall back to TaxonWorks' own status tag.

Used by `../components/TaxaInfo.vue`: the pill next to the title (olive *valid*; terracotta for
invalid names, labelled with their kind, e.g. *synonym*, *homonym*, *misspelling*; grey
*unavailable*) and the status block under it, with a link to the name it points to.
To add or reword a case, edit `RELATIONSHIPS` / `CLASSIFICATIONS` (each with `kind`, `en`, `it`).

## useOtuPageRequest.js

Stock TaxonPages helper: runs a request for a taxon page and records its state (loading,
error) in the page's request store, so panels can show errors consistently.
