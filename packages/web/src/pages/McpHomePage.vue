<script setup lang="ts">
import CatalogHeading from '@/components/CatalogHeading.vue'
import { computed, onMounted } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ArrowRight, Cable } from 'lucide-vue-next'
import { useMcpStore } from '@/stores/mcp'
import McpCard from '@/components/mcp/McpCard.vue'

const route = useRoute()
const store = useMcpStore()

onMounted(() => {
  void store.loadServers()
})

const parentCategory = computed(() => route.params.category as string)

const pageTitle = computed(() => {
  const labels: Record<string, string> = {
    development: 'Development',
    database: 'Database',
    ai: 'AI',
    cloud: 'Cloud',
  }
  return labels[parentCategory.value] || parentCategory.value
})

const servers = computed(() => {
  return store.getServersByParentCategory(parentCategory.value)
})
</script>

<template>
  <div class="catalog-page">
    <CatalogHeading
      :title="pageTitle"
      description="Connect your AI agent to tools and data sources with Model Context Protocol servers."
      label="MCP Servers"
    >
      <RouterLink
        to="/mcp-server"
        class="mt-4 inline-flex items-center gap-2 text-sm font-medium hover:text-accent-400"
        ><Cable :size="15" class="text-accent-500" /> Connect your agent to Holy Grail
        <ArrowRight :size="14"
      /></RouterLink>
    </CatalogHeading>
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <div
        v-if="store.loading && servers.length === 0"
        class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
      >
        <div
          v-for="i in 6"
          :key="i"
          class="h-32 animate-pulse rounded-xl border border-gray-800 bg-[#1f1f1f]"
        />
      </div>

      <div
        v-else-if="store.loadError"
        class="rounded-xl border border-red-900/70 bg-red-950/30 px-4 py-4 text-sm text-red-100"
      >
        {{ store.loadError }}
      </div>

      <div
        v-else-if="servers.length > 0"
        class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
      >
        <McpCard v-for="server in servers" :key="server.slug" :server="server" />
      </div>

      <div v-else class="py-16 text-center">
        <p class="text-lg text-gray-500">No MCP servers found in this category.</p>
      </div>
    </div>
  </div>
</template>
