import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { APP_NAME } from '../shared/app-config'
import type { CompanionBridge } from '../shared/bridge'
import { SETUP_CHANNEL, CUE_CHANNEL, MESSAGE_CHANNEL, type Cue } from '../shared/companion-messages'

const bridge: CompanionBridge = {
  appName: APP_NAME,
  getSetup: () => ipcRenderer.invoke(SETUP_CHANNEL) as ReturnType<CompanionBridge['getSetup']>,
  send: (message) => {
    ipcRenderer.send(MESSAGE_CHANNEL, message)
  },
  onCue: (listener) => {
    const handler = (_event: IpcRendererEvent, cue: Cue) => {
      listener(cue)
    }
    ipcRenderer.on(CUE_CHANNEL, handler)
    return () => {
      ipcRenderer.off(CUE_CHANNEL, handler)
    }
  }
}

contextBridge.exposeInMainWorld('companion', bridge)
