import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

import WebApp from '@twa-dev/sdk'

// Initialize Telegram WebApp
WebApp.ready();

// Expand the app to full height
WebApp.expand();

// Enable closing confirmation
WebApp.enableClosingConfirmation();

// Set header color
WebApp.setHeaderColor('bg_color');

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
