<template>
  <span :class="['soi-news-label', `is-${kind}`]">{{ t(kind) }}</span>
</template>

<script setup>
import { useT } from '@/utils/soiLang.js'

// "Publication" / "News" label of a SoI news item (see adapters/makeNews.js)
defineProps({ kind: { type: String, default: 'news' } })

const t = useT({
  en: { publication: 'Publication', event: 'Event', news: 'News' },
  it: { publication: 'Pubblicazione', event: 'Evento', news: 'Notizia' }
})
</script>

<style scoped>
.soi-news-label {
  display: inline-block;
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  background: var(--soi-yellow);
  color: var(--soi-ink);
}
.soi-news-label.is-event {
  background: var(--soi-olive);
  color: var(--soi-card);
}
.soi-news-label.is-publication {
  background: var(--soi-sea);
  color: var(--soi-card);
}
</style>
