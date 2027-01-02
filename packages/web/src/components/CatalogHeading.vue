<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { getSectionChips, getSidebarSectionForPath, siteGroupNav } from './sidebar/sidebarNav'

defineProps<{ title: string; description: string; label: string }>()
const route = useRoute()
const links = computed(() => {
  const key = getSidebarSectionForPath(route.path)
  if (key === 'sites') {
    const group = siteGroupNav.find((item) => item.group === route.params.category)
    return group ? [{ name: 'All', route: group.route }, ...group.items] : []
  }
  return key ? getSectionChips(key) : []
})
</script>

<template>
  <header class="heading">
    <span>{{ label }}</span>
    <h1>{{ title }}</h1>
    <p>{{ description }}</p>
    <slot />
    <nav
      v-if="links.length"
      aria-label="Categories"
      :class="{
        'hidden md:flex': route.name !== 'sites-category',
        flex: route.name === 'sites-category',
      }"
    >
      <RouterLink v-for="item in links" :key="item.route" :to="item.route">{{
        item.name
      }}</RouterLink>
    </nav>
  </header>
</template>

<style scoped>
.heading {
  position: relative;
  isolation: isolate;
  text-align: center;
  padding: 36px 16px 0;
  border-bottom: 1px solid var(--line);
  background: var(--canvas);
}
.heading::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: radial-gradient(var(--highlight) 0.9px, transparent 1px) 0 0/7px 7px;
  opacity: 0.27;
  mask-image: linear-gradient(to right, black, transparent 35%, transparent 65%, black);
}
.heading span {
  font-size: 12px;
  font-weight: 500;
  color: var(--highlight);
}
h1 {
  font-size: clamp(32px, 3vw, 46px);
  font-weight: 600;
  letter-spacing: -0.05em;
  line-height: 1.2;
  margin: 6px 0;
}
p {
  margin: auto;
  max-width: 650px;
  text-wrap: balance;
  color: var(--secondary);
  font-size: 15px;
}
nav {
  overflow-x: auto;
  gap: 24px;
  padding: 0 4px;
  margin: 20px auto 0;
  width: fit-content;
  max-width: 100%;
  scrollbar-width: thin;
}
nav a {
  flex: none;
  color: var(--secondary);
  font-size: 13px;
  font-weight: 500;
  padding: 12px 0;
  border-bottom: 2px solid transparent;
}
nav a:hover,
nav a.router-link-exact-active {
  color: var(--ink);
  border-color: var(--highlight);
}
.heading:not(:has(nav)) {
  padding-bottom: 36px;
}
@media (max-width: 767px) {
  .heading {
    padding: 24px 14px;
  }
  .heading:has(.flex) {
    padding-bottom: 0;
  }
}
</style>
