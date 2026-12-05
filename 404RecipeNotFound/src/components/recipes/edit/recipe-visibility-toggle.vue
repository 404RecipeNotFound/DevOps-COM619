<script setup lang="ts">
//true = public, anyone can see the recipe once it's published - false = only the owner can
const isPublic = defineModel<boolean>({ default: true })
</script>

<template>
  <div class="flex flex-row items-center gap-x-3">
    <button
      type="button"
      role="switch"
      :aria-checked="isPublic"
      aria-label="Public recipe"
      class="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-(--colour-header-border) transition-colors hover:cursor-pointer"
      :class="isPublic ? 'bg-(--colour-accents)' : 'bg-(--colour-background)'"
      @click="isPublic = !isPublic"
    >
      <span
        class="inline-block size-3.5 rounded-full bg-white shadow-xs transition-transform"
        :class="isPublic ? 'translate-x-4' : 'translate-x-0.5'"
      />
    </button>
    <span class="flex flex-col">
      <span class="auth-label">{{ isPublic ? 'Public' : 'Private' }}</span>
      <span class="font-body text-[0.65rem] text-(--colour-text-muted)">
        {{
          isPublic
            ? 'Anyone can see this recipe once it is published.'
            : 'Only you can see this recipe.'
        }}
      </span>
    </span>
  </div>
</template>
