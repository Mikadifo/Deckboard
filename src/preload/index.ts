import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import { ButtonAction } from './../renderer/src/types/electron.d'

const api = {
  serial: {
    list: () => ipcRenderer.invoke('serial:list'),

    connect: (path: string) => ipcRenderer.invoke('serial:connect', path),

    disconnect: () => ipcRenderer.invoke('serial:disconnect'),

    onButtonPressed: (callback: (button: string) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, button: string) => {
        callback(button)
      }

      ipcRenderer.on('serial:button', listener)

      return () => {
        ipcRenderer.removeListener('serial:button', listener)
      }
    },

    onStatusChanged: (callback: (status: string) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, status: string) => {
        callback(status)
      }

      ipcRenderer.on('serial:status', listener)

      return () => {
        ipcRenderer.removeListener('serial:status', listener)
      }
    },

    onError: (callback: (error: string) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, error: string) => {
        callback(error)
      }

      ipcRenderer.on('serial:error', listener)

      return () => {
        ipcRenderer.removeListener('serial:error', listener)
      }
    }
  },

  actions: {
    get: () => ipcRenderer.invoke('actions:get'),
    update: (buttonId: string, action: ButtonAction) =>
      ipcRenderer.invoke('actions:update', buttonId, action)
  }
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore
  window.electron = electronAPI
  // @ts-ignore
  window.api = api
}
