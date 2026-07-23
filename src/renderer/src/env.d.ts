import type { EdgeBrowserApi } from '../../shared/contracts'

declare global {
  interface Window {
    edgeBrowser: EdgeBrowserApi
  }
}

export {}
