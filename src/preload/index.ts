import { contextBridge } from 'electron'
import { APP_NAME } from '../shared/app-config'
import type { CompanionBridge } from '../shared/bridge'

const bridge: CompanionBridge = { appName: APP_NAME }

contextBridge.exposeInMainWorld('companion', bridge)
