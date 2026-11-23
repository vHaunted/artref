import { Link } from 'react-router-dom'
import { ARTICLES } from '../data/articles'

export default function LearnPage() {
  return (
    <main className="section">
      <h1 className="title"><small>Learn &amp;</small> <em>Practise</em></h1>
      <p className="lead">Short guides on why and how to practise.</p>

      <div className="grid learn-grid">
        {ARTICLES.map((a) => (
          <Link key={a.slug} to={`/learn/${a.slug}`} className="card">
            <div className="card-img wide">
              <img
                src={a.image}
                alt={a.title}
                loading="lazy"
                onError={(e) => (e.currentTarget.style.display = 'none')}
              />
            </div>
            <span className="card-title">{a.title}</span>
            <span className="card-text">{a.summary}</span>
            <span className="card-link">Read →</span>
          </Link>
        ))}
      </div>
    </main>
  )
}