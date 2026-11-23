import { Link } from 'react-router-dom'
import ModelCard from '../components/ModelCard'
import { MODELS } from '../data/models'

export default function HomePage() {
  const featured = MODELS.filter((m) => m.featured)

  return (
    <>
      {/* 1. Hero: painting + welcome text */}
      <header className="home-hero">
        <div>
          <h1 className="hero-title">Your Art Studies Tool</h1>
          <p className="hero-sub">
            Interactive 3D references for artists. Place the lights, study the shadows, simplify the values.
          </p>
          <Link to="/explore"><button className="btn cream">Start exploring</button></Link>
        </div>
      </header>

      {/* 2. Featured models */}
      <section className="home-section">
        <h2 className="title"><em>Study</em> <small>from our models</small></h2>
        <div className="card-row">
          {featured.map((m) => (
            <ModelCard key={m.id} model={m} to={`/explore/${m.id}`} />
          ))}
        </div>
        <Link to="/explore"><button className="btn">Explore more →</button></Link>
      </section>

      {/* 3. Value Study */}
      <section className="home-value">
        <div>
          <h2 className="title"><small>Meet</small> <em>Value Study</em></h2>
          <p>
            Strip an image down to its light, middle and dark shapes. Upload a photo or paste a reference,
            limit the number of tones and see the structure hiding underneath the colour.
          </p>
          <Link to="/value-study"><button className="btn cream">Try Value Study</button></Link>
        </div>
        <div className="value-shot">
          <img
            src="/images/value-nature.png"
            alt="Value Study example"
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
        </div>
      </section>
    </>
  )
}