<template>
  <div class="soi-season">
    <div
      ref="plot"
      class="soi-season-plot"
      :class="{ selectable }"
      :style="{ height: height + 'px' }"
      :role="selectable ? 'group' : 'img'"
      :aria-label="ariaLabel"
      @mouseleave="hover = null"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="drag = null"
    >
      <div
        v-for="(v, i) in values"
        :key="i"
        class="soi-season-col"
        :role="selectable ? 'button' : undefined"
        :aria-pressed="selectable ? isSelected(i) : undefined"
        :aria-label="selectable ? `${monthsLong[i]}: ${fmtCount(v)}` : undefined"
        @mouseenter="hover = i"
        @focus="hover = i"
        @blur="hover = null"
        @keydown.enter.prevent="toggle(i)"
        @keydown.space.prevent="toggle(i)"
        tabindex="0"
      >
        <div
          class="soi-season-bar"
          :class="{ hot: hover === i, empty: !v, sel: isSelected(i), dim: hasSelection && !isSelected(i) }"
          :style="{ height: barHeight(v) }"
        />
        <div
          v-if="hover === i"
          class="soi-season-tip"
        >
          <strong>{{ monthsLong[i] }}</strong>
          {{ fmtCount(v) }}
        </div>
      </div>
    </div>
    <div class="soi-season-axis">
      <span
        v-for="(m, i) in monthsShort"
        :key="i"
        >{{ m }}</span
      >
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { lang } from '@/utils/soiLang.js'

const props = defineProps({
  values: { type: Array, required: true }, // 12 numbers (null = loading)
  height: { type: Number, default: 140 },
  unit: { type: String, default: 'records' },
  // Click a month, or drag across several, to select them (v-model:selected = month indexes 0-11)
  selectable: { type: Boolean, default: false },
  selected: { type: Array, default: () => [] }
})
const emit = defineEmits(['update:selected'])

const LONG = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  it: ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre']
}
const monthsLong = computed(() => LONG[lang.value] || LONG.en)
const monthsShort = computed(() => monthsLong.value.map((m) => m[0]))

const hover = ref(null)

// ---- selection: click one month, or drag across a range
const plot = ref(null)
const drag = ref(null) // { from, to }
const range = (a, b) => Array.from({ length: Math.abs(b - a) + 1 }, (_, k) => Math.min(a, b) + k)
const current = computed(() => (drag.value ? range(drag.value.from, drag.value.to) : props.selected || []))
const hasSelection = computed(() => current.value.length > 0)
const isSelected = (i) => current.value.includes(i)

function colAt(e) {
  const r = plot.value.getBoundingClientRect()
  return Math.min(11, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * 12)))
}
function onDown(e) {
  if (!props.selectable || e.button > 0) return
  const i = colAt(e)
  drag.value = { from: i, to: i }
  plot.value.setPointerCapture?.(e.pointerId)
}
function onMove(e) {
  if (!drag.value) return
  drag.value = { ...drag.value, to: colAt(e) }
  hover.value = drag.value.to
}
function onUp() {
  if (!drag.value) return
  const months = range(drag.value.from, drag.value.to)
  drag.value = null
  const same = months.length === props.selected.length && months.every((m) => props.selected.includes(m))
  emit('update:selected', same ? [] : months)
}
function toggle(i) {
  if (!props.selectable) return
  emit('update:selected', props.selected.length === 1 && props.selected[0] === i ? [] : [i])
}
const max = computed(() => Math.max(1, ...props.values.map((v) => v || 0)))

function barHeight(v) {
  if (!v) return '2px'
  return Math.max(4, (v / max.value) * 100) + '%'
}

function fmtCount(v) {
  if (v === null || v === undefined) return '…'
  const n = v.toLocaleString('en-US')
  if (props.unit === 'records') return lang.value === 'it' ? `${n} record` : `${n} ${v === 1 ? 'record' : 'records'}`
  return `${n} ${props.unit}`
}

const ariaLabel = computed(() =>
  props.values.map((v, i) => `${monthsLong.value[i]} ${v ?? 0}`).join(', ')
)
</script>

<style scoped>
.soi-season-plot {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 2px;
  align-items: end;
  border-bottom: 1px solid var(--soi-rule);
}
.soi-season-col {
  position: relative;
  height: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  outline: none;
  cursor: default;
}
.soi-season-bar {
  width: 72%;
  max-width: 26px;
  background: var(--soi-yellow);
  border-radius: 4px 4px 0 0;
  transition: height 0.6s ease, background 0.15s;
}
.soi-season-bar.empty {
  background: var(--soi-rule);
}
.soi-season-bar.hot {
  background: var(--soi-yellow-deep);
}
.soi-season-plot.selectable {
  cursor: pointer;
  touch-action: none;
  user-select: none;
}
.soi-season-plot.selectable .soi-season-col {
  cursor: pointer;
}
.soi-season-bar.sel {
  background: var(--soi-yellow-deep);
}
.soi-season-bar.dim {
  opacity: 0.35;
}
.soi-season-col:focus-visible .soi-season-bar {
  outline: 2px solid var(--soi-yellow-deep);
  outline-offset: 2px;
}
.soi-season-tip {
  position: absolute;
  bottom: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
  background: var(--soi-ink);
  color: var(--soi-paper);
  font-size: 0.75rem;
  padding: 0.3rem 0.55rem;
  border-radius: 4px;
  z-index: 5;
  display: flex;
  gap: 0.35rem;
}
.soi-season-axis {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 2px;
  margin-top: 0.35rem;
  text-align: center;
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--soi-ink-soft);
}
</style>
