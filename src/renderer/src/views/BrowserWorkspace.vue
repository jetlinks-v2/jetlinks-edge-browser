<template>
  <div class="browser-workspace">
    <header class="browser-titlebar">
      <a-tooltip :title="copy.backToGateways">
        <a-button type="text" class="browser-titlebar__home" @click="$emit('home')">
          <template #icon><AppstoreOutlined /></template>
          <span class="browser-titlebar__brand">{{ copy.brand }}</span>
        </a-button>
      </a-tooltip>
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
      <a-tooltip placement="top" :title="copy.moreTools">
        <a-button type="text" :disabled="!canManageBrowserData" @click="handleToolsMenu">
          <template #icon><MoreOutlined /></template>
        </a-button>
      </a-tooltip>
    </nav>

    <div ref="browserSurface" class="browser-surface" />

    <a-modal
      :open="Boolean(siteDataTab)"
      :title="copy.clearSiteDataConfirmTitle"
      :ok-text="copy.clearSiteDataConfirm"
      :cancel-text="copy.cancel"
      :ok-button-props="{ danger: true }"
      @ok="confirmClearSiteData"
      @cancel="siteDataTab = null"
    >
      <a-typography-paragraph v-if="siteDataTab">
        {{ clearSiteDataConfirmText(siteDataTab.title) }}
      </a-typography-paragraph>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  AppstoreOutlined,
  ArrowLeftOutlined,
  ArrowRightOutlined,
  GlobalOutlined,
  MoreOutlined,
  ReloadOutlined
} from '@ant-design/icons-vue'
import type {
  BrowserTabState,
  BrowserToolAction,
  BrowserToolsMenuLabels,
  BrowserToolsMenuPosition,
  BrowserViewBounds
} from '../../../shared/contracts'
import { clearSiteDataConfirmText, copy } from '../copy'

const props = defineProps<{
  tabs: BrowserTabState[]
  openToolsMenu: (
    tabId: string,
    labels: BrowserToolsMenuLabels,
    position: BrowserToolsMenuPosition
  ) => Promise<BrowserToolAction | null>
}>()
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
  clearCache: [tabId: string]
  clearSiteData: [tabId: string]
  bounds: [bounds: BrowserViewBounds]
}>()

const browserSurface = ref<HTMLElement | null>(null)
const address = ref('')
const siteDataTab = ref<BrowserTabState | null>(null)
const activeTab = computed(() => props.tabs.find((tab) => tab.active) ?? props.tabs[0])
const canManageBrowserData = computed(() => Boolean(activeTab.value?.url))
const browserOverlayOpen = computed(() => Boolean(siteDataTab.value))
const toolsMenuLabels: BrowserToolsMenuLabels = {
  devTools: copy.devTools,
  clearCache: copy.clearCache,
  clearSiteData: copy.clearSiteData
}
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

watch(browserOverlayOpen, async (open) => {
  if (open) {
    emit('bounds', { x: 0, y: 0, width: 0, height: 0 })
    return
  }
  await nextTick()
  syncBounds()
})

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

async function handleToolsMenu(event: MouseEvent): Promise<void> {
  const tab = activeTab.value
  if (!tab) {
    return
  }
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const action = await props.openToolsMenu(tab.id, toolsMenuLabels, {
    right: rect.right,
    bottom: rect.bottom
  })
  if (action === 'devtools') {
    emit('devtools', tab.id)
  } else if (action === 'clear-cache') {
    emit('clearCache', tab.id)
  } else if (action === 'clear-site-data') {
    siteDataTab.value = tab
  }
}

function confirmClearSiteData(): void {
  const tabId = siteDataTab.value?.id
  siteDataTab.value = null
  if (tabId) {
    emit('clearSiteData', tabId)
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
