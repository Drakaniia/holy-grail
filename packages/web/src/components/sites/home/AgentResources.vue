<script setup lang="ts">
import { skillPath } from '@/lib/skillPath'
import { computed } from 'vue'
import { ArrowRight, Blocks, Cable, FileCode2, Plug, Terminal } from 'lucide-vue-next'
import { useSkillsStore } from '@/stores/skills'
import { useMcpStore } from '@/stores/mcp'
import SitesHomeSectionHeader from './SitesHomeSectionHeader.vue'

const skills = useSkillsStore()
const mcp = useMcpStore()
void skills.loadSkills()
void mcp.loadServers()

const collections = computed(() => [
  {
    id: 'agent-skills',
    title: 'Agent Skills',
    icon: Blocks,
    to: '/skills/skills',
    error: skills.loadError,
    items: [...skills.allSkills]
      .sort((a, b) => Number(b.featured) - Number(a.featured) || (b.stars ?? 0) - (a.stars ?? 0))
      .slice(0, 4)
      .map((skill) => ({
        to: skillPath(skill.slug),
        icon: FileCode2,
        name: skill.title,
        description: skill.description,
      })),
  },
  {
    id: 'mcp-servers',
    title: 'MCP Servers',
    icon: Cable,
    to: '/mcp/development',
    error: mcp.loadError,
    items: [
      ...mcp.allServers.slice(0, 3).map((server) => ({
        to: '/mcp/' + server.slug,
        icon: Plug,
        name: server.name,
        description: server.description,
      })),
      {
        to: '/mcp-server',
        icon: Terminal,
        name: 'Set up your agent',
        description: 'Connect Claude Code, Cursor, VS Code or Windsurf to Holy Grail.',
      },
    ],
  },
])
</script>

<template>
  <section v-for="group in collections" :key="group.id" :aria-labelledby="group.id">
    <SitesHomeSectionHeader :title="group.title" :title-id="group.id">
      <template #icon><component :is="group.icon" aria-hidden="true" /></template>
      <template #actions
        ><RouterLink class="more" :to="group.to" :aria-label="'View all ' + group.title"
          >View all <ArrowRight :size="14" /></RouterLink
      ></template>
    </SitesHomeSectionHeader>
    <p v-if="group.error" role="alert">{{ group.error }}</p>
    <div class="resources">
      <RouterLink v-for="item in group.items" :key="item.to" :to="item.to" class="resource">
        <component :is="item.icon" :size="18" aria-hidden="true" />
        <strong>{{ item.name }}</strong>
        <span>{{ item.description }}</span>
      </RouterLink>
    </div>
  </section>
</template>

<style scoped>
.more {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  font-size: 13px;
}
.resources {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
}
.resource {
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr);
  align-items: center;
  column-gap: 9px;
  row-gap: 9px;
  padding: 16px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 6px;
}
.resource strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 550;
  letter-spacing: -0.025em;
}
.resource span {
  grid-column: 1/-1;
  font-size: 13px;
  line-height: 1.5;
  color: var(--secondary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.resource svg,
.more:hover,
.resource:hover strong {
  color: var(--highlight);
}
.resource:hover {
  border-color: var(--secondary);
}
@media (max-width: 980px) {
  .resources {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 650px) {
  .resources {
    display: flex;
    gap: 12px;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
  }
  .resource {
    flex: 0 0 min(78vw, 18rem);
    scroll-snap-align: start;
  }
}
</style>
