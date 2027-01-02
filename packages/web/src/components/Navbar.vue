<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import { Bookmark, Menu, X } from 'lucide-vue-next'
import { useDeferredAuthStatus } from '@/composables/useDeferredAuthStatus'
import { useAuthDialog } from '@/composables/useAuthDialog'
import { getSidebarSectionForPath } from './sidebar/sidebarNav'

defineProps<{ mobileMenuOpen: boolean }>()
const emit = defineEmits<{ toggleMobileMenu: [] }>()
const UserProfilePill = defineAsyncComponent(() => import('@/components/auth/UserProfilePill.vue'))
const { isAuthenticated } = useDeferredAuthStatus()
const { openAuthDialog } = useAuthDialog()
const route = useRoute()
const tabs = [
  { label: 'Explore', to: '/', key: 'sites' },
  { label: 'Agent Skills', to: '/skills/skills', key: 'skills' },
  { label: 'MCP Servers', to: '/mcp/development', key: 'mcp' },
  { label: 'Extensions', to: '/extensions/writing', key: 'extensions' },
]
</script>

<template>
  <header class="bar">
    <button
      class="menu md:hidden"
      :aria-expanded="mobileMenuOpen"
      aria-controls="mobile-sidebar"
      :aria-label="mobileMenuOpen ? 'Close navigation' : 'Open navigation'"
      @click="emit('toggleMobileMenu')"
    >
      <component :is="mobileMenuOpen ? X : Menu" :size="20" />
    </button>
    <RouterLink to="/" class="wordmark">Holy Grail</RouterLink>
    <nav class="hidden md:flex tabs" aria-label="Directory">
      <RouterLink
        v-for="tab in tabs"
        :key="tab.key"
        :to="tab.to"
        class="tab"
        :class="{
          active:
            getSidebarSectionForPath(route.path) === tab.key ||
            (tab.key === 'mcp' && route.name === 'mcp-server'),
        }"
      >
        {{ tab.label }}
      </RouterLink>
    </nav>
    <div class="actions">
      <RouterLink to="/bookmarks" class="action saved" title="Saved items" aria-label="Saved items"
        ><Bookmark :size="16"
      /></RouterLink>
      <UserProfilePill v-if="isAuthenticated" />
      <template v-else>
        <button class="action" @click="openAuthDialog('login')">Log in</button>
        <button class="action signup" @click="openAuthDialog('signup')">Sign up</button>
      </template>
    </div>
  </header>
</template>

<style scoped>
.bar,
.actions,
.action,
.tab {
  display: flex;
  align-items: center;
}
.bar {
  position: relative;
  z-index: 50;
  height: 54px;
  flex: none;
  border-bottom: 1px solid var(--line);
  padding: 0 clamp(12px, 1.7vw, 32px);
  gap: 10px;
}
.wordmark {
  font-size: 18px;
  font-weight: 650;
  letter-spacing: -0.055em;
  white-space: nowrap;
}
.tabs {
  height: 100%;
  gap: clamp(16px, 2.2vw, 34px);
  margin-left: clamp(12px, 2vw, 30px);
}
.tab {
  position: relative;
  font-size: 13px;
  font-weight: 500;
  color: var(--secondary);
}
.tab.active,
.tab:hover {
  color: var(--ink);
}
.tab.active::after {
  content: '';
  position: absolute;
  inset: auto 0 -1px;
  height: 2px;
  background: var(--highlight);
}
.actions {
  margin-left: auto;
  gap: 8px;
}
.action {
  justify-content: center;
  height: 32px;
  padding: 0 14px;
  font-size: 13px;
  font-weight: 500;
  border: 1px solid var(--line);
  border-radius: 5px;
  transition: background-color 150ms;
}
.saved {
  width: 32px;
  padding: 0;
  color: var(--secondary);
}
.action:hover {
  background: var(--surface);
  color: var(--ink);
}
.signup {
  color: var(--canvas);
  background: var(--ink);
  border-color: transparent;
}
.signup:hover {
  background: var(--highlight);
  color: var(--canvas);
}
@container (max-width: 670px) {
  .tabs {
    display: none;
  }
}
@container (max-width: 550px) {
  .bar {
    gap: 8px;
  }
  .action {
    padding: 0 9px;
    font-size: 12px;
  }
  .saved {
    border: 0;
    padding: 0;
    width: 24px;
  }
  .actions {
    gap: 5px;
  }
  .wordmark {
    font-size: 16px;
  }
}
</style>
