<script setup>
import { reasonLabels } from '../../store.js'
defineProps({ orders: Array, hasMore: Boolean, loading: Boolean })
defineEmits(['more'])

const fmtDate = (d) => new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
const summary = (o) => o.items.map((i) => `${i.qty} x ${i.name}`).join(', ')
function stamp(o) {
  if (o.status === 'DELIVERED') return { text: 'Livré', cls: 'stamp-ok' }
  if (o.status === 'CANCELLED') return { text: 'Annulé', cls: 'stamp-ko' }
  return { text: 'En cours', cls: 'stamp-wait' }
}
</script>

<template>
  <div class="ledger">
    <div v-if="!orders.length && !loading" class="muted empty">Aucune commande enregistrée.</div>
    <div v-for="o in orders" :key="o.id" class="row">
      <div class="date muted">{{ fmtDate(o.createdAt) }}</div>
      <div class="items">{{ summary(o) }}</div>
      <div class="total gold">{{ o.total }} or</div>
      <div class="st">
        <span class="stamp" :class="stamp(o).cls">{{ stamp(o).text }}</span>
        <div v-if="o.status === 'CANCELLED' && o.reason" class="reason">{{ reasonLabels[o.reason] || o.reason }}</div>
      </div>
    </div>
    <div v-if="hasMore" class="more"><button class="btn btn-sm" :disabled="loading" @click="$emit('more')">Plus</button></div>
  </div>
</template>

<style scoped>
.row {
  display: grid; grid-template-columns: 90px 1fr 90px 120px; gap: 12px; align-items: center;
  padding: 10px 6px; border-bottom: 1px dashed var(--border); font-family: 'Courier New', monospace; font-size: 13px;
}
.row:hover { background: rgba(235,227,198,.04); }
.total { text-align: right; font-weight: 700; }
.st { text-align: center; }
.stamp-wait { color: var(--neutral); }
.reason { font-size: 10px; color: var(--danger); margin-top: 2px; }
.empty { padding: 16px; text-align: center; }
.more { text-align: center; padding-top: 12px; }
@media (max-width: 700px) { .row { grid-template-columns: 1fr 1fr; } }
</style>
