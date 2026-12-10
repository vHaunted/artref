import { Link } from 'react-router-dom'
import FavoriteButton from './FavoriteButton'
import ThumbImage from './ThumbImage'

export default function ModelCard({ model, to }) {
  return (
    <Link to={to} className="card">
      <div className="card-img">
        <ThumbImage src={model.thumb} alt={model.name} />
        <FavoriteButton modelId={model.id} />
      </div>
      <span className="card-title">{model.name}</span>
      <span className="card-link">Open →</span>
    </Link>
  )
}