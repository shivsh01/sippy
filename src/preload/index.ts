import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { APP_NAME } from '../shared/app-config'
import type { CompanionBridge } from '../shared/bridge'
import {
  CHARACTER_CHANNEL,
  CUE_CHANNEL,
  MESSAGE_CHANNEL,
  type Cue
} from '../shared/companion-messages'

const bridge: CompanionBridge = {
  appName: APP_NAME,
  loadCharacter: () =>
    ipcRenderer.invoke(CHARACTER_CHANNEL) as ReturnType<CompanionBridge['loadCharacter']>,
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
