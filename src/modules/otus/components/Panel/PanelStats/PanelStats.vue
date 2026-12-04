<template>
  <VCard>
    <VSpinner
      v-if="store.catalog.isLoading"
      logo-class="w-8 h-8"
      legend=""
    />
    <VCardHeader>
      <h2 class="text-md">{{ t('title') }}</h2>
    </VCardHeader>
    <VCardContent class="text-sm">
      <!-- One rank (e.g. a species): the names, by kind, and a bar -->
      <template v-if="rows.length === 1">
        <dl class="soi-st-tiles">
          <div
            v-for="k in KINDS"
            :key="k"
          >
            <dt>
              <span :class="['soi-st-dot', `is-${k}`]" />{{ k === 'valid' && rows[0].valid === 1 ? t('validOne') : t(k) }}
            </dt>
            <dd :class="`is-${k}`">{{ rows[0][k] }}</dd>
          </div>
        </dl>
        <div
          class="soi-st-bar mt-3"
          aria-hidden="true"
        >
          <span
            v-for="k in KINDS"
            :key="k"
            :class="`is-${k}`"
            :style="{ width: pct(rows[0][k], rows[0].total) }"
          />
        </div>
      </template>

      <!-- Several ranks (genus, tribe, family…): one row per rank -->
      <table
        v-else-if="rows.length"
        class="soi-st-table"
      >
        <caption class="sr-only">{{ t('caption') }}</caption>
        <thead>
          <tr>
            <th scope="col">{{ t('rank') }}</th>
            <th
              v-for="k in KINDS"
              :key="k"
              scope="col"
            >
              <span :class="['soi-st-dot', `is-${k}`]" />{{ t(`${k}Short`) }}
            </th>
            <th scope="col"><span class="sr-only">{{ t('share') }}</span></th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="r in rows"
            :key="r.rank"
          >
            <th
              scope="row"
              class="capitalize"
            >
              {{ rankLabel(r.rank) }}
            </th>
            <td
              v-for="k in KINDS"
              :key="k"
              :class="`is-${k}`"
            >
              {{ r[k] }}
            </td>
            <td>
              <span
                class="soi-st-bar soi-st-bar-sm"
                aria-hidden="true"
              >
                <span
                  v-for="k in KINDS"
                  :key="k"
                  :class="`is-${k}`"
                  :style="{ width: pct(r[k], r.total) }"
                />
              </span>
            </td>
          </tr>
        </tbody>
      </table>

      <p
        v-if="rows.length"
        class="soi-st-note mt-3"
      >
        {{ t('note') }}
      </p>
    </VCardContent>
  </VCard>
</template>

<script setup>
// Names counted in the catalogue under this taxon, per rank: valid names, and invalid ones
// (synonyms, homonyms, misspellings and other unavailable or invalid names).
// SoI has no fossil taxa, so there is no extant/fossil split.
import { computed } from 'vue'
import { useOtuStore } from '@/modules/otus/store/store'
import { useT, isIt } from '@/utils/soiLang.js'

defineProps({
  otuId: { type: [Number, String], required: true },
  taxonId: { type: [Number, String], required: true },
  taxon: { type: Object, default: undefined },
  otu: { type: Object, default: undefined }
})

const store = useOtuStore()

const t = useT({
  en: {
    title: 'Names in the catalogue',
    validOne: 'Valid name',
    valid: 'Valid names',
    synonyms: 'Synonyms',
    other: 'Combinations',
    total: 'Total names',
    validShort: 'Valid',
    synonymsShort: 'Synonyms',
    otherShort: 'Combinations',
    share: 'Share of each kind',
    rank: 'Rank',
    caption: 'Names in the catalogue by rank: valid names, synonyms, and other combinations and spellings',
    note: 'Synonyms are the other names given to the same taxon (see Synonyms). Combinations are the same names moved to other genera or spelt differently over time (e.g. Metasyrphus corollae); they appear in the Nomenclature history.'
  },
  it: {
    title: 'Nomi nel catalogo',
    validOne: 'Nome valido',
    valid: 'Nomi validi',
    synonyms: 'Sinonimi',
    other: 'Combinazioni',
    total: 'Nomi in totale',
    validShort: 'Validi',
    synonymsShort: 'Sinonimi',
    otherShort: 'Combinazioni',
    share: 'Proporzione di ciascun tipo',
    rank: 'Rango',
    caption: 'Nomi nel catalogo per rango: nomi validi, sinonimi, altre combinazioni e grafie',
    note: 'I sinonimi sono gli altri nomi dati allo stesso taxon (vedi Sinonimi). Le combinazioni sono gli stessi nomi spostati in altri generi o scritti diversamente nel tempo (es. Metasyrphus corollae); compaiono nella storia della Nomenclatura.'
  }
})

const RANKS_IT = { family: 'famiglia', subfamily: 'sottofamiglia', tribe: 'tribù', genus: 'genere', subgenus: 'sottogenere', species: 'specie', subspecies: 'sottospecie' }
const rankLabel = (r) => (isIt.value ? RANKS_IT[r] || r : r)

const rows = computed(() =>
  (Array.isArray(store.catalog.stats) ? store.catalog.stats : [])
    .map(({ rank, taxa, names = {} }) => {
      const valid = Number(names.valid) || 0
      const invalid = Number(names.invalid) || 0
      // TaxonWorks counts every invalid name: synonyms (other names of the taxon, each with its
      // own author and date) and later combinations and spellings of the same names (e.g.
      // "Metasyrphus corollae"). "taxa" counts valid names plus synonyms, so the difference
      // splits the two.
      const synonyms = Math.min(invalid, Math.max(0, (Number(taxa) || 0) - valid))
      const other = invalid - synonyms
      return { rank, valid, synonyms, other, total: valid + invalid }
    })
    .filter((r) => r.total > 0)
)

const KINDS = ['valid', 'synonyms', 'other']
const pct = (n, total) => (total ? `${(n / total) * 100}%` : '0%')
</script>

<style scoped>
.soi-st-tiles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem;
}
.soi-st-tiles > div {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.soi-st-tiles dt {
  min-height: 2.6em;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--soi-ink-soft);
  line-height: 1.3;
}
.soi-st-tiles dd {
  margin: 0.25rem 0 0;
  font-family: var(--soi-serif, Georgia, serif);
  font-size: 1.9rem;
  font-weight: 600;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.soi-st-tiles dd.is-valid,
.soi-st-table td.is-valid {
  color: var(--soi-olive);
}
.soi-st-dot {
  display: inline-block;
  width: 0.55rem;
  height: 0.55rem;
  margin-right: 0.3rem;
  border-radius: 2px;
  vertical-align: 0.02em;
}
.is-valid.soi-st-dot,
.soi-st-bar span.is-valid {
  background: var(--soi-olive);
}
.is-synonyms.soi-st-dot,
.soi-st-bar span.is-synonyms {
  background: var(--soi-yellow);
}
.is-other.soi-st-dot,
.soi-st-bar span.is-other {
  background: color-mix(in srgb, var(--soi-ink-soft) 40%, transparent);
}
@media (max-width: 480px) {
  .soi-st-tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.soi-st-bar {
  display: flex;
  height: 6px;
  border-radius: 3px;
  overflow: hidden;
  background: var(--soi-rule);
}
.soi-st-bar span {
  display: block;
  height: 100%;
}
.soi-st-bar-sm {
  display: inline-flex;
  width: 5rem;
  height: 5px;
  vertical-align: middle;
}
.soi-st-table {
  width: 100%;
  border-collapse: collapse;
}
.soi-st-table th,
.soi-st-table td {
  text-align: left;
  padding: 0.4rem 0.5rem 0.4rem 0;
  border-bottom: 1px solid var(--soi-rule);
  font-variant-numeric: tabular-nums;
}
.soi-st-table thead th {
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--soi-ink-soft);
}
.soi-st-table tbody th {
  font-weight: 600;
}
.soi-st-total {
  display: inline-block;
  min-width: 2ch;
}
.soi-st-note {
  font-size: 0.75rem;
  color: var(--soi-ink-soft);
  line-height: 1.45;
}
</style>
