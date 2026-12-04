<template>
  <div
    ref="menu"
    class="relative cursor-pointer select-none group"
  >
    <button
      class="flex items-center gap-2 text-primary-content"
      aria-haspopup="true"
      :aria-expanded="isOpen"
      @click="toggleMenu"
      @keydown.escape="closeMenu"
      @keydown.arrow-down.prevent="openAndFocusFirst"
    >
      {{ label }}
      <IconArrowDown
        :class="[
          'size-3 stroke-[3] transition-transform',
          isOpen && 'rotate-180'
        ]"
      />
    </button>

    <div
      v-if="isOpen"
      ref="submenu"
      role="menu"
      class="absolute top-full left-0 bg-base-background break-keep text-nowrap mt-2 z-50 shadow min-w-full leading-5 soi-submenu"
      @keydown="handleSubmenuKeydown"
    >
      <div
        v-for="item in menu"
        class="border-b hover:bg-base-foreground border-base-muted last:border-b-0"
        @click="() => (isOpen = false)"
      >
        <RouterLink
          :to="item.link"
          role="menuitem"
          class="block px-4 py-2 text-base-content focus-visible:bg-base-foreground focus-visible:outline-none"
        >
          <span class="block font-medium">{{ menuLabel(item.label) }}</span>
          <span
            v-if="item.description"
            class="soi-menu-desc"
            >{{ menuLabel(item.description) }}</span
          >
        </RouterLink>
      </div>
      <ReleaseLine
        v-if="releaseLine"
        @navigate="isOpen = false"
      />
    </div>
  </div>
</template>

<script setup>
import { menuLabel } from '@/utils/soiLang.js'
import ReleaseLine from './ReleaseLine.vue'
import { ref, nextTick, useTemplateRef, onMounted, onBeforeUnmount } from 'vue'

defineProps({
  menu: {
    type: Object,
    required: true
  },

  label: {
    type: String,
    required: true
  },

  // show the latest data release at the bottom (What's new)
  releaseLine: {
    type: Boolean,
    default: false
  }
})

const isOpen = ref(false)
const element = useTemplateRef('menu')
const submenu = ref(null)

function toggleMenu() {
  isOpen.value = !isOpen.value
}

function closeMenu() {
  isOpen.value = false
}

async function openAndFocusFirst() {
  isOpen.value = true
  await nextTick()
  submenu.value?.querySelector('[role="menuitem"]')?.focus()
}

function handleSubmenuKeydown(e) {
  const items = submenu.value?.querySelectorAll('[role="menuitem"]')
  if (!items?.length) return

  const currentIndex = Array.from(items).indexOf(document.activeElement)

  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault()
      items[(currentIndex + 1) % items.length]?.focus()
      break
    case 'ArrowUp':
      e.preventDefault()
      items[(currentIndex - 1 + items.length) % items.length]?.focus()
      break
    case 'Escape':
      e.preventDefault()
      closeMenu()
      break
  }
}

function handleClickOutside(e) {
  const menu = element.value

  if (menu && !menu.contains(e.target)) {
    isOpen.value = false
  }
}

onMounted(() => document.addEventListener('click', handleClickOutside))
onBeforeUnmount(() => document.removeEventListener('click', handleClickOutside))
</script>

<style scoped>
.soi-submenu {
  min-width: 13.5rem;
}
.soi-menu-desc {
  display: block;
  margin-top: 0.05rem;
  font-size: 0.66rem;
  line-height: 1.25;
  opacity: 0.55;
  white-space: normal;
  max-width: 16rem;
}
</style>
