<!-- @app/component/left.vue -->
<template>
  <left-sidebar>
    <template #nav>
      <router-link class="nav-item" :to="{ name: 'Home' }">
        <img :src="getIconUrl('home')" class="nav-icon" alt="" />
        <p class="nav-text">{{ t('home') }}</p>
      </router-link>

      <router-link
        class="nav-item"
        :to="{ name: 'Document', params: { id: undefined } }"
      >
        <img :src="getIconUrl('palette')" class="nav-icon" alt="" />
        <p class="nav-text">{{ t('playground') }}</p>
      </router-link>

      <document-history />

      <router-link
        class="nav-item"
        :to="{ name: 'Proposal', params: { id: undefined } }"
      >
        <img :src="getIconUrl('chart')" class="nav-icon" alt="" />
        <p class="nav-text">{{ t('proposal') }}</p>
      </router-link>
    </template>
  </left-sidebar>
</template>

<script setup lang="ts">
import DocumentHistory from '@/document/component/history.vue';

import { t } from '@fuyeor/vue-locale';
import { getIconUrl } from '@fuyeor/commons';
import { LeftSidebar } from '@fuyeor/interactify';
</script>

<style>
.left-sidebar {
  .nav p {
    font-size: 1.25rem;
  }

  .nav img {
    width: 1.75rem;
  }
}
</style>
