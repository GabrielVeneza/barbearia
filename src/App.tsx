import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Site } from './site/Site'
import { Panel } from './panel/Panel'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/painel" element={<Panel />} />
        <Route path="*" element={<Site />} />
      </Routes>
    </BrowserRouter>
  )
}
