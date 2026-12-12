<script setup lang="ts">
//Shows HTML made by utils/markdown/render-markdown.ts, styled to match the rest of the site.
//Only pass HTML from renderMarkdown: it escapes raw HTML and drops unsafe links, which is what makes v-html safe here
defineProps<{
  html: string
}>()
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- markdown-it output with html disabled, see render-markdown.ts -->
  <div class="markdown-content flex flex-col gap-y-3" v-html="html" />
</template>

<style scoped>
.markdown-content :deep(h1) {
  font-family: var(--font-heading, inherit);
  font-size: 1.875rem;
  color: var(--colour-accents);
}

.markdown-content :deep(h2) {
  font-size: 1rem;
  font-weight: 600;
  color: var(--colour-accents);
  padding-top: 1rem;
  border-top: 1px solid var(--colour-header-border);
}

.markdown-content :deep(h2:first-child) {
  padding-top: 0;
  border-top: 0;
}

.markdown-content :deep(h3) {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--colour-text);
}

.markdown-content :deep(h4),
.markdown-content :deep(h5),
.markdown-content :deep(h6) {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--colour-text-muted);
}

.markdown-content :deep(p),
.markdown-content :deep(li),
.markdown-content :deep(td) {
  color: var(--colour-text-muted);
}

.markdown-content :deep(strong) {
  font-weight: 600;
  color: var(--colour-text);
}

.markdown-content :deep(a) {
  text-decoration: underline;
  color: var(--colour-accents);
}

.markdown-content :deep(ul),
.markdown-content :deep(ol) {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding-left: 1.25rem;
}

.markdown-content :deep(ul) {
  list-style: disc;
}

.markdown-content :deep(ol) {
  list-style: decimal;
}

.markdown-content :deep(li > ul),
.markdown-content :deep(li > ol) {
  margin-top: 0.25rem;
}

.markdown-content :deep(blockquote) {
  border-left: 2px solid var(--colour-accents);
  padding-left: 0.75rem;
  font-style: italic;
}

.markdown-content :deep(code) {
  font-family: var(--font-mono, monospace);
  font-size: 0.75rem;
  padding: 0 0.25rem;
  border-radius: 0.25rem;
  background: var(--colour-background);
}

.markdown-content :deep(pre) {
  padding: 0.75rem;
  border-radius: 0.25rem;
  overflow-x: auto;
  background: var(--colour-background);
}

.markdown-content :deep(pre code) {
  padding: 0;
}

.markdown-content :deep(hr) {
  border-color: var(--colour-header-border);
}

.markdown-content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.75rem;
}

.markdown-content :deep(th),
.markdown-content :deep(td) {
  border: 1px solid var(--colour-header-border);
  padding: 0.375rem 0.5rem;
  text-align: left;
}

.markdown-content :deep(th) {
  font-weight: 600;
  color: var(--colour-text);
}
</style>
