<template>
  <VCard>
    <ClientOnly>
      <VSpinner
        v-if="isLoading"
        logo-class="w-8 h-8"
        legend=""
      />
    </ClientOnly>
    <VCardHeader class="flex justify-between">
      <h2 class="text-md">
        {{ isLeaf ? t('synonyms') : t('title') }}<template v-if="isLeaf && hasRecords"> ({{ taxonomy.nomenclatural_synonyms.length }})</template>
      </h2>
      <div class="flex items-center gap-2">
        <CopyAllButton
          v-if="hasRecords"
          :items="copyLines"
          :tip="t('copyTip')"
        />
        <PanelDropdown panel-key="panel:descendants" />
      </div>
    </VCardHeader>
    <VCardContent class="text-sm">
      <ul class="tree ml-2">
        <AnimationOpacity>
          <DescendantsTree
            v-if="hasRecords"
            :taxonomy="taxonomy"
          />
        </AnimationOpacity>
      </ul>
      <span v-if="!hasRecords && !isLoading">{{ isLeaf ? t('noSynonyms') : t('none') }}</span>
    </VCardContent>
  </VCard>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useOtuPageRequest } from '@/modules/otus/helpers/useOtuPageRequest'
import DescendantsTree from './DescendantsTree.vue'
import TaxonWorks from '../../../services/TaxonWorks'
import PanelDropdown from '../PanelDropdown.vue'
import CopyAllButton from '@/components/Copy/CopyAllButton.vue'
import { useT } from '@/utils/soiLang.js'

const t = useT({
  en: { title: 'Descendants and synonyms', synonyms: 'Synonyms', none: 'No records found.', noSynonyms: 'No synonyms recorded.', copyTip: 'Copy the names and their synonyms as text, oldest synonym first' },
  it: { title: 'Taxa inclusi e sinonimi', synonyms: 'Sinonimi', none: 'Nessun dato.', noSynonyms: 'Nessun sinonimo registrato.', copyTip: 'Copia i nomi e i loro sinonimi come testo, dal sinonimo più antico' }
})

const props = defineProps({
  otuId: {
    type: [String, Number],
    required: true
  }
})

const taxonomy = ref(null)
const isLoading = ref(false)

// a taxon with nothing below it (a species, or a subspecies)
const isLeaf = computed(() => !!taxonomy.value && !taxonomy.value.descendants.length)

// Text to copy: each name, then its synonyms (oldest first) as "= Name Author, year"
const yearOf = (html) => Number((String(html).replace(/<[^>]+>/g, '').match(/\b(1[5-9]\d\d|20\d\d)\b/) || [])[1]) || 9999
const synLines = (node) => [...(node.nomenclatural_synonyms || [])].sort((a, b) => yearOf(a) - yearOf(b)).map((x) => `= ${x}`)
const copyLines = computed(() => {
  const tx = taxonomy.value
  if (!tx) return []
  if (!tx.descendants.length) return [tx.name, ...synLines(tx)]
  return tx.descendants.flatMap((d) => [d.name, ...synLines(d)])
})

const hasRecords = computed(
  () =>
    taxonomy.value &&
    (taxonomy.value.nomenclatural_synonyms.length ||
      taxonomy.value.descendants.length)
)

watch(
  () => props.otuId,
  async () => {
    if (!props.otuId) {
      return
    }

    isLoading.value = true
    useOtuPageRequest('panel:descendants', () =>
      TaxonWorks.getTaxonomy(props.otuId, {
        params: { max_descendants_depth: 1 }
      })
    )
      .then(({ data }) => {
        taxonomy.value = data
      })
      .catch(() => {})
      .finally(() => (isLoading.value = false))
  },
  { immediate: true }
)
</script>

<style scoped>
.otu-synonyms {
  list-style: none;
  border-left: 1px solid rgb(100, 100, 100);
  padding-left: 8px;
  padding-bottom: 8px;
}
</style>
