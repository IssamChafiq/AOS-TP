<script setup>
import { computed } from 'vue'
const props = defineProps({ category: { type: String, default: 'infanterie' }, size: { type: Number, default: 40 } })
const tints = {
  infanterie: { bg: '#4b5a2e', fg: '#e3e8c4' },
  blinde: { bg: '#4d5660', fg: '#dde3ea' },
  aviation: { bg: '#2f5f7f', fg: '#e0f0fb' },
  soutien: { bg: '#6a2a22', fg: '#ffffff' },
}
const tint = computed(() => tints[props.category] || tints.infanterie)
</script>

<template>
  <span class="unit-icon" :style="{ width: size + 'px', height: size + 'px', background: tint.bg, color: tint.fg }">
    <svg :width="size * 0.62" :height="size * 0.62" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-linejoin="round">
      <!-- soldat avec fusil -->
      <g v-if="category === 'infanterie'">
        <circle cx="10" cy="5" r="2.4" stroke="none" />
        <path d="M6.5 21 L7.5 12 Q7.5 9 10 9 Q12.5 9 12.5 12 L13.5 21 Z" stroke="none" />
        <path d="M3 4.5 H7 L8 6 H4 Z" stroke="none" />
        <path d="M11 12 L20 8 M18 6.5 L21 9" fill="none" stroke-width="1.8" stroke-linecap="round" />
      </g>
      <!-- char -->
      <g v-else-if="category === 'blinde'">
        <path d="M2 11 H21 L19 13 H4 Z" stroke="none" />
        <rect x="7" y="7" width="9" height="4" rx="1" stroke="none" />
        <path d="M16 8.5 H23" fill="none" stroke-width="2" stroke-linecap="round" />
        <rect x="3" y="14" width="18" height="5" rx="2.5" stroke="none" />
        <g fill="#000" fill-opacity=".35" stroke="none"><circle cx="7" cy="16.5" r="1.1" /><circle cx="12" cy="16.5" r="1.1" /><circle cx="17" cy="16.5" r="1.1" /></g>
      </g>
      <!-- avion -->
      <g v-else-if="category === 'aviation'">
        <path d="M12 2 Q13.5 2 13.5 5 V9 L22 14 V16 L13.5 13.5 V19 L16 21 V22.5 L12 21.5 L8 22.5 V21 L10.5 19 V13.5 L2 16 V14 L10.5 9 V5 Q10.5 2 12 2 Z" stroke="none" />
      </g>
      <!-- soutien : croix médicale + caisse -->
      <g v-else>
        <rect x="3" y="12" width="18" height="9" rx="1" fill="none" stroke-width="1.6" />
        <path d="M3 15 H21" fill="none" stroke-width="1.2" />
        <path d="M10 2 H14 V5.5 H17.5 V9.5 H14 V10.5 H10 V9.5 H6.5 V5.5 H10 Z" fill="#d0503a" stroke="none" />
      </g>
    </svg>
  </span>
</template>

<style scoped>
.unit-icon {
  display: inline-flex; align-items: center; justify-content: center; flex: none;
  border-radius: 50%; border: 2px solid rgba(235, 227, 198, .35);
  box-shadow: inset 0 0 8px rgba(0, 0, 0, .45);
}
</style>
