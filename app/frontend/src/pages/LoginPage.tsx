import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Brush, LockKeyhole, Moon, Sparkles, Sun } from 'lucide-react'
import { Link } from 'react-router-dom'
import Seo from '../components/Seo'
import { useSketchbook } from '../context/SketchbookContext'

export default function LoginPage() {
  const { loginWithPassword } = useSketchbook()
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [theme, setTheme] = useState<'light' | 'dark'>(
    () => (localStorage.getItem('pikasketchbook-theme') === 'dark' ? 'dark' : 'light'),
  )

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('pikasketchbook-theme', theme)
  }, [theme])

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!password) {
      setError('Enter the sketchbook password.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await loginWithPassword(password)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not sign in.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="login-page">
      <Seo
        title="Owner sign in — PikaSketchbook"
        description="Sign in to manage the sketchbook archive."
        path="/login"
        noindex
      />
      <section className="login-art">
        <div className="login-brand">
          <span className="brand-mark">P</span>
          <span>PikaSketchbook</span>
        </div>

        <div className="login-art-copy">
          <h1>Every sketch holds a day worth keeping.</h1>
          <p>
            A private working archive with a public reading room. Sign in to upload, edit, and
            organize; visitors can browse the drawings and stories without an account.
          </p>

          <div className="login-points">
            <div>
              <Brush size={18} />
              <span>An editorial journal for your art</span>
            </div>
            <div>
              <Sparkles size={18} />
              <span>Local AI naming with Ollama</span>
            </div>
            <div>
              <LockKeyhole size={18} />
              <span>Password-protected and self-hosted</span>
            </div>
          </div>
        </div>

        <div className="login-quote">
          “The sketchbook is where the hand thinks.”
        </div>
      </section>

      <section className="login-form-side">
        <button
          type="button"
          className="icon-button login-theme"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          aria-label="Toggle dark mode"
        >
          {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
        </button>

        <form className="login-card" onSubmit={onSubmit}>
          <div className="login-card-icon">
            <LockKeyhole size={22} />
          </div>
          <h2>Owner sign in</h2>
          <p>Public pages stay readable. Sign in to upload, edit, or manage the archive.</p>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              autoFocus
            />
          </label>

          {error && <div className="form-error">{error}</div>}

          <button type="submit" className="button button-primary button-wide" disabled={submitting}>
            {submitting ? 'Opening…' : 'Open sketchbook'}
            {!submitting && <ArrowRight size={17} />}
          </button>

          <div className="login-footnote">
            Your session stays on this browser for 30 days.
          </div>

          <Link to="/gallery" className="login-back">
            <ArrowLeft size={15} />
            Back to the public gallery
          </Link>
        </form>
      </section>
    </div>
  )
}
