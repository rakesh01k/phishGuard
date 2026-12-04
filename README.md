# PhishGuard: URL-Based Phishing Detection Using Ensemble Machine Learning

CSE305 Machine Learning Fundamentals final project. The application accepts a raw URL and uses lexical features from the URL text. The saved scikit-learn pipeline includes the reusable `UrlFeatureExtractor` from `phishguard/features.py`; inference does not visit the page or query DNS, WHOIS, TLS, or other network services. Optional Google Safe Browsing lookup is a separate online check and is disabled unless explicitly configured.

## Current project status

The dataset and a locally trained model artifact are present in this working copy. `models/metrics.json` records an earlier **quick-run baseline**. The notebook has now executed top to bottom and saved a real **partial experiment** to `outputs/partial_notebook_metrics.json`, including five-fold CV for Logistic Regression and Random Forest, RandomizedSearchCV, Voting, Stacking, diversity, SHAP, and the requested plots. XGBoost and LightGBM both fail to load because this Mac lacks `libomp.dylib`; those two required boosters are missing. The full trainer intentionally fails with a clear error instead of silently omitting required models. Neither the partial experiment nor the quick baseline is the assignment-complete ensemble experiment.

### Existing quick-run baseline results

These are taken from the checked-in-working-copy `models/metrics.json`, produced from the current dataset and held-out domain-group split. The selected Random Forest achieved test accuracy **0.8552**, phishing precision **0.7994**, phishing recall **0.8371**, phishing F1 **0.8178**, ROC-AUC **0.9312**, and PR-AUC **0.9062**. Validation selection uses phishing recall and F1 as a tie-breaker; the test set is not used for selection. These are dataset results, not live threat intelligence or a promise about future URLs.

## Dataset and source

Dataset file: `dataset/phishing_and_benign_websites.csv`; raw columns used: `URLs`, `Label`. The source and license for this local CSV were not verifiable from the project files. **[I WILL FILL: dataset source link, release/version, license, and acquisition date]**. Do not cite a suggested dataset as the source unless it is confirmed to be this exact file.

Measured from the current file: 38,800 input rows; 35,502 rows after removing empty values and normalized duplicate URLs; class counts are 18,701 legitimate and 16,801 phishing. The duplicate key lowercases the URL and trims trailing slashes. Dataset sampling and label bias, collection-time effects, duplicate-domain patterns, and changing phishing tactics limit generalization.

HTTPS appears in 1 of 18,701 cleaned legitimate rows (0.0053%) and 7,449 of 16,801 phishing rows (44.34%). This extreme sampling imbalance made HTTPS a misleading shortcut. The feature remains available to EDA but is excluded from classifier fitting. The API's small hostname allowlist is a separate policy layer outside the saved model pipeline; an allowlisted host can still be compromised, and the rule is not a safety guarantee.

### Notebook partial-run results

The executed notebook selected Random Forest by validation phishing recall (0.8691), then F1 (0.8650). Its held-out test metrics are accuracy **0.8570**, phishing precision **0.8065**, recall **0.8312**, F1 **0.8187**, ROC-AUC **0.9319**, and PR-AUC **0.9038**. Five-fold training-only Random Forest CV produced recall **0.8667 ± 0.0114**, F1 **0.8811 ± 0.0062**, ROC-AUC **0.9547 ± 0.0033**, and PR-AUC **0.9562 ± 0.0032**. The tuning search selected 50 trees, unlimited depth, minimum leaf size 1, with best CV phishing recall **0.8661**. Voting and Stacking were evaluated. These notebook results are saved separately because the run is partial; the API continues to load the existing quick-run model.

## Architecture and files

![PhishGuard architecture](architecture.png)

```text
dataset/                         URL and label CSV
phishguard/features.py           URL-only feature extraction and sklearn transformer
train.py                         split, training, evaluation, export, reload check
notebooks/final_ml_project.ipynb  33-section project notebook
models/model_pipeline.joblib     local model artifact (about 90 MB)
models/metrics.json              local actual run metrics
backend/                         FastAPI API and tests
frontend/                        React/Vite application
report/                          technical report deliverables (to be generated)
outputs/                          test logs and notebook figures
```

The dataset, model binary, environment files, and generated local metrics are ignored by Git. Include the acquired dataset and model artifact in the submission ZIP only if your course rules and dataset license allow it.

## Local setup and training

Recommended runtime: Python 3.11 and Node.js 20 or newer. The existing development environment was Python 3.9.6; API tests and the frontend build ran there, but full training is blocked by the native XGBoost runtime described below.

```bash
python3 -m venv .venv
source .venv/bin/activate       # Windows: .venv\\Scripts\\activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python train.py --data dataset/phishing_and_benign_websites.csv --url-column URLs --label-column Label
```

The checked-in environment pins scikit-learn 1.6.1 to match the existing serialized pipeline. Load `models/model_pipeline.joblib` only with the pinned project dependencies; scikit-learn does not guarantee compatibility across versions.

Full training requires working XGBoost and LightGBM installations. On macOS, install the OpenMP runtime required by the XGBoost wheel (for example, `brew install libomp` when Homebrew is available), then verify `python -c "import xgboost, lightgbm"` succeeds before training. If either dependency is unavailable, full training stops and reports the problem. `python train.py --quick` runs a smoke baseline and deliberately skips the required tuning, booster, ensemble, and cross-validation work; it must not be described as the completed experiment.

The full training workflow uses random seed 42, removes duplicate URLs, prefers an approximate registered-domain grouped train/validation/test split where feasible, fits preprocessing only on training data, tunes without using test data, chooses the candidate by validation phishing recall (F1 tie-breaker), evaluates the held-out test partition once, and writes the full raw-URL pipeline plus actual metrics under `models/`.

## Start the API

```bash
source .venv/bin/activate
uvicorn backend.main:app --reload --port 8000
```

The service loads `models/model_pipeline.joblib` once at startup and never retrains during a request. `GET /health` reports model status. `POST /predict` accepts a JSON object such as:

```bash
curl http://localhost:8000/health
curl -X POST http://localhost:8000/predict \\
  -H 'Content-Type: application/json' \\
  -d '{"url":"https://example.com/account"}'
```

The prediction response contains the label, phishing probability, risk level, model version, prediction source, and readable URL signals. Invalid, empty, or overlong inputs are rejected; a missing model returns HTTP 503. A probability is a model score based on training data, not a verified live verdict or guarantee that a site is safe.

Set `MODEL_VERSION` to identify a release. Set `FRONTEND_ORIGIN` to the exact deployed frontend origin in production; CORS defaults to local development. The root `.env` is ignored by Git; `.env.example` contains placeholders only. Never paste or commit a real API key. Rotate the Google Safe Browsing key before sharing/deploying if it was exposed in terminal history or screenshots.

### Optional Google Safe Browsing lookup

Lookup is off by default. To use it locally, put your own key in the ignored `.env` file and set `GOOGLE_SAFE_BROWSING_ENABLED=true`; restart the API. A submitted URL is sent to Google, so do not enable lookup for private links, password-reset URLs, or URLs containing access tokens. Review Google's API terms and request-format documentation before use. A no-match does not prove safety; if the provider is unavailable, the local URL model remains the fallback.

## Start the frontend

```bash
cd frontend
npm install
cp .env.example .env.local
# Set VITE_API_URL=http://localhost:8000 in frontend/.env.local
npm run dev
```

The UI includes a dashboard, a URL prediction form connected to the real API, results, model information, and validation/API error states. It has no mock prediction fallback. Build with `npm run build`.

## Validation performed

- Backend: `python -m pytest backend/tests` — **7 passed**.
- Frontend: `npm run build` — **passed**.
- API end-to-end smoke: health, phishing-like URL, allowlisted legitimate URL, and invalid inputs are recorded in `outputs/end_to_end_test.txt`.
- Notebook: **executed top to bottom with outputs saved**. All 33 sections are present; 28 code cells completed without cell errors. The saved run is partial because XGBoost and LightGBM both fail to load `libomp.dylib`. Full `python train.py` stops at the required XGBoost check with `XGBoost Library (libxgboost.dylib) could not be loaded`; required booster metrics are therefore missing. The partial notebook metrics and plots are saved separately and do not replace the quick-run API model.
- Docker: not verified because Docker is unavailable in this environment.

## Deployment guide

1. Complete the full training run and inspect `models/metrics.json`. Resolve the XGBoost OpenMP runtime first; verify both booster imports work.
2. Prepare the backend artifact. The Docker build context is the repository root and `backend/Dockerfile` copies `models/model_pipeline.joblib` into the image. Because the model is ignored by Git and is about 90 MB, place the trained artifact in the build context from private artifact storage or use Git LFS/release assets where appropriate. Never put `.env` in the build context; `.dockerignore` excludes it.
3. Deploy the repository root as a Docker web service on Render. Configure `MODEL_VERSION`, `FRONTEND_ORIGIN` (the final Vercel origin), and `GOOGLE_SAFE_BROWSING_ENABLED=false` unless you intentionally configure a private key. Render should serve the container on port 8000. Live backend URL: **[TO FILL: Render backend URL]**.
4. Verify the backend after deployment:

   ```bash
   curl https://YOUR-RENDER-SERVICE/health
   curl -X POST https://YOUR-RENDER-SERVICE/predict \\
     -H 'Content-Type: application/json' \\
     -d '{"url":"https://example.com/account"}'
   ```

5. Deploy `frontend/` on Vercel. Set `VITE_API_URL` to the Render API origin (without `/predict`), build using `npm run build`, and deploy. Live frontend URL: **[TO FILL: Vercel frontend URL]**.
6. Set Render's `FRONTEND_ORIGIN` to the exact Vercel origin, redeploy, then test the live form and the two curl requests above. Do not use a wildcard CORS origin for the public deployment.
7. Add final live URLs here after you deploy: **[TO FILL: live API URL]**, **[TO FILL: live frontend URL]**.

Docker build/run and live deployment have not been performed here.

## Limitations and responsible use

The classifier only reads URL text, so it cannot inspect page content, redirects, DNS reputation, certificate state, or live changes. Dataset source/version is not yet verified; labels and sampling may be biased, and the approximate domain-grouping logic is not a Public Suffix List implementation. A novel phishing URL can look benign; a legitimate URL can look suspicious. Model probabilities and feature explanations are not causal proof. The hostname allowlist is independent of the classifier and can miss compromised trusted domains. Treat results as one triage signal, retain human review, protect submitted URLs, and do not block or punish solely on this educational prediction.

## GitHub publishing

No Git remote or commit author is configured in this working copy, and nothing has been pushed. Set your own identity and repository URL before publishing. The model file is about 90 MB, below GitHub's 100 MB hard per-file limit but large enough that **Git LFS is the better option** if the model should travel with the repository. A GitHub Release asset is a good alternative when you prefer to keep model downloads separate. Git LFS may have storage/bandwidth quotas; check your plan. Do not commit `.env` or the private dataset unless its license allows redistribution.

After installing Git LFS, these commands prepare four logical source commits plus the model:

```bash
# Replace these with your GitHub identity and empty repository URL.
git config user.name "YOUR NAME"
git config user.email "YOUR GITHUB EMAIL"
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git

git reset
git add .gitignore .dockerignore requirements.txt train.py phishguard/ notebooks/ dataset/.gitkeep models/.gitkeep architecture.png
git commit -m "Build URL feature pipeline and ML experiments"
git add backend/
git commit -m "Add FastAPI prediction service and tests"
git add frontend/ vercel.json
git commit -m "Add React phishing URL scanner"
git add README.md report/ report_skeleton.md VIVA_NOTES.md FINAL_REQUIREMENTS_CHECKLIST.md outputs/
git commit -m "Document results, deployment, and project report"

git lfs install
git lfs track "models/*.joblib"
git add .gitattributes
git add -f models/model_pipeline.joblib
git commit -m "Store trained model with Git LFS"
git push -u origin main
```

If you use a GitHub Release asset instead, omit the LFS commands, upload `models/model_pipeline.joblib` to a release, and download it into the backend build context before building/deploying. Review `git status` before committing; keep `.env`, private data, virtual environments, and `node_modules` out of Git.
