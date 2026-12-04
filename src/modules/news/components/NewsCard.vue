<template>
  <article :class="['soi-news-card', `is-${news.kind}`, { featured }]">
    <RouterLink
      v-if="news.image && news.kind !== 'publication'"
      :to="`/news/${news.id}`"
      class="soi-news-pic"
      tabindex="-1"
    >
      <img
        :src="news.image"
        alt=""
        loading="lazy"
      />
    </RouterLink>

    <div class="soi-news-body">
      <div class="flex flex-wrap items-center gap-2 mb-3">
        <NewsLabel :kind="news.kind" />
        <span
          v-if="date"
          class="soi-news-date"
          >{{ news.createdAt }}</span
        >
      </div>

      <div class="flex gap-4">
        <!-- event: date badge -->
        <div
          v-if="news.event"
          class="soi-news-when"
          :title="news.event.when"
        >
          <span class="soi-serif d">{{ news.event.day || '•' }}</span>
          <span class="m">{{ [news.event.month, news.event.year].filter(Boolean).join(' ') }}</span>
        </div>

        <div class="min-w-0">
          <h3 :class="['soi-serif font-semibold leading-snug', featured ? 'text-3xl sm:text-4xl' : 'text-2xl']">
            <RouterLink
              :to="`/news/${news.id}`"
              class="!text-[color:var(--soi-ink)] hover:underline underline-offset-4"
              >{{ news.title }}</RouterLink
            >
          </h3>
          <p
            v-if="news.event?.place"
            class="mt-1 text-sm soi-muted"
          >
            {{ news.event.when }} · {{ news.event.place }}
          </p>
          <p
            v-if="news.kind === 'publication' && news.reference"
            class="mt-1 text-sm soi-pub-ref"
          >
            {{ news.reference }}
          </p>
        </div>
      </div>

      <p :class="['mt-3 text-[color:var(--soi-ink-soft)] leading-relaxed', featured ? 'line-clamp-4' : 'line-clamp-2']">
        {{ news.excerpt }}
      </p>

      <div class="mt-auto pt-4 flex flex-wrap items-center gap-2">
        <a
          v-if="news.doi"
          :href="news.doi"
          target="_blank"
          rel="noopener"
          class="soi-news-btn"
          >DOI ↗</a
        >
        <a
          v-if="news.pdf"
          :href="news.pdf"
          target="_blank"
          rel="noopener"
          class="soi-news-btn"
          >PDF ↗</a
        >
        <RouterLink
          :to="`/news/${news.id}`"
          class="soi-link text-sm font-semibold ml-auto"
          >{{ t('more') }} →</RouterLink
        >
      </div>
    </div>
  </article>
</template>

<script setup>
import NewsLabel from './NewsLabel.vue'
import { useT } from '@/utils/soiLang.js'

defineProps({
  news: { type: Object, required: true },
  date: { type: Boolean, default: true },
  featured: { type: Boolean, default: false }
})

const t = useT({ en: { more: 'Read' }, it: { more: 'Leggi' } })
</script>

<style scoped>
.soi-news-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--soi-card);
  border: 1px solid var(--soi-rule);
  border-top: 4px solid var(--soi-yellow);
  border-radius: 8px;
}
.soi-news-card.is-event {
  border-top-color: var(--soi-olive);
}
.soi-news-card.is-publication {
  border-top-color: var(--soi-sea);
}
.soi-news-body {
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 1.25rem 1.4rem 1.3rem;
}
.soi-news-pic {
  display: block;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: var(--soi-paper-2);
}
.soi-news-pic img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s;
}
.soi-news-card:hover .soi-news-pic img {
  transform: scale(1.03);
}
@media (min-width: 768px) {
  .soi-news-card.featured {
    display: grid;
    grid-template-columns: 1.1fr 1fr;
  }
  .soi-news-card.featured .soi-news-pic {
    aspect-ratio: auto;
    min-height: 18rem;
  }
  .soi-news-card.featured .soi-news-body {
    padding: 2rem 2.2rem;
  }
}
.soi-news-date {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--soi-yellow-deep);
}
.soi-news-when {
  flex-shrink: 0;
  width: 4rem;
  padding: 0.45rem 0.2rem;
  text-align: center;
  border-radius: 8px;
  background: var(--soi-olive);
  color: var(--soi-card);
  align-self: flex-start;
}
.soi-news-when .d {
  display: block;
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.1;
}
.soi-news-when .m {
  display: block;
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.soi-pub-ref {
  color: var(--soi-ink-soft);
  font-style: italic;
}
.soi-news-btn {
  font-size: 0.8rem;
  font-weight: 700;
  padding: 0.3rem 0.8rem;
  border-radius: 999px;
  background: var(--soi-sea);
  color: var(--soi-card) !important;
}
.soi-news-btn:hover {
  opacity: 0.85;
}
</style>
