import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { AuthProvider } from './lib/AuthContext'
import Navbar from './components/Navbar'
import HomePage from './pages/HomePage'
import ModelsPage from './pages/ModelsPage'
import ExplorePage from './pages/ExplorePage'
import ValueStudyPage from './pages/ValueStudyPage'
import AuthPage from './pages/AuthPage'
import ProfilePage from './pages/ProfilePage'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ScrollToTop />
        <Navbar />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/explore"
            element={
              <ModelsPage
                title=""
                accent="Explore Models with Interactive Light"
                lead=""
                basePath="/explore"
              />
            }
          />
          <Route path="/explore/:id" element={<ExplorePage />} />
          <Route path="/value-study" element={<ValueStudyPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}