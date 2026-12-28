import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { APP_NAME } from '../shared/app-config'
import {
  SETTINGS_ACTION_CHANNEL,
  SETTINGS_GET_CHANNEL,
  SETTINGS_STATE_CHANNEL,
  type SettingsBridge,
  type SettingsState
} from '../shared/settings-bridge'

const bridge: SettingsBridge = {
  appName: APP_NAME,
  getState: () => ipcRenderer.invoke(SETTINGS_GET_CHANNEL) as Promise<SettingsState>,
  send: (action) => {
    ipcRenderer.send(SETTINGS_ACTION_CHANNEL, action)
  },
  onState: (listener) => {
    const handler = (_event: IpcRendererEvent, state: SettingsState) => {
      listener(state)
    }
    ipcRenderer.on(SETTINGS_STATE_CHANNEL, handler)
    return () => {
      ipcRenderer.off(SETTINGS_STATE_CHANNEL, handler)
    }
  }
}

contextBridge.exposeInMainWorld('settingsApi', bridge)
