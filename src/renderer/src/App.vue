<template>
  <a-config-provider :theme="theme">
    <DiscoveryView
      v-if="screen === 'discovery'"
      :agents="discovery.agents.value"
      :interfaces="discovery.interfaces.value"
      :subnets="discovery.subnets.value"
      :scanning="discovery.scanning.value"
      :scanned-hosts="discovery.scannedHosts.value"
      :total-hosts="discovery.totalHosts.value"
      :duration-ms="discovery.durationMs.value"
      :progress="discovery.progress.value"
      :error="discovery.error.value"
      :hevc-support="discovery.hevcSupport.value"
      :open-pages-count="browser.tabs.value.length"
      @scan="discovery.start"
      @stop="discovery.stop"
      @open="openGateway"
      @resume="showBrowser"
    />
    <BrowserWorkspace
      v-else
      :tabs="browser.tabs.value"
      :open-tools-menu="browser.showToolsMenu"
      @home="showDiscovery"
      @create="browser.create"
      @close="browser.close"
      @activate="browser.activate"
      @navigate="browser.navigate"
      @back="browser.goBack"
      @forward="browser.goForward"
      @reload="browser.reload"
      @devtools="browser.toggleDevTools"
      @clear-cache="clearGatewayCache"
      @clear-site-data="clearGatewaySiteData"
      @bounds="browser.setBounds"
    />
  </a-config-provider>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { message } from 'ant-design-vue'
import type { ThemeConfig } from 'ant-design-vue/es/config-provider/context'
import type { EdgeAgent } from '../../shared/contracts'
import { useBrowser } from './composables/useBrowser'
import { useDiscovery } from './composables/useDiscovery'
import { copy, siteDataClearedText } from './copy'
import BrowserWorkspace from './views/BrowserWorkspace.vue'
import DiscoveryView from './views/DiscoveryView.vue'

const screen = ref<'discovery' | 'browser'>('discovery')
const discovery = useDiscovery()
const browser = useBrowser()

const theme: ThemeConfig = {
  token: {
    colorPrimary: '#1677ff',
    colorSuccess: '#389e0d',
    colorWarning: '#d48806',
    colorError: '#cf1322',
    colorText: '#1f2937',
    colorTextSecondary: '#667085',
    colorBorder: '#dfe3e8',
    colorBgLayout: '#f5f7fa',
    borderRadius: 6,
    fontSize: 14
  }
}

async function openGateway(agent: EdgeAgent): Promise<void> {
  await browser.open(agent.managementUrl)
  screen.value = 'browser'
}

async function showDiscovery(): Promise<void> {
  await browser.setBounds({ x: 0, y: 0, width: 0, height: 0 })
  screen.value = 'discovery'
}

async function showBrowser(): Promise<void> {
  const tab = browser.tabs.value.find((item) => item.active) ?? browser.tabs.value[0]
  if (!tab) {
    return
  }
  await browser.activate(tab.id)
  screen.value = 'browser'
}

async function clearGatewayCache(tabId: string): Promise<void> {
  try {
    await browser.clearCache(tabId)
    message.success(copy.cacheCleared)
  } catch {
    message.error(copy.cacheClearFailed)
  }
}

async function clearGatewaySiteData(tabId: string): Promise<void> {
  const tab = browser.tabs.value.find((item) => item.id === tabId)
  if (!tab) {
    return
  }
  try {
    await browser.clearSiteData(tabId)
    message.success(siteDataClearedText(tab.title))
  } catch {
    message.error(copy.siteDataClearFailed)
  }
}
</script>
