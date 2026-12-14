<script setup lang="ts">
import { computed } from 'vue'
import type { DailyLikes } from '@/services/stats-service'

const props = defineProps<{
  days: DailyLikes[]
  //the day to label on the chart, normally the best one
  highlight?: string
}>()

//dates come in as YYYY-MM-DD, building them from the parts keeps them in the local time zone
const toDate = (key: string) => {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year!, month! - 1, day!)
}
const longDate = (key: string) =>
  toDate(key).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
const shortDate = (key: string) => String(toDate(key).getDate())
const likesText = (n: number) => `${n} ${n === 1 ? 'like' : 'likes'}`

//what to round the top of the scale up to a multiple of, bigger steps as the numbers grow
const scaleStep = (max: number) => {
  if (max <= 20) return 2
  if (max <= 50) return 10
  return 20
}

//round the top of the scale up to a clean number so the gridlines land on whole likes
const scaleMax = computed(() => {
  const max = Math.max(...props.days.map((d) => d.likes), 0)
  if (max <= 4) return 4
  const step = scaleStep(max)
  return Math.ceil(max / step) * step
})
const ticks = computed(() => [scaleMax.value, scaleMax.value / 2, 0])

const bars = computed(() =>
  props.days.map((day, i) => ({
    ...day,
    height: (day.likes / scaleMax.value) * 100,
    label: `${longDate(day.date)}: ${likesText(day.likes)}`,
    //every other date on small screens so they don't run into each other, always the newest one
    hideDateOnMobile: (props.days.length - 1 - i) % 2 === 1,
    isToday: i === props.days.length - 1,
  })),
)
</script>

<template>
  <figure class="flex flex-col gap-y-3">
    <!-- room at the top for the label on the tallest bar -->
    <div class="flex flex-row gap-x-2 pt-5">
      <!-- y axis -->
      <div
        class="flex flex-col justify-between h-44 font-body text-[0.65rem] tabular-nums text-(--colour-text-muted) text-right -my-1.5"
        aria-hidden="true"
      >
        <span v-for="tick in ticks" :key="tick">{{ tick }}</span>
      </div>

      <div class="relative flex-1 min-w-0">
        <!-- gridlines -->
        <div class="absolute inset-x-0 top-0 h-44 flex flex-col justify-between" aria-hidden="true">
          <span
            v-for="tick in ticks"
            :key="tick"
            class="block h-px"
            :class="
              tick === 0 ? 'bg-(--colour-text-muted) opacity-40' : 'bg-(--colour-header-border)'
            "
          />
        </div>

        <ol class="relative flex flex-row h-44" aria-label="Likes per day">
          <li
            v-for="bar in bars"
            :key="bar.date"
            :aria-label="bar.label"
            class="group relative flex flex-1 flex-col justify-end items-center h-full px-0.5"
          >
            <span
              v-if="bar.likes > 0"
              class="relative block w-full max-w-6 xl:max-w-12 rounded-t-[4px] bg-(--colour-accents) transition-opacity group-hover:opacity-75"
              :style="{ height: `${bar.height}%` }"
            >
              <!-- value on the cap of the highlighted day -->
              <span
                v-if="bar.date === highlight"
                class="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 font-body text-[0.65rem] font-semibold text-(--colour-text) group-hover:invisible"
                aria-hidden="true"
              >
                {{ bar.likes }}
              </span>
            </span>

            <!-- tooltip on hover only, keyboard and screen reader users get the same details from the table below -->
            <span
              role="tooltip"
              class="pointer-events-none absolute bottom-full mb-1 z-10 hidden group-hover:flex flex-col items-center whitespace-nowrap rounded-lg border border-(--colour-header-border) bg-(--colour-header) px-2.5 py-1.5 shadow-md"
            >
              <span class="font-body text-xs font-semibold text-(--colour-text)">
                {{ likesText(bar.likes) }}
              </span>
              <span class="font-body text-[0.65rem] text-(--colour-text-muted)">
                {{ longDate(bar.date) }}
              </span>
            </span>
          </li>
        </ol>

        <!-- x axis -->
        <div class="flex flex-row pt-1.5" aria-hidden="true">
          <span
            v-for="bar in bars"
            :key="bar.date"
            class="flex-1 text-center font-body text-[0.65rem] tabular-nums"
            :class="[
              bar.isToday ? 'text-(--colour-text) font-semibold' : 'text-(--colour-text-muted)',
              bar.hideDateOnMobile && 'invisible sm:visible',
            ]"
          >
            {{ bar.isToday ? 'Today' : shortDate(bar.date) }}
          </span>
        </div>
      </div>
    </div>

    <details class="font-body text-xs text-(--colour-text-muted)">
      <summary class="w-fit cursor-pointer hover:text-(--colour-accents)">Show as a table</summary>
      <table class="mt-2 w-full max-w-xs text-left">
        <thead>
          <tr class="border-b border-(--colour-header-border)">
            <th class="py-1 font-semibold">Day</th>
            <th class="py-1 font-semibold text-right">Likes</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="bar in bars" :key="bar.date" class="border-b border-(--colour-header-border)">
            <td class="py-1 text-(--colour-text)">{{ longDate(bar.date) }}</td>
            <td class="py-1 text-right tabular-nums text-(--colour-text)">{{ bar.likes }}</td>
          </tr>
        </tbody>
      </table>
    </details>
  </figure>
</template>
