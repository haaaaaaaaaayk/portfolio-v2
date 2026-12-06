/** Build time only: renders the published page to HTML, so the server sends real text (see scripts/prerender.mjs). */
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App'

export const render = () =>
  renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  )
