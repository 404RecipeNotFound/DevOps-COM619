<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { searchIngredients, type CatalogueIngredient } from '@/data/ingredients'

//a searchable list of the ingredients the backend knows about (src/data/ingredients.ts). Only these can go in a
//recipe, so there's no way to type in one that isn't listed
const props = withDefaults(
  defineProps<{
    open: boolean
    //uuids already in the recipe, shown but not pickable as a recipe can only have each one once
    taken?: string[]
  }>(),
  { taken: () => [] },
)

const emit = defineEmits<{
  (e: 'pick', ingredient: CatalogueIngredient): void
  (e: 'close'): void
}>()

const query = ref('')
const dialog = ref<HTMLDialogElement | null>(null)
const search = ref<HTMLInputElement | null>(null)
const results = computed(() => searchIngredients(query.value))
const isTaken = (ingredient: CatalogueIngredient) => props.taken.includes(ingredient.uuid)

const close = () => emit('close')

const pick = (ingredient: CatalogueIngredient) => {
  if (isTaken(ingredient)) return
  emit('pick', ingredient)
}

//Enter picks the first match, so typing a name and pressing Enter is enough
const pickFirst = () => {
  const first = results.value.find((ingredient) => !isTaken(ingredient))
  if (first) pick(first)
}

//a click on the dimmed backdrop lands on the <dialog> itself, a click inside lands on its content
const closeOnBackdrop = (event: MouseEvent) => {
  if (event.target === dialog.value) close()
}

//a native modal <dialog>: the browser dims the page behind it and keeps focus inside it.
//showModal() isn't in every environment (jsdom, which the unit tests use, leaves it out), so it's opened plainly there
const showDialog = () => {
  const element = dialog.value
  if (!element || element.open) return
  if (typeof element.showModal === 'function') element.showModal()
  else element.setAttribute('open', '')
}

//start each time with an empty search and the cursor in it, and put focus back where it was afterwards
let returnFocus: HTMLElement | null = null
watch(
  () => props.open,
  async (open) => {
    if (open) {
      returnFocus = document.activeElement as HTMLElement | null
      query.value = ''
      await nextTick()
      showDialog()
      search.value?.focus()
    } else {
      returnFocus?.focus?.()
    }
  },
  { immediate: true },
)
</script>

<template>
  <!--Escape is handled here rather than left to the browser, so the parent's open prop stays the one source of
  truth. The padding is on the inner div, so a click on the dialog element itself is always on the backdrop-->
  <dialog
    v-if="open"
    ref="dialog"
    aria-labelledby="ingredient-picker-title"
    class="w-full max-w-full max-h-[85vh] mt-auto mb-0 p-0 rounded-t-2xl bg-(--colour-background) shadow-xl backdrop:bg-gray-900/60 md:m-auto md:max-w-lg md:rounded-2xl"
    @click="closeOnBackdrop"
    @keydown.esc.prevent="close"
  >
    <div class="flex flex-col w-full max-h-[85vh] gap-y-3 p-4 md:p-6">
      <div class="flex flex-row items-center justify-between">
        <h2 id="ingredient-picker-title" class="font-heading text-xl text-(--colour-accents)">
          Add an ingredient
        </h2>
        <button
          type="button"
          aria-label="Close"
          class="flex items-center justify-center size-8 rounded-full text-(--colour-accents) hover:bg-(--tile-colour) hover:cursor-pointer"
          @click="close"
        >
          <i-lucide-x class="size-5" aria-hidden="true" />
        </button>
      </div>

      <label class="flex flex-col gap-y-1.5">
        <span class="auth-label">Search ingredients</span>
        <input
          ref="search"
          v-model="query"
          type="search"
          placeholder="e.g. flour"
          autocomplete="off"
          class="auth-input"
          @keydown.enter.prevent="pickFirst"
        />
      </label>

      <ul class="flex flex-col overflow-y-auto min-h-0 divide-y divide-(--colour-header-border)">
        <li v-for="ingredient in results" :key="ingredient.uuid">
          <button
            type="button"
            :disabled="isTaken(ingredient)"
            class="flex flex-col w-full gap-y-0.5 px-2 py-2.5 text-left rounded-md hover:bg-(--tile-colour) hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            @click="pick(ingredient)"
          >
            <span class="font-body text-sm text-(--colour-text)">
              {{ ingredient.name }}
              <span v-if="isTaken(ingredient)" class="text-xs text-(--colour-text-muted)">
                (already added)
              </span>
            </span>
            <span class="font-body text-xs text-(--colour-text-muted)">
              {{ ingredient.description }}
            </span>
          </button>
        </li>
        <li v-if="!results.length" class="px-2 py-3 font-body text-sm text-(--colour-text-muted)">
          No ingredients match "{{ query }}". Only ingredients from this list can be added.
        </li>
      </ul>
    </div>
  </dialog>
</template>
