import { Link, useParams } from 'react-router-dom'
import LightingStudio from '../components/LightingStudio'
import { MODELS } from '../data/models'

export default function ExplorePage() {
  const { id } = useParams()
  const model = MODELS.find((m) => m.id === id)

  if (!model) {
    return (
      <main className="section">
        <p>Model not found.</p>
        <Link to="/explore" className="back">← Back to all models</Link>
      </main>
    )
  }

  return (
    <main className="section">
      <Link to="/explore" className="back">← All models</Link>
      <h1 className="title"><em>{model.name}</em></h1>
      <LightingStudio key={model.id} model={model} />
    </main>
  )
}