import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import { ButtonAction } from './../renderer/src/types/electron.d'

const api = {
  hid: {
    list: () => ipcRenderer.invoke('hid:list'),

    connect: (path: string) => ipcRenderer.invoke('hid:connect', path),

    disconnect: () => ipcRenderer.invoke('hid:disconnect'),

    onButtonPressed: (callback: (button: string) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, button: string) => {
        console.log('PRELOAD: Button received:', button)
        callback(button)
      }

      ipcRenderer.on('hid:button', listener)

      return () => {
        ipcRenderer.removeListener('hid:button', listener)
      }
    },

    onStatusChanged: (callback: (status: string) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, status: string) => {
        callback(status)
      }

      ipcRenderer.on('hid:status', listener)

      return () => ipcRenderer.removeListener('hid:status', listener)
    },

    onError: (callback: (error: string) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, error: string) => {
        callback(error)
      }

      ipcRenderer.on('hid:error', listener)

      return () => ipcRenderer.removeListener('hid:error', listener)
    }
  },

  actions: {
    get: () => ipcRenderer.invoke('actions:get'),

    update: (buttonId: string, action: ButtonAction) =>
      ipcRenderer.invoke('actions:update', buttonId, action)
  }
}

if (process.contextIsolated) {
  contextBridge.exposeInMainWorld('electron', electronAPI)
  contextBridge.exposeInMainWorld('api', api)
} else {
  // @ts-ignore
  window.electron = electronAPI

  // @ts-ignore
  window.api = api
}
