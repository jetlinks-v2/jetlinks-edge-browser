import { randomUUID } from 'node:crypto'
import { BrowserWindow, Menu, session, WebContentsView, type Session } from 'electron'
import type {
  BrowserTabState,
  BrowserToolAction,
  BrowserToolsMenuLabels,
  BrowserToolsMenuPosition,
  BrowserViewBounds
} from '../../shared/contracts'
import { ipcChannels } from '../../shared/ipc'
import { buildGatewayUserAgent, hasSameOrigin, isHttpUrl, normalizeBrowserUrl } from './browser-url'

const gatewayPartition = 'persist:edge-gateways'

interface ManagedTab {
  id: string
  view: WebContentsView
  title: string
  url: string
  loading: boolean
}

/**
 * Owns remote gateway web contents and keeps them isolated from the trusted application renderer.
 * Remote pages never receive Node.js APIs or the application's preload bridge.
 */
export class BrowserManager {
  private readonly tabs = new Map<string, ManagedTab>()
  private readonly gatewaySession: Session
  private activeTabId: string | null = null
  private attachedTabId: string | null = null
  private bounds: BrowserViewBounds = { x: 0, y: 0, width: 0, height: 0 }

  constructor(private readonly window: BrowserWindow) {
    this.gatewaySession = session.fromPartition(gatewayPartition)
    this.gatewaySession.setUserAgent(buildGatewayUserAgent(process.versions.chrome))
    this.gatewaySession.setPermissionCheckHandler((_webContents, permission) => permission === 'fullscreen')
    this.gatewaySession.setPermissionRequestHandler((_webContents, permission, callback) => {
      callback(permission === 'fullscreen')
    })
    window.webContents.on('before-input-event', (event, input) => {
      if (input.type === 'keyDown' && input.key === 'F12') {
        event.preventDefault()
        this.toggleDevTools()
      }
    })
  }

  open(rawUrl: string): BrowserTabState {
    const url = normalizeBrowserUrl(rawUrl)
    const existing = [...this.tabs.values()].find((tab) => hasSameOrigin(tab.url, url))
    if (existing) {
      this.activate(existing.id)
      return this.toState(existing)
    }

    const tab = this.createTab(new URL(url).hostname, url, true)
    void tab.view.webContents.loadURL(url).catch((error) => {
      tab.loading = false
      console.warn(`Unable to load gateway page ${url}:`, error)
      this.publishState()
    })
    return this.toState(tab)
  }

  create(): BrowserTabState {
    return this.toState(this.createTab('新标签页', '', false))
  }

  private createTab(title: string, url: string, loading: boolean): ManagedTab {
    const id = randomUUID()
    const view = new WebContentsView({
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        webSecurity: true,
        allowRunningInsecureContent: false,
        backgroundThrottling: false,
        partition: gatewayPartition
      }
    })
    const tab: ManagedTab = {
      id,
      view,
      title,
      url,
      loading
    }
    this.tabs.set(id, tab)
    this.bindTabEvents(tab)
    this.activate(id)
    return tab
  }

  close(tabId: string): void {
    const tab = this.tabs.get(tabId)
    if (!tab) {
      return
    }
    if (this.attachedTabId === tabId) {
      this.window.contentView.removeChildView(tab.view)
      this.attachedTabId = null
    }
    if (this.activeTabId === tabId) {
      this.activeTabId = null
    }
    this.tabs.delete(tabId)
    tab.view.webContents.close()

    const nextTab = this.tabs.values().next().value as ManagedTab | undefined
    if (nextTab) {
      this.activate(nextTab.id)
    } else {
      this.publishState()
    }
  }

  activate(tabId: string): void {
    const next = this.tabs.get(tabId)
    if (!next) {
      return
    }
    const current = this.attachedTabId ? this.tabs.get(this.attachedTabId) : undefined
    if (current && current.id !== next.id) {
      this.window.contentView.removeChildView(current.view)
      this.attachedTabId = null
    }
    if (this.bounds.width > 0 && this.bounds.height > 0 && this.attachedTabId !== next.id) {
      this.window.contentView.addChildView(next.view)
      this.attachedTabId = next.id
    }
    this.activeTabId = next.id
    this.applyBounds()
    this.publishState()
  }

  navigate(tabId: string, rawUrl: string): void {
    const tab = this.tabs.get(tabId)
    if (!tab) {
      return
    }
    const url = normalizeBrowserUrl(rawUrl)
    void tab.view.webContents.loadURL(url).catch((error) => {
      console.warn(`Unable to navigate gateway page to ${url}:`, error)
    })
  }

  goBack(tabId: string): void {
    const navigation = this.tabs.get(tabId)?.view.webContents.navigationHistory
    if (navigation?.canGoBack()) {
      navigation.goBack()
    }
  }

  goForward(tabId: string): void {
    const navigation = this.tabs.get(tabId)?.view.webContents.navigationHistory
    if (navigation?.canGoForward()) {
      navigation.goForward()
    }
  }

  reload(tabId: string): void {
    this.tabs.get(tabId)?.view.webContents.reload()
  }

  toggleDevTools(tabId = this.activeTabId): void {
    const contents = tabId ? this.tabs.get(tabId)?.view.webContents : undefined
    if (!contents) {
      return
    }
    if (contents.isDevToolsOpened()) {
      contents.closeDevTools()
    } else {
      contents.openDevTools({ mode: 'detach', activate: true })
    }
  }

  async clearCache(tabId: string): Promise<void> {
    const tab = this.getGatewayTab(tabId)
    await this.gatewaySession.clearCache()
    tab.view.webContents.reload()
  }

  async clearSiteData(tabId: string): Promise<void> {
    const tab = this.getGatewayTab(tabId)
    // Keep cleanup origin-scoped so clearing one gateway does not sign users out of other gateways.
    await this.gatewaySession.clearStorageData({ origin: new URL(tab.url).origin })
    tab.view.webContents.reload()
  }

  showToolsMenu(
    tabId: string,
    labels: BrowserToolsMenuLabels,
    position: BrowserToolsMenuPosition
  ): Promise<BrowserToolAction | null> {
    this.getGatewayTab(tabId)
    return new Promise((resolve) => {
      let resolved = false
      const finish = (action: BrowserToolAction | null): void => {
        if (!resolved) {
          resolved = true
          resolve(action)
        }
      }
      const menu = Menu.buildFromTemplate([
        { label: labels.clearCache, click: () => finish('clear-cache') },
        { label: labels.clearSiteData, click: () => finish('clear-site-data') },
        { type: 'separator' },
        { label: labels.devTools, accelerator: 'F12', click: () => finish('devtools') }
      ])
      const contentBounds = this.window.getContentBounds()
      menu.popup({
        window: this.window,
        x: Math.round(contentBounds.x + position.right - 240),
        y: Math.round(contentBounds.y + position.bottom),
        callback: () => finish(null)
      })
    })
  }

  setBounds(bounds: BrowserViewBounds): void {
    this.bounds = normalizeBounds(bounds)
    this.applyBounds()
  }

  dispose(): void {
    for (const tab of this.tabs.values()) {
      if (this.attachedTabId === tab.id) {
        this.window.contentView.removeChildView(tab.view)
      }
      tab.view.webContents.close()
    }
    this.tabs.clear()
    this.activeTabId = null
    this.attachedTabId = null
  }

  private bindTabEvents(tab: ManagedTab): void {
    const contents = tab.view.webContents
    contents.setWindowOpenHandler(({ url }) => {
      try {
        this.open(url)
      } catch (error) {
        console.warn(`Blocked unsupported popup URL ${url}:`, error)
      }
      return { action: 'deny' }
    })
    contents.on('will-navigate', (event, url) => {
      if (!isHttpUrl(url)) {
        event.preventDefault()
      }
    })
    contents.on('before-input-event', (event, input) => {
      if (input.type === 'keyDown' && input.key === 'F12') {
        event.preventDefault()
        this.toggleDevTools(tab.id)
      }
    })
    contents.on('did-start-loading', () => {
      tab.loading = true
      this.publishState()
    })
    contents.on('did-stop-loading', () => {
      tab.loading = false
      this.publishState()
    })
    contents.on('did-navigate', (_event, url) => {
      tab.url = url
      this.publishState()
    })
    contents.on('did-navigate-in-page', (_event, url) => {
      tab.url = url
      this.publishState()
    })
    contents.on('page-title-updated', (event, title) => {
      event.preventDefault()
      tab.title = title.trim() || (isHttpUrl(tab.url) ? new URL(tab.url).hostname : '新标签页')
      this.publishState()
    })
  }

  private getGatewayTab(tabId: string): ManagedTab {
    const tab = this.tabs.get(tabId)
    if (!tab || !isHttpUrl(tab.url)) {
      throw new Error('Gateway page is not available')
    }
    return tab
  }

  private applyBounds(): void {
    const tab = this.activeTabId ? this.tabs.get(this.activeTabId) : undefined
    if (!tab) {
      return
    }
    if (this.bounds.width === 0 || this.bounds.height === 0) {
      if (this.attachedTabId === tab.id) {
        this.window.contentView.removeChildView(tab.view)
        this.attachedTabId = null
      }
      return
    }
    if (this.attachedTabId !== tab.id) {
      this.window.contentView.addChildView(tab.view)
      this.attachedTabId = tab.id
    }
    tab.view.setBounds(this.bounds)
  }

  private publishState(): void {
    if (!this.window.isDestroyed()) {
      this.window.webContents.send(ipcChannels.browserState, this.getStates())
    }
  }

  private getStates(): BrowserTabState[] {
    return [...this.tabs.values()].map((tab) => this.toState(tab))
  }

  private toState(tab: ManagedTab): BrowserTabState {
    const navigation = tab.view.webContents.navigationHistory
    return {
      id: tab.id,
      title: tab.title,
      url: tab.url,
      loading: tab.loading,
      canGoBack: navigation.canGoBack(),
      canGoForward: navigation.canGoForward(),
      active: tab.id === this.activeTabId
    }
  }
}

function normalizeBounds(bounds: BrowserViewBounds): BrowserViewBounds {
  return {
    x: Math.max(0, Math.floor(bounds.x)),
    y: Math.max(0, Math.floor(bounds.y)),
    width: Math.max(0, Math.floor(bounds.width)),
    height: Math.max(0, Math.floor(bounds.height))
  }
}
