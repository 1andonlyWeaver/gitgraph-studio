import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource/roboto-mono/400.css"
import "@fontsource/roboto-mono/500.css"
import "@fontsource/roboto-mono/700.css"
import "./index.css"
import App from "./App.tsx"
import { readInitialModel } from "./store/boot.ts"
import { GitProvider } from "./store/GitProvider.tsx"

const initialModel = readInitialModel()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GitProvider initialModel={initialModel}>
      <App />
    </GitProvider>
  </StrictMode>,
)
