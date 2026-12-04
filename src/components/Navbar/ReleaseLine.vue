<template>
  <!-- The latest data release, at the bottom of the What's new menu (hidden until there is one) -->
  <div
    v-if="latest"
    class="soi-rel-line"
    @click.stop
  >
    <RouterLink
      to="/releases"
      class="soi-rel-main"
      :title="t('all')"
      @click="emit('navigate')"
    >
      <span class="soi-rel-kicker">{{ t('latest') }}</span>
      <span class="soi-rel-what">
        <b>v{{ latest.version }}</b>
        <template v-if="latest.date"> · {{ fmtDate(latest.date) }}</template>
      </span>
    </RouterLink>
    <span class="soi-rel-actions">
      <a
        v-if="latest.doi"
        :href="`https://doi.org/${latest.doi}`"
        target="_blank"
        rel="noopener"
        class="soi-rel-btn"
        :title="`DOI ${latest.doi}`"
        >DOI ↗</a
      >
      <button
        type="button"
        class="soi-rel-btn solid"
        :title="citation"
        @click="copy"
      >
        {{ copied ? t('copied') : t('cite') }}
      </button>
    </span>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useReleases } from '@/utils/soiReleases.js'
import { isIt, useT } from '@/utils/soiLang.js'

const emit = defineEmits(['navigate'])
const t = useT({
  en: { latest: 'Latest version', all: 'All data releases and what changed', cite: 'Cite', copied: 'Copied ✓' },
  it: { latest: 'Ultima versione', all: 'Tutte le versioni dei dati e cosa è cambiato', cite: 'Cita', copied: 'Copiata ✓' }
})

const { releases } = useReleases()
const latest = computed(() => releases.value[0] || null)

const fmtDate = (d) => {
  const x = new Date(d)
  return Number.isNaN(x.getTime())
    ? d
    : x.toLocaleDateString(isIt.value ? 'it-IT' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

// same citation as the Releases page
const citation = computed(() => {
  const r = latest.value
  if (!r) return ''
  const y = (r.date || '').slice(0, 4)
  return `Sommaggio D, Dal Pos D (${y}). Syrphidae of Italy (SoI), version ${r.version}. Zenodo.${r.doi ? ` https://doi.org/${r.doi}` : ''}`
})

const copied = ref(false)
function copy() {
  navigator.clipboard?.writeText(citation.value).then(() => {
    copied.value = true
    setTimeout(() => (copied.value = false), 1800)
  })
}
</script>

<style scoped>
.soi-rel-line {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.6rem 0.75rem 0.65rem 1rem;
  border-top: 2px solid var(--soi-yellow, #f0b81f);
  background: color-mix(in srgb, var(--soi-yellow, #f0b81f) 10%, transparent);
  cursor: default;
  white-space: nowrap;
  color: var(--soi-ink, #22281c);
}
.soi-rel-main {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
  color: inherit;
}
.soi-rel-main:hover .soi-rel-what {
  text-decoration: underline;
}
.soi-rel-kicker {
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.65;
}
.soi-rel-what {
  font-size: 0.85rem;
}
.soi-rel-actions {
  margin-left: auto;
  display: inline-flex;
  gap: 0.35rem;
}
.soi-rel-btn {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  box-shadow: inset 0 0 0 1px currentColor;
  color: inherit;
  cursor: pointer;
}
.soi-rel-btn.solid {
  background: var(--soi-ink, #22281c);
  color: var(--soi-card, #fff);
  box-shadow: none;
}
.soi-rel-btn:hover {
  opacity: 0.85;
}
</style>
