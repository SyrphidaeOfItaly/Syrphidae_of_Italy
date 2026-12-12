<template>
  <div class="tp-keys mx-auto w-full max-w-5xl py-4">
    <VSpinner v-if="loading" />
    <div v-else-if="error" class="text-danger">Could not load key {{ route.params.id }}.</div>
    <div v-else class="rounded-lg border border-base-muted bg-base-foreground p-4 sm:p-6">
      <!-- printed only: the first page -->
      <KeyFrontPage
        :project="project_citation || 'Syrphidae of Italy (SoI)'"
        :title-html="meta.title"
        :scope-html="meta.taxonomicScopeHtml || meta.taxonomicScope || ''"
        :description="meta.description || ''"
        :primary-html="primaryCitation || ''"
        :authors="String(project_authors || '').replace(/\s*\(\d{4}\)\.?\s*$/, '')"
        :version="version"
        :date="printDate"
        :citation="printCitation"
        :url="printUrl"
        :lang="soiLang"
      />

      <div class="key-screen-header flex items-start justify-between gap-4">
        <KeyHeader
          class="flex-1"
          :meta="meta"
          :completeness="completeness"
          :completeness-loading="completenessLoading"
          :references="references"
          :primary-citation="primaryCitation"
          :geo-groupings="geoCategories"
          :geo-territories="geoTerritories"
          :geo-loading="geoLoading"
          v-model:geo-selection="geoSelection"
          @geo-open="geo.ensureLoaded()"
        />
        <div class="mt-1 shrink-0 flex flex-col items-end gap-2 key-print-hide">
          <FormatToggle v-model="format" />
          <PrintKeyButton
            :busy="printing"
            @print="printKey"
          />
        </div>
      </div>


      <GuidedView
        v-if="format === 'guided'"
        :key-id="route.params.id"
        :couplet="route.params.couplet ?? null"
        :nodes="nodes"
        :citations="citations"
        @open-citation="activeCitation = $event"
      />
      <FullKeyView
        v-else
        :key-id="route.params.id"
        :couplet="route.params.couplet ?? null"
        :couplets="couplets"
        :nodes="nodes"
        :citations="citations"
        @open-citation="activeCitation = $event"
      />

      <!-- every taxon reached, with its couplets (collapsed on screen, printed) -->
      <KeyTaxaList
        :taxa="taxaList"
        :key-id="route.params.id"
        :lang="soiLang"
      />

      <!-- printed only: the works cited in the key -->
      <section
        v-if="references.length"
        class="key-print-only key-print-refs [&_i]:italic"
      >
        <h2>{{ soiLang === 'it' ? 'Bibliografia' : 'References' }}</h2>
        <p
          v-for="(r, i) in references"
          :key="i"
          v-html="sanitizeAndLinkifyHtml(r.full)"
        />
      </section>

      <!-- printed only: last block — citation and QR code to the key online (easy to cut off) -->
      <div class="key-print-only key-print-end">
        <p class="key-print-cite">
          <strong>{{ citeLabel }}</strong> {{ printCitation }}
        </p>
        <a
          :href="printUrl"
          class="key-front-qr"
        >
          <span v-html="printQr" />
          <small>{{ soiLang === 'it' ? 'La chiave aggiornata online' : 'The current key online' }}</small>
        </a>
      </div>

      <!-- on screen: write to the curators about the key -->
      <p class="key-print-hide mt-6 text-sm text-base-soft">
        <a
          :href="feedbackFor('')"
          class="text-secondary hover:underline"
        >✉ {{ soiLang === 'it' ? 'Segnala un problema con questa chiave' : 'Report a problem with this key' }}</a>
      </p>

      <CoupletCitation
        v-if="activeCitation"
        :citation="activeCitation"
        @close="activeCitation = null"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, provide, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { makeAPIRequest } from '@/utils/request'
import { buildNodes, orderedCouplets, terminalOtus, lowestCommonAncestor, descendantOtus } from './lib/tree.js'
import { useKeyImages } from './composables/useKeyImages.js'
import { useKeyTaxonNames } from './composables/useKeyTaxonNames.js'
import { useKeyGeography } from './composables/useKeyGeography.js'
import KeyHeader from './components/KeyHeader.vue'
import FullKeyView from './components/FullKeyView.vue'
import GuidedView from './components/GuidedView.vue'
import FormatToggle from './components/FormatToggle.vue'
import PrintKeyButton from './components/PrintKeyButton.vue'
import KeyFrontPage from './components/KeyFrontPage.vue'
import KeyTaxaList from './components/KeyTaxaList.vue'
import { taxaReached, versionStamp, feedbackMailto, qrSvg } from './lib/keyExtras.js'
import curators from '~/pages/components/Section/Data/curators.js'
import { sanitizeAndLinkifyHtml } from '@/utils'
import { lang as soiLang } from '@/utils/soiLang.js'
import { keyCitation, pageCss, imagesReady } from './lib/printKey.js'
import CoupletCitation from './components/CoupletCitation.vue'
import { readFormat, writeFormat } from './lib/format.js'
import { buildCompletenessReport, finestRank } from './lib/completeness.js'
import { effectiveTaxonNameId } from './lib/validTaxonName.js'
import { territoryLabel } from './lib/geoNormalize.js'
import { effectiveKeys, readGeoPrefs, writeGeoPrefs } from './lib/geoPrefs.js'
import { GEOGRAPHY_PRESETS as geoCategories } from './lib/geoData.js'

const route = useRoute()

// { [terminalOtuId]: { validName } } for key terminals that key out a junior synonym.
// Built in loadCompleteness, consumed by TaxonLink via inject (Task 13 / A6).
const synonymyByOtuId = ref({})
provide('keySynonymy', computed(() => synonymyByOtuId.value))

const format = ref('guided')
// ?format= comes from the router query (in hash mode the URL search string is empty, so it
// must not be read off the location object); the localStorage default applies post-mount (F2).
onMounted(() => { format.value = readFormat(route.query.format) })
watch(format, (v) => { if (!printing.value) writeFormat(v) })

// ---- Print / PDF: the full key, with the citation and running page numbers
const printing = ref(false)
const { project_authors, project_citation, project_url, project_paper, hash_mode } = __APP_ENV__
const printDate = ref(new Date().toISOString().slice(0, 10))
// the public site, e.g. "https://syrphidaeitaly.com/#"
const siteBase = `https://${(project_url || 'syrphidaeitaly.com').replace(/^https?:\/\//, '').replace(/\/$/, '')}${hash_mode ? '/#' : ''}`
const printUrl = computed(() => `${siteBase}/key/${route.params.id}?format=full`)

// Links in the PDF: taxon names and other site links → the public website (absolute, so they
// work from the PDF); couplet numbers → the couplet inside the PDF. Returns a restore function.
function linksForPdf(root) {
  // Chrome drops a link from the PDF when it differs from the page address only after '#'
  // (https://syrphidaeitaly.com/#/otus/1 vs the key at https://syrphidaeitaly.com/#/key/938):
  // it takes it for a jump inside the page, finds no target and leaves no link. '?from=pdf'
  // before the '#' makes it a real link to the website (the app ignores the query).
  const external = (u) => u.replace(/^(https?:\/\/[^/#?]+)\/?#/, '$1/?from=pdf#')
  const changed = []
  const anchors = [...(root?.querySelectorAll('a[href]') || []), ...document.querySelectorAll('.key-print-only a[href]')]
  for (const a of anchors) {
    const h = a.getAttribute('href') || ''
    const path = h.replace(/^#/, '')
    const couplet = path.match(/^\/key\/[^/?]+\/(\d+)/)
    let to = null
    if (couplet) to = `#couplet-${couplet[1]}`
    else if (path.startsWith('/')) to = external(siteBase + path)
    else if (h.startsWith(siteBase)) to = external(h)
    if (to && to !== h) { changed.push([a, h]); a.setAttribute('href', to) }
  }
  return () => changed.forEach(([a, h]) => a.setAttribute('href', h))
}
// cite the database (and the paper, once `project_paper` is set) — the key is only "Key used"
const printCitation = computed(() => keyCitation({
  authors: project_authors, project: project_citation || 'Syrphidae of Italy (SoI)', paper: project_paper || '',
  site: siteBase.replace(/\/#$/, ''), title: meta.value.title, url: printUrl.value, date: printDate.value, lang: soiLang.value
}))
// ---- extras: taxa reached, version, taxa not reached, feedback to the curators
const taxaList = computed(() => taxaReached(nodes.value))
const printQr = computed(() => qrSvg(printUrl.value, 100))
const version = computed(() => versionStamp({
  updatedAt: listMeta.value.key_updated_at || listMeta.value.updated_at || '',
  couplets: meta.value.coupletsCount, taxa: meta.value.otusCount, lang: soiLang.value
}))
const curatorEmails = curators.map((c) => c.email).filter(Boolean).join(',')
function feedbackFor(couplet) {
  return feedbackMailto({
    to: curatorEmails, keyTitle: meta.value.title, couplet: couplet ? String(couplet) : '',
    url: couplet ? `${siteBase}/key/${route.params.id}/${couplet}` : printUrl.value, lang: soiLang.value
  })
}
provide('keyFeedback', feedbackFor)

const citeLabel = computed(() => (soiLang.value === 'it' ? 'Se usi questa chiave, cita:' : 'If you use this key, please cite:'))

async function printKey({ figures = true } = {}) {
  if (printing.value) return
  printing.value = true
  printDate.value = new Date().toISOString().slice(0, 10)
  const before = format.value
  const html = document.documentElement
  const style = document.createElement('style')
  style.id = 'key-print-page'
  style.textContent = pageCss({
    footerLeft: `${String(meta.value.title || '').replace(/<[^>]+>/g, '')} · ${project_citation || 'Syrphidae of Italy (SoI)'}`,
    headerRight: version.value,
    footerRight: soiLang.value === 'it' ? 'Pag.' : 'Page'
  })
  document.head.appendChild(style)
  html.classList.add('key-printing')
  html.classList.toggle('key-print-nofig', !figures)
  format.value = 'full'
  await nextTick()
  if (figures) await imagesReady(document.querySelector('.tp-keys'))
  const restoreLinks = linksForPdf(document.querySelector('.tp-keys'))
  const done = () => {
    restoreLinks()
    html.classList.remove('key-printing', 'key-print-nofig')
    style.remove()
    format.value = before
    printing.value = false
    window.removeEventListener('afterprint', done)
  }
  // ?pdf=1 (release workflow, headless Chrome): stay in the print layout and signal it is ready;
  // the workflow saves the page as PDF itself, so no print dialog is opened.
  if (holdForPdf) { html.dataset.keyPrintReady = '1'; return }
  window.addEventListener('afterprint', done)
  window.print()
  // some browsers never fire afterprint; print() blocks until the dialog closes anyway
  setTimeout(() => { if (printing.value) done() }, 1000)
}

// Monotonic request generation. Every shared-ref write in load / loadCitations /
// loadCompleteness is guarded by `myGen === loadGen`, so a slow load(A) can't clobber
// refs after the user navigated to key B (F6).
let loadGen = 0

const loading = ref(true)
const error = ref(false)
const rawMeta = ref({})
const listMeta = ref({})
const nodes = ref({})

const couplets = computed(() => orderedCouplets(nodes.value))
const terminalOtuList = computed(() => terminalOtus(nodes.value))

// Per-lead taxon-image loader (OTU inventory → iNaturalist fallback), consumed by
// LeadFigures via inject. KeyView is reused across /key/:id navigations, so its
// caches are cleared explicitly in load() (keyImages.reset()).
const keyImages = useKeyImages(terminalOtuList)
provide('keyImages', keyImages)

// Scientific-name rendering for lead-target pills: name italic, author + year roman
// (matches the vanilla OTU page's cached_html / cached_author_year split).
const keyTaxonNames = useKeyTaxonNames(terminalOtuList)
provide('keyTaxonNames', keyTaxonNames)

// Geography filter (design spec 2026-09-07, lazy per country). The picker
// shows the full static country list (geoTerritories, now [{ key, label }]);
// nothing is fetched until a selection is restored or the picker is opened.
const geo = useKeyGeography(terminalOtuList)
const geoTerritories = geo.allTerritories
const geoSelection = ref({ groupings: [], territories: [] })
onMounted(() => {
  geoSelection.value = readGeoPrefs()
  // M14: drop persisted territory entries that are not an ISO alpha-2 code
  // (stale slugs from the pre-lazy model, e.g. `west-siberia`, `russia-european`,
  // which are no longer selectable). Groupings are left untouched.
  geoSelection.value.territories = (geoSelection.value.territories || []).filter(
    (k) => /^[A-Z]{2}$/.test(k)
  )
  // A restored non-empty selection needs the distribution data straight away;
  // a fresh visit fetches nothing until the picker is opened.
  if (geoEffective.value.size) {
    geo.ensureLoaded()
    geo.syncSelection(geoEffective.value)
  }
})
watch(geoSelection, (v) => writeGeoPrefs(v), { deep: true })
const geoEffective = computed(() => effectiveKeys(geoSelection.value, geoCategories))
const geoSelectionLabel = computed(() => {
  const s = geoSelection.value
  if (s.groupings.length === 1 && !s.territories.length) {
    return geoCategories.find((g) => g.id === s.groupings[0])?.label || 'the selected area'
  }
  const labels = [
    ...s.groupings.map((id) => geoCategories.find((g) => g.id === id)?.label).filter(Boolean),
    ...s.territories.map(
      (k) => geoTerritories.value.find((t) => t.key === k)?.label || territoryLabel(k)
    )
  ]
  return labels.length ? labels.join(', ') : 'the selected area'
})
// Terminal OTU ids reachable from each lead node, for the path roll-up dimming.
// Only built while a filter is active (it is O(nodes x subtree) per key load).
const reachableTerminalsByNode = computed(() => {
  const map = new Map()
  if (!geoEffective.value.size) return map
  const n = nodes.value || {}
  for (const id of Object.keys(n)) {
    map.set(
      Number(id),
      new Set(descendantOtus(Number(id), n).map((o) => o.id))
    )
  }
  return map
})
provide('keyGeo', {
  territoriesByOtu: geo.territoriesByOtu,
  hasDataByOtu: geo.hasDataByOtu,
  effective: geoEffective,
  selectionLabel: geoSelectionLabel,
  reachableTerminalsByNode
})

// Fire the terminal presence-probe batch whenever the effective country
// selection changes (the picker opening only resolves ranks via @geo-open).
watch(geoEffective, (eff) => { if (eff.size) geo.syncSelection(eff) }, { deep: true })
// C1: a fresh key tree populating changes the terminal set but not geoEffective,
// so the watch above will not fire. Re-run the presence batch for the active
// selection when the terminals change.
watch(terminalOtuList, () => {
  if (geoEffective.value.size) geo.syncSelection(geoEffective.value)
})

const citations = ref({})
const activeCitation = ref(null)
// Base inputs for buildCompletenessReport, assembled once per load.
const completenessInput = ref(null)
// True while the (slow) completeness pipeline runs, so the header chip can say
// "loading" rather than nothing.
const completenessLoading = ref(false)
// True from a filter becoming active until the per-country probe batch for the
// completeness pill's expected taxa has resolved.
const geoCompletenessLoading = ref(false)
const geoLoading = computed(() => geo.loading.value || geoCompletenessLoading.value)

// The report without the geographic pass — the source of the target-rank taxa
// the geographic pass needs distributions for.
const baseReport = computed(() =>
  completenessInput.value
    ? buildCompletenessReport(completenessInput.value)
    : null
)
const targetTaxa = computed(() => {
  const r = baseReport.value
  if (!r) return []
  return [...r.groups.flatMap((g) => g.members), ...r.ungrouped].map((m) => ({
    id: m.taxon.id,
    otuId: m.taxon.otuId,
    rank: m.taxon.rank,
    name: m.taxon.name
  }))
})

// { tnId -> Set<countryKey> } and the has-data Set, for the geographic
// completeness pass. Rebuilt whenever the selection or the base report changes.
const geoExpected = ref({ territoriesByTaxonId: new Map(), hasDataByTaxonId: new Set() })
let geoExpectedGen = -1

watch(
  // geo.loading is a dep so the pill re-probes once the composable settles after
  // a terminal re-resolve bumped its gen mid-await (F5): probeTaxa then returned
  // a partial result flagged { stale: true }, which the guard below discards.
  () => [
    geoEffective.value,
    targetTaxa.value,
    completenessLoading.value,
    geo.loading.value
  ],
  async () => {
    const eff = geoEffective.value
    if (!eff.size || !targetTaxa.value.length) {
      geoCompletenessLoading.value = false
      geoExpected.value = { territoriesByTaxonId: new Map(), hasDataByTaxonId: new Set() }
      return
    }
    // geoExpectedGen: a newer watch run supersedes this one. loadGen (captured
    // separately): a key navigation happened during the await. res.stale: the
    // composable's own gen bumped mid-probe (terminal re-resolve), so the
    // result is partial. Any of the three -> discard without committing.
    const myGen = ++geoExpectedGen
    const myLoadGen = loadGen
    geoCompletenessLoading.value = true
    const taxa = targetTaxa.value.map((t) => ({
      tnId: t.id,
      otuId: t.otuId,
      rank: t.rank,
      name: t.name
    }))
    const res = await geo.probeTaxa(taxa, eff)
    if (myGen !== geoExpectedGen || myLoadGen !== loadGen || res.stale) return
    geoExpected.value = res
    geoCompletenessLoading.value = false
  },
  { immediate: true, deep: true }
)

const completeness = computed(() => {
  const input = completenessInput.value
  if (!input) return null
  const eff = geoEffective.value
  const geoScope = eff.size
    ? {
        effectiveKeys: eff,
        territoriesByTaxonId: geoExpected.value.territoriesByTaxonId,
        hasDataByTaxonId: geoExpected.value.hasDataByTaxonId,
        label: geoSelectionLabel.value
      }
    : null
  return buildCompletenessReport({ ...input, geoScope })
})
// Scope taxon for the header — resolved by loadScope() independently of the (slower)
// completeness pipeline. `scopeTaxonName.html` is the taxon's `full_name_tag` (the same
// field TaxonPages renders its page title from: name parts italic, author roman);
// until it arrives the header shows the plain `metadata.taxonomic_scope` string.
const resolvedScopeOtuId = ref(null)
const scopeTaxonName = ref(null)

const meta = computed(() => ({
  title: rawMeta.value.title || listMeta.value.text || '',
  taxonomicScope: rawMeta.value.taxonomic_scope || null,
  taxonomicScopeHtml: scopeTaxonName.value?.html || null,
  originCitation: rawMeta.value.origin_citation || null,
  attribution: rawMeta.value.attribution || null,
  description: listMeta.value.description || null,
  otuId: listMeta.value.otu_id || resolvedScopeOtuId.value || null,
  // key_updated_at / *_in_words is only in the public GET /leads row, never in
  // GET /leads/key/:id — so this chip renders for public keys only (A13 Step 3).
  updatedInWords: listMeta.value.key_updated_at_in_words || null,
  // couplets + taxa always come from the loaded key tree; the /leads row is only
  // a fallback for the brief moment before nodes populate (A13 Step 1). /leads
  // otus_count also counts the root's scope OTU (otu_id) when the key has one, so
  // drop that to match terminalOtuList (which is already scope-free).
  coupletsCount: couplets.value.length || listMeta.value.couplets_count || null,
  otusCount:
    terminalOtuList.value.length ||
    (listMeta.value.otus_count
      ? listMeta.value.otus_count - (listMeta.value.otu_id ? 1 : 0)
      : null)
}))

// Page title and description for browsers and search engines
const plainCitation = (html) => String(html || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim()
const plainTitle = (html) => String(html || '').replace(/<[^>]+>/g, '').trim()
useHead({
  title: computed(() => (meta.value.title ? `${plainTitle(meta.value.title)} - ${__APP_ENV__.project_name}` : __APP_ENV__.project_name)),
  meta: [
    {
      name: 'description',
      content: computed(() =>
        [
          meta.value.title ? `${plainTitle(meta.value.title)}: interactive identification key in ${__APP_ENV__.project_name}.` : '',
          meta.value.description || '',
          meta.value.originCitation ? `From: ${plainCitation(meta.value.originCitation)}` : ''
        ]
          .filter(Boolean)
          .join(' ')
          .slice(0, 300)
      )
    }
  ]
})

// Primary source = the citation the curator flagged `is_original` in TaxonWorks
// (exposed as metadata.origin_citation). No fallback: a key that only cites
// sources for individual couplets but is otherwise original TaxonWorks-team work
// legitimately has NO primary source — those per-couplet citations still show
// under "References cited".
const primaryCitation = computed(() => meta.value.originCitation || null)

const references = computed(() => {
  const byFull = new Map()
  for (const list of Object.values(citations.value || {})) {
    for (const c of list) {
      if (c.full && !byFull.has(c.full)) byFull.set(c.full, { full: c.full, short: c.short, isPrimary: false })
    }
  }
  const primary = primaryCitation.value
  if (primary) {
    const existing = byFull.get(primary)
    if (existing) existing.isPrimary = true
    else byFull.set(primary, { full: primary, short: 'primary source', isPrimary: true })
  }
  return [...byFull.values()].sort((a, b) => String(a.short).localeCompare(String(b.short)))
})

async function load(id) {
  const myGen = ++loadGen
  loading.value = true
  error.value = false
  listMeta.value = {}
  rawMeta.value = {}
  resolvedScopeOtuId.value = null
  scopeTaxonName.value = null
  keyImages.reset()
  keyTaxonNames.reset()
  geo.reset()
  completenessInput.value = null
  completenessLoading.value = true
  geoExpected.value = { territoriesByTaxonId: new Map(), hasDataByTaxonId: new Set() }
  geoCompletenessLoading.value = false
  geoExpectedGen = -1
  try {
    const keyReq = makeAPIRequest.get(`/leads/key/${id}`)
    const listReq = makeAPIRequest.get('/leads').catch(() => ({ data: [] }))
    const { data } = await keyReq
    if (myGen !== loadGen) return
    rawMeta.value = data.metadata || {}
    nodes.value = buildNodes(data.data.entries || {}, data.data.leads || {})
    loadCitations(Object.keys(nodes.value), myGen)
    const { data: list } = await listReq
    if (myGen !== loadGen) return
    listMeta.value = (Array.isArray(list) ? list : []).find((r) => r.id === Number(id)) || {}
    loadScope(listMeta.value.otu_id, nodes.value, myGen)
    loadCompleteness(listMeta.value.otu_id, nodes.value, myGen)
  } catch {
    if (myGen === loadGen) error.value = true
  } finally {
    if (myGen === loadGen) loading.value = false
  }
}

async function loadCitations(leadIds, myGen) {
  if (!leadIds.length) return
  const qs = new URLSearchParams()
  qs.set('citation_object_type', 'Lead')
  qs.append('extend[]', 'source')
  leadIds.forEach((id) => qs.append('citation_object_id[]', id))
  try {
    const { data } = await makeAPIRequest.get(`/citations?${qs.toString()}`)
    if (myGen !== loadGen) return
    const map = {}
    for (const c of Array.isArray(data) ? data : []) {
      const key = String(c.citation_object_id)
      ;(map[key] ||= []).push({
        id: c.id,
        short: c.citation_source_body || c.source?.author_year || 'reference',
        full: c.source?.cached || c.citation_source_body || ''
      })
    }
    citations.value = map
  } catch {
    if (myGen === loadGen) citations.value = {}
  }
}

// Terminal-OTU → taxon-name resolution + the key's scope taxon, shared by loadScope()
// (header, fast) and loadCompleteness() (slow pipeline). Both previously ran the
// terminal `/otus` batch and the up-to-15-request ancestor walk independently (F1).
// Memoised per load generation; a fresh load() (++loadGen) invalidates it.
// Returns { scopeTnId, scopeOtuId, otuIdToTnId }.
let scopeResolve = { gen: -1, promise: null }
function resolveScope(scopeOtuId, nodeMap, myGen) {
  if (scopeResolve.gen === myGen && scopeResolve.promise) return scopeResolve.promise
  const promise = (async () => {
    const otuIdToTnId = new Map()
    const terminals = terminalOtus(nodeMap)
    if (terminals.length) {
      const oq = new URLSearchParams()
      terminals.forEach((t) => oq.append('otu_id[]', t.id))
      oq.set('per', '1000')
      const { data: otuRaw } = await makeAPIRequest.get(`/otus?${oq.toString()}`)
      for (const o of Array.isArray(otuRaw) ? otuRaw : []) {
        if (o.taxon_name_id != null) otuIdToTnId.set(o.id, o.taxon_name_id)
      }
    }
    const rawTnIds = [...new Set([...otuIdToTnId.values()])]

    let scopeTnId = null
    let resolvedOtuId = scopeOtuId || null
    if (scopeOtuId) {
      // public key: scope OTU is known, one lookup for its taxon-name id
      const { data: o } = await makeAPIRequest.get(`/otus/${scopeOtuId}`)
      scopeTnId = o?.taxon_name_id || null
    } else if (rawTnIds.length) {
      // otherwise: lowest common ancestor of the key's terminals (A13 Step 2)
      scopeTnId = await resolveScopeFromTerminals(rawTnIds)
      if (scopeTnId) {
        const { data: sOtu } = await makeAPIRequest.get(`/otus?taxon_name_id[]=${scopeTnId}&per=1`)
        resolvedOtuId = Array.isArray(sOtu) ? sOtu[0]?.id ?? null : null
      }
    }
    return { scopeTnId, scopeOtuId: resolvedOtuId, otuIdToTnId }
  })()
  scopeResolve = { gen: myGen, promise }
  return promise
}

// Scope taxon for the header — its OTU id (route target) and `full_name_tag` (display).
// Standalone so it isn't blocked behind the completeness pipeline.
async function loadScope(scopeOtuId, nodeMap, myGen) {
  try {
    const { scopeTnId, scopeOtuId: otuId } = await resolveScope(scopeOtuId, nodeMap, myGen)
    if (!scopeTnId || myGen !== loadGen) return

    const { data: sum } = await makeAPIRequest.get(`/taxon_names/${scopeTnId}/inventory/summary`)
    if (myGen !== loadGen) return
    if (otuId != null) resolvedScopeOtuId.value = otuId
    if (sum?.full_name_tag) scopeTaxonName.value = { html: sum.full_name_tag }
  } catch {
    // leave nulls — the header keeps showing the plain metadata.taxonomic_scope string
  }
}

// Batch-walk parent_id upward from the terminal taxon-names, one level per request,
// and return the lowest common ancestor taxon-name id — the scope taxon of a key
// that has no public /leads row (so no scope otu_id). null if it can't be resolved.
async function resolveScopeFromTerminals(tnIds) {
  const parentOf = new Map()
  let frontier = [...new Set(tnIds)]
  for (let level = 0; level < 15 && frontier.length; level++) {
    const q = new URLSearchParams()
    frontier.forEach((id) => q.append('taxon_name_id[]', id))
    q.set('per', '1000')
    const { data } = await makeAPIRequest.get(`/taxon_names?${q.toString()}`)
    const next = []
    for (const r of Array.isArray(data) ? data : []) {
      if (parentOf.has(r.id)) continue
      parentOf.set(r.id, r.parent_id ?? null)
      if (r.parent_id != null && !parentOf.has(r.parent_id)) next.push(r.parent_id)
    }
    frontier = [...new Set(next)]
  }
  // one root -> leaf ancestor chain per terminal
  const chains = []
  for (const start of new Set(tnIds)) {
    const chain = []
    const seen = new Set()
    let cur = start
    while (cur != null && !seen.has(cur)) {
      seen.add(cur)
      chain.push(cur)
      cur = parentOf.has(cur) ? parentOf.get(cur) : null
    }
    chains.push(chain.reverse())
  }
  return lowestCommonAncestor(chains)
}

async function loadCompleteness(scopeOtuId, nodeMap, myGen) {
  try {
    if (myGen !== loadGen) return
    completenessInput.value = null
    synonymyByOtuId.value = {}

    // key terminals that point at an OTU, deduped by OTU id (first target_label wins)
    const terminals = terminalOtus(nodeMap).map((t) => ({ otuId: t.id, label: t.label }))
    if (!terminals.length) return

    // terminal OTU→taxon-name map + scope taxon-name id — resolved once per load
    // generation and shared with loadScope() (F1: the /otus batch and the ancestor
    // walk previously ran in both pipelines).
    const { scopeTnId, otuIdToTnId } = await resolveScope(scopeOtuId, nodeMap, myGen)
    if (myGen !== loadGen) return
    const rawTnIds = [...new Set([...otuIdToTnId.values()])]
    if (!scopeTnId || !rawTnIds.length) return

    // resolve the terminal taxon-names (validity + valid target) BEFORE the descendants
    // fetch — their ranks drive a rank-scoped descendants query so a large tribe/family
    // scope (Lixini: 557 descendants) isn't silently truncated by a per-page cap (A16).
    const tq = new URLSearchParams()
    rawTnIds.forEach((id) => tq.append('taxon_name_id[]', id))
    tq.set('per', '1000')
    const { data: tnRaw } = await makeAPIRequest.get(`/taxon_names?${tq.toString()}`)
    const tnRowById = new Map((Array.isArray(tnRaw) ? tnRaw : []).map((t) => [t.id, t]))

    // Distinct terminal ranks as bare words (finestRank([raw]) normalises a single
    // rank). Every one gets its own rank-scoped descendants fetch below; the actual
    // target rank is chosen inside buildCompletenessReport (modalRank — the rank the
    // key mostly operates at). This is only a "any usable rank at all?" guard.
    const terminalRankWords = [...new Set(
      [...tnRowById.values()].map((t) => finestRank([t.rank])).filter(Boolean)
    )]
    if (!terminalRankWords.length) return

    // descendants of the scope taxon, one rank-scoped fetch per distinct terminal
    // rank, synonyms included (no validity filter — synonym folding still needs them)
    const mapRow = (d) => ({
      id: d.id,
      parentId: d.parent_id,
      rank: d.rank,
      name: d.cached || d.name,
      authorYear: d.cached_author_year,
      valid: d.cached_is_valid !== false,
      validId: d.cached_valid_taxon_name_id
    })
    // GET /taxon_names `rank` is a scalar, last-one-wins param — appending several ranks
    // keeps only the last one. Issue one rank-filtered request per distinct terminal rank
    // and merge, deduping by id (F1).
    const descRaw = (
      await Promise.all(
        terminalRankWords.map((r) => {
          const q = new URLSearchParams()
          q.append('taxon_name_id[]', scopeTnId)
          q.set('descendants', 'true')
          q.set('rank', r)
          q.set('per', '1000')
          return makeAPIRequest.get(`/taxon_names?${q.toString()}`).then((x) => x.data).catch(() => [])
        })
      )
    ).flat()
    const descendants = []
    const descById = new Map()
    for (const raw of Array.isArray(descRaw) ? descRaw : []) {
      if (raw == null || descById.has(raw.id)) continue
      const row = mapRow(raw)
      descendants.push(row)
      descById.set(row.id, row)
    }
    const descIds = new Set(descendants.map((d) => d.id))
    const authored = (d) => (d ? [d.name, d.authorYear].filter(Boolean).join(' ') : '')

    // the rank-scoped result omits the grouping-rank parents buildCompletenessReport
    // needs for its `groups`; fetch the distinct parents and merge them in (dedupe by id)
    const parentIds = [...new Set(descendants.map((d) => d.parentId).filter(Boolean))]
    if (parentIds.length) {
      const pq = new URLSearchParams()
      parentIds.forEach((id) => pq.append('taxon_name_id[]', id))
      pq.set('per', '1000')
      const { data: parentRaw } = await makeAPIRequest.get(`/taxon_names?${pq.toString()}`)
      for (const d of Array.isArray(parentRaw) ? parentRaw : []) {
        if (descById.has(d.id)) continue
        const row = mapRow(d)
        descendants.push(row)
        descById.set(row.id, row)
        descIds.add(row.id)
      }
    }

    // scope taxon-name rank
    let scopeRank = descById.get(scopeTnId)?.rank || null
    if (!scopeRank) {
      const { data: scopeTn } = await makeAPIRequest.get(`/taxon_names/${scopeTnId}`)
      scopeRank = scopeTn?.rank || null
    }

    const terminalTnIds = []
    const outOfScopeTerminals = []
    const synMap = {}
    for (const t of terminals) {
      const rawTnId = otuIdToTnId.get(t.otuId)
      if (rawTnId == null) continue
      const row = tnRowById.get(rawTnId)
      const validId = effectiveTaxonNameId(row) ?? rawTnId
      terminalTnIds.push(validId)
      if (!descIds.has(validId)) outOfScopeTerminals.push({ label: t.label, otuId: t.otuId })
      if (row && row.cached_is_valid === false) {
        synMap[t.otuId] = { validName: authored(descById.get(validId)) }
      }
    }
    if (myGen !== loadGen) return
    synonymyByOtuId.value = synMap

    // an OTU id per descendant taxon-name, for the report's new-tab links
    const tnIdToOtuId = {}
    const dq2 = new URLSearchParams()
    descendants.forEach((d) => dq2.append('taxon_name_id[]', d.id))
    dq2.set('per', '1000')
    const { data: otuRaw2 } = await makeAPIRequest.get(`/otus?${dq2.toString()}`)
    for (const o of Array.isArray(otuRaw2) ? otuRaw2 : []) {
      if (o.taxon_name_id != null && !(o.taxon_name_id in tnIdToOtuId)) {
        tnIdToOtuId[o.taxon_name_id] = o.id
      }
    }

    if (myGen !== loadGen) return
    completenessInput.value = {
      scopeRank,
      descendants,
      terminalTnIds: [...new Set(terminalTnIds)],
      tnIdToOtuId,
      outOfScopeTerminals
    }
  } catch {
    if (myGen === loadGen) completenessInput.value = null
  } finally {
    if (myGen === loadGen) completenessLoading.value = false
  }
}

watch(() => route.params.id, (id) => id && load(id), { immediate: true })

// ---- ?pdf=1: used by the soi-releases workflow to archive every key as PDF in each data release.
// Once the key is loaded, prepare the print layout (full key, figures, citation) and wait.
const holdForPdf = route.query.pdf === '1'
watch(loading, (v) => {
  if (!v && holdForPdf && !error.value) setTimeout(() => printKey({ figures: true }), 1500)
})
</script>

<style>
/* Unscoped so `.key-print-hide` inside child components still matches; the two broad
   rules are namespaced under `.tp-keys` so they don't leak app-wide once a key opens (F5). */
.key-print-only { display: none; }

@media print {
  .key-print-hide { display: none !important; }
  .tp-keys { max-width: none !important; }
  .tp-keys a { text-decoration: none !important; color: inherit !important; }

  /* Print / PDF button: only the key, plain and black on white */
  html.key-printing body { background: #fff !important; }
  html.key-printing .tp-header,
  html.key-printing footer,
  html.key-printing .soi-footer { display: none !important; }
  html.key-printing .key-print-only { display: block !important; }
  html.key-printing .tp-keys { padding: 0 !important; font-size: 10.5pt; color: #000; }
  html.key-printing .tp-keys > div { border: 0 !important; padding: 0 !important; background: none !important; box-shadow: none !important; }
  html.key-printing .tp-keys * { box-shadow: none !important; }
  /* taxon names stay clickable in the PDF (links to the website): dark blue, no underline */
  html.key-printing .tp-keys a[href^="http"] { color: #1f4e8c !important; }
  html.key-printing .tp-keys .opacity-40,
  html.key-printing .tp-keys .opacity-50 { opacity: 1 !important; }
  html.key-printing .tp-keys section[id^="couplet-"] { margin-bottom: 3.5mm !important; background: none !important; --tw-ring-shadow: 0 0 #0000 !important; }
  /* never split a lead; keep a couplet number with its first lead */
  html.key-printing .tp-keys section[id^="couplet-"] .mb-4 { break-inside: avoid; margin-bottom: 2mm !important; }
  html.key-printing.key-print-nofig .tp-keys section[id^="couplet-"] { break-inside: avoid; }
  /* figures: the key's own plates, smaller; no taxon photos (those are online only) */
  html.key-printing .tp-keys .key-fig-fallback { display: none !important; }
  html.key-printing .tp-keys img { max-height: 55mm !important; width: auto !important; max-width: 100% !important; }
  html.key-printing .tp-keys figure button { border: 0 !important; }
  html.key-printing.key-print-nofig .tp-keys figure,
  html.key-printing.key-print-nofig .tp-keys .key-fig-own { display: none !important; }
  /* front page, then the key; the screen header is replaced by the front page */
  html.key-printing .key-screen-header { display: none !important; }
  .key-front { break-after: page; padding-top: 30mm; }
  .key-front-site { font: 600 10pt Georgia, serif; letter-spacing: .08em; text-transform: uppercase; color: #555; margin: 0; }
  .key-front-title { font: 700 26pt/1.15 Georgia, serif; margin: 4mm 0 6mm; }
  .key-front-title i, .key-front-scope i, .key-print-refs i { font-style: italic; }
  .key-front-scope, .key-front-desc { font-size: 11pt; margin: 0 0 3mm; }
  .key-front-scope > span:first-child, .key-front-desc > span:first-child, .key-front-meta p > span:first-child { color: #555; }
  .key-front-meta { display: flex; justify-content: space-between; align-items: flex-end; gap: 10mm; margin-top: 40mm; padding-top: 5mm; border-top: 1px solid #999; font-size: 9.5pt; }
  .key-front-meta p { margin: 0 0 1.5mm; }
  .key-front-cite { margin-top: 3mm !important; }
  .key-front-qr { display: flex; flex-direction: column; align-items: center; gap: 1mm; color: #000 !important; text-decoration: none; }
  .key-front-qr small { font-size: 7.5pt; color: #555; white-space: nowrap; }
  /* the list of taxa is always printed, on a new page, with the references */
  html.key-printing .key-taxa { break-before: page; border: 0 !important; }
  html.key-printing .key-taxa-list { display: block !important; columns: 2; font-size: 9.5pt; }
  .key-print-refs { break-before: page; font-size: 9pt; line-height: 1.4; }
  .key-print-refs h2 { font-size: 12pt; font-weight: 600; margin: 0 0 3mm; }
  .key-print-refs p { margin: 0 0 2mm; padding-left: 5mm; text-indent: -5mm; }
  .key-print-cite { font-size: 9pt; line-height: 1.4; margin: 0 0 5mm; padding: 2mm 3mm; border-left: 2px solid #999; }
  .key-print-end { break-inside: avoid; display: flex !important; justify-content: space-between; align-items: flex-end; gap: 10mm; margin: 8mm 0 0; padding-top: 4mm; border-top: 1px solid #999; }
  .key-print-end .key-print-cite { margin: 0; border: 0; padding: 0; }
  /* classic numbering: "1." in bold, no circle */
  html.key-printing .tp-keys .key-couplet-num { border: 0 !important; border-radius: 0 !important; width: auto !important; min-width: 7mm; height: auto !important; justify-content: flex-start !important; align-items: flex-start !important; font-weight: 700; font-size: 10.5pt; }
  html.key-printing .tp-keys .key-couplet-num::after { content: '.'; }
}
</style>
