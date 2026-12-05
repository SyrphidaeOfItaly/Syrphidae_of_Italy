# PanelStats (`panel:statistics`) — "Names in the catalogue"

Overview tab, right column, last card. How many names the catalogue holds under this taxon,
from the catalogue the page already loads (`store.catalog.stats`; no extra request).

Three kinds of name, with a colour each and a stacked bar:

- **Valid names**;
- **Synonyms** — the other names given to the same taxon, each with its own author and date;
- **Combinations** — the same names moved to other genera or spelt differently over time
  (e.g. *Metasyrphus corollae*); they appear in the Nomenclature history.

TaxonWorks gives, per rank, the valid names, the invalid names and the taxa (valid names plus
synonyms); synonyms = taxa − valid, combinations = the rest of the invalid names.

- **One rank** (a species, or a genus with no lower ranks): tiles for the three kinds and the bar.
- **Several ranks** (genus with species, tribe, subfamily, family): one row per rank (genus,
  species, subspecies…), with the three counts and a bar each.

A note under the panel explains the three kinds. SoI has no fossil taxa, so there is no
extant/fossil split. English and Italian (rank names translated).
