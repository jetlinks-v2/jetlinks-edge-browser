import { contextBridge, ipcRenderer } from 'electron'
import type {
  BrowserTabState,
  BrowserToolsMenuLabels,
  BrowserToolsMenuPosition,
  BrowserViewBounds,
  EdgeAgent,
  EdgeBrowserApi,
  HevcSupport,
  ScanCompleteEvent,
  ScanErrorEvent,
  ScanProgressEvent,
  ScanStartedEvent
} from '../shared/contracts'
import { ipcChannels } from '../shared/ipc'

function subscribe<T>(channel: string, listener: (event: T) => void): () => void {
  const wrapped = (_event: Electron.IpcRendererEvent, value: T): void => listener(value)
  ipcRenderer.on(channel, wrapped)
  return () => ipcRenderer.removeListener(channel, wrapped)
}

const api: EdgeBrowserApi = {
  discovery: {
    start: () => ipcRenderer.invoke(ipcChannels.discoveryStart),
    stop: () => ipcRenderer.invoke(ipcChannels.discoveryStop),
    getAgents: () => ipcRenderer.invoke(ipcChannels.discoveryGetAgents) as Promise<EdgeAgent[]>,
    onStarted: (listener: (event: ScanStartedEvent) => void) =>
      subscribe(ipcChannels.discoveryStarted, listener),
    onProgress: (listener: (event: ScanProgressEvent) => void) =>
      subscribe(ipcChannels.discoveryProgress, listener),
    onAgent: (listener: (agent: EdgeAgent) => void) => subscribe(ipcChannels.discoveryAgent, listener),
    onComplete: (listener: (event: ScanCompleteEvent) => void) =>
      subscribe(ipcChannels.discoveryComplete, listener),
    onError: (listener: (event: ScanErrorEvent) => void) => subscribe(ipcChannels.discoveryError, listener)
  },
  browser: {
    create: () => ipcRenderer.invoke(ipcChannels.browserCreate) as Promise<BrowserTabState>,
    open: (url: string) => ipcRenderer.invoke(ipcChannels.browserOpen, url) as Promise<BrowserTabState>,
    close: (tabId: string) => ipcRenderer.invoke(ipcChannels.browserClose, tabId),
    activate: (tabId: string) => ipcRenderer.invoke(ipcChannels.browserActivate, tabId),
    navigate: (tabId: string, url: string) => ipcRenderer.invoke(ipcChannels.browserNavigate, tabId, url),
    goBack: (tabId: string) => ipcRenderer.invoke(ipcChannels.browserBack, tabId),
    goForward: (tabId: string) => ipcRenderer.invoke(ipcChannels.browserForward, tabId),
    reload: (tabId: string) => ipcRenderer.invoke(ipcChannels.browserReload, tabId),
    toggleDevTools: (tabId?: string) => ipcRenderer.invoke(ipcChannels.browserToggleDevTools, tabId),
    clearCache: (tabId: string) => ipcRenderer.invoke(ipcChannels.browserClearCache, tabId),
    clearSiteData: (tabId: string) => ipcRenderer.invoke(ipcChannels.browserClearSiteData, tabId),
    showToolsMenu: (tabId: string, labels: BrowserToolsMenuLabels, position: BrowserToolsMenuPosition) =>
      ipcRenderer.invoke(ipcChannels.browserShowToolsMenu, tabId, labels, position),
    setBounds: (bounds: BrowserViewBounds) => ipcRenderer.invoke(ipcChannels.browserSetBounds, bounds),
    onState: (listener: (tabs: BrowserTabState[]) => void) => subscribe(ipcChannels.browserState, listener)
  },
  media: {
    getHevcSupport: detectHevcSupport
  }
}

contextBridge.exposeInMainWorld('edgeBrowser', api)

async function detectHevcSupport(): Promise<HevcSupport> {
  const contentTypes = [
    'video/mp4; codecs="hev1.1.6.L120.90"',
    'video/mp4; codecs="hvc1.1.6.L120.90"'
  ]
  const mse =
    typeof MediaSource !== 'undefined' && contentTypes.some((contentType) => MediaSource.isTypeSupported(contentType))
  const video = document.createElement('video')
  const canPlayType = contentTypes.some((contentType) => video.canPlayType(contentType) !== '')
  const decodingResults = await Promise.all(
    contentTypes.map(async (contentType) => {
      try {
        return await navigator.mediaCapabilities.decodingInfo({
          type: 'media-source',
          video: {
            contentType,
            width: 1920,
            height: 1080,
            bitrate: 4_000_000,
            framerate: 30
          }
        })
      } catch {
        return null
      }
    })
  )
  const hardwarePreferred = decodingResults.some(
    (result) => result?.supported && result.smooth && result.powerEfficient
  )

  return {
    supported: mse || canPlayType,
    mse,
    canPlayType,
    hardwarePreferred
  }
}
