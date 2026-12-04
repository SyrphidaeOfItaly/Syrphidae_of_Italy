<template>
  <div>
    <p class="soi-eyebrow capitalize">
      {{ store.taxon.rank || 'Combination' }}
      <span
        class="soi-status"
        :class="store.taxon.is_valid && !status.classification?.unavailable ? 'soi-status-ok' : isUnavailable ? 'soi-status-na' : 'soi-status-no'"
        :title="store.taxon.short_status"
        >{{ badge }}</span
      >
    </p>
    <h1 class="soi-taxon-title soi-serif mt-2 text-4xl sm:text-5xl leading-tight font-semibold">
      <span>
        <span
          :title="store.taxon.short_status"
          v-html="store.taxon.full_name_tag"
        />
        <span
          v-if="!store.taxon.is_valid"
          class="ml-1 text-red-600 text-2xl"
          title="Invalid"
        >
          &#10005;
        </span>
        <span
          v-if="store.taxon.descorator_status.length"
          class="text-base-soft text-base"
        >
          ({{ store.taxon.descorator_status.join('; ') }})
        </span>
      </span>
    </h1>
    <span class="block mt-1 text-lg soi-muted">
      <CommonNames />
    </span>

    <!-- What kind of name this is: unavailable (e.g. nomen nudum) or invalid (synonym, homonym,
         misspelling…), and the name it points to -->
    <div
      v-if="status.classification || status.relations.length"
      :class="['soi-name-status', isUnavailable ? 'is-na' : store.taxon.is_valid ? 'is-ok' : 'is-no']"
    >
      <p v-if="status.classification">
        {{ isIt ? status.classification.it : status.classification.en }}
      </p>
      <p
        v-for="r in status.relations"
        :key="r.objectId"
      >
        <span class="soi-name-status-label">{{ r.def ? (isIt ? r.def.it : r.def.en) : r.tag }}</span>
        <RouterLink
          v-if="r.otuId"
          :to="{ name: 'otus-id-overview', params: { id: r.otuId } }"
          class="soi-valid-note-link"
          ><span v-html="r.html"
        /></RouterLink>
        <span
          v-else
          v-html="r.html"
        />
      </p>
    </div>

    <!-- An invalid name: a margin note pointing to the valid one -->
    <p
      v-if="validName && !status.relations.some((r) => Number(r.objectId) === Number(store.taxon.cached_valid_taxon_name_id))"
      class="soi-valid-note"
    >
      <span class="soi-valid-note-label">{{ t('validName') }}</span>
      <RouterLink
        v-if="validName.otuId"
        :to="{ name: 'otus-id-overview', params: { id: validName.otuId } }"
        class="soi-valid-note-link"
        ><span v-html="validName.html"
      /></RouterLink>
      <span
        v-else
        v-html="validName.html"
      />
    </p>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { makeAPIRequest } from '@/utils/request'
import { useOtuStore } from '../store/store'
import CommonNames from './CommonNames.vue'
import { computed } from 'vue'
import { useT, isIt } from '@/utils/soiLang.js'
import { loadNameStatus } from '../helpers/nameStatus.js'

const t = useT({
  en: { valid: 'valid', invalid: 'invalid', unavailable: 'unavailable', validName: 'Valid name' },
  it: { valid: 'valido', invalid: 'non valido', unavailable: 'non disponibile', validName: 'Nome valido' }
})

const KIND_IT = { synonym: 'sinonimo', homonym: 'omonimo', misspelling: 'grafia errata', emendation: 'emendamento', suppressed: 'soppresso', misapplied: 'nome mal applicato', invalid: 'non valido', unavailable: 'non disponibile', infrasubspecific: 'infrasubspecifico' }

const store = useOtuStore()

// Status of this name (relationships and classifications in TaxonWorks)
const status = ref({ classification: null, relations: [] })
const isUnavailable = computed(() => store.taxon?.cached_is_available === false || !!status.value.classification?.unavailable)
const badge = computed(() => {
  const kind = status.value.classification?.kind || status.value.relations[0]?.def?.kind
  if (kind && !(store.taxon?.is_valid && !status.value.classification)) return isIt.value ? KIND_IT[kind] || kind : kind
  return store.taxon?.is_valid ? t('valid') : isUnavailable.value ? t('unavailable') : t('invalid')
})
watch(
  () => store.taxon?.id,
  async (id) => {
    status.value = { classification: null, relations: [] }
    if (!id) return
    const s = await loadNameStatus(id)
    // the page of each name the relationships point to
    const ids = [...new Set(s.relations.map((r) => r.objectId).filter(Boolean))]
    const otuOf = new Map()
    const htmlOf = new Map()
    await Promise.all(
      ids.map(async (oid) => {
        try {
          const [{ data: tn }, { data: otus }] = await Promise.all([
            makeAPIRequest.get(`/taxon_names/${oid}`),
            makeAPIRequest.get('/otus', { params: { 'taxon_name_id[]': oid } })
          ])
          htmlOf.set(oid, `${tn.cached_html || tn.cached}${tn.cached_author_year ? ' ' + tn.cached_author_year : ''}`)
          otuOf.set(oid, otus?.[0]?.id || null)
        } catch {
          /* name only */
        }
      })
    )
    if (store.taxon?.id !== id) return
    status.value = {
      classification: s.classification,
      relations: s.relations.map((r) => ({ ...r, html: htmlOf.get(r.objectId) || r.objectName, otuId: otuOf.get(r.objectId) || null }))
    }
  },
  { immediate: true }
)

// For an invalid name: the valid name and its page
const validName = ref(null)
watch(
  () => [store.taxon?.id, store.taxon?.cached_valid_taxon_name_id, store.taxon?.is_valid],
  async ([id, validId, isValid]) => {
    validName.value = null
    if (!id || !validId || isValid || validId === id) return
    try {
      const [{ data: tn }, { data: otus }] = await Promise.all([
        makeAPIRequest.get(`/taxon_names/${validId}`),
        makeAPIRequest.get('/otus', { params: { 'taxon_name_id[]': validId } })
      ])
      if (store.taxon?.id !== id) return
      validName.value = {
        html: `${tn.cached_html || tn.cached}${tn.cached_author_year ? ' ' + tn.cached_author_year : ''}`,
        otuId: otus?.[0]?.id || null
      }
    } catch {
      validName.value = null
    }
  },
  { immediate: true }
)
</script>

<style scoped>
.soi-taxon-title {
  font-weight: 400;
  color: var(--soi-ink-soft);
}
.soi-taxon-title :deep(i) {
  font-style: italic;
  font-weight: 600;
  color: var(--soi-ink);
}
.soi-status {
  display: inline-block;
  margin-left: 0.6rem;
  padding: 0.05rem 0.5rem;
  border-radius: 999px;
  font-size: 0.65rem;
  letter-spacing: 0.1em;
  vertical-align: 1px;
}
.soi-status-ok {
  background: color-mix(in srgb, var(--soi-olive) 16%, transparent);
  color: var(--soi-olive);
}
.soi-valid-note {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.2rem 0.6rem;
  margin-top: 0.9rem;
  padding-left: 0.8rem;
  border-left: 3px solid var(--soi-terra);
  font-size: 1rem;
}
.soi-valid-note-label {
  font-size: 0.7rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--soi-terra);
}
.soi-valid-note-link {
  font-family: 'Fraunces', Georgia, serif;
  color: var(--soi-ink);
  text-decoration: underline;
  text-decoration-color: var(--soi-yellow);
  text-decoration-thickness: 2px;
  text-underline-offset: 3px;
}
.soi-valid-note-link :deep(i) {
  font-style: italic;
}
.soi-status-na {
  background: color-mix(in srgb, var(--soi-ink-soft) 16%, transparent);
  color: var(--soi-ink-soft);
}
.soi-name-status {
  margin-top: 0.9rem;
  padding-left: 0.8rem;
  border-left: 3px solid var(--soi-terra);
  font-size: 1rem;
}
.soi-name-status.is-na {
  border-left-color: var(--soi-ink-soft);
}
.soi-name-status.is-ok {
  border-left-color: var(--soi-olive);
}
.soi-name-status p {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.2rem 0.6rem;
  margin: 0;
}
.soi-name-status p + p {
  margin-top: 0.3rem;
}
.soi-name-status-label {
  font-size: 0.7rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--soi-terra);
}
.soi-name-status.is-na .soi-name-status-label {
  color: var(--soi-ink-soft);
}
.soi-status-no {
  background: color-mix(in srgb, var(--soi-terra) 16%, transparent);
  color: var(--soi-terra);
}
</style>
