// @app/markdown/useMarkdown.ts
import { computed, toValue, type MaybeRefOrGetter } from 'vue';
import { createMarkdownParser, render, type ASTNode } from '@ffm/parser';

// full preset：latex + twemoji + highlight + mermaid + abc + smiles
const parser = createMarkdownParser();

// 将 source 解析为 ast / json / html，供渲染与调试视图共用同一份解析结果
export function useMarkdown(source: MaybeRefOrGetter<string>) {
  const ast = computed<ASTNode[]>(() => parser(toValue(source)));
  const json = computed(() => JSON.stringify(ast.value, null, 2));
  const html = computed(() => render(ast.value));
  return { ast, json, html };
}
