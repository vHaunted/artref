import { Link, useParams } from 'react-router-dom'
import { ARTICLES } from '../data/articles'

const hideIfBroken = (e) => (e.currentTarget.style.display = 'none')

export default function ArticlePage() {
  const { slug } = useParams()
  const article = ARTICLES.find((a) => a.slug === slug)

  if (!article) {
    return (
      <main className="section">
        <p>Article not found.</p>
        <Link to="/learn" className="back">← All articles</Link>
      </main>
    )
  }

  return (
    <main className="section article">
      <Link to="/learn" className="back">← All articles</Link>
      <p className="kicker">Learn</p>
      <h1>{article.title}</h1>

      {article.image && (
        <img className="article-img" src={article.image} alt={article.title} onError={hideIfBroken} />
      )}

      {article.sections.map((section, i) => (
        <section key={i}>
          {section.heading && <h2>{section.heading}</h2>}
          {section.paragraphs.map((p, j) => <p key={j}>{p}</p>)}
          {section.image && (
            <img className="article-img" src={section.image} alt={section.heading || article.title} onError={hideIfBroken} />
          )}
        </section>
      ))}

      {article.link && (
        <Link to={article.link.to}><button className="btn">{article.link.label}</button></Link>
      )}
    </main>
  )
}