import { createRoot } from 'react-dom/client'
import { world } from './world'
import { manager } from './wm'
import { Shell } from './shell'
import './style.css'
import './apps/apps.css'
const stage = world()
createRoot(document.getElementById('root')!).render(<Shell stage={stage} wm={manager(stage)} />)
