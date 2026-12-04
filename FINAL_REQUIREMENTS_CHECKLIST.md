# Final project requirements checklist

Statuses reflect the files and runs available on 4 December 2026. “Partial” means there is real evidence, but at least one stated requirement remains incomplete.

## Assignment Tasks 1 to 23

| Task | Status | Evidence |
|---|---|---|
| 1. Problem definition and project objective | DONE | `README.md`, notebook sections 1–2, report |
| 2. Dataset selection and collection | PARTIAL | `dataset/phishing_and_benign_websites.csv`; source/version/license still need verification and citation |
| 3. Dataset understanding and quality analysis | DONE | Notebook sections 5–8; actual row, duplicate, class counts in `outputs/partial_notebook_metrics.json` |
| 4. Exploratory data analysis | DONE | Notebook section 9; saved plots in `outputs/figures/` |
| 5. Data preprocessing | DONE | `train.py`, `phishguard/features.py`, notebook sections 12–13; split and training-only pipeline |
| 6. Feature engineering and selection | DONE | `phishguard/features.py`, notebook sections 10–11; `uses_https` excluded from fitting |
| 7. Baseline model | DONE | `models/metrics.json`, notebook section 14 |
| 8. Multiple ML models | DONE | Notebook section 15 compares Dummy, Logistic Regression, KNN, Decision Tree, Naive Bayes, and Random Forest |
| 9. Model evaluation | DONE | Notebook sections 16 and 25; multiple metrics, comparison tables, confusion matrix, ROC and PR plots |
| 10. Cross-validation | PARTIAL | Five-fold training-only CV for Logistic Regression and Random Forest is in `outputs/partial_notebook_metrics.json`; booster and ensemble CV are unavailable |
| 11. Hyperparameter tuning | PARTIAL | Five-fold RandomizedSearchCV ran in notebook section 18; full training script stopped before its required full experiment |
| 12. Ensemble learning | PARTIAL | Random Forest, Voting, and Stacking ran; neither required boosting method loaded |
| 13. Model diversity | DONE | Notebook section 20; saved disagreement and error-correlation plots and tables |
| 14. Explainability and feature importance | DONE | Notebook section 21; impurity, permutation, and SHAP analyses saved |
| 15. Error analysis | DONE | Notebook section 22; 427 false positives and 398 false negatives on validation, with examples |
| 16. Final model selection | PARTIAL | Partial notebook selects Random Forest by validation recall/F1; required booster evidence is missing |
| 17. Model persistence | PARTIAL | Existing quick-run full pipeline in `models/model_pipeline.joblib` loads and predicts raw URLs; partial notebook did not replace it with the selected experiment pipeline |
| 18. Backend API | DONE | `backend/main.py`, `backend/tests/`, `outputs/end_to_end_test.txt`; health, predict, JSON, validation and unavailable-model behavior |
| 19. User interface | DONE | `frontend/src/`, `frontend/package.json`; React/Vite scanner and successful production build |
| 20. Frontend-backend-ML integration | PARTIAL | Actual-model API smoke results in `outputs/end_to_end_test.txt`; interactive browser demonstration remains to be recorded |
| 21. Deployment | PARTIAL | Numbered Render/Vercel guide in `README.md`; Docker build and live deployment were not run |
| 22. Reproducibility and project structure | PARTIAL | Relative paths, requirements, seed 42, README and organized folders exist; commits/push not completed because Git author identity and remote are unset |
| 23. Business and real-world interpretation | DONE | `README.md`, report, and `VIVA_NOTES.md`; limitations, privacy, human review, and production steps are described |

## Required Deliverables A to H

| Deliverable | Status | Evidence |
|---|---|---|
| A. Jupyter Notebook | PARTIAL | `notebooks/final_ml_project.ipynb` has 33 sections and saved outputs; both booster models are blocked |
| B. Complete model artifact | PARTIAL | `models/model_pipeline.joblib` is the working quick-run pipeline; full experiment pipeline is not exported |
| C. Backend/API | DONE | `backend/`, with passing API tests and real-model smoke output |
| D. Frontend/UI | DONE | `frontend/`, production build passed |
| E. Deployment | PARTIAL | Deployment instructions are written; live URLs and deployed prediction are absent |
| F. Project report | PARTIAL | `report/PhishGuard_Report.md` and `.docx` cover the 31 requested sections and actual evidence; dataset source and final boosted results remain open |
| G. README and requirements | DONE | `README.md`, `requirements.txt`, `backend/requirements.txt` |
| H. Project demonstration | PARTIAL | Three-minute script and 25 viva Q&A in `VIVA_NOTES.md`; student must perform and record/present the live demo |

## Manual completion

1. Verify the exact source, version, license, and acquisition date for the local CSV; fill the marked citation in the report and README.
2. Install a compatible macOS OpenMP runtime so both `import xgboost` and `import lightgbm` succeed. Rerun `python train.py --data dataset/phishing_and_benign_websites.csv --url-column URLs --label-column Label`, then rerun the notebook and review the new metrics and plots.
3. Confirm the final selected pipeline was exported and reload-tested; rerun API tests and end-to-end checks against that artifact.
4. Rotate any Google Safe Browsing API key exposed in prior terminal output or screenshots. Keep the key in a private environment variable or ignored `.env`; never add it to Git or the ZIP.
5. Build and run the backend Docker image, deploy Render and Vercel, restrict CORS to the deployed frontend origin, and add both live URLs to the README/report.
6. Record the three-minute live demo and present the project during evaluation.
7. Configure your Git author name/email and add your GitHub remote, then create the logical commits and push yourself. No push was performed.
