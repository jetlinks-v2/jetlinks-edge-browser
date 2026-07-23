import { BrowserWindow, ipcMain, type IpcMainInvokeEvent } from 'electron'
import type { BrowserToolsMenuLabels, BrowserToolsMenuPosition, BrowserViewBounds } from '../shared/contracts'
import { ipcChannels } from '../shared/ipc'
import { BrowserManager } from './browser/browser-manager'
import { EdgeDiscoveryScanner } from './discovery/scanner'

export interface MainServices {
  browserManager: BrowserManager
  scanner: EdgeDiscoveryScanner
  dispose(): void
}

export function registerMainServices(window: BrowserWindow): MainServices {
  const scanner = new EdgeDiscoveryScanner()
  const browserManager = new BrowserManager(window)

  scanner.on('started', (event) => window.webContents.send(ipcChannels.discoveryStarted, event))
  scanner.on('progress', (event) => window.webContents.send(ipcChannels.discoveryProgress, event))
  scanner.on('agent', (event) => window.webContents.send(ipcChannels.discoveryAgent, event))
  scanner.on('complete', (event) => window.webContents.send(ipcChannels.discoveryComplete, event))
  scanner.on('error', (event) => window.webContents.send(ipcChannels.discoveryError, event))

  ipcMain.handle(ipcChannels.discoveryStart, (event) => {
    assertTrustedSender(event, window)
    return scanner.start()
  })
  ipcMain.handle(ipcChannels.discoveryStop, (event) => {
    assertTrustedSender(event, window)
    scanner.stop()
  })
  ipcMain.handle(ipcChannels.discoveryGetAgents, (event) => {
    assertTrustedSender(event, window)
    return scanner.getAgents()
  })
  ipcMain.handle(ipcChannels.browserCreate, (event) => {
    assertTrustedSender(event, window)
    return browserManager.create()
  })
  ipcMain.handle(ipcChannels.browserOpen, (event, url: string) => {
    assertTrustedSender(event, window)
    return browserManager.open(url)
  })
  ipcMain.handle(ipcChannels.browserClose, (event, tabId: string) => {
    assertTrustedSender(event, window)
    browserManager.close(tabId)
  })
  ipcMain.handle(ipcChannels.browserActivate, (event, tabId: string) => {
    assertTrustedSender(event, window)
    browserManager.activate(tabId)
  })
  ipcMain.handle(ipcChannels.browserNavigate, (event, tabId: string, url: string) => {
    assertTrustedSender(event, window)
    browserManager.navigate(tabId, url)
  })
  ipcMain.handle(ipcChannels.browserBack, (event, tabId: string) => {
    assertTrustedSender(event, window)
    browserManager.goBack(tabId)
  })
  ipcMain.handle(ipcChannels.browserForward, (event, tabId: string) => {
    assertTrustedSender(event, window)
    browserManager.goForward(tabId)
  })
  ipcMain.handle(ipcChannels.browserReload, (event, tabId: string) => {
    assertTrustedSender(event, window)
    browserManager.reload(tabId)
  })
  ipcMain.handle(ipcChannels.browserToggleDevTools, (event, tabId?: string) => {
    assertTrustedSender(event, window)
    browserManager.toggleDevTools(tabId)
  })
  ipcMain.handle(ipcChannels.browserClearCache, (event, tabId: string) => {
    assertTrustedSender(event, window)
    return browserManager.clearCache(tabId)
  })
  ipcMain.handle(ipcChannels.browserClearSiteData, (event, tabId: string) => {
    assertTrustedSender(event, window)
    return browserManager.clearSiteData(tabId)
  })
  ipcMain.handle(
    ipcChannels.browserShowToolsMenu,
    (event, tabId: string, labels: BrowserToolsMenuLabels, position: BrowserToolsMenuPosition) => {
      assertTrustedSender(event, window)
      return browserManager.showToolsMenu(tabId, labels, position)
    }
  )
  ipcMain.handle(ipcChannels.browserSetBounds, (event, bounds: BrowserViewBounds) => {
    assertTrustedSender(event, window)
    browserManager.setBounds(bounds)
  })

  const handledChannels = [
    ipcChannels.discoveryStart,
    ipcChannels.discoveryStop,
    ipcChannels.discoveryGetAgents,
    ipcChannels.browserCreate,
    ipcChannels.browserOpen,
    ipcChannels.browserClose,
    ipcChannels.browserActivate,
    ipcChannels.browserNavigate,
    ipcChannels.browserBack,
    ipcChannels.browserForward,
    ipcChannels.browserReload,
    ipcChannels.browserToggleDevTools,
    ipcChannels.browserClearCache,
    ipcChannels.browserClearSiteData,
    ipcChannels.browserShowToolsMenu,
    ipcChannels.browserSetBounds
  ]

  return {
    browserManager,
    scanner,
    dispose(): void {
      scanner.stop()
      browserManager.dispose()
      handledChannels.forEach((channel) => ipcMain.removeHandler(channel))
    }
  }
}

function assertTrustedSender(event: IpcMainInvokeEvent, window: BrowserWindow): void {
  if (event.sender !== window.webContents) {
    throw new Error('Blocked IPC request from an untrusted web contents')
  }
}
