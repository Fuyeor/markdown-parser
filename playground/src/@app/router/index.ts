// @/router/index.ts
import { createRouter, RouterView, type RouteRecord } from '@fuyeor/vue-router';
import { useTransitionBar } from '@fuyeor/interactify';
import { useLocaleStore, supportedLocaleRegex } from '@fuyeor/commons';

const { start, done } = useTransitionBar();

const appRoutes: Array<RouteRecord> = [
  {
    // flavored.fuyeor.com/
    path: '',
    name: 'Home',
    component: () => import('@/home/index.vue'),
    meta: {
      overrideTitle: ['site.name', '/', 'home'],
    },
  },
  {
    // flavored.fuyeor.com/document
    // flavored.fuyeor.com/document/:id
    // The optional segment uses URLPattern syntax required by @fuyeor/vue-router.
    path: 'document{/:id}?',
    name: 'Document',
    component: () => import('@/document/index.vue'),
    props: (route) => ({
      mode: route.query.mode,
    }),
    meta: { titleKey: 'playground' },
  },
  {
    // flavored.fuyeor.com/document/deleted
    path: 'document/deleted',
    name: 'Document.Deleted',
    component: () => import('@/document/deleted.vue'),
    meta: { titleKey: 'document.deleted' },
  },
  {
    // flavored.fuyeor.com/proposal
    path: 'proposal{/:id}?',
    name: 'Proposal',
    component: () => import('@/proposal/index.vue'),
    props: true,
    meta: { areaKey: 'proposal' },
  },
  {
    // flavored.fuyeor.com/option
    path: 'option',
    name: 'Option',
    component: () => import('@/option/index.vue'),
    meta: {
      isModal: true,
      areaKey: 'option',
      titleKey: 'option',
    },
    children: [
      {
        // flavored.fuyeor.com/option/general
        path: 'general',
        name: 'Option.General',
        component: () => import('@/option/general.vue'),
        meta: { titleKey: 'option.general' },
      },
      {
        // flavored.fuyeor.com/option/editor
        path: 'editor',
        name: 'Option.Editor',
        component: () => import('@/option/editor.vue'),
        meta: { titleKey: 'option.editor' },
      },
      {
        // flavored.fuyeor.com/option/document
        path: 'document',
        name: 'Option.Document',
        component: () => import('@/option/document.vue'),
        meta: { titleKey: 'option.document' },
      },
    ],
  },
];

// root router
const routes: Array<RouteRecord> = [
  {
    // optional locale prefix wrapper, only allows supported locales
    path: `{/:locale(${supportedLocaleRegex})}?`,
    component: RouterView,
    // 将所有应用路由放入 children
    // 注意：子路由的 path 如果不以 / 开头，会拼接在父路由后面
    // 例如：/en/thought/123 或 /thought/123
    children: appRoutes,
  },

  // 404 路由必须放在最外层，且在最后
  // 如果 URL 是 /xx/thought/123 (不支持的语言)，正则匹配失败，会落到这里
  {
    path: '/*', // 通配符路由，捕获所有未匹配的路径
    name: 'NotFound',
    component: () =>
      import('@fuyeor/interactify/views').then((m) => m.NotFoundView),
    meta: {
      titleKey: 'notFound.title',
    },
  },
];

// 创建路由实例
const router = createRouter({ routes });

// 路由守卫
router.beforeEach(async (to) => {
  // 启动顶部进度条
  start();

  // 获取语言 store
  const localeStore = useLocaleStore();

  // 从路由参数中获取 locale (例如 'en' 或 undefined)
  const routeLocale = to.params.locale as string | undefined;

  // 如果没有语言参数就添加语言
  if (!routeLocale) {
    return {
      name: to.name,
      params: { ...to.params, locale: localeStore.locale },
      query: to.query,
      hash: to.hash,
      replace: true,
    };
  }

  // Load the route locale before rendering so all translated components stay in sync.
  await localeStore.setLocale(routeLocale);

  // 如果代码能执行到这里，说明所有检查都通过了，允许导航
  return true;
});

router.afterEach(() => {
  done();
});

router.onError(() => {
  done();
});

export default router;
