import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './styles.css'
import './responsive.css'
import './operations.css'
import App from './app/App'

const root = document.getElementById('root')
if (!root) throw new Error('Không tìm thấy phần tử gốc của ứng dụng.')
createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
