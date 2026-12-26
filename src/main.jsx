import React from 'react'
import ReactDOM from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import '@fontsource-variable/sora'
import '@fontsource-variable/manrope'
import './styles/tx.css'
import './styles/home.css'
import './styles/app-page.css'
import './styles/form-scan.css'
import './styles/test.css'
import './styles/pages.css'
import App from './App.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </React.StrictMode>,
)
