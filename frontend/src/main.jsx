import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, ArrowRight, Fingerprint, Info, Link2, LockKeyhole, ScanSearch, ShieldAlert, ShieldCheck } from 'lucide-react';
import './style.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function apiErrorMessage(detail, fallback) {
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return detail.map(item => item?.msg || String(item)).join('; ');
  if (detail && typeof detail === 'object') return detail.message || detail.msg || JSON.stringify(detail);
  return fallback;
}

function reputationMessage(check) {
  if (check.status === 'match') return 'Google Safe Browsing found this URL on its unsafe-resource list. Google’s results are not guaranteed.';
  if (check.status === 'no_match') return 'Google Safe Browsing found no known threat-list match. That does not prove the URL is safe.';
  if (check.status !== 'unavailable') return 'Online lookup is off; this result uses the local URL model only.';
  const guidance = {
    invalid_api_key_or_api_disabled: 'Google rejected the API key or Safe Browsing API is not enabled. Check both in Google Cloud, update the key in Terminal, then restart the backend.',
    quota_exceeded: 'Google Safe Browsing quota was exceeded. Check your Google Cloud quota; this result uses the local URL model only.',
    timeout: 'Google Safe Browsing took too long to respond. This result uses the local URL model only.',
    network_error: 'Google Safe Browsing could not be reached due to a network issue. This result uses the local URL model only.',
  };
  return `${guidance[check.error_type] || 'Google Safe Browsing could not complete the lookup. This result uses the local URL model only.'} (Code: ${check.error_type || 'unavailable'})`;
}

function App() {
  const [page, setPage] = useState('home');
  const [url, setUrl] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [onlineLookup, setOnlineLookup] = useState(false);
  const [onlineLookupKnown, setOnlineLookupKnown] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`${API}/health`).then(r => r.json()).then(data => {
      if (active) {
        setOnlineLookup(Boolean(data.online_lookup_enabled));
        setOnlineLookupKnown(true);
      }
    }).catch(() => { if (active) setOnlineLookupKnown(true); });
    return () => { active = false; };
  }, []);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setResult(null);
    if (!url.trim()) { setError('Paste a URL to begin.'); return; }
    setLoading(true);
    try {
      const response = await fetch(`${API}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(apiErrorMessage(body.detail, 'The prediction service could not process this URL.'));
      setResult(body);
    } catch (err) {
      setError(err.message || 'Unable to reach the PhishGuard API. Check that the backend is running.');
    } finally {
      setLoading(false);
    }
  }

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={() => setPage('home')} aria-label="PhishGuard home">
        <span className="brand-icon"><ShieldCheck size={20} strokeWidth={2.2}/></span>
        <span>Phish<span className="brand-accent">Guard</span></span>
      </button>
      <nav aria-label="Main navigation">
        <button className={page === 'home' ? 'active' : ''} aria-current={page === 'home' ? 'page' : undefined} onClick={() => setPage('home')}>Overview</button>
        <button className={page === 'predict' ? 'active' : ''} aria-current={page === 'predict' ? 'page' : undefined} onClick={() => setPage('predict')}>URL scanner</button>
        <button className={page === 'about' ? 'active' : ''} aria-current={page === 'about' ? 'page' : undefined} onClick={() => setPage('about')}>About model</button>
      </nav>
      <span className="status-pill"><i/> URL text only</span>
    </header>

    <main>
      {page === 'home' && <>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="pulse"/> A CLEARER LOOK AT EVERY LINK</div>
            <h1>Know before<br/><em>you click.</em></h1>
            <p className="lede">PhishGuard looks for suspicious patterns in a URL and explains what influenced its assessment.</p>
            <div className="hero-actions">
              <button className="primary" onClick={() => setPage('predict')}>Check a URL <ArrowRight size={17}/></button>
              <span className="privacy-chip"><LockKeyhole size={14}/> The page is never opened</span>
            </div>
          </div>
          <aside className="scan-preview" aria-label="What PhishGuard examines">
            <div className="preview-top"><span className="preview-mark"><ScanSearch size={17}/></span><span>PHISHGUARD SCAN</span><span className="ready"><i/> READY</span></div>
            <div className="preview-shield"><ShieldCheck size={36} strokeWidth={1.5}/></div>
            <h2>Signals from the link.<br/>Nothing beyond it.</h2>
            <div className="preview-list">
              <span><Link2 size={15}/> Domain and path structure</span>
              <span><Fingerprint size={15}/> Character and encoding patterns</span>
              <span><Activity size={15}/> Model score with readable signals</span>
            </div>
            <div className="preview-foot"><LockKeyhole size={13}/> URL text analysis · no page visits</div>
          </aside>
        </section>

        <section className="feature-section">
          <div className="section-heading"><div><span className="eyebrow">BUILT FOR A QUICK SECOND LOOK</span><h2>Simple checks. Clear context.</h2></div><p>A useful warning signal for links that deserve more attention.</p></div>
          <div className="feature-row">
            <article><span className="feature-number">01</span><div className="feature-icon blue"><Link2 size={19}/></div><h3>Read the URL</h3><p>Length, hostname, path, encoding and character patterns become model features.</p></article>
            <article><span className="feature-number">02</span><div className="feature-icon green"><Activity size={19}/></div><h3>See the signals</h3><p>Get a phishing probability, risk level and plain-language notes about the score.</p></article>
            <article><span className="feature-number">03</span><div className="feature-icon amber"><Info size={19}/></div><h3>Use your judgment</h3><p>A model can miss new attacks or flag unusual legitimate links. It cannot prove safety.</p></article>
          </div>
        </section>

        <section className="callout"><div className="callout-icon"><LockKeyhole size={18}/></div><div><span className="eyebrow">PRIVACY BY DESIGN</span><h2>Your link stays a string of text.</h2><p>PhishGuard does not open the website or inspect its page, DNS, certificate or ownership. Online reputation lookup is optional and shown separately when enabled.</p></div><button className="text-button" onClick={() => setPage('about')}>About the model <ArrowRight size={15}/></button></section>
      </>}

      {page === 'predict' && <section className="scanner-page">
        <div className="eyebrow"><ScanSearch size={15}/> URL SCANNER</div>
        <h1>Check a link<br/><em>before you click.</em></h1>
        <p className="lede">Paste the full URL. PhishGuard will inspect its text patterns without visiting the page.</p>
        <form className="scan-form" onSubmit={submit}>
          <label htmlFor="url">URL to analyze</label>
          <div className="input-wrap"><Link2 size={18}/><input id="url" value={url} onChange={event => setUrl(event.target.value)} placeholder="https://example.com/account" maxLength="2048"/><button disabled={loading}>{loading ? 'Analyzing…' : 'Analyze URL'} {!loading && <ArrowRight size={16}/>}</button></div>
          <small>Up to 2,048 characters · Do not paste private or secret links</small>
        </form>
        {onlineLookupKnown && <div className={`privacy-note ${onlineLookup ? 'online' : ''}`}>{onlineLookup ? 'Google Safe Browsing lookup is on. Each submitted URL is sent to Google for a threat-list check.' : 'Online lookup is off. Only URL text is analyzed locally by the model.'}</div>}
        {error && <div className="error-box" role="alert"><ShieldAlert size={18}/><span>{error}</span></div>}
        {result && <section className={`result-card ${result.probability_phishing >= 0.4 && result.probability_phishing <= 0.6 ? 'uncertain' : result.label ? 'danger' : 'safe'}`} aria-live="polite">
          <div className="result-head"><div className="result-icon">{result.probability_phishing >= 0.4 && result.probability_phishing <= 0.6 ? <Info/> : result.label ? <ShieldAlert/> : <ShieldCheck/>}</div><div><div className="eyebrow">MODEL ASSESSMENT</div><h2>{result.probability_phishing >= 0.4 && result.probability_phishing <= 0.6 ? 'Uncertain — review this URL' : result.prediction === 'phishing' ? 'Potential phishing' : 'Likely legitimate'}</h2></div><span className={`risk ${result.risk_level}`}>{result.risk_level} risk</span></div>
          <div className="prob-label"><span>Phishing probability</span><b>{(result.probability_phishing * 100).toFixed(1)}%</b></div>
          <div className="meter"><i style={{ width: `${result.probability_phishing * 100}%` }}/></div>
          <div className="signals"><b>Why this score?</b><ul>{result.top_signals.map((signal, index) => <li key={index}>{signal}</li>)}</ul></div>
          {result.reputation_check && <div className="reputation-note">{reputationMessage(result.reputation_check)}</div>}
          {result.model_probability_phishing !== undefined && Math.abs(result.model_probability_phishing - result.probability_phishing) > 0.01 && <div className="model-score">Local URL-text model score: {(result.model_probability_phishing * 100).toFixed(1)}%</div>}
          <div className="result-foot">Model {result.model_version} · Feature impacts are one-at-a-time estimates, not proof.</div>
        </section>}
      </section>}

      {page === 'about' && <section className="about-page">
        <div className="eyebrow"><Info size={15}/> ABOUT THE MODEL</div>
        <h1>What’s behind<br/><em>the signal.</em></h1>
        <p className="lede">A classroom-built URL classifier that demonstrates an end-to-end machine learning workflow.</p>
        <div className="about-grid">
          <article><h3>Input features</h3><p>URL and hostname length, character counts and ratios, entropy, subdomains, IP host, HTTPS, suspicious keywords, brand placement, punycode, percent encoding, path depth and file extension.</p></article>
          <article><h3>Model & metrics</h3><p>Model name, version and held-out metrics are written by the training run to <code>models/metrics.json</code>. No metrics are prefilled.</p><a href={`${API}/health`} target="_blank" rel="noreferrer">Check API status <ArrowRight size={14}/></a></article>
          <article><h3>Limitations</h3><p>Attackers change URL patterns. A phishing page can use a clean URL, and legitimate sites may look unusual. This model does not inspect page content or verify ownership.</p></article>
          <article><h3>Responsible use</h3><p>Use as one layer alongside browser protections, allowlists, reporting and human review. Avoid automatically blocking based only on this educational model.</p></article>
        </div>
      </section>}
    </main>

    <footer><span>PHISHGUARD <span className="muted">· CSE305 MACHINE LEARNING</span></span><span>URL text analysis · no page visits</span></footer>
  </div>;
}

createRoot(document.getElementById('root')).render(<App/>);
