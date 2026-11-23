import ModelCard from '../components/ModelCard'
import { CATEGORIES, MODELS } from '../data/models'

export default function ModelsPage({ title, accent, lead, basePath }) {
  return (
    <main className="section">
      <h1 className="title"><small>{title}</small> <em>{accent}</em></h1>
      <p className="lead">{lead}</p>

      {CATEGORIES.map((cat) => {
        const items = MODELS.filter((m) => m.category === cat.id)
        if (items.length === 0) return null
        return (
          <section key={cat.id} className="category">
            <h2>{cat.name}</h2>
            <p className="cat-desc">{cat.description}</p>
            <div className="card-carousel">
              {items.map((m) => (
                <ModelCard key={m.id} model={m} to={`${basePath}/${m.id}`} />
              ))}
            </div>
          </section>
        )
      })}
    </main>
  )
}