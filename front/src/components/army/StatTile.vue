<script setup>
defineProps({ label: String, value: [String, Number], accent: { type: String, default: 'var(--ink)' } })
</script>

<template>
  <div class="tile">
    <div class="tile-icon"><slot /></div>
    <div class="stat">
      <span>{{ label }}</span>
      <span class="val" :style="{ color: accent }">{{ value }}</span>
    </div>
  </div>
</template>

<style scoped>
.tile {
  display: flex; align-items: center; gap: 12px; padding: 14px 16px;
  background: linear-gradient(var(--panel-2), var(--panel)); border: 1px solid var(--border);
  border-left: 4px solid var(--accent); border-radius: var(--radius);
  box-shadow: inset 0 0 20px rgba(0,0,0,.35); animation: fade-in .3s ease;
}
.tile-icon { color: var(--muted); display: flex; }
.val { font-size: 26px !important; font-family: var(--font-title); }
</style>
