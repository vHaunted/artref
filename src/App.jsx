import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import HomePage from './pages/HomePage'
import ModelsPage from './pages/ModelsPage'
import ExplorePage from './pages/ExplorePage'
import ValueStudyPage from './pages/ValueStudyPage'
import LearnPage from './pages/LearnPage'
import ArticlePage from './pages/ArticlePage'
import Composition from './pages/Composition'
import PosesPage from './pages/PosesPage'
import PalettePage from './pages/PalettePage'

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
              lead="Pick a model, place the lights and see how light shapes form."
              basePath="/explore"
            />
          }
        />
        <Route path="/explore/:id" element={<ExplorePage />} />
        <Route path="/value-study" element={<ValueStudyPage />} />
        <Route path="/learn" element={<LearnPage />} />
        <Route path="/learn/:slug" element={<ArticlePage />} />
        <Route path="/composition" element={<Composition/>}/>
        <Route path="/poses" element={<PosesPage/>}/>
        <Route path="/palette" element={<PalettePage/>}/>
      </Routes>
    </BrowserRouter>
  )
}