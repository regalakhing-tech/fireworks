import { createRoot } from 'react-dom/client'
import '@fontsource/anton/latin-400.css'
import '@fontsource/lilita-one/latin-400.css'
import '@fontsource-variable/outfit/index.css'
import './style.css'
import App from './App'
Promise.all([
  document.fonts.load('64px Anton'),
  document.fonts.load('700 24px "Outfit Variable"'),
]).finally(() => createRoot(document.getElementById('root')!).render(<App />))
