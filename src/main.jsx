import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './style.css'

const root = document.getElementById('root')
if (!window.location.hash || window.location.hash === '#top') {
  root.classList.add('home-entry')
}

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
