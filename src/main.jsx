
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'

import './index.css'
import App from './App.jsx'

registerSW({
  immediate: true,

  onOfflineReady() {
    console.log('EasyTools is ready to work offline!')
  },

  onNeedRefresh() {
    console.log('A new version of EasyTools is available.')
  }
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
