<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  onMounted,
  onUnmounted,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AppToast from './components/AppToast.vue'
import AuthDialogRoot from './components/auth/AuthDialogRoot.vue'
import CatalogRail from './components/sidebar/CatalogRail.vue'
import { useCommandPalette } from '@/composables/useCommandPalette'
import Navbar from './components/Navbar.vue'
import Footer from './components/Footer.vue'
import MobileCategoryChips from './components/mobile/MobileCategoryChips.vue'
import MobileTabBar from './components/mobile/MobileTabBar.vue'
import { useAutoAuthPrompt } from '@/composables/useAutoAuthPrompt'
import { useDeferredAuthStatus } from '@/composables/useDeferredAuthStatus'

const CommandPalette = defineAsyncComponent(() => import('./components/search/CommandPalette.vue'))
const Sidebar = defineAsyncComponent(() => import('./components/Sidebar.vue'))

const SIDEBAR_COLLAPSED_STORAGE_KEY = 'holy-grail-sidebar-collapsed'
const SIDEBAR_WIDTH_STORAGE_KEY = 'holy-grail-sidebar-width'
const SIDEBAR_DEFAULT_WIDTH_PX = 240
const SIDEBAR_MIN_WIDTH_PX = 200
/** The column may never eat into this much of the content area. */
const SIDEBAR_CONTENT_GUTTER_PX = 360

const route = useRoute()
const { isAuthenticated } = useDeferredAuthStatus()
useAutoAuthPrompt({ isAuthenticated })

const isAuthRoute = computed(() => route.name === 'login' || route.name === 'signup')
const isAuthCallbackRoute = computed(() => route.name === 'auth-callback')
const isStandaloneRoute = computed(
  () => route.name === 'docs' || route.name === 'changelog' || route.name === 'not-found',
)
const shouldRenderAppShell = computed(
  () => !isAuthCallbackRoute.value && !isStandaloneRoute.value && route.matched.length > 0,
)

const isSidebarCollapsed = shallowRef(getStoredSidebarCollapsed())
const sidebarWidth = shallowRef(getStoredSidebarWidth())
const isResizingSidebar = shallowRef(false)
const isMobileSidebarOpen = shallowRef(false)
const {
  isOpen: isCommandPaletteOpen,
  instant: isCommandPaletteInstant,
  open: openCommandPalette,
} = useCommandPalette()
const main = useTemplateRef<HTMLElement>('main')

let resizeStartX = 0
let resizeStartWidth = 0

function getStoredSidebarCollapsed() {
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) !== 'false'
  } catch {
    return true
  }
}

function getStoredSidebarWidth() {
  if (typeof window === 'undefined') return SIDEBAR_DEFAULT_WIDTH_PX

  try {
    const stored = Number(window.localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY))
    return Number.isFinite(stored) && stored > 0 ? stored : SIDEBAR_DEFAULT_WIDTH_PX
  } catch {
    return SIDEBAR_DEFAULT_WIDTH_PX
  }
}

function persistSidebarCollapsed(collapsed: boolean) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(collapsed))
  } catch {}
}

function persistSidebarWidth(width: number) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(Math.round(width)))
  } catch {}
}

function getMaxSidebarWidth() {
  if (typeof window === 'undefined') return SIDEBAR_DEFAULT_WIDTH_PX

  return Math.max(SIDEBAR_MIN_WIDTH_PX, window.innerWidth - SIDEBAR_CONTENT_GUTTER_PX)
}

function setSidebarCollapsed(collapsed: boolean) {
  isSidebarCollapsed.value = collapsed
}

function toggleSidebar() {
  setSidebarCollapsed(!isSidebarCollapsed.value)
}

function startSidebarResize(event: PointerEvent) {
  if (event.button !== 0) return

  event.preventDefault()
  resizeStartX = event.clientX
  resizeStartWidth = sidebarWidth.value
  isResizingSidebar.value = true

  window.addEventListener('pointermove', handleSidebarResize)
  window.addEventListener('pointerup', endSidebarResize, { once: true })
  document.body.style.cursor = 'col-resize'
  document.body.style.userSelect = 'none'
}

function handleSidebarResize(event: PointerEvent) {
  const next = resizeStartWidth + (event.clientX - resizeStartX)
  sidebarWidth.value = Math.min(
    getMaxSidebarWidth(),
    Math.max(SIDEBAR_MIN_WIDTH_PX, Math.round(next)),
  )
}

function endSidebarResize() {
  if (!isResizingSidebar.value) return

  isResizingSidebar.value = false
  window.removeEventListener('pointermove', handleSidebarResize)
  document.body.style.cursor = ''
  document.body.style.userSelect = ''
  persistSidebarWidth(sidebarWidth.value)
}

function resetSidebarWidth() {
  sidebarWidth.value = SIDEBAR_DEFAULT_WIDTH_PX
  persistSidebarWidth(SIDEBAR_DEFAULT_WIDTH_PX)
}

function closeMobileSidebar() {
  isMobileSidebarOpen.value = false
}

function toggleMobileSidebar() {
  isMobileSidebarOpen.value = !isMobileSidebarOpen.value
}

function handleGlobalShortcut(event: KeyboardEvent) {
  if (!shouldRenderAppShell.value) return
  const key = event.key.toLowerCase()
  if (key === 'escape') closeMobileSidebar()
  if (
    key === '/' &&
    isSidebarCollapsed.value &&
    !isMobileSidebarOpen.value &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey
  ) {
    if (
      event.target instanceof HTMLElement &&
      event.target.closest('input, textarea, select, [contenteditable="true"]')
    )
      return
    event.preventDefault()
    openCommandPalette(true)
    return
  }

  if (!(event.ctrlKey || event.metaKey) || event.altKey) return

  if (key === 'k') {
    event.preventDefault()
    // Keyboard-initiated opens skip the transition entirely — this path runs hundreds of times a day.
    openCommandPalette(true)
    return
  }

  if (key === 'b') {
    event.preventDefault()
    // Below md there is no docked column, so the same chord drives the drawer instead of doing nothing.
    if (window.matchMedia('(min-width: 768px)').matches) {
      toggleSidebar()
    } else {
      toggleMobileSidebar()
    }
  }
}

watch(isSidebarCollapsed, (collapsed) => {
  persistSidebarCollapsed(collapsed)
})

watch(
  () => route.fullPath,
  (_, previous) => {
    if (previous.split(/[?#]/)[0] !== route.path) main.value?.scrollTo(0, 0)
    closeMobileSidebar()
    isCommandPaletteOpen.value = false
  },
)

onMounted(() => {
  window.addEventListener('keydown', handleGlobalShortcut)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleGlobalShortcut)
  window.removeEventListener('pointermove', handleSidebarResize)
  document.body.style.cursor = ''
  document.body.style.userSelect = ''
})
</script>

<template>
  <RouterView v-if="isAuthCallbackRoute || isStandaloneRoute" />

  <div
    v-else-if="shouldRenderAppShell || isAuthRoute"
    class="catalog-shell flex h-[100dvh] overflow-hidden"
  >
    <CatalogRail v-if="isSidebarCollapsed" @expand="toggleSidebar" @search="openCommandPalette()" />

    <aside
      v-else
      class="desktop-sidebar-shell relative z-[70] hidden h-full min-w-0 shrink-0 md:block"
      :style="{ width: sidebarWidth + 'px' }"
      aria-label="Main navigation"
    >
      <Sidebar @collapse="setSidebarCollapsed(true)" />

      <!-- Resize: an 8px hit area plus a 4px grip, both col-resize; double-click resets. -->
      <div
        class="absolute inset-y-0 right-0 z-10 hidden w-2 cursor-col-resize md:block"
        aria-hidden="true"
        @pointerdown="startSidebarResize"
      ></div>
      <div
        class="absolute inset-y-0 right-0 z-10 hidden w-1 cursor-col-resize transition-colors md:block"
        :class="
          isResizingSidebar
            ? 'bg-accent-500/40'
            : 'bg-transparent hover:bg-sidebar-border active:bg-accent-500/40'
        "
        title="Drag to resize · double-click to reset"
        aria-hidden="true"
        @pointerdown="startSidebarResize"
        @dblclick="resetSidebarWidth"
      ></div>
    </aside>

    <Transition name="mobile-sidebar">
      <div
        v-if="isMobileSidebarOpen"
        class="fixed inset-0 z-[70] md:hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Main navigation"
      >
        <button
          type="button"
          class="absolute inset-0 bg-[#1f1f1f]/70 backdrop-blur-sm"
          aria-label="Close navigation"
          @click="closeMobileSidebar"
        ></button>
        <div
          id="mobile-sidebar"
          class="relative h-full w-64 max-w-[calc(100vw-3rem)] shadow-2xl shadow-[#1f1f1f]/60"
        >
          <Sidebar :collapsible="false" />
        </div>
      </div>
    </Transition>

    <div
      class="catalog-body flex min-w-0 flex-1 flex-col overflow-hidden pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0"
    >
      <Navbar :mobile-menu-open="isMobileSidebarOpen" @toggle-mobile-menu="toggleMobileSidebar" />
      <MobileCategoryChips v-if="route.name !== 'home'" />
      <main ref="main" class="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <div class="flex min-h-full min-w-0 flex-col">
          <div class="min-w-0 flex-1">
            <RouterView />
          </div>
          <Footer />
        </div>
      </main>
    </div>

    <MobileTabBar @open-search="openCommandPalette" />

    <CommandPalette
      v-if="isCommandPaletteOpen"
      v-model:open="isCommandPaletteOpen"
      :instant="isCommandPaletteInstant"
    />
  </div>

  <AuthDialogRoot />
  <AppToast />
</template>

<style scoped>
.catalog-body {
  container-type: inline-size;
}
.mobile-sidebar-enter-active,
.mobile-sidebar-leave-active {
  transition: opacity 180ms ease;
}

.mobile-sidebar-enter-active > div,
.mobile-sidebar-leave-active > div {
  transition: transform 220ms ease;
}

.mobile-sidebar-enter-from,
.mobile-sidebar-leave-to {
  opacity: 0;
}

.mobile-sidebar-enter-from > div,
.mobile-sidebar-leave-to > div {
  transform: translateX(-100%);
}

.desktop-sidebar-shell {
  max-width: calc(100% - 360px);
  overflow: hidden;
}

@media (prefers-reduced-motion: reduce) {
  /* The mobile drawer fades in place instead of sliding across the viewport. */
  .mobile-sidebar-enter-active,
  .mobile-sidebar-leave-active,
  .mobile-sidebar-enter-active > div,
  .mobile-sidebar-leave-active > div {
    transition: opacity 160ms ease;
  }

  .mobile-sidebar-enter-from > div,
  .mobile-sidebar-leave-to > div {
    transform: none;
  }
}
</style>
