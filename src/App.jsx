
import { useState, useRef } from 'react'
import { Analytics } from '@vercel/analytics/react'
import JSZip from 'jszip'
import './App.css'
import Story from './Story'
import { analyzeArchive as parseArchive } from './lib/instagramParser'

function App() {
  const [selectedFile, setSelectedFile] = useState(null)
  const [error, setError] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [progress, setProgress] = useState(null)
  const [showStory, setShowStory] = useState(false)
  const fileInputRef = useRef(null)

  function handleFileChange(event) {
    const file = event.target.files[0]

    setError('')
    setAnalysis(null)
    setShowStory(false)

    if (!file) {
      setSelectedFile(null)
      return
    }

    if (!file.name.toLowerCase().endsWith('.zip')) {
      setError('Te rugăm să selectezi o arhivă Instagram în format ZIP.')
      setSelectedFile(null)
      event.target.value = ''
      return
    }

    setSelectedFile(file)
  }

  function resetArchive() {
    setSelectedFile(null)
    setAnalysis(null)
    setError('')
    setProgress(null)
    setShowStory(false)

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  async function analyzeArchive() {
    if (!selectedFile) return

    setIsAnalyzing(true)
    setAnalysis(null)
    setShowStory(false)
    setError('')
    setProgress(null)

    try {
      // Arhiva este citită local, direct în browser.
      // Nu este încărcată pe un server.
      const zip = await JSZip.loadAsync(selectedFile)

      const result = await parseArchive(zip, (done, total) => {
        setProgress({ done, total })
      })

      if (!result.recap) {
        setError(
          'Nu am găsit suficiente date pentru a crea recapitularea. Verifică dacă arhiva conține informațiile Instagram necesare și încearcă din nou.'
        )
        return
      }

      setAnalysis(result)
      setShowStory(true)
    } catch (err) {
      console.error('Eroare la citirea arhivei ZIP:', err)

      setError(
        'Nu am putut analiza arhiva. Verifică dacă fișierul ZIP este valid și încearcă din nou.'
      )
    } finally {
      setIsAnalyzing(false)
    }
  }

  return (
    <main>
      <nav className="navbar">
        <a href="#" className="logo">
          insta<span>wrapped</span><span className="logo-dot">.</span>
        </a>

        <div className="nav-right">
          <span className="edition">EDIȚIA 2026</span>
          <a href="#tutorial" className="nav-link">
            Ghid de descărcare
          </a>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-content">
          <div className="announcement">
            <span className="live-dot"></span>
            RECAPITULAREA ANULUI TĂU PE INSTAGRAM
          </div>

          <h1>
            2026, așa cum
            <br />
            <span className="gradient-text">
              l-ai trăit pe Instagram.
            </span>
          </h1>

          <p className="hero-description">
            Descoperă cum a arătat anul tău pe Instagram:
            conversațiile, interacțiunile și momentele
            care l-au făcut special.
          </p>

          <a href="#upload" className="primary-button">
            Descoperă-ți anul <span>→</span>
          </a>

          <div className="privacy-note">
            <span>✦</span> Gratuit, pentru totdeauna
            <span className="privacy-divider">·</span>
            <span>🔒</span> Datele tale rămân ale tale
          </div>
        </div>

        <div className="visual-area">
          <div className="glow"></div>

          <div className="floating-card card-top">
            <span className="card-icon">💬</span>
            <div>
              <small>VIAȚA TA SOCIALĂ</small>
              <strong>Plină de conversații.</strong>
            </div>
          </div>

          <div className="main-card">
            <div className="card-label">ANUL TĂU PE SCURT</div>
            <div className="big-number">2026</div>
            <div className="card-gradient-line"></div>
            <div className="card-footer">
              <span>INSTA</span>
              <span>WRAPPED ✦</span>
            </div>
          </div>

          <div className="floating-card card-bottom">
            <span className="card-icon">❤️</span>
            <div>
              <small>ANUL TĂU</small>
              <strong>Nenumărate amintiri.</strong>
            </div>
          </div>

          <div className="sparkle sparkle-one">✦</div>
          <div className="sparkle sparkle-two">✧</div>
          <div className="sparkle sparkle-three">✦</div>
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="section-heading">
          <span className="eyebrow">TREI PAȘI SIMPLI</span>
          <h2>Hai să vedem cum a fost anul tău!</h2>
          <p>
            Fără autentificare pe Instagram. Fără abonamente. Doar datele tale.
          </p>
        </div>

        <div className="steps">
          <article className="step-card">
            <div className="step-number">01</div>
            <div className="step-icon">📦</div>
            <h3>Descarcă arhiva Instagram</h3>
            <p>
              Descarcă arhiva cu informațiile contului tău direct de pe Instagram.
            </p>
          </article>

          <article className="step-card">
            <div className="step-number">02</div>
            <div className="step-icon">✨</div>
            <h3>Vezi retrospectiva ta</h3>
            <p>
              Selectează arhiva și lasă InstaWrapped să-ți analizeze activitatea.
            </p>
          </article>

          <article className="step-card">
            <div className="step-number">03</div>
            <div className="step-icon">🎉</div>
            <h3>Distribuie rezultatele</h3>
            <p>
              Descoperă-ți statisticile și distribuie momentele preferate.
            </p>
          </article>
        </div>
      </section>

      <section className="tutorial-section" id="tutorial">
        <div className="tutorial-container">
          <div className="section-heading">
            <span className="eyebrow">AI NEVOIE DE ARHIVA TA</span>
            <h2>Cum descarci datele de pe Instagram?</h2>
            <p>
              Urmează pașii de mai jos. Durează doar câteva minute să soliciți arhiva.
            </p>
          </div>

          <div className="tutorial-note">
            <span className="tutorial-note-icon">💡</span>
            <div>
              <strong>Un singur lucru important</strong>
              <p>
                Alege formatul <strong>JSON</strong>, nu HTML.
                Pentru o retrospectivă cât mai completă, selectează
                perioada „Tot timpul”, dacă este disponibilă.
              </p>
            </div>
          </div>

          <div className="tutorial-steps">
            <article className="tutorial-step">
              <div className="tutorial-step-number">01</div>
              <div className="tutorial-step-content">
                <span className="tutorial-step-label">PASUL 1</span>
                <h3>Deschide Centrul de conturi</h3>
                <p>
                  În aplicația Instagram, intră pe profilul tău,
                  apasă meniul ☰ și deschide <strong>Centrul de conturi
                  (Accounts Center)</strong>.
                </p>
              </div>
              <div className="tutorial-step-icon">⚙️</div>
            </article>

            <article className="tutorial-step">
              <div className="tutorial-step-number">02</div>
              <div className="tutorial-step-content">
                <span className="tutorial-step-label">PASUL 2</span>
                <h3>Găsește opțiunea de descărcare</h3>
                <p>
                  Intră la <strong>Informațiile și permisiunile tale
                  (Your information and permissions)</strong>, apoi alege
                  <strong> Descarcă informațiile tale (Download your information)</strong>.
                </p>
              </div>
              <div className="tutorial-step-icon">📂</div>
            </article>

            <article className="tutorial-step">
              <div className="tutorial-step-number">03</div>
              <div className="tutorial-step-content">
                <span className="tutorial-step-label">PASUL 3</span>
                <h3>Alege contul și informațiile</h3>
                <p>
                  Selectează profilul Instagram dorit. Alege informațiile
                  disponibile pentru export sau toate informațiile, dacă
                  această opțiune este afișată.
                </p>
              </div>
              <div className="tutorial-step-icon">👤</div>
            </article>

            <article className="tutorial-step">
              <div className="tutorial-step-number">04</div>
              <div className="tutorial-step-content">
                <span className="tutorial-step-label">PASUL 4</span>
                <h3>Alege formatul și perioada</h3>
                <p>
                  Selectează <strong>JSON</strong> ca format și perioada
                  dorită. Recomandarea noastră este „Tot timpul”, pentru
                  cât mai multe date disponibile.
                </p>
              </div>
              <div className="tutorial-step-icon">🗓️</div>
            </article>

            <article className="tutorial-step">
              <div className="tutorial-step-number">05</div>
              <div className="tutorial-step-content">
                <span className="tutorial-step-label">PASUL 5</span>
                <h3>Solicită și descarcă arhiva</h3>
                <p>
                  Confirmă solicitarea. Instagram va pregăti arhiva și
                  te va anunța când este gata. Descarcă fișierul ZIP
                  pe dispozitivul tău.
                </p>
              </div>
              <div className="tutorial-step-icon">📥</div>
            </article>
          </div>

          <div className="tutorial-tip">
            <span>📱</span>
            <p>
              Pașii sunt asemănători și pe calculator. Denumirile sau
              poziția meniurilor pot varia puțin în funcție de versiunea Instagram.
            </p>
          </div>
        </div>
      </section>

      <section className="safety-section">
        <div className="safety-container">
          <div className="safety-heading">
            <span className="safety-icon">🛡️</span>
            <div>
              <span className="eyebrow">SIGURANȚA TA CONTEAZĂ</span>
              <h2>Este sigur să descarci arhiva?</h2>
              <p>
                Da. Descărcarea unei copii a datelor tale nu îți afectează contul.
              </p>
            </div>
          </div>

          <div className="safety-grid">
            <article className="safety-card">
              <span>✅</span>
              <h3>Nu îți afectează contul</h3>
              <p>
                Solicitarea și descărcarea arhivei nu îți șterg
                postările, mesajele sau urmăritorii și nu modifică
                setările contului.
              </p>
            </article>

            <article className="safety-card">
              <span>🔒</span>
              <h3>Nu îți cerem parola</h3>
              <p>
                InstaWrapped nu îți solicită parola Instagram și
                nu îți cere să te conectezi la contul tău.
              </p>
            </article>

            <article className="safety-card">
              <span>💻</span>
              <h3>Arhiva rămâne la tine</h3>
              <p>
                Fișierul ZIP este analizat în browserul tău.
                Nu este încărcat pe serverul InstaWrapped.
              </p>
            </article>
          </div>

          <div className="date-warning">
            <span>📅</span>
            <div>
              <strong>Despre perioada selectată</strong>
              <p>
                Statisticile reflectă informațiile incluse în arhiva
                descărcată și perioada aleasă pe Instagram. De exemplu,
                numărul urmăritorilor din arhivă poate fi diferit de
                numărul actual al contului tău.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="upload-section" id="upload">
        <div className="upload-container">
          <span className="eyebrow">HAI SĂ ÎNCEPEM</span>
          <h2>Încarcă-ți arhiva Instagram.</h2>
          <p className="upload-description">
            Selectează arhiva ZIP pe care ai descărcat-o de pe Instagram.
            Fișierul rămâne pe dispozitivul tău.
          </p>

          <label className="upload-box" htmlFor="instagram-file">
            <div className="upload-icon">📦</div>
            <h3>Alege arhiva ta Instagram</h3>
            <p>Apasă aici pentru a selecta fișierul</p>
            <span className="upload-format">DOAR FIȘIERE ZIP</span>
          </label>

          <input
            ref={fileInputRef}
            id="instagram-file"
            type="file"
            accept=".zip,application/zip"
            onChange={handleFileChange}
            hidden
          />

          {error && <p className="upload-error">{error}</p>}

          {selectedFile && (
            <div className="selected-file">
              <span className="file-icon">📄</span>
              <div className="file-details">
                <strong>{selectedFile.name}</strong>
                <span>
                  {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
                </span>
              </div>
              <span className="file-check">✓</span>
            </div>
          )}

          {selectedFile && !analysis && (
            <button
              className="analyze-button"
              onClick={analyzeArchive}
              disabled={isAnalyzing}
            >
              {isAnalyzing
                ? progress
                  ? `Se citesc fișierele... ${progress.done}/${progress.total}`
                  : 'Se analizează arhiva...'
                : 'Analizează arhiva →'}
            </button>
          )}

          {analysis && (
            <div className="analysis-success">
              <p>✦ Recapitularea ta este pregătită!</p>

              <button
                className="analyze-button"
                onClick={() => setShowStory(true)}
              >
                Redeschide recapitularea ✦
              </button>

              <button
                className="analyze-button"
                onClick={resetArchive}
              >
                Analizează altă arhivă
              </button>
            </div>
          )}

          <p className="upload-privacy">
            🔒 Arhiva este procesată direct în browser. Nu este încărcată pe serverul nostru.
          </p>
        </div>
      </section>

      <footer className="site-footer">
        <a href="#" className="logo">
          insta<span>wrapped</span><span className="logo-dot">.</span>
        </a>

        <div className="footer-contact">
          <strong>Ai nevoie de ajutor?</strong>
          <a href="mailto:instawrapped01@gmail.com">
            instawrapped01@gmail.com
          </a>
        </div>

        <p>
          Creat pentru amintirile tale. Construit cu respect pentru intimitatea ta.
        </p>
        <span className="footer-year">© 2026 InstaWrapped</span>
      </footer>

      {showStory && analysis?.recap && (
        <Story
          analysis={analysis}
          onClose={() => setShowStory(false)}
        />
      )}
      <Analytics />
    </main>
  )
}

export default App
