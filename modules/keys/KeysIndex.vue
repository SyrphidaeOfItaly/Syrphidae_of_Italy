<template>
  <SoiMasthead
    :eyebrow="mt('eyebrow')"
    :title="mt('title')"
    :lede="mt('lede')"
  />
  <div class="soi-module container mx-auto box-border px-4 py-10">
    <div class="flex flex-wrap items-center gap-4 mb-6">
      <div class="w-full sm:w-96">
        <KeySearchBar
          v-model="searchQuery"
  :placeholder="kt('filter')"
        />
      </div>
      <span
        v-if="!loading && keys.length"
        class="text-sm soi-muted"
        >{{ kt('count', { n: filteredKeys.length, total: keys.length }) }}</span
      >
    </div>

    <VSpinner v-if="loading" />
    <p
      v-else-if="!keys.length"
      class="soi-card p-6 soi-muted"
    >{{ kt('none') }}</p>
    <p
      v-else-if="!filteredKeys.length"
      class="soi-card p-6 soi-muted"
    >{{ kt('noMatch', { q: searchQuery }) }}</p>

    <template v-else>
      <!-- Start here: keys above genus (e.g. to the genera of Syrphidae) -->
      <article
        v-for="g in featured"
        :key="g.id"
        :class="['soi-key-hero', { 'has-pic': pictures[g.id] }]"
      >
        <figure
          v-if="pictures[g.id]"
          class="soi-key-pic soi-key-pic--hero"
        >
          <img
            :src="pictures[g.id].src"
            alt=""
            loading="lazy"
            @error="onPicError($event, g.id)"
          />
          <figcaption v-if="pictures[g.id].credit">
            <a
              v-if="pictures[g.id].href"
              :href="pictures[g.id].href"
              target="_blank"
              rel="noopener"
              >{{ pictures[g.id].credit }}</a
            ><template v-else>{{ pictures[g.id].credit }}</template>
          </figcaption>
        </figure>
        <div class="min-w-0">
          <p class="soi-eyebrow">{{ kt('startHere') }}</p>
          <h2 class="soi-serif mt-1 text-2xl sm:text-3xl font-semibold leading-tight [&_i]:italic">
            <span v-html="g.keys[0].titleHtml" />
          </h2>
          <p class="mt-2 text-sm soi-muted [&_i]:italic">
            {{ kt('scope') }}:
            <RouterLink
              v-if="g.otuId"
              :to="{ name: 'otus-id', params: { id: g.otuId } }"
              class="soi-link"
              ><span v-html="g.scopeHtml || g.scope"
            /></RouterLink>
            <span
              v-else
              v-html="g.scopeHtml || g.scope"
            />
            · {{ countText(g) }}
          </p>
          <p
            v-if="g.citation"
            class="mt-1 text-xs soi-muted [&_i]:italic"
            v-html="sanitizeAndLinkifyHtml(g.citation)"
          />
        </div>
        <div class="flex flex-wrap gap-2 sm:justify-end">
          <RouterLink
            v-for="k in g.keys"
            :key="k.id"
            :to="{ name: 'dichotomous-key', params: { id: k.id } }"
            class="soi-btn soi-btn-ink !py-2 !px-5"
          >
            {{ kt('start') }}<template v-if="k.lang"> · {{ k.lang }}</template> →
          </RouterLink>
        </div>
      </article>

      <!-- Keys to the species of each genus -->
      <h2
        v-if="genusGroups.length"
        class="soi-serif mt-10 text-2xl font-semibold"
      >
        {{ kt('byGenus') }}
      </h2>
      <p
        v-if="genusGroups.length"
        class="mt-1 text-sm soi-muted"
      >
        {{ kt('byGenusLede') }}
      </p>
      <ul class="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <li
          v-for="g in genusGroups"
          :key="g.id"
          class="soi-key-card"
        >
          <figure class="soi-key-pic">
            <img
              v-if="pictures[g.id]"
              :src="pictures[g.id].src"
              :alt="plainName(g)"
              loading="lazy"
              @error="onPicError($event, g.id)"
            />
            <span
              v-else
              class="soi-key-pic-empty"
              aria-hidden="true"
              ><i>{{ plainName(g).charAt(0) }}</i></span
            >
            <figcaption v-if="pictures[g.id]?.credit">
              <a
                v-if="pictures[g.id].href"
                :href="pictures[g.id].href"
                target="_blank"
                rel="noopener"
                >{{ pictures[g.id].credit }}</a
              ><template v-else>{{ pictures[g.id].credit }}</template>
            </figcaption>
          </figure>
          <div class="soi-key-body">
          <h3 class="soi-serif text-xl font-semibold leading-snug">
            <RouterLink
              v-if="g.otuId"
              :to="{ name: 'otus-id', params: { id: g.otuId } }"
              class="hover:underline underline-offset-4 [&_i]:italic"
              ><span v-html="g.nameHtml"
            /></RouterLink>
            <span
              v-else
              class="[&_i]:italic"
              v-html="g.nameHtml"
            />
            <span class="soi-key-author">{{ g.author }}</span>
          </h3>
          <p class="mt-1 text-sm soi-muted">{{ countText(g) }}</p>
          <p
            v-if="g.updated"
            class="text-xs soi-muted"
          >
            {{ kt('updated', { t: g.updated }) }}
          </p>
          <div class="mt-auto pt-4 flex flex-wrap gap-2">
            <RouterLink
              v-for="k in g.keys"
              :key="k.id"
              :to="{ name: 'dichotomous-key', params: { id: k.id } }"
              :class="['soi-key-go', { solo: g.keys.length === 1 }]"
              :title="k.title"
            >
              <span
                v-if="k.lang"
                class="soi-key-lang"
                >{{ k.lang }}</span
              >
              {{ k.lang ? langName(k.lang) : kt('start') }} →
            </RouterLink>
          </div>
          </div>
        </li>
      </ul>
    </template>

    <!-- species → keys -->
    <section
      v-if="!loading && species.length"
      class="mt-12"
    >
      <h2 class="soi-serif text-2xl font-semibold">{{ kt('species') }}</h2>
      <p class="mt-1 text-sm soi-muted">{{ kt('speciesLede') }}</p>
      <div class="mt-4 w-full sm:w-96">
        <KeySearchBar
          v-model="speciesQuery"
          :placeholder="kt('speciesFilter')"
        />
      </div>
      <p
        v-if="!speciesVisible.length"
        class="mt-4 soi-muted"
      >{{ kt('noSpecies') }}</p>
      <ul class="mt-4 columns-1 md:columns-2 gap-10 text-sm">
        <li
          v-for="sp in speciesVisible"
          :key="sp.otuId"
          class="soi-sp-row break-inside-avoid"
        >
          <RouterLink
            :to="{ name: 'otus-id', params: { id: sp.otuId } }"
            class="soi-link"
            ><i>{{ splitName(sp.label).name }}</i></RouterLink
          >
          <span class="soi-key-author">{{ splitName(sp.label).author }}</span>
          <span class="soi-sp-keys">
            <RouterLink
              v-for="k in sp.keys"
              :key="k.id"
              :to="{ name: 'dichotomous-key', params: { id: k.id } }"
              class="soi-sp-key"
              :title="k.title"
              >{{ shortKey(k) }}</RouterLink
            >
          </span>
        </li>
      </ul>
      <button
        v-if="!speciesQuery.trim() && species.length > SPECIES_LIMIT && !showAllSpecies"
        type="button"
        class="mt-4 soi-btn !py-1.5 !px-4 !text-sm"
        @click="showAllSpecies = true"
      >
        {{ kt('allSpecies', { n: species.length }) }}
      </button>
    </section>
  </div>
</template>

<script setup>
import { useHead } from '@unhead/vue'

useHead({
  title: `Identification keys - ${__APP_ENV__.project_name}`,
  meta: [
    {
      name: 'description',
      content:
        'Identification keys to the hoverflies of Italy (Diptera, Syrphidae): interactive dichotomous keys to genera and species in the Syrphidae of Italy database.'
    }
  ]
})
import { useT as useMastheadT } from '@/utils/soiLang.js'

const kt = useMastheadT({
  en: { species: 'Find the key for a species', speciesLede: 'Every taxon the keys lead to, with the key(s) that reach it.', speciesFilter: 'Species name…', allSpecies: 'Show all {n}', noSpecies: 'No taxon matches.', filter: 'Filter keys by taxon name…', count: '{n} of {total} keys', none: 'No public keys in this project yet.', noMatch: 'No keys match “{q}”.', scope: 'Scope', source: 'Source', couplets: 'couplets', start: 'Start key', startHere: 'Start here', byGenus: 'Keys to the species of each genus', byGenusLede: 'Once you know the genus, pick its key. Most are available in English and Italian.', couplet1: '1 couplet', coupletsN: '{n} couplets', taxa1: 'leads to 1 taxon', taxaN: 'leads to {n} taxa', updated: 'Updated {t} ago', en: 'English', it: 'Italian', generaKey: 'Key to genera', speciesKey: 'Species key' },
  it: { species: 'Trova la chiave per una specie', speciesLede: 'Tutti i taxa a cui arrivano le chiavi, con la chiave (o le chiavi) che li raggiungono.', speciesFilter: 'Nome della specie…', allSpecies: 'Mostra tutti i {n}', noSpecies: 'Nessun taxon corrisponde.', filter: 'Filtra le chiavi per nome del taxon…', count: '{n} di {total} chiavi', none: 'Nessuna chiave pubblica in questo progetto.', noMatch: 'Nessuna chiave corrisponde a “{q}”.', scope: 'Ambito', source: 'Fonte', couplets: 'distici', start: 'Inizia la chiave', startHere: 'Inizia da qui', byGenus: 'Chiavi alle specie di ciascun genere', byGenusLede: 'Una volta noto il genere, scegli la sua chiave. Quasi tutte sono in inglese e in italiano.', couplet1: '1 distico', coupletsN: '{n} distici', taxa1: 'porta a 1 taxon', taxaN: 'porta a {n} taxa', updated: 'Aggiornata {t} fa', en: 'Inglese', it: 'Italiano', generaKey: 'Chiave ai generi', speciesKey: 'Chiave alle specie' }
})

const mt = useMastheadT({
  en: { eyebrow: 'Identification', title: 'Identification keys', lede: 'Dichotomous keys to the genera and species of Italian hoverflies, in English and Italian. Pick a key and answer one couplet at a time.' },
  it: { eyebrow: 'Identificazione', title: 'Chiavi di identificazione', lede: 'Chiavi dicotomiche per i generi e le specie dei sirfidi italiani, in inglese e in italiano. Scegli una chiave e rispondi a un distico alla volta.' }
})

import { ref, computed, onMounted } from 'vue'
import { makeAPIRequest } from '@/utils/request'
import { sanitizeAndLinkifyHtml } from '@/utils'
import { rankIndex } from './lib/completeness.js'
import KeySearchBar from './KeySearchBar.vue'
import { buildNodes } from './lib/tree.js'
import { taxaReached, speciesIndex } from './lib/keyExtras.js'

// Species → keys: every taxon reached by the keys, with the keys that reach it
const species = computed(() => speciesIndex(keys.value.map((k) => ({ id: k.id, title: k.title, taxa: k.taxa }))))
const speciesQuery = ref('')
const SPECIES_LIMIT = 40
const speciesShown = computed(() => {
  const q = speciesQuery.value.trim().toLowerCase()
  const list = q ? species.value.filter((s) => s.label.toLowerCase().includes(q)) : species.value
  return q ? list : list.slice(0, SPECIES_LIMIT)
})
const showAllSpecies = ref(false)
const speciesVisible = computed(() => (showAllSpecies.value && !speciesQuery.value.trim() ? species.value : speciesShown.value))

const loading = ref(true)
const keys = ref([])
const searchQuery = ref('')

// Language of a key: the "(EN)" / "(IT)" suffix of SoI key titles, else its description or title
function lang(k) {
  const text = plain(k.titleHtml || k.title)
  const m = text.match(/\((EN|IT)\)/i)
  if (m) return m[1].toUpperCase()
  if (/^\s*italiano\s*$/i.test(k.description || '') || /^chiave\b/i.test(text)) return 'IT'
  if (/^\s*english\s*$/i.test(k.description || '') || /^key\b/i.test(text)) return 'EN'
  return ''
}
const langName = (code) => kt(code.toLowerCase())
const plainName = (g) => plain(g.nameHtml)
// the resized copy failed: try the original once, then drop the picture
function onPicError(ev, id) {
  const p = pictures.value[id]
  if (p?.raw && ev.target.src !== p.raw) ev.target.src = p.raw
  else {
    const next = { ...pictures.value }
    delete next[id]
    pictures.value = next
  }
}

// One entry per taxon keyed (its EN and IT keys together)
const GENUS = rankIndex('genus')
const groups = computed(() => {
  const by = new Map()
  filteredKeys.value.forEach((k) => {
    const id = k.otuId || k.scope || k.id
    if (!by.has(id)) {
      const name = plain(k.scopeHtml || k.scope || k.title)
      const { name: nm, author } = splitName(name)
      by.set(id, {
        id,
        otuId: k.otuId,
        scope: k.scope,
        scopeHtml: k.scopeHtml,
        nameHtml: k.scopeHtml ? `<i>${escHtml(nm)}</i>` : escHtml(plain(k.title).replace(/\s*\((EN|IT)\)\s*$/i, '')),
        author: k.scopeHtml ? author : '',
        rankIdx: k.scopeRankIdx,
        citation: k.citation,
        keys: [],
        couplets: 0,
        taxa: 0,
        updated: k.updatedInWords
      })
    }
    const g = by.get(id)
    g.keys.push({ ...k, lang: lang(k) })
    g.couplets = Math.max(g.couplets, k.coupletsCount || 0)
    g.taxa = Math.max(g.taxa, k.taxaCount || 0)
    if (!g.citation) g.citation = k.citation
  })
  by.forEach((g) => g.keys.sort((a, b) => (a.lang === 'EN' ? -1 : 1) - (b.lang === 'EN' ? -1 : 1)))
  return [...by.values()]
})
const featured = computed(() => groups.value.filter((g) => g.rankIdx >= 0 && g.rankIdx < GENUS))
const genusGroups = computed(() =>
  groups.value
    .filter((g) => !featured.value.includes(g))
    .sort((a, b) => plain(a.nameHtml).localeCompare(plain(b.nameHtml)))
)
const countText = (g) =>
  [
    g.couplets ? (g.couplets === 1 ? kt('couplet1') : kt('coupletsN', { n: g.couplets })) : '',
    g.taxa ? (g.taxa === 1 ? kt('taxa1') : kt('taxaN', { n: g.taxa })) : ''
  ]
    .filter(Boolean)
    .join(' · ')

// "Doros profuges (Harris, 1776)" → name "Doros profuges", author "(Harris, 1776)"
function splitName(label) {
  const m = String(label).match(/^([A-Z][a-zë-]+(?: \([A-Z][a-z]+\))?(?: [a-z][a-z-]+){0,2})\s+(.*)$/)
  return m ? { name: m[1], author: m[2] } : { name: label, author: '' }
}
// a short label for a key in the species list: its language, or "Genera"
function shortKey(k) {
  const full = keys.value.find((x) => x.id === k.id)
  const g = full && groups.value.find((gr) => gr.keys.some((x) => x.id === k.id))
  if (g && featured.value.includes(g)) return kt('generaKey')
  const code = full ? lang(full) : ''
  const genus = g ? plain(g.nameHtml) : k.title
  return code ? `${kt('speciesKey')} · ${code}` : genus
}

// Strip HTML tags so a search for "Ilma" matches the stored "<i>Ilma</i>".
function plain(s) {
  return String(s || '').replace(/<[^>]*>/g, '')
}

// Filter keys by title + scope + description (case-insensitive). Empty → all.
const filteredKeys = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return keys.value
  return keys.value.filter((k) => {
    const haystack = [
      plain(k.titleHtml || k.title),
      plain(k.scopeHtml || k.scope),
      k.description || '',
      ...(k.taxa || []).map((t) => t.label)
    ].join(' ').toLowerCase()
    return haystack.includes(q)
  })
})

// Pull the marked-up scope name out of an OTU object_tag.
function scopeNameFromObjectTag(tag) {
  if (!tag) return null
  const m = String(tag).match(/otu_tag_(?:taxon_name|otu_name)[^>]*>([\s\S]*?)<\/span>/)
  return m ? m[1].trim() || null : null
}

// Escape plain text before inserting into a v-html string.
function escHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

// Italicize the genus in a plain-text title using the key's own scope name.
function italicizeTitle(title, scopeHtml) {
  const safe = escHtml(title || '')
  if (!scopeHtml) return safe
  const genus = String(scopeHtml).replace(/<[^>]*>/g, '').trim().split(/\s+/)[0]
  if (!genus) return safe
  const re = new RegExp(`\\b(${genus.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\b`)
  return safe.replace(re, '<i>$1</i>')
}

onMounted(async () => {
  try {
    const { data: list } = await makeAPIRequest.get('/leads', { params: { per: 1000 } })
    const rows = Array.isArray(list) ? list : []
    const metas = await Promise.all(
      rows.map((r) =>
        makeAPIRequest
          .get(`/leads/key/${r.id}`)
          .then((res) => ({
            ...(res.data?.metadata || {}),
            // the taxa this key leads to (for the species → key list and the filter)
            _taxa: taxaReached(buildNodes(res.data?.data?.entries || {}, res.data?.data?.leads || {})),
            _leadIds: Object.keys(res.data?.data?.leads || {}).map(Number)
          }))
          .catch(() => ({ _taxa: [], _leadIds: [] }))
      )
    )

    const otuIds = [...new Set(rows.map((r) => r.otu_id).filter(Boolean))]
    const nameByOtuId = new Map()
    const rankIdxByOtuId = new Map()
    if (otuIds.length) {
      try {
        const oq = new URLSearchParams()
        otuIds.forEach((id) => oq.append('otu_id[]', id))
        oq.set('per', '1000')
        const { data: otus } = await makeAPIRequest.get(`/otus?${oq.toString()}`)

        const tnIdByOtuId = new Map()
        for (const o of Array.isArray(otus) ? otus : []) {
          nameByOtuId.set(o.id, scopeNameFromObjectTag(o.object_tag))
          if (o.taxon_name_id != null) tnIdByOtuId.set(o.id, o.taxon_name_id)
        }

        const tnIds = [...new Set(tnIdByOtuId.values())]
        if (tnIds.length) {
          const tq = new URLSearchParams()
          tnIds.forEach((id) => tq.append('taxon_name_id[]', id))
          tq.set('per', '1000')
          const { data: tns } = await makeAPIRequest.get(`/taxon_names?${tq.toString()}`)
          const rankByTnId = new Map(
            (Array.isArray(tns) ? tns : []).map((t) => [t.id, t.rank || t.rank_string])
          )
          for (const [otuId, tnId] of tnIdByOtuId) {
            rankIdxByOtuId.set(otuId, rankIndex(rankByTnId.get(tnId)))
          }
        }
      } catch {
        // leave empty — scope falls back to plain text, no sort key
      }
    }

    keys.value = rows
      .map((r, i) => {
        const title = metas[i].title || r.text || `Key ${r.id}`
        const scopeHtml = nameByOtuId.get(r.otu_id) || null
        return {
          id: r.id,
          title,
          titleHtml: italicizeTitle(title, scopeHtml),
          scope: metas[i].taxonomic_scope || null,
          otuId: r.otu_id || null,
          scopeHtml,
          scopeRankIdx: rankIdxByOtuId.get(r.otu_id) ?? -1,
          citation: metas[i].origin_citation || null,
          description: r.description || null,
          coupletsCount: r.couplets_count || null,
          taxaCount: r.otus_count
            ? Math.max(0, r.otus_count - (r.otu_id ? 1 : 0))
            : null,
          updatedInWords: r.key_updated_at_in_words || null,
          taxa: metas[i]._taxa || [],
          leadIds: metas[i]._leadIds || []
        }
      })
      .sort((a, b) => {
        const ra = a.scopeRankIdx < 0 ? Infinity : a.scopeRankIdx
        const rb = b.scopeRankIdx < 0 ? Infinity : b.scopeRankIdx
        if (ra !== rb) return ra - rb
        if ((a.coupletsCount || 0) !== (b.coupletsCount || 0)) {
          return (b.coupletsCount || 0) - (a.coupletsCount || 0)
        }
        return String(a.title).localeCompare(String(b.title))
      })
  } catch {
    keys.value = []
  } finally {
    loading.value = false
  }
  loadPictures()
})

// ---- A picture for each key -----------------------------------------------------
// 1) a SoI image of the key's taxon or of a taxon it leads to, 2) a figure from the key
// itself, 3) a CC-licensed photo of the genus from GBIF (with its credit).
const pictures = ref({}) // group id → { src, credit, href }
async function loadPictures() {
  const out = {}
  try {
    const { data: deps } = await makeAPIRequest.get('/depictions', { params: { per: 1000 } })
    const byOtu = new Map()
    const byLead = new Map()
    ;(deps || []).forEach((d) => {
      if (d.depiction_object_type === 'Otu' && !byOtu.has(d.depiction_object_id)) byOtu.set(d.depiction_object_id, d.image_id)
      if (d.depiction_object_type === 'Lead' && !byLead.has(d.depiction_object_id)) byLead.set(d.depiction_object_id, d.image_id)
    })
    const want = new Map() // group id → image id
    groups.value.forEach((g) => {
      const otus = [g.otuId, ...g.keys.flatMap((k) => (k.taxa || []).map((t) => t.otuId))]
      const fromOtu = otus.map((id) => byOtu.get(id)).find(Boolean)
      const fromKey = g.keys.flatMap((k) => k.leadIds || []).map((id) => byLead.get(id)).find(Boolean)
      if (fromOtu || fromKey) want.set(g.id, fromOtu || fromKey)
    })
    if (want.size) {
      const q = new URLSearchParams({ per: '200' })
      ;[...new Set(want.values())].forEach((id) => q.append('image_id[]', id))
      const { data: imgs } = await makeAPIRequest.get(`/images?${q}`)
      const src = new Map((imgs || []).map((im) => [im.id, im.medium || im.thumb]))
      want.forEach((imgId, gid) => src.get(imgId) && (out[gid] = { src: src.get(imgId), credit: 'SoI' }))
    }
  } catch {
    /* pictures are optional */
  }
  pictures.value = { ...out }
  // GBIF for the rest (one request at a time, the page stays light)
  for (const g of groups.value) {
    if (out[g.id]) continue
    const name = plain(g.scopeHtml || g.scope || '').split(/\s+/)[0]
    if (!/^[A-Z][a-z]+$/.test(name)) continue
    const photo = await gbifPhoto(name)
    if (photo) pictures.value = { ...pictures.value, [g.id]: photo }
  }
}
async function gbifPhoto(genus) {
  try {
    // the genus inside Syrphidae (GBIF key 6920) in the GBIF Backbone: never a namesake in
    // another group, never a fuzzy match up to "Animalia"
    const q0 = new URLSearchParams({ q: genus, rank: 'GENUS', highertaxonKey: '6920', datasetKey: 'd7dddbf4-2cf0-4f39-9b2a-bb099caae36c' })
    const found = await fetch(`https://api.gbif.org/v1/species/search?${q0}`).then((r) => r.json())
    const hit = (found?.results || []).find((r) => r.canonicalName === genus && r.family === 'Syrphidae')
    const m = hit ? { usageKey: hit.nubKey || hit.key } : null
    if (!m?.usageKey) return null
    for (const country of ['IT', '']) {
      const q = new URLSearchParams({ taxonKey: m.usageKey, mediaType: 'StillImage', limit: '10' })
      ;['CC0_1_0', 'CC_BY_4_0'].forEach((l) => q.append('license', l))
      if (country) q.set('country', country)
      const r = await fetch(`https://api.gbif.org/v1/occurrence/search?${q}`).then((x) => x.json())
      for (const o of r?.results || []) {
        const med = (o.media || []).find((x) => x.type === 'StillImage' && x.identifier)
        if (!med) continue
        const who = [med.creator, med.rightsHolder, o.recordedBy].find((x) => x && !/^-?\d+$/.test(String(x).trim())) || ''
        const lic = /cc0|publicdomain/i.test(med.license || o.license || '') ? 'CC0' : 'CC BY'
        return {
          // iNaturalist keeps smaller copies beside the original
          src: String(med.identifier).replace(/\/original\.(jpe?g|png)$/i, '/medium.$1'),
          raw: med.identifier,
          credit: [who, lic].filter(Boolean).join(' · '),
          href: `https://www.gbif.org/occurrence/${o.key}`
        }
      }
    }
  } catch {
    /* no photo */
  }
  return null
}
</script>
<style scoped>
.soi-key-hero {
  display: grid;
  gap: 1.25rem;
  align-items: center;
  grid-template-columns: 1fr;
  background: var(--soi-card);
  border: 1px solid var(--soi-rule);
  border-left: 6px solid var(--soi-yellow);
  border-radius: 8px;
  padding: 1.6rem 1.75rem;
}
@media (min-width: 640px) {
  .soi-key-hero {
    grid-template-columns: 1fr auto;
  }
}
@media (min-width: 640px) {
  .soi-key-hero.has-pic {
    grid-template-columns: auto 1fr auto;
  }
}
.soi-key-pic {
  position: relative;
  margin: 0;
  width: 5.5rem;
  height: 5.5rem;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 8px;
  background: color-mix(in srgb, var(--soi-yellow) 18%, var(--soi-card));
}
.soi-key-body {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
}
.soi-key-pic--hero {
  width: 7.5rem;
  height: 7.5rem;
}
.soi-key-pic img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.soi-key-pic figcaption {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  opacity: 0;
  transition: opacity 0.15s;
  border-radius: 0 !important;
  font-size: 0.55rem;
  line-height: 1.3;
  padding: 0.1rem 0.4rem;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.soi-key-pic:hover figcaption,
.soi-key-pic:focus-within figcaption {
  opacity: 1;
}
.soi-key-pic figcaption a {
  color: inherit;
}
.soi-key-pic-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  font-family: var(--soi-serif, Georgia, serif);
  font-size: 2.2rem;
  color: color-mix(in srgb, var(--soi-ink) 30%, transparent);
}
.soi-key-card {
  display: flex;
  gap: 1rem;
  overflow: hidden;
  background: var(--soi-card);
  border: 1px solid var(--soi-rule);
  border-top: 3px solid var(--soi-yellow);
  border-radius: 8px;
  padding: 1.1rem 1.25rem 1.2rem;
  transition: box-shadow 0.15s, transform 0.15s;
}
.soi-key-card:hover {
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.07);
  transform: translateY(-1px);
}
.soi-key-author {
  margin-left: 0.4rem;
  font-family: inherit;
  font-size: 0.8rem;
  font-weight: 400;
  font-style: normal;
  color: var(--soi-muted, currentColor);
  opacity: 0.75;
}
.soi-key-go {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.35rem 0.8rem 0.35rem 0.4rem;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--soi-ink);
  box-shadow: inset 0 0 0 1px var(--soi-rule);
}
.soi-key-go.solo {
  padding-left: 0.8rem;
}
.soi-key-go.solo .soi-key-lang {
  margin-left: -0.4rem;
}
.soi-key-go:hover {
  background: var(--soi-ink);
  color: var(--soi-card);
  box-shadow: none;
}
.soi-key-lang {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.7rem;
  height: 1.4rem;
  padding: 0 0.3rem;
  border-radius: 999px;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  background: var(--soi-ink);
  color: var(--soi-card);
}
.soi-key-go:hover .soi-key-lang {
  background: var(--soi-yellow);
  color: var(--soi-ink);
}
.soi-sp-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.2rem 0.4rem;
  padding: 0.4rem 0;
  border-bottom: 1px solid var(--soi-rule);
}
.soi-sp-keys {
  margin-left: auto;
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}
.soi-sp-key {
  font-size: 0.72rem;
  font-weight: 600;
  padding: 0.05rem 0.5rem;
  border-radius: 999px;
  white-space: nowrap;
  box-shadow: inset 0 0 0 1px var(--soi-rule);
}
.soi-sp-key:hover {
  background: var(--soi-ink);
  color: var(--soi-card);
  box-shadow: none;
}
.soi-lang {
  flex-shrink: 0;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  padding: 0.15rem 0.5rem;
  border-radius: 3px;
  background: var(--soi-ink);
  color: var(--soi-paper);
}
.soi-chip {
  border: 1px solid var(--soi-rule);
  border-radius: 999px;
  padding: 0.15rem 0.6rem;
}
</style>
