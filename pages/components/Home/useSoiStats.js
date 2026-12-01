// Live counts for the Syrphidae of Italy home page.
// Everything comes from the TaxonWorks API; nothing is hard-coded except
// the TaxonWorks ids of the family and its four subfamilies.
import { makeAPIRequest } from '@/utils/request'
import { reactive } from 'vue'

export const SYRPHIDAE = { taxonId: 1095229, otuId: 945664 }

export const SUBFAMILIES = [
  {
    name: 'Syrphinae',
    author: 'Latreille, 1802',
    taxonId: 1095193,
    otuId: 945635,
    color: 'var(--soi-yellow)',
    blurb: {
      en: 'Mostly aphid-eating larvae — the classic “flower flies” with yellow-banded abdomens.',
      it: 'Larve per lo più afidofaghe — i classici sirfidi con l’addome a bande gialle.'
    }
  },
  {
    name: 'Eristalinae',
    author: 'Newman, 1834',
    taxonId: 1095287,
    otuId: 946077,
    color: 'var(--soi-olive)',
    blurb: {
      en: 'Drone flies and allies: saprophagous, aquatic “rat-tailed” and phytophagous larvae.',
      it: 'Eristali e affini: larve saprofaghe, acquatiche “a coda di topo” e fitofaghe.'
    }
  },
  {
    name: 'Pipizinae',
    author: 'Williston, 1885',
    taxonId: 1100224,
    otuId: 950017,
    color: 'var(--soi-terra)',
    blurb: {
      en: 'Small dark hoverflies whose larvae prey on woolly and gall-forming aphids.',
      it: 'Piccoli sirfidi scuri le cui larve predano afidi lanigeri e galligeni.'
    }
  },
  {
    name: 'Microdontinae',
    author: 'Rondani, 1845',
    taxonId: 1173763,
    otuId: 1027062,
    color: 'var(--soi-sea)',
    blurb: {
      en: 'Ant-nest specialists: slug-like larvae living inside ant colonies.',
      it: 'Specialisti dei formicai: larve simili a lumache che vivono nelle colonie di formiche.'
    }
  }
]

const RANK = {
  species: 'NomenclaturalRank::Iczn::SpeciesGroup::Species',
  genus: 'NomenclaturalRank::Iczn::GenusGroup::Genus'
}

async function countNames(taxonId, rank, validity) {
  const { headers } = await makeAPIRequest.get('/taxon_names', {
    params: {
      'taxon_name_id[]': taxonId,
      descendants: true,
      validity,
      'rank[]': rank,
      per: 1,
      page: 1
    }
  })
  return Number(headers['pagination-total']) || 0
}

// ---- Species and genera recorded in Italy ---------------------------------------------
// A species counts as Italian when TaxonWorks has at least one occurrence of it in Italy:
// an asserted distribution in Italy (or an Italian region), a specimen or a literature
// record collected in Italy. All of these reach the DwC occurrences with country = Italy.
// Species without any (e.g. expected species included in the keys, or extra-Italian
// species held in Italian collections) are in SoI but not counted as Italian.
const plainName = (s) =>
  String(s || '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s*\([^)]*\)\s*/g, ' ') // no subgenus
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

async function speciesNames(validity) {
  const { data } = await makeAPIRequest.get('/taxon_names', {
    params: {
      'taxon_name_id[]': SYRPHIDAE.taxonId,
      descendants: true,
      validity,
      'rank[]': RANK.species,
      per: 5000
    }
  })
  return Array.isArray(data) ? data : []
}

async function italianNames() {
  const out = new Set()
  for (let page = 1; page <= 20; page++) {
    const { data, headers } = await makeAPIRequest.get('/dwc_occurrences.json', {
      params: { country: 'Italy', per: 1000, page }
    })
    const rows = Array.isArray(data) ? data : []
    rows.forEach((r) => {
      if (r.genus && r.specificEpithet) out.add(plainName(`${r.genus} ${r.specificEpithet}`))
    })
    const total = Number(headers?.['pagination-total']) || 0
    if (rows.length < 1000 || page * 1000 >= total) break
  }
  return out
}

async function countItalian() {
  const [valid, invalid, italy] = await Promise.all([speciesNames(true), speciesNames(false), italianNames()])
  const validById = new Map(valid.map((v) => [v.id, v]))
  const inItaly = new Set()
  valid.forEach((v) => italy.has(plainName(v.cached)) && inItaly.add(v.id))
  // records filed under a synonym count for the valid species
  invalid.forEach((v) => {
    const to = v.cached_valid_taxon_name_id
    if (to && validById.has(to) && italy.has(plainName(v.cached))) inItaly.add(to)
  })
  const genera = new Set([...inItaly].map((id) => plainName(validById.get(id)?.cached).split(' ')[0]))
  return { species: inItaly.size, genera: genera.size, ids: inItaly }
}

const state = reactive({
  loaded: false,
  family: { species: null, genera: null, invalid: null },
  // recorded in Italy (see countItalian); null while loading
  italy: { species: null, genera: null, ids: null },
  stats: {},
  subfamilies: {}
})

let pending = null

export function useSoiStats() {
  if (!pending && !import.meta.env.SSR) {
    pending = Promise.allSettled([
      makeAPIRequest.get('/stats').then(({ data }) => {
        state.stats = data?.data || {}
      }),
      countNames(SYRPHIDAE.taxonId, RANK.species, true).then((n) => (state.family.species = n)),
      countNames(SYRPHIDAE.taxonId, RANK.genus, true).then((n) => (state.family.genera = n)),
      countNames(SYRPHIDAE.taxonId, RANK.species, false).then((n) => (state.family.invalid = n)),
      countItalian().then((r) => Object.assign(state.italy, r)),
      ...SUBFAMILIES.map(async (s) => {
        const [species, genera] = await Promise.all([
          countNames(s.taxonId, RANK.species, true),
          countNames(s.taxonId, RANK.genus, true)
        ])
        state.subfamilies[s.name] = { species, genera }
      })
    ]).finally(() => {
      state.loaded = true
    })
  }

  return state
}

export function fmt(n) {
  return typeof n === 'number' ? n.toLocaleString('en-US') : '—'
}
