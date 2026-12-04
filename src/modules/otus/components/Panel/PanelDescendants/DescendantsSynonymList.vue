<template>
  <!-- Synonyms, oldest first; each opens its own page (with the name's own history) -->
  <ul class="soi-syn">
    <li
      v-for="s in sorted"
      :key="s.html"
    >
      <span
        class="soi-syn-eq"
        aria-hidden="true"
      >=</span>
      <router-link
        v-if="s.otuId"
        class="soi-syn-link"
        :to="{ name: 'otus-id', params: { id: s.otuId } }"
        v-html="s.html"
      />
      <span
        v-else
        v-html="s.html"
      />
    </li>
  </ul>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  list: { type: Array, required: true },
  // OTU of each synonym, in the same order as list (from TaxonWorks)
  ids: { type: Array, default: () => [] }
})

const plain = (html) => String(html).replace(/<[^>]+>/g, '')
const yearOf = (html) => Number((plain(html).match(/\b(1[5-9]\d\d|20\d\d)\b/) || [])[1]) || 9999

const sorted = computed(() =>
  props.list
    .map((html, i) => ({ html, otuId: props.ids[i] || null }))
    .sort((a, b) => yearOf(a.html) - yearOf(b.html) || plain(a.html).localeCompare(plain(b.html)))
)
</script>

<style scoped>
.soi-syn {
  list-style: none;
  margin: 0.15rem 0 0;
  padding: 0;
}
.soi-syn li {
  display: flex;
  gap: 0.35rem;
  padding: 0.1rem 0;
  line-height: 1.4;
}
.soi-syn-eq {
  flex: none;
  color: var(--soi-yellow-deep, #b7791f);
  font-weight: 700;
}
.soi-syn-link {
  color: inherit;
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, var(--soi-yellow) 70%, transparent);
  text-underline-offset: 2px;
}
.soi-syn-link:hover {
  color: var(--soi-yellow-deep, #b7791f);
}
</style>
