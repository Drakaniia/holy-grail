<script setup lang="ts">
import { ArrowUpRight, Search } from 'lucide-vue-next'
import { siClaude, siCursor, siWindsurf } from 'simple-icons'
import { useCommandPalette } from '@/composables/useCommandPalette'
import DitherWave from './DitherWave.vue'

const { open } = useCommandPalette()
const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'
</script>

<template>
  <section class="hero" aria-labelledby="hero-title">
    <DitherWave />
    <div class="content">
      <RouterLink to="/mcp-server" class="clients">
        <span class="marks" aria-hidden="true">
          <svg
            v-for="icon in [siClaude, siCursor, siWindsurf]"
            :key="icon.slug"
            viewBox="0 0 24 24"
          >
            <path :d="icon.path" fill="currentColor" />
          </svg>
        </span>
        Works with Claude, Cursor &amp; more
      </RouterLink>
      <h1 id="hero-title">Give your AI agent<br />the right tools.</h1>
      <p>
        Discover <RouterLink to="/skills/skills">agent skills</RouterLink>,
        <RouterLink to="/mcp/development">MCP servers</RouterLink>, and tools for developers.
      </p>
      <div class="actions">
        <button class="search" type="button" @click="open()">
          <Search :size="16" /> Search <kbd>{{ shortcut }}</kbd>
        </button>
        <RouterLink class="connect" to="/mcp-server"
          >Connect your agent <ArrowUpRight :size="16"
        /></RouterLink>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  isolation: isolate;
  display: grid;
  place-items: center;
  background: #0b0908;
  color: #fff;
  border-bottom: 1px solid var(--line);
  text-align: center;
  padding: clamp(46px, 4vw, 70px) 18px;
}
.content {
  position: relative;
  display: flex;
  align-items: center;
  flex-direction: column;
  pointer-events: none;
}
.content :is(a, button) {
  pointer-events: auto;
}
.clients,
.marks,
.actions,
.search,
.connect {
  display: flex;
  align-items: center;
}
.clients {
  gap: 9px;
  font-size: 12px;
  font-weight: 500;
  color: #ded9d3;
  letter-spacing: -0.015em;
}
.marks {
  gap: 6px;
}
.marks svg {
  width: 16px;
  height: 16px;
}
.marks svg:first-child {
  color: #ff8b41;
}
.marks svg:last-child {
  color: #57dacb;
}
h1 {
  font-size: clamp(42px, 3.8vw, 60px);
  line-height: 1.025;
  letter-spacing: -0.061em;
  font-weight: 600;
  margin: 19px 0 16px;
  text-wrap: balance;
}
p {
  font-size: clamp(14px, 1.18vw, 17px);
  color: #c2bcb9;
  letter-spacing: -0.018em;
  text-shadow: 0 1px 5px #000;
}
p a:hover,
.clients:hover {
  color: #ff9e54;
}
.actions {
  gap: 10px;
  margin-top: 27px;
}
.search,
.connect {
  height: 43px;
  border-radius: 6px;
  gap: 10px;
  padding: 0 16px;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: -0.02em;
  box-shadow: 0 2px 4px #0005;
  transition:
    background-color 0.15s,
    border-color 0.15s;
}
.search {
  background: #222;
  border: 1px solid #424242;
  width: 228px;
  color: #eee;
}
.search svg {
  color: #aaa;
}
kbd {
  font: inherit;
  font-size: 11px;
  color: #ccc;
  background: #353535;
  padding: 2px 6px;
  border-radius: 4px;
  margin-left: auto;
}
.search:hover {
  border-color: #888;
}
.connect {
  background: #ff8c1a;
  color: #1e0d00;
  font-weight: 600;
  border: 1px solid #ffa443;
}
.connect:hover {
  background: #ffa444;
}
@container (max-width: 600px) {
  .hero::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(
      ellipse 75% 45% at 50% 49%,
      #0b0908ed 0%,
      #0b0908a8 50%,
      transparent 100%
    );
    pointer-events: none;
    z-index: 1;
  }
  .content {
    z-index: 2;
  }
  .hero {
    padding: 48px 14px 67px;
  }
  h1 {
    font-size: clamp(32px, 9.6cqw, 44px);
  }
  p {
    max-width: 290px;
  }
  .actions {
    gap: 8px;
  }
  .search,
  .connect {
    padding: 0 12px;
    font-size: 13px;
    gap: 6px;
  }
  .search {
    width: auto;
  }
  kbd {
    display: none;
  }
}
</style>
