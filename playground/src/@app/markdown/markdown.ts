// @app/markdown/markdown.ts
import { defineComponent, h, nextTick, ref, watch, type PropType } from 'vue';
import { getCdnLibraryUrl } from '@fuyeor/commons';
import type { ASTNode, AsyncRenderer } from '@ffm/parser';
import {
  hydrate,
  createHighlight,
  createLatex,
  createMermaid,
  createSmiles,
  createAbc,
} from '@ffm/parser/plugin';
import { renderToVue } from '@ffm/vue-renderer';

// 异步渲染器：CDN 地址由 playground 提供，parser 本身不携带任何 CDN 常量
const asyncRenderer: readonly AsyncRenderer[] = [
  createHighlight({
    script: getCdnLibraryUrl('highlight.js/11.11.1/es/core.min.js'),
    language: (lang) =>
      getCdnLibraryUrl(`highlight.js/11.11.1/languages/${lang}.min.js`),
    style: ['https://deliver.fuyeor.net/@fu/styles/highlight.min.css'],
  }),
  createLatex({
    script: getCdnLibraryUrl('KaTeX/0.16.9/katex.min.js'),
    style: [getCdnLibraryUrl('KaTeX/0.16.9/katex.min.css')],
  }),
  createMermaid({
    script: getCdnLibraryUrl('mermaid/10.9.0/mermaid.min.js'),
  }),
  createSmiles({
    endpoint: 'https://chemistry.fuyeor.net/v1/depict',
  }),
  createAbc({
    script: getCdnLibraryUrl('abcjs/6.5.2/abcjs-basic-min.js'),
  }),
];

// 将 AST 渲染为 DOM 并水合异步节点；根节点即 .markdown-rendered，不额外包裹层级
export default defineComponent({
  props: {
    ast: { type: Array as PropType<ASTNode[]>, required: true },
  },
  setup(props) {
    const renderVersion = ref(0);
    const root = ref<HTMLElement | null>(null);

    // 当输入内容改变、重新生成 AST 时，版本号 +1
    watch(
      () => props.ast,
      () => {
        renderVersion.value++;
      },
    );

    // ast 或 tab 变化后水合异步节点（KaTeX / Mermaid / ABC / SMILES / hljs）
    watch(
      () => props.ast,
      () => {
        nextTick(async () => {
          const element = root.value;
          if (!element) return;
          // Vue diff 会更新 textContent，但不会清除 hydrate 打的 rendered 标志；
          // 保留旧标志会导致 hydrate 跳过已更新的节点，SVG 残留
          for (const node of element.querySelectorAll<HTMLElement>(
            '[data-ffm-rendered]',
          ))
            delete node.dataset.ffmRendered;
          await hydrate(element, asyncRenderer);
        });
      },
      { immediate: true },
    );

    return () =>
      h(
        'div',
        {
          class: 'markdown-rendered',
          key: renderVersion.value,
          ref: root,
        },
        renderToVue(props.ast),
      );
  },
});
