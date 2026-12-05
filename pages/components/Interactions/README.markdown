# Interactions — `/interactions`

Page: `pages/interactions.vue` (menu Explore › Interactions / Esplora › Interazioni).

Every biological association in SoI (flower visits, plants fed on, prey, parasitoids and
predators) drawn as one network, with tools to look at a few taxa at a time.

## On the page

1. **Numbers**: associations, hoverflies, plants and prey, natural enemies in the network.
2. **Association network** — the shared `AssociationGraph` (`panels/_shared/AssociationGraph.vue`,
   data from `panels/_shared/associationGraph.js`: `fetchAssociations()` + `buildGraph()`),
   used here with `searchable`, `pickable` and a `pool`. Its PNG/SVG/CSV exports are named
   `soi-interactions`.
3. **Which plant families hoverflies use** — `PlantFamilyChart.vue` (below).

## The network

- **Columns by kind of organism**, so that each column title is true and each taxon is drawn
  once: plants (the flowers visited and the host plants, with "Flowers visited" and "Host
  plants" headings inside the column), prey (or "Prey and insects on these plants" when the
  column also holds other insects on those plants), **hoverflies** in the middle, natural
  enemies, and their enemies. A plant both visited by a hoverfly and fed on by an aphid is
  drawn once, in the outer column.
- **Lines** are coloured by relationship (legend chips at the top switch each kind on and off).
  Pointing at a name or a line highlights its connections and **writes the relationship on
  the line**, read from the side you point at: "visits the flowers of" / "flowers visited by",
  "feeds on" / "host plant of", "preys on" / "prey of", "parasitoid of" / "host of"
  (`VERBS` in `AssociationGraph.vue`, English and Italian).
- Clicking a name opens its page; **Group by family** folds names of the same family.

## Looking at chosen taxa

- **Find a taxon, Enter to show it…** — the search box. Enter (or "+ Show only") draws only the
  network of that taxon: its associations and one step further (a hoverfly → the rose it
  visits → the aphid on that rose; an aphid → its host plant and the hoverflies that eat it).
  Other hoverflies reached this way are not followed further, so the drawing stays about the
  chosen taxa (`networkOf()` in `interactions.vue`).
- Add more taxa with **Add another taxon…**; they are listed as chips after "Showing only:"
  (× removes one, **Show everything** goes back to the whole network). The list is the
  `picked` v-model of the graph; `pool` (the whole network) lets the search find taxa that are
  not in the current drawing.
- **⇄ Compare two hoverflies** opens two boxes, *Hoverfly A* and *Hoverfly B* (type a name;
  the suggestions are the hoverflies of the whole network; ⇄ swaps them). When both are set,
  the pair becomes the "Showing only" list, so the drawing shows their two networks, and the
  box lists what they share — plants, prey or enemies **in common** — or says "No plants, prey
  or enemies in common". Closing the comparison keeps the filter.

## PlantFamilyChart.vue

Horizontal stacked bars: number of hoverfly–plant associations per plant family, split into
*flower visits* and *feeding on the plant* (same colours as the network). Hover a bar to list
the plants.

Props: `graph` (the result of `buildGraph()`), `top` (families shown before the rest are
folded into "Other families", default 12). Families come from the plant's classification in
TaxonWorks (as read by `buildGraph()`); plants without one go under "Family not recorded".

The network, its colours and relationship definitions are documented in
`panels/PanelBiologicalAssociationsGraph/readme.md` and `panels/_shared/readme.md`.
