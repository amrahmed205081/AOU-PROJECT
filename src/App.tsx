import { BrowserRouter } from 'react-router-dom'
import { PageTurnRouter } from './components/transition/PageTurnRouter.tsx'

export default function App() {
  return (
    <BrowserRouter>
      <PageTurnRouter />
    </BrowserRouter>
  )
}
