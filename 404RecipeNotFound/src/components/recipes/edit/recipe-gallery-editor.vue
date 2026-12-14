<script setup lang="ts">
import { ref } from 'vue'
import editableListItem from '@/components/recipes/edit/editable-list-item.vue'
import labelledInput from '@/components/forms/inputs/labelled-input.vue'
import actionButton from '@/components/buttons/action-button.vue'
import formError from '@/components/forms/alerts/form-error.vue'
import { useEditableList } from '@/composables/use-editable-list'
import {
  GALLERY_TYPES,
  createGalleryImage,
  validateGalleryImage,
} from '@/composables/use-recipe-form'
import type { NewRecipeImage } from '@/services/recipe-service'

const gallery = defineModel<NewRecipeImage[]>({ required: true })
const { add, update, remove, moveUp, moveDown } = useEditableList(gallery)

const fileInput = ref<HTMLInputElement | null>(null)
const error = ref('')
//which image is being swapped out, or null when the picked files should be added as new images
const replacingIndex = ref<number | null>(null)

const pickImages = (index: number | null = null) => {
  replacingIndex.value = index
  fileInput.value?.click()
}

const onFileChange = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  //reset so picking the same file again still triggers a change
  input.value = ''
  error.value = ''

  const index = replacingIndex.value
  if (index !== null) {
    const file = files[0]
    if (!file) return
    error.value = validateGalleryImage(file)
    //keeps the id and caption, so the backend knows this replaces the old image
    const existing = gallery.value[index]
    if (!error.value && existing) {
      const { url } = await createGalleryImage(file, existing.id)
      update(index, { url, file })
    }
    return
  }

  const valid = files.filter((file) => {
    const problem = validateGalleryImage(file)
    if (problem) error.value = problem
    return !problem
  })
  //read them all at once, then add them together in the order they were picked
  const images = await Promise.all(valid.map((file) => createGalleryImage(file)))
  add(...images)
}
</script>

<template>
  <p v-if="!gallery.length" class="font-body text-sm text-(--colour-text-muted)">No photos yet.</p>
  <editable-list-item
    v-for="(image, index) in gallery"
    :key="image.id"
    :meta="index + 1"
    :label="image.caption || `photo ${index + 1}`"
    :is-first="index === 0"
    :is-last="index === gallery.length - 1"
    @move-up="moveUp(index)"
    @move-down="moveDown(index)"
    @remove="remove(index)"
  >
    <div class="flex flex-col gap-3 md:flex-row md:items-start">
      <div class="flex flex-col items-start gap-y-1">
        <img
          :src="image.url"
          :alt="image.caption || `Photo ${index + 1}`"
          class="w-full md:w-40 aspect-4/3 object-cover rounded-lg bg-divider"
        />
        <button
          type="button"
          class="flex flex-row items-center gap-x-1.5 font-body text-xs text-(--colour-accents) underline underline-offset-2 hover:cursor-pointer"
          @click="pickImages(index)"
        >
          <i-lucide-camera class="size-3.5" />
          Replace photo
        </button>
      </div>
      <labelled-input
        class="grow"
        label="Caption"
        placeholder="e.g. Fresh out of the oven"
        :model-value="image.caption"
        @update:model-value="update(index, { caption: $event })"
      />
    </div>
  </editable-list-item>
  <li class="flex flex-col items-start gap-y-2">
    <form-error :error="error" />
    <action-button label="+ Add photos" @click="pickImages()" />
    <span class="font-body text-[0.65rem] text-(--colour-text-muted)">
      JPG or PNG, up to 5MB each, and up to 10 photos.
    </span>
    <input
      ref="fileInput"
      type="file"
      multiple
      :accept="GALLERY_TYPES.join(',')"
      class="hidden"
      aria-label="Gallery photos"
      @change="onFileChange"
    />
  </li>
</template>
