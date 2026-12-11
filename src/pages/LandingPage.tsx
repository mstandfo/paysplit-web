import { Link } from 'react-router-dom'
import landingPreview from '../assets/landing-preview.png'

function BrandMark() {
  return (
    <svg className="landing-mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect x="3" y="3" width="26" height="26" rx="7" fill="currentColor" />
      <path d="M5 25 25 5" stroke="#071018" strokeWidth="2.5" />
    </svg>
  )
}

export default function LandingPage() {
  return (
    <main className="landing-page">
      <header className="landing-header">
        <Link className="landing-brand" to="/" aria-label="PaySplit home">
          <BrandMark />
          <span>Paysplit</span>
        </Link>
        <nav className="landing-nav" aria-label="Landing page">
          <a href="#about">About PaySplit</a>
          <span>Blog</span>
          <span>Contact</span>
        </nav>
        <div className="landing-header-actions">
          <Link className="landing-login" to="/login">Login <span aria-hidden="true">→</span></Link>
          <Link className="landing-get-started" to="/signup">Get Started <span aria-hidden="true">→</span></Link>
        </div>
      </header>

      <section id="about" className="landing-hero" aria-labelledby="landing-title">
        <div className="landing-copy">
          <h1 id="landing-title">We automate salary partitions that ignite financial clarity.</h1>
          <div className="landing-actions">
            <Link className="landing-action landing-action-primary" to="/signup">
              <span className="landing-action-icon" aria-hidden="true">↗</span>
              <span><small>Start your journey</small><strong>Create an account</strong></span>
            </Link>
            <Link className="landing-action" to="/login">
              <span className="landing-action-icon landing-play" aria-hidden="true">▶</span>
              <span><small>Already with PaySplit?</small><strong>Sign in</strong></span>
            </Link>
          </div>
        </div>
        <div className="landing-preview" aria-label="Preview of the PaySplit dashboard">
          <img src={landingPreview} alt="PaySplit dashboard shown on a laptop" />
        </div>
      </section>
    </main>
  )
}
