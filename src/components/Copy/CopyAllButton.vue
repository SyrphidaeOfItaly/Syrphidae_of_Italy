<template>
  <!-- Copies a whole list (references, nomenclatural entries) as plain text, one per line -->
  <button
    type="button"
    :class="['soi-copyall', { done: copied }]"
    :title="copied ? t('copiedTip') : tip || t('tip')"
    :aria-label="copied ? t('copiedTip') : tip || t('tip')"
    :disabled="!items.length"
    @click.stop="copy"
  >
    <svg
      v-if="!copied"
      viewBox="0 0 16 16"
      aria-hidden="true"
    ><rect
      x="5"
      y="5"
      width="8.5"
      height="8.5"
      rx="1.5"
      fill="none"
      stroke="currentColor"
      stroke-width="1.4"
    /><path
      d="M3 10.5V3.5A1 1 0 0 1 4 2.5h6.5"
      fill="none"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linecap="round"
    /></svg>
    <svg
      v-else
      viewBox="0 0 16 16"
      aria-hidden="true"
    ><path
      d="M3 8.5 6.5 12 13 4.5"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    /></svg>
    <span>{{ copied ? t('copied', { n: items.length }) : label || t('copy') }}</span>
  </button>
</template>

<script setup>
import { ref } from 'vue'
import { useT } from '@/utils/soiLang.js'

const props = defineProps({
  // HTML or text, one entry each
  items: { type: Array, default: () => [] },
  label: { type: String, default: '' },
  tip: { type: String, default: '' }
})

const t = useT({
  en: { copy: 'Copy all', copied: '{n} copied', tip: 'Copy the whole list as text, one entry per line', copiedTip: 'Copied to the clipboard' },
  it: { copy: 'Copia tutto', copied: '{n} copiati', tip: 'Copia tutto l’elenco come testo, una voce per riga', copiedTip: 'Copiato negli appunti' }
})

const copied = ref(false)
let timer = null

const plain = (html) => {
  const el = document.createElement('div')
  el.innerHTML = String(html || '')
  return (el.textContent || '')
    .replace(/\s*\[in [^\]]+\]/i, '')
    .replace(/\s*Available at\s+/i, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

async function copy() {
  const text = props.items.map(plain).filter(Boolean).join('\n')
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
  }
  copied.value = true
  clearTimeout(timer)
  timer = setTimeout(() => (copied.value = false), 2000)
}
</script>

<style scoped>
.soi-copyall {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.2rem 0.7rem 0.2rem 0.55rem;
  border: 1px solid var(--soi-rule);
  border-radius: 999px;
  background: var(--soi-card);
  color: var(--soi-ink);
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.4;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}
.soi-copyall:disabled {
  opacity: 0.5;
  cursor: default;
}
.soi-copyall svg {
  width: 0.85rem;
  height: 0.85rem;
}
.soi-copyall:hover:not(:disabled),
.soi-copyall:focus-visible {
  border-color: var(--soi-yellow);
  background: color-mix(in srgb, var(--soi-yellow) 18%, var(--soi-card));
}
.soi-copyall.done {
  border-color: color-mix(in srgb, var(--soi-olive) 60%, transparent);
  background: color-mix(in srgb, var(--soi-olive) 14%, var(--soi-card));
  color: var(--soi-olive);
}
</style>
