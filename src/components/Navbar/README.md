# Navbar — the menu

The site menu, drawn from `config/header.yml`. Replaces the stock TaxonPages navbar.

| File | |
|---|---|
| `NavbarMenu.vue` | Desktop menu: one entry per item of `header_links`; a plain `link`, or a drop-down when the item has a `submenu` |
| `NavbarSubmenu.vue` | The drop-down: each entry with its label and, below it, a one-line `description` in small grey type; closes on a click outside or on an entry |
| `NavbarMobile.vue` | The same menu in the mobile drawer (hamburger), drop-downs shown as groups |
| `ReleaseLine.vue` | Optional line at the bottom of a drop-down with the latest data release (version, date, DOI ↗). Shown only for an item with `release_line: true` in `header.yml` — **not used at the moment** (the release is shown by the badge next to the logo and the Releases menu entry) |

## The menu (`config/header.yml`)

```yaml
header_links:
  - label: Genera            # a plain link
    link: /taxa
  - label: Explore           # a drop-down
    submenu:
      - label: Atlas
        link: /atlas
        description: Maps of every record in Italy
```

Current menu: **Genera** · **Explore** ▾ (Atlas, Keys, Interactions) · **Bibliography** ·
**Data** · **What's new** ▾ (News, Names added, References added) · **About** ▾ (About SoI,
Help wanted) · **Releases**.

- **Italian**: every `label` and `description` is translated through `menuLabel()` /
  `MENU_IT` in `src/utils/soiLang.js` — add the Italian text there for any new entry.
- **Map of the site**: the home page (`pages/components/Home/HomeExplore.vue`) draws its map
  from the same `header_links`, so the map follows the menu without further changes.
- Restart the dev server after editing `header.yml` (configuration is read at start-up).
