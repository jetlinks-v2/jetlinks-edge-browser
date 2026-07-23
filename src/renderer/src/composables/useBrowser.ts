import { onBeforeUnmount, onMounted, ref } from 'vue'
import type {
  BrowserTabState,
  BrowserToolsMenuLabels,
  BrowserToolsMenuPosition,
  BrowserViewBounds
} from '../../../shared/contracts'

export function useBrowser() {
  const tabs = ref<BrowserTabState[]>([])
  let disposeStateListener: (() => void) | null = null

  onMounted(() => {
    disposeStateListener = window.edgeBrowser.browser.onState((nextTabs) => {
      tabs.value = nextTabs
    })
  })

  onBeforeUnmount(() => disposeStateListener?.())

  async function open(url: string): Promise<void> {
    const tab = await window.edgeBrowser.browser.open(url)
    if (!tabs.value.some((item) => item.id === tab.id)) {
      tabs.value = [...tabs.value, tab]
    }
  }

  async function create(): Promise<void> {
    const tab = await window.edgeBrowser.browser.create()
    if (!tabs.value.some((item) => item.id === tab.id)) {
      tabs.value = [...tabs.value, tab]
    }
  }

  return {
    tabs,
    create,
    open,
    close: (tabId: string) => window.edgeBrowser.browser.close(tabId),
    activate: (tabId: string) => window.edgeBrowser.browser.activate(tabId),
    navigate: (tabId: string, url: string) => window.edgeBrowser.browser.navigate(tabId, url),
    goBack: (tabId: string) => window.edgeBrowser.browser.goBack(tabId),
    goForward: (tabId: string) => window.edgeBrowser.browser.goForward(tabId),
    reload: (tabId: string) => window.edgeBrowser.browser.reload(tabId),
    toggleDevTools: (tabId?: string) => window.edgeBrowser.browser.toggleDevTools(tabId),
    clearCache: (tabId: string) => window.edgeBrowser.browser.clearCache(tabId),
    clearSiteData: (tabId: string) => window.edgeBrowser.browser.clearSiteData(tabId),
    showToolsMenu: (tabId: string, labels: BrowserToolsMenuLabels, position: BrowserToolsMenuPosition) =>
      window.edgeBrowser.browser.showToolsMenu(tabId, labels, position),
    setBounds: (bounds: BrowserViewBounds) => window.edgeBrowser.browser.setBounds(bounds)
  }
}
