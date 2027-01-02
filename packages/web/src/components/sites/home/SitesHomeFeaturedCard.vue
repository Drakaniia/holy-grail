<script setup lang="ts">
import { shallowRef } from 'vue'
import { BadgeCheck } from 'lucide-vue-next'
import type { SitesHomeTool } from '@/types/sitesHome'

defineProps<{
  tool: SitesHomeTool
}>()

const imageFailed = shallowRef(false)
</script>

<template>
  <RouterLink :to="tool.to" class="featured-card" :aria-label="`Open ${tool.name}`">
    <span class="featured-card__media">
      <img
        v-if="!imageFailed"
        :src="tool.coverImage"
        :srcset="`${tool.coverImageSmall} 720w, ${tool.coverImage} 1440w`"
        sizes="(max-width: 900px) 80vw, 22vw"
        :alt="`${tool.name} preview`"
        loading="lazy"
        decoding="async"
        class="featured-card__image"
        @error="imageFailed = true"
      />
      <span v-else class="featured-card__fallback" aria-hidden="true">{{
        tool.name.charAt(0)
      }}</span>
    </span>

    <span class="featured-card__meta">
      <span class="featured-card__name-row">
        <strong class="featured-card__name">{{ tool.name }}</strong>
        <BadgeCheck v-if="tool.verified" class="featured-card__badge" aria-label="Verified" />
      </span>
      <span class="featured-card__category">{{ tool.category }}</span>
    </span>
  </RouterLink>
</template>

<style scoped>
.featured-card {
  display: block;
  min-width: 0;
  color: inherit;
}
.featured-card__media {
  display: grid;
  overflow: hidden;
  aspect-ratio: 16/10;
  border-radius: 6px;
  background: var(--surface);
  border: 1px solid var(--line);
}
.featured-card__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
  transition: transform 0.3s ease;
}
.featured-card__fallback {
  place-self: center;
  font-size: 2rem;
}
.featured-card__meta,
.featured-card__name-row {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.featured-card__meta {
  margin-top: 9px;
  font-size: 13px;
  letter-spacing: -0.015em;
}
.featured-card__name-row {
  flex-shrink: 0;
  max-width: 70%;
}
.featured-card__name,
.featured-card__category {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.featured-card__name {
  font-weight: 600;
  color: var(--ink);
}
.featured-card__category {
  font-size: 12px;
  color: var(--secondary);
}
.featured-card__category::before {
  content: '·';
  margin-right: 6px;
}
.featured-card__badge {
  width: 14px;
  height: 14px;
  flex: none;
  color: var(--canvas);
  fill: var(--highlight);
}
.featured-card:hover .featured-card__name {
  color: var(--highlight);
}
@media (prefers-reduced-motion: no-preference) {
  .featured-card:hover .featured-card__image {
    transform: scale(1.035);
  }
}
</style>
