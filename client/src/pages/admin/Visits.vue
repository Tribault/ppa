<template>
  <div class="admin-tab admin-visits">
    <h1>{{ $t('admin.tabs.visits') }}</h1>
    <div class="admin-visits-header">
      <div class="admin-visits-periods">
        <button
          v-for="n in PERIODS"
          :key="n"
          class="btn-white-bg"
          :class="{ 'selected-btn': days === n }"
          @click="load(n)"
        >
          {{ $t('admin.visits.days', { n }) }}
        </button>
      </div>
      <div class="admin-visits-totals">
        <span><b>{{ total }}</b> {{ $t('admin.visits.total') }}</span>
        <span><b>{{ average }}</b> {{ $t('admin.visits.average') }}</span>
      </div>
    </div>

    <div class="admin-visits-chart" role="img" :aria-label="$t('admin.visits.visitors')">
      <div
        v-for="d in chronological"
        :key="d.day"
        class="admin-visits-bar"
        :title="`${formatDay(d.day)} : ${d.visitors}`"
      >
        <span :style="{ height: `${(d.visitors / max) * 100}%` }" />
      </div>
    </div>

    <p class="admin-visits-privacy">{{ $t('admin.visits.privacy') }}</p>

    <div class="admin-table-wrapper">
      <table class="admin-visits-table">
        <thead>
          <tr>
            <th>{{ $t('admin.visits.day') }}</th>
            <th>{{ $t('admin.visits.visitors') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="d in visits" :key="d.day">
            <td>{{ formatDay(d.day) }}</td>
            <td>{{ d.visitors }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import api from '@/utils/axios'

interface VisitDay {
  day: string
  visitors: number
}

const PERIODS = [7, 30, 90, 365]

const { locale } = useI18n()
const days = ref(30)
const visits = ref<VisitDay[]>([])
const total = ref(0)

const chronological = computed(() => [...visits.value].reverse())
const max = computed(() => Math.max(1, ...visits.value.map((d) => d.visitors)))
const average = computed(() =>
  visits.value.length ? Math.round((total.value / visits.value.length) * 10) / 10 : 0,
)

function formatDay(day: string) {
  return new Date(`${day}T12:00:00`).toLocaleDateString(locale.value, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

async function load(n = days.value) {
  days.value = n
  try {
    const res = await api.get('/visits', { params: { days: n } })
    visits.value = res.data.data
    total.value = res.data.total
  } catch (err) {
    console.error('Failed to load visits', err)
  }
}

onMounted(() => load())
</script>

<style scoped lang="scss">
.admin-visits {
  padding: 0 1rem 1rem;
  color: $red;
}

.admin-visits-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
}

.admin-visits-periods {
  display: flex;
  flex-wrap: wrap;
  gap: 0.2rem;
}

.admin-visits-totals {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;

  b {
    font-size: 1.4rem;
  }
}

.admin-visits-chart {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 180px;
  padding: 0.5rem;
  border: 1px solid $red;
  border-radius: 8px;
}

.admin-visits-bar {
  flex: 1;
  height: 100%;
  display: flex;
  align-items: flex-end;

  span {
    width: 100%;
    min-height: 1px;
    background: $red;
    border-radius: 2px 2px 0 0;
  }

  &:hover span {
    background: $darker-red;
  }
}

.admin-visits-privacy {
  font-size: 0.85rem;
  font-style: italic;
  opacity: 0.8;
}

.admin-visits-table {
  width: 100%;
  max-width: 500px;
  border-collapse: collapse;

  th,
  td {
    padding: 0.4rem 0.8rem;
    text-align: left;
    border-bottom: 1px solid rgba(0, 0, 0, 0.1);
  }

  td:last-child,
  th:last-child {
    text-align: right;
  }
}

.selected-btn {
  background-color: $red;
  color: white;
}
</style>
