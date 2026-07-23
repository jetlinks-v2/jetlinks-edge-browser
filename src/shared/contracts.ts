export type DiscoverySource = 'multicast' | 'tcp-scan'

export interface NetworkInterfaceInfo {
  name: string
  address: string
  cidr: string
  prefix: number
}

export interface ScanSubnet {
  cidr: string
  source: 'interface' | 'route'
  interfaceName?: string
}

export interface EdgeAgent {
  id: string
  hostname: string
  addresses: string[]
  httpPort: number
  managementUrl: string
  metadata: Record<string, unknown>
  sources: DiscoverySource[]
  foundAt: number
}

export interface ScanStartedEvent {
  interfaces: NetworkInterfaceInfo[]
  subnets: ScanSubnet[]
  totalHosts: number
}

export interface ScanProgressEvent {
  scanned: number
  total: number
  subnet?: string
}

export interface ScanCompleteEvent {
  agents: EdgeAgent[]
  scannedHosts: number
  durationMs: number
}

export interface ScanErrorEvent {
  message: string
}

export interface BrowserTabState {
  id: string
  title: string
  url: string
  loading: boolean
  canGoBack: boolean
  canGoForward: boolean
  active: boolean
}

export interface BrowserViewBounds {
  x: number
  y: number
  width: number
  height: number
}

export type BrowserToolAction = 'devtools' | 'clear-cache' | 'clear-site-data'

export interface BrowserToolsMenuLabels {
  devTools: string
  clearCache: string
  clearSiteData: string
}

export interface BrowserToolsMenuPosition {
  right: number
  bottom: number
}

export interface HevcSupport {
  supported: boolean
  mse: boolean
  canPlayType: boolean
  hardwarePreferred: boolean
}

export interface EdgeBrowserApi {
  discovery: {
    start(): Promise<void>
    stop(): Promise<void>
    getAgents(): Promise<EdgeAgent[]>
    onStarted(listener: (event: ScanStartedEvent) => void): () => void
    onProgress(listener: (event: ScanProgressEvent) => void): () => void
    onAgent(listener: (agent: EdgeAgent) => void): () => void
    onComplete(listener: (event: ScanCompleteEvent) => void): () => void
    onError(listener: (event: ScanErrorEvent) => void): () => void
  }
  browser: {
    create(): Promise<BrowserTabState>
    open(url: string): Promise<BrowserTabState>
    close(tabId: string): Promise<void>
    activate(tabId: string): Promise<void>
    navigate(tabId: string, url: string): Promise<void>
    goBack(tabId: string): Promise<void>
    goForward(tabId: string): Promise<void>
    reload(tabId: string): Promise<void>
    toggleDevTools(tabId?: string): Promise<void>
    clearCache(tabId: string): Promise<void>
    clearSiteData(tabId: string): Promise<void>
    showToolsMenu(
      tabId: string,
      labels: BrowserToolsMenuLabels,
      position: BrowserToolsMenuPosition
    ): Promise<BrowserToolAction | null>
    setBounds(bounds: BrowserViewBounds): Promise<void>
    onState(listener: (tabs: BrowserTabState[]) => void): () => void
  }
  media: {
    getHevcSupport(): Promise<HevcSupport>
  }
}
