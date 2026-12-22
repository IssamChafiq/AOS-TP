<script setup>
import { computed, ref } from 'vue'
import { territoryPoints, pointsToPath, centroid, coastPath, terrainOf, LAND } from './geometry.js'

const props = defineProps({
  territories: { type: Array, default: () => [] },
  myId: { type: [String, Number], default: null },
  selectedId: { type: [String, Number], default: null },
  attackPower: { type: Number, default: 0 },
  capturedId: { type: [String, Number], default: null },
})
const emit = defineEmits(['select'])
const hoverId = ref(null)

const coast = coastPath()
const maxDef = computed(() => Math.max(1, ...props.territories.map((t) => t.defense || 0)))

function mix(a, b, k) {
  const pa = a.match(/\w\w/g).map((h) => parseInt(h, 16))
  const pb = b.match(/\w\w/g).map((h) => parseInt(h, 16))
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * k).toString(16).padStart(2, '0')).join('')
}

const cells = computed(() =>
  props.territories.map((t) => {
    const pts = territoryPoints(t.x, t.y)
    const c = centroid(pts)
    const owner = t.ownerId == null ? 'none' : String(t.ownerId) === String(props.myId) ? 'mine' : 'enemy'
    const k = Math.min(1, (t.defense || 0) / maxDef.value)
    return {
      t, d: pointsToPath(pts), c, owner,
      fill: mix('#7f8f54', '#4d4b3b', k),
      terrain: terrainOf(t.x, t.y),
      locked: owner !== 'mine' && props.attackPower * 1.2 < t.defense,
    }
  }),
)
// Territoire survolé / sélectionné dessiné en dernier pour passer au-dessus
// ordre fixe dans le DOM (sinon le navigateur perd le clic) ; la surbrillance est dessinée dans un calque au-dessus
const highlighted = computed(() => cells.value.filter((c) => isSel(c) || String(c.t.id) === String(hoverId.value)))
const isSel = (c) => String(c.t.id) === String(props.selectedId)

const colX = [0, 1, 2, 3].map((i) => LAND.x0 + (i + 0.5) * (LAND.w / 4))
const rowY = [0, 1, 2, 3].map((j) => LAND.y0 + (j + 0.5) * (LAND.h / 4))
</script>

<template>
  <svg class="board" viewBox="0 0 1000 800" preserveAspectRatio="xMidYMid meet">
    <defs>
      <pattern id="waves" width="60" height="30" patternUnits="userSpaceOnUse">
        <path d="M0 15 Q15 5 30 15 T60 15" fill="none" stroke="#7fb0c4" stroke-opacity=".09" stroke-width="1.5" />
      </pattern>
      <pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="9" stroke="#000" stroke-opacity=".22" stroke-width="2" />
      </pattern>
      <pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="1.3" fill="#e6e0a0" fill-opacity=".28" />
        <circle cx="9" cy="9" r="1.3" fill="#e6e0a0" fill-opacity=".28" />
      </pattern>
      <radialGradient id="sea-grad" cx="50%" cy="50%" r="75%">
        <stop offset="0" stop-color="#27434f" />
        <stop offset="1" stop-color="#14232b" />
      </radialGradient>
      <linearGradient id="land-shade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".12" />
        <stop offset="1" stop-color="#000" stop-opacity=".25" />
      </linearGradient>
      <filter id="shadow" x="-10%" y="-10%" width="120%" height="125%">
        <feDropShadow dx="0" dy="8" stdDeviation="9" flood-color="#000" flood-opacity=".6" />
      </filter>
      <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="7" />
      </filter>
      <filter id="halo">
        <feMorphology operator="dilate" radius="1.2" />
      </filter>
    </defs>

    <!-- mer -->
    <rect width="1000" height="800" fill="url(#sea-grad)" />
    <rect width="1000" height="800" fill="url(#waves)" />
    <rect x="12" y="12" width="976" height="776" fill="none" stroke="var(--gold)" stroke-opacity=".5" stroke-width="2" />
    <rect x="20" y="20" width="960" height="760" fill="none" stroke="var(--gold)" stroke-opacity=".25" />

    <!-- côte : lueur, ombre, terre -->
    <path :d="coast" fill="none" stroke="#9fd0e0" stroke-opacity=".5" stroke-width="22" stroke-linejoin="round" filter="url(#glow)" />
    <path :d="coast" fill="#6b7a48" filter="url(#shadow)" />

    <!-- territoires -->
    <g v-for="c in cells" :key="c.t.id" class="cell" :class="{ locked: c.locked, sel: isSel(c), hover: String(hoverId) === String(c.t.id) }"
      @mouseenter="hoverId = c.t.id" @mouseleave="hoverId = null" @click="emit('select', c.t.id)">
      <path :d="c.d" :fill="c.fill" class="base" />
      <path v-if="c.terrain === 'hills'" :d="c.d" fill="url(#hatch)" pointer-events="none" />
      <path v-if="c.terrain === 'fields'" :d="c.d" fill="url(#dots)" pointer-events="none" />
      <path :d="c.d" fill="url(#land-shade)" pointer-events="none" />
      <path v-if="c.owner === 'mine'" :d="c.d" fill="var(--friend)" fill-opacity=".38" pointer-events="none" />
      <path v-if="c.owner === 'enemy'" :d="c.d" fill="var(--enemy)" fill-opacity=".4" pointer-events="none" />
      <path :d="c.d" class="light" fill="#fff" pointer-events="none" />
      <path :d="c.d" class="border" fill="none" pointer-events="none" />
      <path v-if="String(capturedId) === String(c.t.id)" :d="c.d" class="flash" fill="#fff" pointer-events="none" />
    </g>

    <!-- calque de surbrillance (survol et sélection) -->
    <g pointer-events="none">
      <template v-for="c in highlighted" :key="'h' + c.t.id">
        <path :d="c.d" fill="none" :stroke="isSel(c) ? 'var(--gold)' : '#f4e7a8'" :stroke-width="isSel(c) ? 4 : 3" />
        <path v-if="isSel(c)" :d="c.d" class="marching" fill="none" />
      </template>
    </g>

    <!-- contour de côte par-dessus -->
    <path :d="coast" fill="none" stroke="#1a2210" stroke-width="5" stroke-linejoin="round" pointer-events="none" />
    <path :d="coast" fill="none" stroke="#c8d49a" stroke-opacity=".35" stroke-width="1.2" stroke-linejoin="round" pointer-events="none" />

    <!-- étiquettes et drapeaux -->
    <g v-for="c in cells" :key="'l' + c.t.id" pointer-events="none" :class="{ dim: c.locked }" :transform="`translate(${c.c.x} ${c.c.y})`">
      <g v-if="c.owner !== 'none'" class="flag" :class="{ drop: String(capturedId) === String(c.t.id) }" transform="translate(-6 -50)">
        <line x1="0" y1="0" x2="0" y2="24" stroke="#d9d2b0" stroke-width="2" />
        <path d="M0 1 L18 5 L0 11 Z" :fill="c.owner === 'mine' ? '#7ccf6a' : '#e0583c'" stroke="#111" stroke-width="1" />
      </g>
      <text class="name" y="-8" text-anchor="middle">{{ c.t.name }}</text>
      <text class="name-fill" y="-8" text-anchor="middle">{{ c.t.name }}</text>
      <g transform="translate(0 16)">
        <!-- bouclier + défense -->
        <g transform="translate(-34 0)">
          <path d="M-7 -8 H7 V0 Q7 6 0 9 Q-7 6 -7 0 Z" fill="#8c95a0" stroke="#111" stroke-width="1.2" />
          <path d="M0 -6 V7 M-5 -2 H5" stroke="#2c3138" stroke-width="1.2" />
          <text class="num" x="11" y="4">{{ c.t.defense }}</text>
        </g>
        <!-- pièce + revenu -->
        <g transform="translate(10 0)">
          <circle r="7.5" fill="#e0b54a" stroke="#111" stroke-width="1.2" />
          <circle r="4.2" fill="none" stroke="#9c7a1e" stroke-width="1.2" />
          <text class="num" x="11" y="4">{{ c.t.income }}</text>
        </g>
      </g>
    </g>

    <!-- repères lignes / colonnes -->
    <g class="coord" text-anchor="middle">
      <text v-for="(x, i) in colX" :key="'c' + i" :x="x" y="104">{{ 'ABCD'[i] }}</text>
      <text v-for="(y, j) in rowY" :key="'r' + j" x="96" :y="y + 6">{{ j + 1 }}</text>
    </g>

    <!-- cartouche -->
    <g transform="translate(500 52)">
      <rect x="-190" y="-26" width="380" height="46" rx="4" fill="#1a1e14" fill-opacity=".85" stroke="var(--gold)" stroke-width="1.5" />
      <rect x="-184" y="-21" width="368" height="36" rx="2" fill="none" stroke="var(--gold)" stroke-opacity=".4" />
      <text class="cartouche" text-anchor="middle" y="4">Théâtre des opérations</text>
    </g>

    <!-- rose des vents -->
    <g transform="translate(900 725)" opacity=".85">
      <circle r="52" fill="#1a1e14" fill-opacity=".55" stroke="var(--gold)" stroke-opacity=".6" />
      <circle r="38" fill="none" stroke="var(--gold)" stroke-opacity=".35" stroke-dasharray="2 4" />
      <path d="M0 -48 L8 -8 L0 0 L-8 -8 Z" fill="var(--gold)" />
      <path d="M0 48 L8 8 L0 0 L-8 8 Z" fill="#8a7a45" />
      <path d="M48 0 L8 8 L0 0 L8 -8 Z" fill="#8a7a45" />
      <path d="M-48 0 L-8 8 L0 0 L-8 -8 Z" fill="#8a7a45" />
      <path d="M0 0 L26 -26 L5 -5 Z M0 0 L-26 -26 L-5 -5 Z M0 0 L26 26 L5 5 Z M0 0 L-26 26 L-5 5 Z" fill="#c9b878" fill-opacity=".6" />
      <text class="compass" text-anchor="middle" y="-56">N</text>
    </g>

    <!-- légende -->
    <g transform="translate(40 700)">
      <rect width="190" height="78" rx="4" fill="#1a1e14" fill-opacity=".85" stroke="var(--border)" />
      <text class="legend-title" x="12" y="18">Légende</text>
      <rect x="12" y="28" width="16" height="12" fill="#6b7a48" stroke="#111" />
      <text class="legend" x="38" y="38">Libre</text>
      <rect x="12" y="44" width="16" height="12" fill="#6b7a48" stroke="#111" /><rect x="12" y="44" width="16" height="12" fill="var(--friend)" fill-opacity=".6" />
      <text class="legend" x="38" y="54">À toi</text>
      <rect x="12" y="60" width="16" height="12" fill="#6b7a48" stroke="#111" /><rect x="12" y="60" width="16" height="12" fill="var(--enemy)" fill-opacity=".6" />
      <text class="legend" x="38" y="70">Ennemi</text>
    </g>
  </svg>
</template>

<style scoped>
.board { width: 100%; height: 100%; display: block; border-radius: var(--radius); border: 1px solid var(--border); background: var(--sea); user-select: none; }
.cell { cursor: pointer; }
.cell .base { stroke: none; transition: filter .15s; }
.cell .light { opacity: 0; transition: opacity .15s; }
.cell .border { stroke: #1a2210; stroke-width: 1.6; stroke-opacity: .8; transition: stroke .15s, stroke-width .15s; }
.cell.hover .light { opacity: .16; }
.cell.hover .border { stroke: #f4e7a8; stroke-width: 3; stroke-opacity: 1; }
.cell.locked .base { filter: saturate(.55) brightness(.82); }
.cell.sel .light { opacity: .1; }
.cell.sel .border { stroke: var(--gold); stroke-width: 4; }
.marching { stroke: #fff4c0; stroke-width: 2.5; stroke-dasharray: 10 8; animation: march .9s linear infinite; filter: drop-shadow(0 0 5px var(--gold)); }
@keyframes march { to { stroke-dashoffset: -18; } }
.flash { animation: flash 1.4s ease-out forwards; opacity: 0; }
@keyframes flash { 0% { opacity: .85; } 100% { opacity: 0; } }
.flag.drop { animation: drop .9s cubic-bezier(.3, 1.6, .5, 1) both; }
@keyframes drop { from { transform: translate(-6px, -120px); opacity: 0; } to { transform: translate(-6px, -50px); opacity: 1; } }
.dim { opacity: .6; }
.name { font: 700 15px var(--font-title); fill: none; stroke: #0c0f08; stroke-width: 4; stroke-linejoin: round; letter-spacing: .04em; }
.name-fill { font: 700 15px var(--font-title); fill: var(--ink); letter-spacing: .04em; }
.num { font: 700 13px var(--font-body); fill: #fff; stroke: #0c0f08; stroke-width: 3; paint-order: stroke; stroke-linejoin: round; }
.coord text { font: 700 18px var(--font-title); fill: var(--gold); }
.cartouche { font: 700 22px var(--font-title); fill: var(--gold); letter-spacing: .14em; text-transform: uppercase; }
.compass { font: 700 15px var(--font-title); fill: var(--gold); }
.legend-title { font: 700 12px var(--font-title); fill: var(--gold); letter-spacing: .1em; text-transform: uppercase; }
.legend { font: 12px var(--font-body); fill: var(--ink); }
</style>
