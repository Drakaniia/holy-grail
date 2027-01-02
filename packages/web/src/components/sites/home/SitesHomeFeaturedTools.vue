<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { ChevronLeft, ChevronRight, ArrowRight, Zap } from 'lucide-vue-next'
import SitesHomeFeaturedCard from '@/components/sites/home/SitesHomeFeaturedCard.vue'
import SitesHomeSectionHeader from '@/components/sites/home/SitesHomeSectionHeader.vue'
import type { SitesHomeTool } from '@/types/sitesHome'

const props = defineProps<{
  tools: SitesHomeTool[]
  isLoading: boolean
  pageSize?: number
}>()

const pageSize = computed(() => props.pageSize ?? 4)
const page = shallowRef(0)
const expanded = shallowRef(false)

const totalPages = computed(() => Math.max(1, Math.ceil(props.tools.length / pageSize.value)))

const visibleTools = computed(() => {
  if (expanded.value) return props.tools
  const start = page.value * pageSize.value
  return props.tools.slice(start, start + pageSize.value)
})

watch(
  () => props.tools.length,
  () => {
    if (page.value > totalPages.value - 1) {
      page.value = Math.max(0, totalPages.value - 1)
    }
  },
)

function prevPage() {
  page.value = (page.value - 1 + totalPages.value) % totalPages.value
}

function nextPage() {
  page.value = (page.value + 1) % totalPages.value
}
</script>

<template>
  <section class="featured-tools" aria-labelledby="featured-tools-title">
    <SitesHomeSectionHeader title="Featured Tools" title-id="featured-tools-title">
      <template #icon>
        <Zap aria-hidden="true" />
      </template>
      <template #actions>
        <template v-if="!expanded">
          <button
            type="button"
            class="featured-tools__control"
            aria-label="Previous featured tools"
            :disabled="tools.length <= pageSize"
            @click="prevPage"
          >
            <ChevronLeft class="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            class="featured-tools__control"
            aria-label="Next featured tools"
            :disabled="tools.length <= pageSize"
            @click="nextPage"
          >
            <ChevronRight class="h-4 w-4" aria-hidden="true" />
          </button>
        </template>
        <button
          v-if="tools.length > pageSize"
          type="button"
          class="more"
          :aria-expanded="expanded"
          @click="expanded = !expanded"
        >
          {{ expanded ? 'Show less' : 'View all' }} <ArrowRight :size="14" />
        </button>
      </template>
    </SitesHomeSectionHeader>

    <div v-if="isLoading && tools.length === 0" class="featured-tools__grid" aria-hidden="true">
      <div v-for="n in 4" :key="n" class="featured-tools__skeleton hg-skeleton"></div>
    </div>

    <div
      v-else-if="visibleTools.length > 0"
      :key="page"
      class="featured-tools__grid"
      :class="{ expanded }"
      aria-live="polite"
    >
      <SitesHomeFeaturedCard
        v-for="tool in visibleTools"
        :key="`${tool.id}-${page}`"
        :tool="tool"
      />
    </div>

    <p v-else class="featured-tools__empty">No featured tools with previews yet.</p>
  </section>
</template>

<style scoped>
.featured-tools {
  width: 100%;
}

.featured-tools__control,
.more {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 28px;
  color: var(--secondary);
  font-size: 13px;
}
.featured-tools__control {
  width: 25px;
}
.more {
  margin-left: 8px;
  color: var(--ink);
}
.featured-tools__control:hover,
.more:hover {
  color: var(--highlight);
}
.featured-tools__control:disabled {
  opacity: 0.35;
}
.featured-tools__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
}

.featured-tools__skeleton {
  aspect-ratio: 16 / 10;
  border-radius: 10px;
}

.featured-tools__empty {
  margin: 0;
  border-top: 1px solid var(--sh-border, rgba(255, 255, 255, 0.08));
  padding: 1.5rem 0;
  color: var(--sh-text-muted, rgba(255, 255, 255, 0.55));
  font-size: 0.9rem;
}

@media (max-width: 980px) {
  .featured-tools__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .featured-tools__grid.expanded {
    grid-template-columns: 1fr;
  }
  .featured-tools__grid:not(.expanded) {
    display: flex;
    gap: 0.85rem;
    overflow-x: auto;
    padding-bottom: 0.35rem;
    scroll-snap-type: x mandatory;
  }

  .featured-tools__grid:not(.expanded) > :deep(*) {
    flex: 0 0 min(78vw, 18rem);
    scroll-snap-align: start;
  }

  .featured-tools__skeleton {
    flex: 0 0 min(78vw, 18rem);
  }
}
</style>
