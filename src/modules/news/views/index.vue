<template>
  <SoiMasthead
    :eyebrow="mt('eyebrow')"
    :title="mt('title')"
    :lede="mt('lede')"
  />
  <div class="soi-module container mx-auto box-border px-4 py-10">
    <!-- All · Publications · News -->
    <div
      class="flex flex-wrap items-center gap-2 mb-8"
      role="group"
      :aria-label="t('filter')"
    >
      <button
        v-for="f in filters"
        :key="f.key"
        type="button"
        :class="['soi-news-filter', { on: kind === f.key }]"
        :aria-pressed="kind === f.key"
        @click="setKind(f.key)"
      >
        {{ f.label }} <span class="n">{{ f.n }}</span>
      </button>
    </div>

    <VSpinner v-if="loading" />
    <p
      v-else-if="!shown.length"
      class="soi-card p-6 soi-muted"
    >
      {{ t('none') }}
    </p>

    <template v-else>
      <NewsCard
        v-if="featured"
        :news="featured"
        :date="show_date"
        featured
        class="mb-8"
      />

      <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        <NewsCard
          v-for="item in pageItems"
          :key="item.id"
          :news="item"
          :date="show_date"
        />
      </div>

      <div
        v-if="pages > 1"
        class="flex justify-center items-center gap-2 mt-10"
      >
        <button
          v-for="p in pages"
          :key="p"
          type="button"
          :class="['soi-news-filter', { on: page === p }]"
          @click="page = p"
        >
          {{ p }}
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useT } from '@/utils/soiLang.js'
import NewsCard from '../components/NewsCard.vue'
import { News } from '../services/News'
import { makeNews } from '../adapters/makeNews.js'

const mt = useT({
  en: { eyebrow: 'From the project', title: 'News', lede: 'New publications on Italian hoverflies, meetings and events, and news from the project.' },
  it: { eyebrow: 'Dal progetto', title: 'Notizie', lede: 'Nuove pubblicazioni sui sirfidi italiani, convegni ed eventi, e notizie dal progetto.' }
})
const t = useT({
  en: { all: 'All', publication: 'Publications', event: 'Events', news: 'News', filter: 'Show', none: 'Nothing here yet.' },
  it: { all: 'Tutto', publication: 'Pubblicazioni', event: 'Eventi', news: 'Notizie', filter: 'Mostra', none: 'Ancora niente qui.' }
})

const { news_module = {} } = __APP_ENV__
const { index_page: { pinned_news_id = [], news_per_page = 12, show_date = true } = {} } = news_module
const PER = Math.max(6, news_per_page || 12)

const route = useRoute()
const router = useRouter()
const all = ref([])
const loading = ref(true)
const kind = ref(['publication', 'event', 'news'].includes(route.query.type) ? route.query.type : 'all')
const page = ref(1)

function setKind(k) {
  kind.value = k
  page.value = 1
  router.replace({ query: k === 'all' ? {} : { type: k } })
}

const filters = computed(() => [
  { key: 'all', label: t('all'), n: all.value.length },
  { key: 'publication', label: t('publication'), n: all.value.filter((n) => n.kind === 'publication').length },
  { key: 'event', label: t('event'), n: all.value.filter((n) => n.kind === 'event').length },
  { key: 'news', label: t('news'), n: all.value.filter((n) => n.kind === 'news').length }
])

const shown = computed(() => (kind.value === 'all' ? all.value : all.value.filter((n) => n.kind === kind.value)))
// the pinned story (config) or the latest one, large at the top
const pinned = [pinned_news_id].flat().filter(Boolean).map(Number)
const top = computed(() => shown.value.find((n) => pinned.includes(n.id)) || shown.value[0] || null)
const featured = computed(() => (page.value === 1 ? top.value : null))
const rest = computed(() => shown.value.filter((n) => n !== top.value))
const pages = computed(() => Math.ceil(rest.value.length / PER))
const pageItems = computed(() => rest.value.slice((page.value - 1) * PER, page.value * PER))

async function load() {
  try {
    const out = []
    for (let p = 1; p <= 10; p++) {
      const { data } = await News.where({ page: p, per: 100 })
      const rows = Array.isArray(data) ? data : []
      out.push(...rows)
      if (rows.length < 100) break
    }
    all.value = out.map(makeNews).sort((a, b) => b.date - a.date)
  } catch {
    all.value = []
  } finally {
    loading.value = false
  }
}
load()
</script>

<style scoped>
.soi-news-filter {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.4rem 1rem;
  border-radius: 999px;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--soi-ink);
  box-shadow: inset 0 0 0 1px var(--soi-rule);
}
.soi-news-filter:hover {
  background: rgba(var(--color-base-content), 0.05);
}
.soi-news-filter.on {
  background: var(--soi-ink);
  color: var(--soi-card);
  box-shadow: none;
}
.soi-news-filter .n {
  font-size: 0.75rem;
  opacity: 0.65;
  font-variant-numeric: tabular-nums;
}
</style>
