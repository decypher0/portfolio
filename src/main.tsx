import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import Root from './journey/Root.tsx'
import { ViewModeProvider } from './context/ViewModeContext.tsx'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ViewModeProvider>
      <Root />
    </ViewModeProvider>
  </React.StrictMode>,
)
