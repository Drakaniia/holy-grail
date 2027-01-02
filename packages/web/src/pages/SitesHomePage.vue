<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import AgentResources from '@/components/sites/home/AgentResources.vue'
import SitesHomeDiscovery from '@/components/sites/home/SitesHomeDiscovery.vue'
import SitesHomeFeaturedTools from '@/components/sites/home/SitesHomeFeaturedTools.vue'
import SitesHomeHero from '@/components/sites/home/SitesHomeHero.vue'
import SitesHomeTrendingTools from '@/components/sites/home/SitesHomeTrendingTools.vue'
import SitesHomeTrendingUiLibraries from '@/components/sites/home/SitesHomeTrendingUiLibraries.vue'
import { useSitesHomeCatalog } from '@/composables/useSitesHomeCatalog'
import { useSitesStore } from '@/stores/sites'

import type { SitePreviewEntry } from '@/types/sitesHome'

const store = useSitesStore()
const previews = shallowRef<Record<string, SitePreviewEntry>>({})
const previewsLoaded = shallowRef(false)

const sites = computed(() => store.allSites)

const { featuredTools, trendingTools, trendingUiLibraries, categories, libraries } =
  useSitesHomeCatalog({
    sites,
    previews,
  })

const isLoading = computed(
  () => (store.loading || !previewsLoaded.value) && featuredTools.value.length === 0,
)

const catalogError = computed(() => store.loadError)

onMounted(() => {
  void store.loadSites()
  void import('@/content/site-previews.json').then((module) => {
    previews.value = module.default as Record<string, SitePreviewEntry>
    previewsLoaded.value = true
  })
})
</script>

<template>
  <div class="sites-home">
    <SitesHomeHero />
    <div class="sites-home__frame">
      <div v-if="catalogError" class="sites-home__error" role="alert">
        {{ catalogError }}
      </div>

      <div class="sites-home__stack">
        <SitesHomeFeaturedTools :tools="featuredTools" :is-loading="isLoading" />

        <AgentResources />

        <SitesHomeTrendingTools :tools="trendingTools" :is-loading="isLoading" />

        <SitesHomeTrendingUiLibraries :tools="trendingUiLibraries" :is-loading="isLoading" />

        <SitesHomeDiscovery
          :categories="categories"
          :libraries="libraries"
          :is-loading="isLoading"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
/*
  Theme tokens inherit into all child components.
  Dark defaults; light values apply when html.light is toggled.
*/
.sites-home {
  --sh-bg: var(--canvas);
  --sh-surface-deep: #181818;
  --sh-border: rgba(255, 255, 255, 0.08);
  --sh-border-strong: rgba(255, 255, 255, 0.14);
  --sh-text: #e8e8e8;
  --sh-text-strong: #f0f0f0;
  --sh-text-soft: rgba(255, 255, 255, 0.7);
  --sh-text-muted: rgba(255, 255, 255, 0.5);
  --sh-accent: #ff8c1a;
  --sh-verified: var(--highlight);
  --sh-item-hover: #2a2a2a;
  --sh-error-border: rgba(248, 113, 113, 0.35);
  --sh-error-bg: rgba(248, 113, 113, 0.1);
  --sh-error-text: #fecaca;
  --sh-chip-mix-base: #e8e8e8;

  min-height: 100%;
  background: var(--sh-bg);
  color: var(--sh-text);
  transition:
    background-color 200ms ease,
    color 200ms ease;
}

:global(html.light .sites-home) {
  --sh-bg: var(--mocha-bg);
  --sh-surface-deep: var(--mocha-surface-muted);
  --sh-border: var(--mocha-border);
  --sh-border-strong: var(--mocha-border-strong);
  --sh-text: var(--mocha-text);
  --sh-text-strong: var(--mocha-text);
  --sh-text-soft: var(--mocha-text-soft);
  --sh-text-muted: var(--mocha-muted);
  --sh-accent: #ff7a00;
  --sh-verified: #16a34a;
  --sh-item-hover: rgba(255, 140, 26, 0.1);
  --sh-error-border: rgba(197, 0, 0, 0.2);
  --sh-error-bg: rgba(247, 212, 214, 0.55);
  --sh-error-text: #c50000;
  --sh-chip-mix-base: var(--mocha-text);

  background: var(--mocha-bg);
  color: var(--mocha-text);
}

.sites-home__frame {
  width: min(100%, 1600px);
  margin-inline: auto;
  padding: 1.8rem clamp(16px, 1.7vw, 32px) 3.5rem;
}

.sites-home__stack {
  display: grid;
  gap: 2.6rem;
  grid-template-columns: minmax(0, 1fr);
}

.sites-home__error {
  margin-bottom: 1rem;
  border: 1px solid var(--sh-error-border);
  border-radius: 14px;
  background: var(--sh-error-bg);
  padding: 0.85rem 1rem;
  color: var(--sh-error-text);
  font-size: 0.9rem;
}

@media (max-width: 720px) {
  .sites-home__frame {
    padding: 1rem 1rem 2.5rem;
  }

  .sites-home__stack {
    gap: 2.25rem;
  }
}
</style>
