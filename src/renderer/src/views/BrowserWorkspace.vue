<template>
  <div class="browser-workspace">
    <header class="browser-titlebar">
      <a-tooltip :title="copy.backToGateways">
        <a-button type="text" class="browser-titlebar__home" @click="$emit('home')">
          <template #icon><AppstoreOutlined /></template>
        </a-button>
      </a-tooltip>
      <span class="browser-titlebar__brand">{{ copy.brand }}</span>
      <a-tabs
        class="browser-tabs"
        type="editable-card"
        :active-key="activeTab?.id"
        @change="handleActivate"
        @edit="handleEdit"
      >
        <a-tab-pane v-for="tab in tabs" :key="tab.id" :closable="true">
          <template #tab>
            <a-spin v-if="tab.loading" size="small" />
            <span class="browser-tab__title">{{ tab.title }}</span>
          </template>
        </a-tab-pane>
      </a-tabs>
    </header>

    <nav class="browser-toolbar" aria-label="浏览器导航">
      <a-space :size="2">
        <a-tooltip :title="copy.back">
          <a-button type="text" :disabled="!activeTab?.canGoBack" @click="activeTab && $emit('back', activeTab.id)">
            <template #icon><ArrowLeftOutlined /></template>
          </a-button>
        </a-tooltip>
        <a-tooltip :title="copy.forward">
          <a-button
            type="text"
            :disabled="!activeTab?.canGoForward"
            @click="activeTab && $emit('forward', activeTab.id)"
          >
            <template #icon><ArrowRightOutlined /></template>
          </a-button>
        </a-tooltip>
        <a-tooltip :title="copy.reload">
          <a-button type="text" :loading="activeTab?.loading" @click="activeTab && $emit('reload', activeTab.id)">
            <template #icon><ReloadOutlined /></template>
          </a-button>
        </a-tooltip>
      </a-space>
      <a-input
        v-model:value="address"
        class="browser-address"
        :placeholder="copy.addressPlaceholder"
        @press-enter="navigate"
      >
        <template #prefix><GlobalOutlined /></template>
      </a-input>
      <a-tooltip :title="copy.devTools">
        <a-button type="text" :disabled="!activeTab" @click="activeTab && $emit('devtools', activeTab.id)">
          <template #icon><CodeOutlined /></template>
        </a-button>
      </a-tooltip>
    </nav>

    <div ref="browserSurface" class="browser-surface" />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  AppstoreOutlined,
  ArrowLeftOutlined,
  ArrowRightOutlined,
  CodeOutlined,
  GlobalOutlined,
  ReloadOutlined
} from '@ant-design/icons-vue'
import type { BrowserTabState, BrowserViewBounds } from '../../../shared/contracts'
import { copy } from '../copy'

const props = defineProps<{ tabs: BrowserTabState[] }>()
const emit = defineEmits<{
  home: []
  create: []
  close: [tabId: string]
  activate: [tabId: string]
  navigate: [tabId: string, url: string]
  back: [tabId: string]
  forward: [tabId: string]
  reload: [tabId: string]
  devtools: [tabId: string]
  bounds: [bounds: BrowserViewBounds]
}>()

const browserSurface = ref<HTMLElement | null>(null)
const address = ref('')
const activeTab = computed(() => props.tabs.find((tab) => tab.active) ?? props.tabs[0])
let resizeObserver: ResizeObserver | null = null

watch(
  () => activeTab.value?.url,
  (url) => {
    address.value = url ?? ''
  },
  { immediate: true }
)

watch(
  () => props.tabs.length,
  (length) => {
    if (length === 0) {
      emit('home')
    }
  }
)

onMounted(async () => {
  await nextTick()
  resizeObserver = new ResizeObserver(syncBounds)
  if (browserSurface.value) {
    resizeObserver.observe(browserSurface.value)
  }
  window.addEventListener('resize', syncBounds)
  syncBounds()
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  window.removeEventListener('resize', syncBounds)
  emit('bounds', { x: 0, y: 0, width: 0, height: 0 })
})

function handleActivate(tabId: string | number): void {
  emit('activate', String(tabId))
}

function handleEdit(tabId: string | number, action: 'add' | 'remove'): void {
  if (action === 'add') {
    emit('create')
  } else {
    emit('close', String(tabId))
  }
}

function navigate(): void {
  if (activeTab.value && address.value.trim()) {
    emit('navigate', activeTab.value.id, address.value.trim())
  }
}

function syncBounds(): void {
  const rect = browserSurface.value?.getBoundingClientRect()
  if (!rect) {
    return
  }
  emit('bounds', {
    x: rect.x,
    y: rect.y,
    width: rect.width,
    height: rect.height
  })
}
</script>
