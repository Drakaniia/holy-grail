<script setup lang="ts">
import { onMounted, onUnmounted, shallowRef, useTemplateRef, watch } from 'vue'
import { Pause, Play } from 'lucide-vue-next'
import { paintWave } from './paintWave'

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
const paused = shallowRef(motion.matches)
let dispose: (() => void) | undefined

onMounted(() => {
  const element = canvas.value
  const context = element?.getContext('2d', { alpha: false })
  if (!context || !element) return

  let visible = false
  let request = 0
  let elapsed = 0
  let last = 0
  let pixels = context.createImageData(element.width, element.height)

  function draw() {
    paintWave(pixels, elapsed)
    context?.putImageData(pixels, 0, 0)
  }

  function frame(now: number) {
    if (now - last >= 1000 / 30) {
      elapsed += Math.min(64, now - last) / 1000
      last = now
      draw()
    }
    request = requestAnimationFrame(frame)
  }

  function sync() {
    cancelAnimationFrame(request)
    if (visible && !paused.value && !document.hidden) {
      last = performance.now()
      request = requestAnimationFrame(frame)
    }
  }

  function updatePreference() {
    paused.value = motion.matches
  }

  const size = new ResizeObserver(() => {
    const cell = Math.max(2, element.clientWidth / 720)
    element.width = Math.max(1, Math.round(element.clientWidth / cell))
    element.height = Math.max(1, Math.round(element.clientHeight / cell))
    pixels = context.createImageData(element.width, element.height)
    draw()
  })
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  size.observe(element)
  visibility.observe(element)
  motion.addEventListener('change', updatePreference)
  document.addEventListener('visibilitychange', sync)
  watch(paused, sync)
  dispose = () => {
    cancelAnimationFrame(request)
    size.disconnect()
    visibility.disconnect()
    motion.removeEventListener('change', updatePreference)
    document.removeEventListener('visibilitychange', sync)
  }
})
onUnmounted(() => dispose?.())
</script>

<template>
  <canvas ref="canvas" aria-hidden="true"></canvas>
  <button
    type="button"
    class="motion"
    :aria-label="paused ? 'Play wave' : 'Pause wave'"
    @click="paused = !paused"
  >
    <component :is="paused ? Play : Pause" :size="12" fill="currentColor" aria-hidden="true" />
  </button>
</template>

<style scoped>
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
  pointer-events: none;
}
.motion {
  position: absolute;
  bottom: 12px;
  right: 15px;
  display: grid;
  place-items: center;
  width: 29px;
  height: 29px;
  background: #0b0a09aa;
  color: #c1b8b2;
  border: 1px solid #ffffff29;
  border-radius: 50%;
}
.motion:hover {
  color: white;
  border-color: #ffffff70;
}
</style>
