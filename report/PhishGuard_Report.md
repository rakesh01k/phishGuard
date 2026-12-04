## Title

**PhishGuard: URL-Based Phishing Detection Using Ensemble Machine Learning**  
CSE305 Machine Learning Fundamentals · Final Project  
Student: [TO FILL: name and ID] · Faculty guide: [TO FILL] · Submission date: [TO FILL]

## Abstract

PhishGuard is a binary URL-classification application that estimates whether a raw URL resembles phishing examples in a labeled dataset. It extracts 31 lexical features from URL text and packages feature extraction, imputation, scaling, and a Random Forest classifier in a reusable scikit-learn pipeline. It provides a FastAPI service and React/Vite interface.

The supplied CSV contains 38,800 rows. Normalizing URL strings and removing empty values and duplicate URL keys leaves 35,502 URLs: 18,701 labeled legitimate and 16,801 labeled phishing. The existing quick-run Random Forest scores 0.8552 test accuracy, 0.7994 phishing precision, 0.8371 phishing recall, 0.8178 phishing F1, 0.9312 ROC-AUC, and 0.9062 PR-AUC on a domain-group split. These are baseline results from `models/metrics.json`, not results from the required full ensemble experiment. The full training run stops because XGBoost cannot load the missing macOS OpenMP library. The dataset source also needs confirmation. PhishGuard therefore demonstrates a functioning URL-only baseline and application, while the required final model comparison remains incomplete.

## Problem Statement

Phishing links imitate trusted services and can lead users to disclose credentials or financial information. A URL-only detector can provide a quick warning from the text of a pasted link, without visiting that link. The model predicts a dataset label; it does not verify current page content or establish that a site is safe.

## Objectives

The project aims to define a phishing-classification target, clean and inspect a real URL dataset, derive reusable URL-text features, compare classifiers, evaluate generalization without test leakage, persist the complete inference pipeline, and connect it to a usable web interface. The final acceptance criteria require the complete required experiments, including five-fold cross-validation, randomized tuning, two boosting models, and an ensemble comparison. Those experiments have not completed in the current environment.

## Domain and Real-World Context

Potential users include individuals deciding whether to open a suspicious link and security teams triaging URL reports. A model score can be one signal in a broader workflow that includes threat intelligence, browser protections, and human review. The interface also supports an optional Google Safe Browsing check, disabled by default; enabling it sends the submitted URL to Google. Neither the local model nor a clean external lookup guarantees that a URL is harmless.

## Dataset Source and Description

The file is `dataset/phishing_and_benign_websites.csv`, with raw URL column `URLs` and label column `Label`. Its source, version, license, and acquisition date are not documented in the supplied project files and remain to be filled in: **[I WILL FILL: verified dataset source link, release/version, license, and acquisition date]**. No specific public dataset is attributed to this local file until that provenance is verified.

The current file has 38,800 rows. The model loader retains only the raw URL and binary label; it ignores other source columns. After empty values are removed and URLs are deduplicated using a lowercased key with trailing slashes trimmed, 35,502 records remain. This class mix and the dataset's collection process may not represent current URLs or real deployment traffic.

## Feature Description

`phishguard/features.py` defines the 31 URL-derived features: URL, hostname, path and query lengths; counts of dots, hyphens, underscores, slashes, digits, letters and special characters; digit and letter ratios; URL and hostname entropy; subdomain count; IP-host flag; HTTPS flag; `@` and double-slash indicators; explicit-port flag; suspicious-TLD and shortener indicators; suspicious-keyword count; brand placement; punycode; longest token; token count; percent-encoding count; path depth; and file-extension indicator. `uses_https` remains available for inspection but is excluded from classifier fitting because of the observed sample bias.

## Data Quality Analysis

The training loader reports 38,800 rows before cleaning, 3,298 normalized duplicate URL rows removed, and 35,502 rows after cleaning. The cleaned class counts are 18,701 legitimate and 16,801 phishing. The training attempt found both classes in its partitions: 20,850 training rows, 5,896 validation rows, and 8,756 test rows. It selected a domain-group split using an approximate registrable-domain heuristic. The heuristic is not a full Public Suffix List implementation.

The CSV values were inspected for missing and empty URLs and binary labels. The data cleaning code maps common textual class labels and rejects unrecognized labels. URLs can still contain unusual syntax or misleading labels; those cases are not proof that the original site was malicious or benign.

## EDA

Notebook cells generate plots of target balance, feature distributions, URL-length and entropy relationships, correlations, outliers, TLD frequency by class, and feature-target comparisons. Each plot is followed by an interpretation. The notebook has been executed top to bottom and its outputs are saved. This execution is a partial experiment because XGBoost and LightGBM did not load; their rows are absent from model comparisons. The figures below were generated by that real notebook run.

![Target distribution](../outputs/figures/01_target_distribution.png)

*Figure 1. Cleaned unique URL counts by label.*

![URL feature distributions](../outputs/figures/02_feature_distributions.png)

*Figure 2. URL length and entropy distributions by class.*

![Feature correlation heatmap](../outputs/figures/03_feature_correlation.png)

*Figure 3. Correlations among extracted URL-text features.*

![Outlier boxplots](../outputs/figures/04_outlier_boxplots.png)

*Figure 4. Feature ranges and outliers by label.*

![Feature-target comparisons](../outputs/figures/06_feature_target_boxplots.png)

*Figure 5. URL length, entropy, and suspicious keyword count by label.*

![TLD distribution](../outputs/figures/05_tld_by_class.png)

*Figure 6. Common TLDs represented by class in this dataset.*

The cleaned dataset contains HTTPS on 1/18,701 legitimate URLs (0.0053%) and 7,449/16,801 phishing URLs (44.34%). This difference is a dataset sampling pattern; it is not a universal property of phishing. HTTPS is therefore excluded from the fitted model.

## Preprocessing

The target is phishing=1 and legitimate=0. The project separates training, validation, and test data before fitting preprocessing. It prefers a domain-group split when each partition retains both labels and falls back to a stratified URL split when grouping cannot provide usable class representation. Median imputation and standard scaling are part of the scikit-learn pipeline and fit with the model on training rows only. No page content or online feature is fetched.

## Feature Engineering

The transformer parses each raw URL string with local URL parsing and character-level calculations. It calculates counts, ratios, entropy, hostname structure, and lexical indicators. The same `UrlFeatureExtractor` class is used by training and the saved pipeline that the API loads, avoiding a separate hand-built inference implementation.

## Feature Selection

The classifier uses URL-text features and excludes `uses_https`. The dataset has an extreme HTTPS-label imbalance: 0.0053% of cleaned legitimate examples versus 44.34% of cleaned phishing examples. Excluding that feature reduces the chance that the model learns HTTPS as a shortcut. The decision reflects this dataset and does not show that HTTPS is uninformative in every setting.

## Machine Learning Models

The quick-run baseline includes a most-frequent DummyClassifier, Logistic Regression, K-nearest neighbors, Decision Tree, Gaussian Naive Bayes, and Random Forest. The training script also defines a full-run experiment with tuned Random Forest, XGBoost, LightGBM, soft Voting, and Stacking. The quick-run artifact and metrics do not include those full-run models. The full training script checks both booster dependencies and refuses to continue when XGBoost cannot load.

## Model Comparison

The completed partial notebook run compares the baseline models, tuned Random Forest, Voting, and Stacking. XGBoost and LightGBM are absent because their native runtimes failed to load. The notebook selected Random Forest by validation phishing recall (0.8691), with F1 (0.8650) as the tie-breaker. Its held-out test metrics are accuracy 0.8570, phishing precision 0.8065, recall 0.8312, F1 0.8187, ROC-AUC 0.9319, and PR-AUC 0.9038. The older model artifact still serving the API was produced by the earlier quick run; its metrics remain in `models/metrics.json` and are separately identified in the README.

![Validation model comparison](../outputs/figures/07_validation_model_comparison.png)

*Figure 7. Validation metrics for the six baseline candidates.*

![Tuned and ensemble validation comparison](../outputs/figures/07b_ensemble_model_comparison.png)

*Figure 8. Validation comparison including tuned Random Forest, Voting, and Stacking. Booster entries are absent because both native runtimes failed to load.*

## Cross-Validation

The partial notebook run completed five-fold stratified CV on training rows for Logistic Regression and Random Forest. Random Forest mean ± standard deviation was phishing recall 0.8667 ± 0.0114, F1 0.8811 ± 0.0062, ROC-AUC 0.9547 ± 0.0033, and PR-AUC 0.9562 ± 0.0032. Logistic Regression recall was 0.6598 ± 0.0127, F1 0.7379 ± 0.0089, ROC-AUC 0.8660 ± 0.0075, and PR-AUC 0.8815 ± 0.0073. These CV values use only training rows; the selected-model validation and test scores come from their separate partitions. CV for the required boosters and ensembles was not completed.

## Hyperparameter Tuning

The partial notebook run used `RandomizedSearchCV` over tree count, maximum depth, and minimum leaf size, with five-fold CV and phishing recall as the score. It selected 50 trees, no maximum depth, and minimum leaf size 1; the best CV recall was 0.8661. The test partition was not used for tuning. This tuning result does not replace the required complete algorithm comparison.

## Ensemble Learning

The notebook executed Random Forest, tuned Random Forest, soft Voting, and Stacking validation runs. Their phishing recall/F1 were 0.8691/0.8650, 0.8638/0.8614, 0.8273/0.8550, and 0.8688/0.8631, respectively. XGBoost and LightGBM were not available, so the requested two boosting methods are missing. The API continues to serve the earlier quick-run Random Forest pipeline.

## Model Diversity

The executed notebook found 2.29% prediction disagreement between Random Forest and Stacking, and 6.28% between Random Forest and Voting. The correlation between their validation error indicators was 0.906 for Random Forest and Stacking, suggesting those two members made similar errors in this split. These measurements describe this validation set and do not prove that an ensemble improves future performance.

![Model disagreement](../outputs/figures/08_model_disagreement.png)

*Figure 9. Pairwise validation prediction disagreement.*

![Error correlation](../outputs/figures/09_error_correlation.png)

*Figure 10. Correlation between candidate validation error indicators.*

## Explainability and Feature Importance

The API presents URL-text signals and local model sensitivity estimates when it can compute them. The executed notebook generated Random Forest impurity importance, permutation importance, and a SHAP summary from 500 validation URLs. The explanation methods describe how the fitted estimator responds to the data; they do not establish that any feature causes phishing.

![Feature importance](../outputs/figures/10_feature_importance.png)

*Figure 11. Random Forest impurity importance.*

![Permutation importance](../outputs/figures/11_permutation_importance.png)

*Figure 12. Permutation sensitivity on a 500-row validation sample.*

![SHAP summary](../outputs/figures/12_shap_summary.png)

*Figure 13. SHAP summary for 500 validation URLs.*

## Error Analysis

The partial notebook run recorded 427 validation false positives and 398 false negatives for the selected Random Forest. The listed examples include legitimate URLs with long or unusual-looking host text and phishing URLs whose lexical patterns received low scores. Likely causes include class overlap, label noise, and missing page or domain context. The API smoke record also shows a phishing-like input classified at 0.89 with suspicious-keyword, hostname-entropy, and path-length sensitivity estimates. These are model behaviors, not verified live threat verdicts.

![Error analysis](../outputs/figures/13_validation_error_analysis.png)

*Figure 14. Validation prediction scores by actual class.*

## Final Model Selection

The partial notebook run selected Random Forest by validation phishing recall and F1 as a tie-breaker. It outscored the other available validation candidates on recall. This is not a final assignment-wide selection because both required boosting methods were unavailable.

## ML Pipeline and Model Persistence

`models/model_pipeline.joblib` is the current local artifact, approximately 90 MB. It contains URL feature extraction, imputation, scaling, and the quick-run Random Forest. The API loads it once at process startup and does not retrain per request. Because the notebook run lacked both boosting methods, it preserved this existing artifact and wrote its partial metrics to `outputs/partial_notebook_metrics.json`; it did not replace the API model.

## Backend API Architecture

FastAPI exposes `GET /health` and `POST /predict`. The health response indicates whether the model loaded. The prediction endpoint validates a non-empty web-like URL up to 2,048 characters, returns structured JSON with prediction, probability, confidence, risk level, source, and URL signals, and returns an error when input is invalid or the model is unavailable. CORS is configurable through `FRONTEND_ORIGIN`.

![Project architecture](../architecture.png)

*Figure 15. Dataset-to-model-to-API-to-frontend flow.*

## Frontend UI

The React/Vite interface has an overview, URL scanner, and model information. It submits the URL to the backend and displays the response and API errors. The frontend build completed successfully with `npm run build`; it does not use mock prediction fallback data.

## Frontend-Backend-ML Integration

The recorded smoke test verifies the API model is loaded at startup. A phishing-like request returned HTTP 200 with probability 0.89 and high risk; an allowlisted legitimate-domain request returned HTTP 200 with probability 0.05 and low risk. Empty, overlong, and malformed inputs returned HTTP 422. The health response returned HTTP 200. The allowlist is a separate hostname policy layer outside the fitted pipeline and can produce false reassurance if a listed domain is compromised.

## Deployment

README deployment steps describe building the backend container on Render and deploying the frontend on Vercel. The image must include the trained model artifact, which is ignored by Git. Docker was unavailable for local verification and the application has not been deployed. Live URLs remain **[TO FILL: Render API URL]** and **[TO FILL: Vercel frontend URL]**.

## Results and Interpretation

The completed partial notebook run selected Random Forest and produced held-out test accuracy 0.8570, phishing precision 0.8065, recall 0.8312, F1 0.8187, ROC-AUC 0.9319, and PR-AUC 0.9038. On the learning curve, training recall stayed between 0.997 and 0.998 while three-fold recall rose from 0.826 to 0.861, indicating a sizable in-sample/generalization gap for this estimator. The existing API artifact remains the older quick-run Random Forest, whose separate test metrics are accuracy 0.8552, precision 0.7994, recall 0.8371, F1 0.8178, ROC-AUC 0.9312, and PR-AUC 0.9062. Both sets describe this dataset and split methodology; neither establishes performance on future URLs. The notebook produced actual CV, tuning, ensemble, diversity, feature-importance, SHAP, error-analysis, ROC, PR, and learning-curve outputs, but the required booster comparison remains blocked because XGBoost and LightGBM failed to load.

![Confusion matrix](../outputs/figures/14_test_confusion_matrix.png)

*Figure 16. Held-out test confusion matrix for the notebook-selected model.*

![ROC curve](../outputs/figures/15_test_roc.png)

*Figure 17. Held-out test ROC curve for the notebook-selected model.*

![Precision recall curve](../outputs/figures/16_test_precision_recall.png)

*Figure 18. Held-out test precision-recall curve for the notebook-selected model.*

![Learning curve](../outputs/figures/17_learning_curve.png)

*Figure 19. Training-only Random Forest learning curve.*

## Limitations

Dataset provenance is unknown until the source is confirmed. Labels may be noisy, the sample may overrepresent particular domains or collection dates, and phishing tactics change. Approximate domain grouping can miss public-suffix boundaries. URL-only features cannot inspect redirects, page content, DNS or current reputation. An allowlist can overlook compromised sites. Model probabilities are not guaranteed to be calibrated and must not be treated as proof of safety.

## Future Improvements

Confirm the dataset citation, version, license, and collection method. Install a compatible OpenMP runtime and complete the required XGBoost, LightGBM, tuning, five-fold CV, Voting, Stacking, and SHAP experiments. Review the saved notebook outputs and metrics; evaluate on a later time period and external domains; use a maintained Public Suffix List for domain grouping; assess calibration and subgroup error rates; and add privacy-conscious monitoring and human review before operational use.

## Conclusion

PhishGuard currently demonstrates a working URL-only Random Forest baseline connected to a tested API and built frontend. The baseline's measured domain-group test results are useful evidence about this dataset, not a guarantee for real-world URLs. The assignment's final ensemble experiment and complete saved-output notebook are not finished because XGBoost cannot load without macOS `libomp.dylib`. The dataset source, live deployment, and demonstration also need the student's manual completion.

## References

- Dataset: **[I WILL FILL: verified source link, dataset version, license, and access date]**. The local CSV's provenance has not been verified.
- scikit-learn documentation for `Pipeline`, `RandomizedSearchCV`, classification metrics, and model persistence: [I WILL FILL: references used in the final submission].
- XGBoost and LightGBM documentation: [I WILL FILL: versions and citations after the full experiment is run].
