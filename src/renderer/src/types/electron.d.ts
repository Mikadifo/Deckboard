import type { ElectronAPI } from '@electron-toolkit/preload'

export interface ButtonAction {
  type: 'none' | 'open-url' | 'launch-app' | 'type-text' | 'play-sound' | 'run-command'
  label: string
  value: string
  process?: string
}

export interface ActionsConfig {
  actions: Record<string, ButtonAction>
}

export interface HIDInfo {
  path: string
  manufacturer?: string
  product?: string
  vendorId: number
  productId: number
  serialNumber?: string
}

export interface HIDConnectionResult {
  success: boolean
  path: string
}

declare global {
  interface Window {
    electron: ElectronAPI

    api: {
      hid: {
        list: () => Promise<HIDInfo[]>

        connect: (path: string) => Promise<HIDConnectionResult>

        disconnect: () => Promise<{ success: boolean }>

        onButtonPressed: (callback: (button: string) => void) => () => void

        onStatusChanged: (callback: (status: string) => void) => () => void

        onError: (callback: (error: string) => void) => () => void
      }

      actions: {
        get: () => Promise<ActionsConfig>

        update: (buttonId: string, action: ButtonAction) => Promise<ActionsConfig>
      }
    }
  }
}

export {}
