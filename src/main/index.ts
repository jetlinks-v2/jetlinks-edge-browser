import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { app, BrowserWindow, shell } from 'electron'
import { registerMainServices, type MainServices } from './ipc'

// Electron includes Chromium's Windows HEVC hardware path; keep the feature explicit for embedded gateway pages.
app.commandLine.appendSwitch('enable-features', 'PlatformHEVCDecoderSupport')

let services: MainServices | null = null
const currentDirectory = dirname(fileURLToPath(import.meta.url))

async function createWindow(): Promise<void> {
  const rendererFile = join(currentDirectory, '../renderer/index.html')
  const iconFile = join(currentDirectory, '../../build/icon.png')
  const developmentUrl = process.env.ELECTRON_RENDERER_URL
  const window = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    autoHideMenuBar: true,
    icon: iconFile,
    title: 'JetLinks Edge Browser',
    backgroundColor: '#f5f7fa',
    webPreferences: {
      preload: join(currentDirectory, '../preload/index.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    }
  })
  services = registerMainServices(window)

  window.on('ready-to-show', () => window.show())
  window.once('close', () => {
    services?.dispose()
    services = null
  })
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) {
      void shell.openExternal(url)
    }
    return { action: 'deny' }
  })
  window.webContents.on('will-navigate', (event, url) => {
    if (!isTrustedRendererNavigation(url, developmentUrl, rendererFile)) {
      event.preventDefault()
    }
  })

  if (developmentUrl) {
    await window.loadURL(developmentUrl)
  } else {
    await window.loadFile(rendererFile)
  }
}

function isTrustedRendererNavigation(url: string, developmentUrl: string | undefined, rendererFile: string): boolean {
  try {
    const target = new URL(url)
    if (developmentUrl) {
      return target.origin === new URL(developmentUrl).origin
    }
    return target.protocol === 'file:' && fileURLToPath(target) === rendererFile
  } catch {
    return false
  }
}

app.whenReady().then(async () => {
  await createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      void createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
