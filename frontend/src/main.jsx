import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'  // ← اضافه کنید
import App from './App.jsx'
import './index.css'

// Discard campaign parameters before routing. Preserve booking and receipt parameters.
const entry = new URL(window.location.href)
for (const key of [...entry.searchParams.keys()]) {
  if (/^(utm_|gclid$|fbclid$)/i.test(key)) entry.searchParams.delete(key)
}
if (entry.href !== window.location.href) window.history.replaceState(window.history.state, "", entry)

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>  {/* ← App رو داخل BrowserRouter قرار بدید */}
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)