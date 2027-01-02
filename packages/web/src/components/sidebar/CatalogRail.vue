<script setup lang="ts">
import { useRoute } from 'vue-router'
import { BookOpen, Compass, Moon, PanelLeftOpen, Plus, Search, Sun } from 'lucide-vue-next'
import { siteGroupNav, isActive } from './sidebarNav'
import { useTheme } from '@/composables/useTheme'

const emit = defineEmits<{ expand: []; search: [] }>()
const route = useRoute()
const { isLightMode, setTheme } = useTheme()
const destinations = [{ name: 'Explore', route: '/', icon: Compass }, ...siteGroupNav]
</script>

<template>
  <nav aria-label="Catalog" class="rail hidden md:flex">
    <RouterLink to="/" aria-label="Holy Grail home" class="logo">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path
          d="M2 5h20v3h-2v4h-2v2h-3v2h-2v3h4v2h2v1H5v-1h2v-2h4v-3H9v-2H6v-2H4V8H2zM6 8v3h2V8z"
          fill-rule="evenodd"
        />
        <path d="M11 0h2v3h-2zM4 1h2v2H4zm14 0h2v2h-2z" />
      </svg>
    </RouterLink>
    <button class="item" aria-label="Search (Ctrl+K)" @click="emit('search')"><Search /></button>
    <RouterLink
      v-for="link in destinations"
      :key="link.route"
      class="item"
      :to="link.route"
      :aria-label="link.name"
      :class="{ selected: isActive(link.route, route.path, link.route === '/') }"
    >
      <component :is="link.icon" />
    </RouterLink>
    <button class="item" aria-label="Expand navigation (Ctrl+B)" @click="emit('expand')">
      <PanelLeftOpen />
    </button>
    <div class="spacer"></div>
    <RouterLink class="item" to="/publish" aria-label="Publish a resource"><Plus /></RouterLink>
    <RouterLink class="item" to="/docs" aria-label="Documentation"><BookOpen /></RouterLink>
    <button
      class="item"
      :aria-label="isLightMode ? 'Use dark theme' : 'Use light theme'"
      @click="setTheme(isLightMode ? 'dark' : 'light')"
    >
      <component :is="isLightMode ? Moon : Sun" />
    </button>
  </nav>
</template>

<style scoped>
.rail {
  position: relative;
  z-index: 55;
  width: 60px;
  flex: none;
  flex-direction: column;
  align-items: center;
  border-right: 1px solid var(--line);
  padding-bottom: 12px;
  background: var(--canvas);
}
.logo,
.item {
  display: grid;
  place-items: center;
  width: 100%;
  flex: none;
}
.logo {
  height: 54px;
  margin-bottom: 10px;
  color: var(--highlight);
}
.item {
  position: relative;
  height: 40px;
  color: var(--secondary);
  transition:
    color 0.16s,
    background-color 0.16s;
}
.item svg {
  width: 18px;
  height: 18px;
  stroke-width: 1.8;
}
.item:hover,
.selected {
  color: var(--ink);
  background: var(--surface);
}
.selected {
  color: var(--highlight);
  box-shadow: inset 3px 0 var(--highlight);
}
.item::after {
  content: attr(aria-label);
  position: absolute;
  left: calc(100% + 6px);
  background: var(--surface);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 5px;
  white-space: nowrap;
  font-size: 12px;
  padding: 5px 9px;
  pointer-events: none;
  visibility: hidden;
}
.item:is(:hover, :focus-visible)::after {
  visibility: visible;
  transition: visibility 0s 0.25s;
}
.spacer {
  flex: 1;
  min-height: 12px;
}
@media (max-height: 550px) {
  .rail {
    overflow-y: auto;
  }
  .item {
    height: 34px;
  }
  .item::after {
    display: none;
  }
}
</style>
