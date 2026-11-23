import { Link } from 'react-router-dom'

export default function ModelCard({ model, to }) {
  return (
    <Link to={to} className="card">
      <div className="card-img">
        <img
          src={model.thumb}
          alt={model.name}
          loading="lazy"
          onError={(e) => (e.currentTarget.style.display = 'none')}
        />
      </div>
      <span className="card-title">{model.name}</span>
      <span className="card-link">Open →</span>
    </Link>
  )
}