# News — `/news` and `/news/:id`

Menu What's new › News. The news items are written in TaxonWorks (project news, public);
this module shows them as **Publications**, **Events** and **News**, and the home page shows
the latest three in the same way.

## Writing a news item in TaxonWorks

The kind and the extra details come from a few lines in the text. They are removed from
what readers see.

| Write | Effect |
|---|---|
| `#publication` on the first line | a **Publication** (sea-blue label) |
| `#event` (or `#evento`), or a `Date:` line | an **Event** (olive label) |
| `Date: 22–26 June 2026 · Fiera di Primiero` (or `Data:`) | date badge on the card ("22–26 JUN 2026") and the place |
| `Reference: Sommaggio D. et al. (2026) · Zootaxa 5555: 1–20` (or `Riferimento:`, `Citation:`) | the reference, in a Cite box with a **Copy reference** button on the publication's page |
| anything else | **News** (yellow label) |

Also picked up from the text: the **first image** (card picture; not shown on publication
cards), the **first DOI** (link or bare `10.xxxx/…`, shown as a DOI button) and the **first
PDF** link (PDF button).

Example of a publication:

```
#publication
Reference: Authors (year) Title. Journal volume: pages
A few lines about the paper, with its link: https://doi.org/10.xxxx/xxxxx
```

## Files

| File | |
|---|---|
| `adapters/makeNews.js` | `parseNewsBody(html)` → `{ kind, event, reference, image, doi, pdf, html, excerpt }` (the conventions above); `makeNews(data)` → the object the views use |
| `views/index.vue` | The News page: filter **All · Publications · Events · News** (with counts), the pinned story (or the latest) large at the top, then the cards; 12 per page |
| `views/id.vue` | One story: label, event line (date · place), text, and for publications a **Cite** box (reference + DOI, Copy reference), DOI and PDF buttons, back to news |
| `components/NewsCard.vue` | A card: picture or event date badge, label, title, excerpt, DOI / PDF buttons |
| `components/NewsLabel.vue` | The kind label: Publication (sea blue), Event (olive), News (yellow) — site palette, light and dark |
| `components/WidgetNews.global.vue`, `PinnedNews.vue`, `NewsCategories.vue` | Stock TaxonPages pieces, kept for compatibility |
| `services/News.js`, `store/news.js`, `router/index.js`, `utils/getPagination.js` | API calls (`/news`), state, routes, pagination |

`pages/components/Home/HomeNewsCite.vue` imports `parseNewsBody` and `NewsLabel`, so the home
page follows the same conventions.

Optional settings (`news_module` in the configuration): `index_page.pinned_news_id`,
`index_page.news_per_page` (default 12), `index_page.show_date`, `news_page.show_author`,
`news_page.show_date`.
