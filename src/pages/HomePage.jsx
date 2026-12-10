import { Link } from 'react-router-dom'
import ModelCard from '../components/ModelCard'
import { MODELS } from '../data/models'
import { useAuth } from '../lib/AuthContext'
import DitherImage from '../components/DitherImage'
import DitherBackground from '../components/DitherBackground'

export default function HomePage() {
  const featured = MODELS.filter((m) => m.featured)
  const { user } = useAuth()

  return (
    <>
      {/* 1. Hero: painting + welcome text */}
      <header className="home-hero">
        <DitherBackground />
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
        <h2 className="title"><small>Study Forms with Interactive Light</small></h2>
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
          <h2 className="title"><em>Value Study</em></h2>
          <p>
            Strip an image down to its light, middle and dark shapes. Upload a photo or paste a reference,
            limit the number of tones and see the structure hiding underneath the colour.
          </p>
          <Link to="/value-study"><button className="btn cream">Try Value Study</button></Link>
        </div>
        <div className="value-shot">
          <DitherImage pixel={1}
            src="/images/value-study-screenshot.png"
            alt="Value Study example"
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
        </div>
      </section>

      {/* 4. Palette & Grid: two small tools in one block */}
      <section className="home-tools">
        <h2 className="title"><em>With Palette &amp; Grid</em></h2>
        <p className="lead">Two small tools that make any reference easier to read and to redraw.</p>

        <div className="tool-grid">
          <article className="tool-card">
            <div className="tool-shot">
              <DitherImage pixel={1}
                src="/images/palette-shot.png"
                alt="Palette example"
                loading="lazy"
                onError={(e) => (e.currentTarget.style.display = 'none')}
              />
            </div>
            <div className="tool-body">
              <h3>Palette</h3>
              <p>
                Pull the main colours out of any image. Choose how many you need, then save the picture with a palette
                strip on any side, with HEX codes and widths that follow how much of each colour is in the image.
              </p>
              <Link to="/value-study"><button className="btn">Make a palette →</button></Link>
            </div>
          </article>

          <article className="tool-card">
            <div className="tool-shot">
              <DitherImage pixel={1}
                src="/images/grid-shot.png"
                alt="Grid example"
                loading="lazy"
                onError={(e) => (e.currentTarget.style.display = 'none')}
              />
            </div>
            <div className="tool-body">
              <h3>Grid</h3>
              <p>
                Lay a square grid over a reference, with lettered columns and numbered rows and optional diagonals,
                and transfer the drawing cell by cell. Pick the colour and opacity, then save it with the image.
              </p>
              <Link to="/value-study"><button className="btn">Add a grid →</button></Link>
            </div>
          </article>
        </div>
      </section>

      {/* 5. Account */}
      <section className="home-cta">
        <div className="cta-box">
          {user ? (
            <>
              <div>
                <h2>Welcome back, {user.username}</h2>
                <p>Your saved references and favourite models are waiting in your profile.</p>
              </div>
              <div className="cta-actions">
                <Link to="/profile"><button className="btn cream">Open profile</button></Link>
              </div>
            </>
          ) : (
            <>
              <div>
                <h2>Keep your studies</h2>
                <p>
                  Log in to save your edited references and screenshots of 3D models, and to star the models you
                  want to come back to.
                </p>
              </div>
              <div className="cta-actions">
                <Link to="/register"><button className="btn cream">Create account</button></Link>
                <Link to="/login"><button className="btn cream ghost">Log in</button></Link>
              </div>
            </>
          )}
        </div>
      </section>

      {/* 6. Minimal footer menu */}
      <footer className="home-footer">
        <span className="home-footer-name">Tvorý</span>
        <nav aria-label="Footer">
          <Link to="/explore">Explore 3D models</Link>
          <Link to="/value-study">Go to Value Study</Link>
          {user ? <Link to="/profile">Profile</Link> : <Link to="/login">Login</Link>}
        </nav>
      </footer>
    </>
  )
}