import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, ArrowRight, BookOpen, Fingerprint, Info, Link2, LockKeyhole, ScanSearch, ShieldAlert, ShieldCheck } from 'lucide-react';
import './style.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const NOTEBOOK_CHARTS = [
  { title: 'Class balance', file: '01_target_distribution.png', group: 'Data exploration' },
  { title: 'Feature distributions', file: '02_feature_distributions.png', group: 'Data exploration' },
  { title: 'Feature correlations', file: '03_feature_correlation.png', group: 'Data exploration' },
  { title: 'Outlier review', file: '04_outlier_boxplots.png', group: 'Data exploration' },
  { title: 'Top-level domains by class', file: '05_tld_by_class.png', group: 'Data exploration' },
  { title: 'Feature values by target', file: '06_feature_target_boxplots.png', group: 'Data exploration' },
  { title: 'Validation model comparison', file: '07_validation_model_comparison.png', group: 'Model evaluation' },
  { title: 'Ensemble model comparison', file: '07b_ensemble_model_comparison.png', group: 'Model evaluation' },
  { title: 'Model disagreement', file: '08_model_disagreement.png', group: 'Model evaluation' },
  { title: 'Error correlation', file: '09_error_correlation.png', group: 'Model evaluation' },
  { title: 'Validation error analysis', file: '13_validation_error_analysis.png', group: 'Model evaluation' },
  { title: 'Random Forest feature importance', file: '10_feature_importance.png', group: 'Model interpretation' },
  { title: 'Permutation importance', file: '11_permutation_importance.png', group: 'Model interpretation' },
  { title: 'SHAP summary', file: '12_shap_summary.png', group: 'Model interpretation' },
  { title: 'Held-out test confusion matrix', file: '14_test_confusion_matrix.png', group: 'Held-out test' },
  { title: 'Held-out test ROC curve', file: '15_test_roc.png', group: 'Held-out test' },
  { title: 'Held-out test precision–recall curve', file: '16_test_precision_recall.png', group: 'Held-out test' },
  { title: 'Learning curve', file: '17_learning_curve.png', group: 'Held-out test' },
];

const metricRows = [
  ['Accuracy', 'accuracy'],
  ['Precision · phishing', 'precision_phishing'],
  ['Recall · phishing', 'recall_phishing'],
  ['F1 · phishing', 'f1_phishing'],
  ['ROC-AUC', 'roc_auc'],
  ['PR-AUC', 'pr_auc'],
];

function percent(value) { return `${(value * 100).toFixed(1)}%`; }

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
  const [notebookData, setNotebookData] = useState(null);
  const [liveMetrics, setLiveMetrics] = useState(null);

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

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/notebook/partial_notebook_metrics.json').then(response => response.ok ? response.json() : null),
      fetch('/notebook/api_metrics.json').then(response => response.ok ? response.json() : null),
    ]).then(([notebook, api]) => {
      if (active) { setNotebookData(notebook); setLiveMetrics(api?.selected_test_metrics || null); }
    }).catch(() => {});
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
        <button className={page === 'notebook' ? 'active' : ''} aria-current={page === 'notebook' ? 'page' : undefined} onClick={() => setPage('notebook')}>Notebook</button>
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

      {page === 'notebook' && <NotebookPage notebookData={notebookData} liveMetrics={liveMetrics}/>}
    </main>

    <footer><span>PHISHGUARD <span className="muted">· CSE305 MACHINE LEARNING</span></span><span>URL text analysis · no page visits</span></footer>
  </div>;
}

function NotebookPage({ notebookData, liveMetrics }) {
  const data = notebookData;
  const cv = data?.cross_validation?.['Random Forest'];
  const test = data?.test_metrics;
  const validation = data?.validation_metrics;
  const groups = [...new Set(NOTEBOOK_CHARTS.map(chart => chart.group))];

  return <section className="notebook-page">
    <aside className="notebook-sidebar">
      <div className="notebook-file"><BookOpen size={17}/><span><b>final_ml_project</b><small>.ipynb · saved outputs</small></span></div>
      <span className="notebook-sidebar-label">CONTENTS</span>
      <a href="#nb-summary">Project summary</a>
      <a href="#nb-metrics">Evaluation metrics</a>
      {groups.map((group, index) => <a key={group} href={`#nb-charts-${index}`}>{group}</a>)}
      <a href="#nb-live-model">Serving model</a>
      <a href="#nb-limitations">Limitations</a>
    </aside>

    <div className="notebook-content">
      <header className="notebook-heading">
        <div><span className="eyebrow"><BookOpen size={15}/> PROJECT NOTEBOOK</span><h1>PhishGuard <em>model notes.</em></h1><p>Dataset exploration, evaluation and interpretation from the saved machine learning notebook.</p></div>
        <span className="notebook-tag">PARTIAL RUN</span>
      </header>

      <section className="notebook-cell" id="nb-summary">
        <div className="cell-markdown"><span className="cell-prompt">[md]</span><div><span className="cell-kicker">01 · PROJECT SUMMARY</span><h2>Phishing URL classification</h2><p>The notebook uses URL text features to distinguish phishing from legitimate links. It removes duplicate rows, splits by approximate registrable domain and evaluates a Random Forest on validation and held-out test sets.</p></div></div>
        <div className="partial-notice"><Info size={18}/><div><b>This notebook run is incomplete.</b><span>XGBoost and LightGBM did not finish, so their results are absent. Figures and scores below are the saved outputs from the partial run; they are not presented as a full comparison.</span></div></div>
        <div className="notebook-stat-grid">
          <article><span>ROWS AFTER CLEANING</span><b>{data ? data.rows_after_cleaning.toLocaleString() : '—'}</b><small>{data ? `${data.duplicates_removed.toLocaleString()} duplicates removed` : 'Loading saved metrics'}</small></article>
          <article><span>TRAIN / VALIDATION / TEST</span><b>{data ? `${(data.split_rows.train / 1000).toFixed(1)}k / ${(data.split_rows.validation / 1000).toFixed(1)}k / ${(data.split_rows.test / 1000).toFixed(1)}k` : '—'}</b><small>Domain-group split</small></article>
          <article><span>SELECTED MODEL</span><b>{data?.selected_model || '—'}</b><small>Selected using validation results</small></article>
          <article><span>HELD-OUT TEST F1</span><b>{test ? percent(test.f1_phishing) : '—'}</b><small>Phishing class</small></article>
        </div>
      </section>

      <section className="notebook-cell" id="nb-metrics">
        <div className="cell-markdown"><span className="cell-prompt">[md]</span><div><span className="cell-kicker">02 · MODEL EVALUATION</span><h2>Saved metrics</h2><p>Cross-validation describes the Random Forest reference model. Validation and held-out test scores belong to the selected notebook candidate.</p></div></div>
        <div className="notebook-output"><div className="output-label"><span>OUTPUT</span><span>Metric table</span></div><div className="notebook-table-wrap"><table className="notebook-table"><thead><tr><th>Metric</th><th>5-fold CV · RF mean ± SD</th><th>Validation · selected</th><th>Held-out test · selected</th></tr></thead><tbody>{metricRows.map(([label, key]) => { const cvKey = { recall_phishing: 'recall', f1_phishing: 'f1', roc_auc: 'roc_auc', pr_auc: 'pr_auc' }[key]; return <tr key={key}><th>{label}</th><td>{cv && cvKey ? `${percent(cv[`${cvKey}_mean`])} ± ${percent(cv[`${cvKey}_std`])}` : 'Not recorded'}</td><td>{validation ? percent(validation[key]) : '—'}</td><td>{test ? percent(test[key]) : '—'}</td></tr>; })}</tbody></table></div><p className="table-note">Accuracy and precision were not recorded in the five-fold cross-validation summary.</p></div>
      </section>

      {groups.map((group, index) => <section className="notebook-cell" id={`nb-charts-${index}`} key={group}>
        <div className="cell-markdown"><span className="cell-prompt">[md]</span><div><span className="cell-kicker">{String(index + 3).padStart(2, '0')} · SAVED FIGURES</span><h2>{group}</h2></div></div>
        <div className="notebook-chart-grid">{NOTEBOOK_CHARTS.filter(chart => chart.group === group).map(chart => <figure className="notebook-figure" key={chart.file}><img src={`/notebook/figures/${chart.file}`} alt={chart.title} loading="lazy"/><figcaption>{chart.title}</figcaption></figure>)}</div>
      </section>)}

      <section className="notebook-cell" id="nb-live-model">
        <div className="cell-markdown"><span className="cell-prompt">[md]</span><div><span className="cell-kicker">07 · DEPLOYMENT CONTEXT</span><h2>Model serving predictions</h2><p>The live API uses its own saved training metrics. These scores are shown separately from the partial notebook experiment above.</p></div></div>
        <div className="notebook-output live-output"><div className="output-label"><span>LIVE API MODEL</span><span>Held-out test metrics</span></div><div className="live-metric-grid">{metricRows.map(([label, key]) => <div key={key}><span>{label}</span><b>{liveMetrics ? percent(liveMetrics[key]) : '—'}</b></div>)}</div><p className="table-note">These are the metrics in the API model’s saved metadata, not a claim that the notebook’s incomplete run was deployed.</p></div>
      </section>

      <section className="notebook-cell" id="nb-limitations">
        <div className="cell-markdown"><span className="cell-prompt">[md]</span><div><span className="cell-kicker">08 · LIMITATIONS</span><h2>Read the result with care</h2><p>The dataset and approximate domain grouping limit how well scores generalize to new URLs and later time periods. URL-only features cannot see page content, and these model scores do not prove a link is safe or malicious.</p></div></div>
        <div className="notebook-footnote"><Info size={16}/>Notebook cell outputs stay cleared; this view presents the separately saved charts and metrics.</div>
      </section>
    </div>
  </section>;
}

createRoot(document.getElementById('root')).render(<App/>);
