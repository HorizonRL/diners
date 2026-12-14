import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { ToastProvider } from './components/Toast'
import { AppProvider } from './state/AppContext'
import { I18nProvider } from './i18n'
import { SuperMarkitProvider } from './integrations/supermarkit/SuperMarkitProvider'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
    <ToastProvider>
      <AppProvider>
        <SuperMarkitProvider>
          <App />
        </SuperMarkitProvider>
      </AppProvider>
    </ToastProvider>
    </I18nProvider>
  </StrictMode>,
)
