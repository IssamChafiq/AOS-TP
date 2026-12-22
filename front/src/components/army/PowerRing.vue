<script setup>
import { computed } from 'vue'
// segments: [{ color, value }] ; centre: texte au milieu
const props = defineProps({
  segments: { type: Array, default: () => [] },
  size: { type: Number, default: 130 },
  centerValue: [String, Number],
  centerLabel: String,
})
const R = 40
const C = 2 * Math.PI * R
const arcs = computed(() => {
  const total = props.segments.reduce((s, x) => s + x.value, 0)
  let offset = 0
  return props.segments.filter((s) => s.value > 0).map((s) => {
    const len = total ? (s.value / total) * C : 0
    const arc = { color: s.color, dash: `${len} ${C - len}`, offset: -offset }
    offset += len
    return arc
  })
})
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 100 100" class="ring">
    <circle cx="50" cy="50" :r="R" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="12" />
    <g transform="rotate(-90 50 50)">
      <circle v-for="(a, i) in arcs" :key="i" cx="50" cy="50" :r="R" fill="none" :stroke="a.color"
        stroke-width="12" :stroke-dasharray="a.dash" :stroke-dashoffset="a.offset" />
    </g>
    <text x="50" y="50" text-anchor="middle" class="cv">{{ centerValue }}</text>
    <text x="50" y="62" text-anchor="middle" class="cl">{{ centerLabel }}</text>
  </svg>
</template>

<style scoped>
.cv { fill: var(--ink); font: 700 15px var(--font-title); }
.cl { fill: var(--muted); font: 6px var(--font-body); text-transform: uppercase; letter-spacing: .1em; }
</style>
