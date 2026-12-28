import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

document.title = window.companion.appName
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>
)
