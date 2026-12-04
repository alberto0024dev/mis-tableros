import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@xyflow/react/dist/style.css' // estilos de React Flow (una sola vez)
import './styles/global.css'
import App from './App.tsx'
import { requestPersistentStorage } from './db'
import { initPointerShield } from './utils/pointerShield'

// Pide a Chrome que no libere los datos si falta espacio en disco.
void requestPersistentStorage()
initPointerShield()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
