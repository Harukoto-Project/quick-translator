/// <reference types="vite/client" />

import type { QuickTranslatorApi } from '../../preload'

declare global {
  interface Window {
    api: QuickTranslatorApi
  }
}
