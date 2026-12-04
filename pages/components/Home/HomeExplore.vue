<template>
  <section class="soi-explore">
    <div class="container mx-auto px-4 py-14 sm:py-20">
      <p class="soi-eyebrow">{{ t('eyebrow') }}</p>
      <h2 class="soi-serif mt-3 text-3xl sm:text-[2.6rem] leading-tight font-semibold">{{ t('title') }}</h2>
      <p class="mt-3 soi-muted max-w-2xl">{{ t('lede') }}</p>

      <!-- The map of the site: the same sections as the header menu (config/header.yml) -->
      <nav
        class="soi-map"
        :aria-label="t('title')"
      >
        <div class="soi-map-root">
          <img
            src="/images/Syrphidae.png"
            alt=""
            class="soi-map-logo"
          />
          <span class="soi-serif">Syrphidae of Italy</span>
        </div>
        <div
          class="soi-map-trunk"
          aria-hidden="true"
        />

        <ul class="soi-map-branches">
          <li
            v-for="(b, i) in branches"
            :key="b.label"
            class="soi-map-branch"
            :style="{ '--c': COLORS[i % COLORS.length] }"
          >
            <component
              :is="b.link ? 'RouterLink' : 'div'"
              :to="b.link"
              :class="['soi-map-node', { link: b.link }]"
            >
              <span class="soi-map-title">{{ menuLabel(b.label) }}</span>
              <span
                v-if="b.note"
                class="soi-map-note"
                >{{ b.note }}</span
              >
            </component>

            <ul
              v-if="b.children.length"
              class="soi-map-leaves"
            >
              <li
                v-for="c in b.children"
                :key="c.label"
              >
                <RouterLink
                  :to="c.link"
                  class="soi-map-leaf"
                >
                  <span class="soi-map-leaf-title">{{ menuLabel(c.label) }}</span>
                  <span
                    v-if="c.description"
                    class="soi-map-note"
                    >{{ menuLabel(c.description) }}</span
                  >
                </RouterLink>
              </li>
            </ul>
          </li>
        </ul>
      </nav>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { menuLabel, useT } from '@/utils/soiLang.js'

const { header_links = [] } = __APP_ENV__

const t = useT({
  en: {
    eyebrow: 'Contents',
    title: 'Map of the site',
    lede: 'Everything in Syrphidae of Italy, as in the menu at the top of every page.',
    '/taxa': 'Every genus, with its species and keys',
    '/bibliography': 'The literature behind every name',
    '/data': 'Records to filter and download',
    '/releases': 'Frozen versions to cite'
  },
  it: {
    eyebrow: 'Indice',
    title: 'Mappa del sito',
    lede: 'Tutto Syrphidae of Italy, come nel menu in cima a ogni pagina.',
    '/taxa': 'Tutti i generi, con specie e chiavi',
    '/bibliography': 'La letteratura dietro ogni nome',
    '/data': 'Record da filtrare e scaricare',
    '/releases': 'Versioni fisse da citare'
  }
})

// one colour per branch, from the site palette
const COLORS = ['var(--soi-yellow)', 'var(--soi-olive)', 'var(--soi-sea)', 'var(--soi-terra)', 'var(--soi-yellow-deep)', 'var(--soi-olive)', 'var(--soi-sea)']

const branches = computed(() =>
  header_links
    .filter((l) => l.label && (l.link || l.submenu))
    .map((l) => ({
      label: l.label,
      link: l.link || null,
      note: l.link ? t(l.link) !== l.link ? t(l.link) : l.description || '' : '',
      children: l.submenu || []
    }))
)
</script>

<style scoped>
.soi-explore {
  background: var(--soi-paper);
}
.soi-map {
  margin-top: 2.5rem;
  --line: var(--soi-rule);
}
.soi-map-root {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  width: max-content;
  margin: 0 auto;
  padding: 0.55rem 1.2rem 0.55rem 0.7rem;
  border-radius: 999px;
  background: var(--soi-ink);
  color: var(--soi-card);
  font-size: 1.15rem;
  font-weight: 600;
}
.soi-map-logo {
  width: 2.2rem;
  height: auto;
}
.soi-map-trunk {
  width: 2px;
  height: 1.6rem;
  margin: 0 auto;
  background: var(--line);
}
.soi-map-branches {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
  gap: 0;
}
.soi-map-branch {
  position: relative;
  padding: 1.6rem 0.45rem 0.5rem;
}
/* the bar joining the branches, and each branch's stub */
.soi-map-branch::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: var(--line);
}
.soi-map-branch:first-child::before {
  left: 50%;
}
.soi-map-branch:last-child::before {
  right: 50%;
}
.soi-map-branch::after {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  width: 2px;
  height: 1.6rem;
  background: var(--line);
}
.soi-map-node {
  position: relative;
  z-index: 1;
  display: block;
  padding: 0.7rem 0.8rem 0.75rem;
  border-radius: 10px;
  background: var(--soi-card);
  border: 1px solid var(--soi-rule);
  border-top: 4px solid var(--c);
  color: var(--soi-ink) !important;
  text-align: center;
}
.soi-map-node.link:hover {
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
}
.soi-map-node.link:hover .soi-map-title {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.soi-map-title {
  display: block;
  font-family: var(--soi-serif, Georgia, serif);
  font-size: 1.1rem;
  font-weight: 600;
}
.soi-map-note {
  display: block;
  margin-top: 0.15rem;
  font-size: 0.72rem;
  line-height: 1.3;
  color: var(--soi-ink-soft);
}
.soi-map-leaves {
  margin: 0 0 0 1rem;
  border-left: 2px solid var(--line);
  padding: 0.1rem 0 0.2rem;
}
.soi-map-leaves > li {
  position: relative;
}
.soi-map-leaves > li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 1.2rem;
  width: 0.65rem;
  height: 2px;
  background: var(--line);
}
.soi-map-leaf {
  display: block;
  margin: 0.4rem 0 0 0.65rem;
  padding: 0.35rem 0.55rem;
  border-radius: 8px;
  color: var(--soi-ink) !important;
  border-left: 3px solid var(--c);
  background: color-mix(in srgb, var(--soi-card) 70%, transparent);
}
.soi-map-leaf:hover {
  background: var(--soi-card);
}
.soi-map-leaf:hover .soi-map-leaf-title {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.soi-map-leaf-title {
  display: block;
  font-weight: 600;
  font-size: 0.92rem;
}
</style>
