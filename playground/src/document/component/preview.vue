<!-- @/document/component/preview.vue -->
<template>
  <article class="section preview">
    <Tabs
      containerClass="preview-tab"
      :tabs="tab"
      :active-tab-value="activeTab"
      :is-router-nav="false"
      @tab-click="activeTab = $event"
    >
      <template #preview>{{ t('playground.preview.render') }}</template>
      <template #ast>AST</template>
      <template #html>HTML</template>
    </Tabs>
    <div class="output-content" ref="outputContent" @scroll="handleScroll">
      <component :is="activeView" />
    </div>
  </article>
</template>

<script setup lang="ts">
import MarkdownRenderer from '@app/markdown/markdown';

import { computed, h, ref } from 'vue';
import { t } from '@fuyeor/vue-locale';
import { Tabs, type TabItem } from '@fuyeor/interactify';
import { useMarkdown } from '@app/markdown/useMarkdown';
import { useScrollSync } from '@/document/composable/useScrollSync';
import { source } from '@/document/state/source';
import { formatHtml } from '@/document/util/formatter';

const emit = defineEmits<{
  (event: 'scroll', percentage: number): void;
}>();

const { markScrollSource, isScrollFromOther } = useScrollSync();

const activeTab = ref('preview');
const outputContent = ref<HTMLElement | null>(null);

const tab: TabItem[] = [
  { value: 'preview' },
  { value: 'ast' },
  { value: 'html' },
];

const { ast, json, html } = useMarkdown(source);

const activeView = computed(() => {
  switch (activeTab.value) {
    case 'ast':
      return () => h('pre', json.value);
    case 'html':
      return () => h('pre', formattedHtml.value);
    default:
      return () => h(MarkdownRenderer, { ast: ast.value });
  }
});

const formattedHtml = computed(() => {
  if (activeTab.value !== 'html') return '';
  return formatHtml(html.value);
});

let rafId = 0;

const handleScroll = (event: Event) => {
  if (isScrollFromOther('preview')) return;

  markScrollSource('preview');

  const target = event.target as HTMLElement;
  if (rafId) return;
  rafId = window.requestAnimationFrame(() => {
    rafId = 0;
    const maxScroll = target.scrollHeight - target.clientHeight;
    const percentage = maxScroll > 0 ? target.scrollTop / maxScroll : 0;
    emit('scroll', percentage);
  });
};

const scrollToPercentage = (percentage: number) => {
  if (isScrollFromOther('textarea')) return;

  markScrollSource('textarea');

  const target = outputContent.value;
  if (!target) return;
  const maxScroll = target.scrollHeight - target.clientHeight;
  if (maxScroll > 0) target.scrollTop = maxScroll * percentage;
};

defineExpose({ scrollToPercentage, html });
</script>

<style>
.preview-tab.tab-container {
  z-index: 9;
  margin: 0;
  display: flex;
  /* 不参与剩余高度分配 */
  flex: 0 0 auto;
  position: sticky;
  border: none;
  top: 0;

  :after {
    display: none;
  }

  span {
    background-color: var(--surface-raised);
    border-radius: 24px;
    flex: none;
    min-width: 80px;
    height: auto;
    margin: 10px;
    padding: 5px 16px;
    transition: background-color 0.3s;
  }

  span:hover {
    background-color: var(--surface-top-hover);
  }

  span.active {
    display: flex;
    gap: 8px;
    margin: 0;
    font-weight: 600;
  }

  span.active::before {
    content: '';
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--color-brand);
    vertical-align: middle;
  }
}

/* 只在这一块滚动，高度由 flex 决定 */
.output-content {
  flex: 1 1 auto;
  min-height: 0;
  height: auto;
  padding: 12px 12px;
  overflow-y: auto;

  pre {
    margin: 0;
    white-space: pre-wrap;
    word-break: break-word;
  }
}

@media (width <= 768px) {
  .preview-tab.tab-container {
    top: var(--height-sticky-header);
    height: calc(var(--height-sticky-header) - 10px);
  }

  .output-content {
    padding: 6px 16px 48px 16px;
    height: stretch;
    scrollbar-width: none;
  }
}
</style>
