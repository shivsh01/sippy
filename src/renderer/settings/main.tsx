import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { SettingsPage } from './SettingsPage'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

document.title = `${window.settingsApi.appName} settings`
createRoot(root).render(
  <StrictMode>
    <SettingsPage />
  </StrictMode>
)
