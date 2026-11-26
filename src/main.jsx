import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import '@fontsource/cormorant-garamond/latin-300.css'
import '@fontsource/cormorant-garamond/latin-700.css'
import './index.css'

const navigationEntry = window.performance.getEntriesByType('navigation')[0]
const refreshingSubpage = window.location.pathname !== '/' && navigationEntry?.type === 'reload'

if (refreshingSubpage) {
  window.location.replace('/')
} else {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>
  )
}
