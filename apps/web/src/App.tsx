import { BrowserRouter, Route, Routes } from 'react-router-dom'

import TabBar from './components/TabBar'
import CollectionPage from './pages/CollectionPage'
import EditRecordPage from './pages/EditRecordPage'
import RecordPage from './pages/RecordPage'
import SettingsPage from './pages/SettingsPage'

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <main className="app-content">
          <Routes>
            <Route path="/" element={<CollectionPage />} />
            <Route path="/record/:id" element={<RecordPage />} />
            <Route path="/new" element={<EditRecordPage />} />
            <Route path="/edit/:id" element={<EditRecordPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </main>
        <TabBar />
      </div>
    </BrowserRouter>
  )
}
