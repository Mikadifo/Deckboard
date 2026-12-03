import type { ElectronAPI } from '@electron-toolkit/preload'

export interface ButtonAction {
  type: 'none' | 'open-url' | 'launch-app' | 'type-text' | 'play-sound' | 'run-command'
  label: string
  value: string
  process?: string
}

interface ActionsConfig {
  actions: Record<string, ButtonAction>
}

interface SerialPortInfo {
  path: string
  manufacturer?: string
  vendorId?: string
  productId?: string
}

declare global {
  interface Window {
    electron: ElectronAPI

    api: {
      serial: {
        list: () => Promise<SerialPortInfo[]>
        connect: (path: string) => Promise<{
          success: boolean
          path: string
        }>
        disconnect: () => Promise<{ success: boolean }>
        onButtonPressed: (callback: (button: string) => void) => () => void
        onStatusChanged: (callback: (status: string) => void) => () => void
        onError: (callback: (error: string) => void) => () => void
      }
      actions: {
        get: () => Promise<ActionsConfig>
        update: (
          buttonId: string,
          action: {
            type: string
            label: string
            value: string
          }
        ) => Promise<{
          actions: Record<
            string,
            {
              type: string
              label: string
              value: string
            }
          >
        }>
      }
    }
  }
}

export {}
