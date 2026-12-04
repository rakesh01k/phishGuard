# PhishGuard viva notes

## Three-minute demonstration

1. **Introduce the project (30 seconds).** “PhishGuard classifies raw URL text with a saved scikit-learn pipeline. It never visits a page. The current working model is a Random Forest baseline; its score is a dataset-based risk signal, not proof.”
2. **Show a phishing-like URL (45 seconds).** Start the API and frontend as described in README. Paste the synthetic reserved-domain example `http://secure-paypal.verify-example.test/login`. The saved model returned 0.99 phishing probability for this exact URL; it is a fabricated `.test` example and not a live malicious site. Read the result and explain that the URL contains security/login wording and a brand-like hostname pattern.
3. **Show a legitimate URL (45 seconds).** Use `https://www.apple.com/` and explain the allowlist policy when it applies. In the recorded smoke test the response was legitimate at 0.05 phishing probability due to the separate trusted-host rule. This is not a guarantee that every page on the domain is safe.
4. **Show invalid input (30 seconds).** Submit an empty string or malformed value and point out the HTTP 422 validation response shown by the interface. The test log also confirms too-long and malformed inputs return 422.
5. **Explain the ML and limitations (30 seconds).** The current test baseline reports accuracy 0.8552, phishing precision 0.7994, recall 0.8371, F1 0.8178, ROC-AUC 0.9312, and PR-AUC 0.9062. State that the full boosted and ensemble comparison is still pending because XGBoost cannot load its required macOS OpenMP runtime.

## Viva questions and answers

1. **What problem does the project solve?** It provides a URL-text signal to help triage links that may be phishing. It does not verify the destination page.
2. **What is the target?** A binary label: legitimate is 0 and phishing is 1.
3. **What does the application accept?** A raw URL string. The saved pipeline extracts URL-text features locally.
4. **Does it fetch or open the URL?** No. The local model uses URL text only. Optional Google Safe Browsing is a separate external check and is disabled by default.
5. **What dataset did you use?** `phishing_and_benign_websites.csv`, with `URLs` and `Label` columns. The exact source, version, and license still need verification and citation.
6. **How many examples are in the cleaned data?** 35,502 unique URLs: 18,701 legitimate and 16,801 phishing, from 38,800 input rows after removing 3,298 normalized duplicate URLs.
7. **How did you avoid duplicate leakage?** URLs are normalized for duplicate detection before splitting, and a heuristic registrable-domain group split is preferred where class representation allows it.
8. **Is the domain split exact?** No. The project uses an approximate domain parser, not a maintained Public Suffix List. That limitation is documented.
9. **Why split train, validation, and test?** Training fits models and preprocessing, validation selects a model, and the test partition estimates performance after selection without tuning on test results.
10. **What random seed did you use?** `random_state=42` for reproducible splits and estimators where applicable.
11. **Why report recall?** Missing a phishing URL can be costly, so phishing recall matters. Precision and F1 are also important because excessive false alarms make a detector less useful.
12. **What are the actual baseline results?** The held-out Random Forest test scores are accuracy 0.8552, phishing precision 0.7994, recall 0.8371, F1 0.8178, ROC-AUC 0.9312, and PR-AUC 0.9062.
13. **Do those results mean the system is production accurate?** No. They describe one dataset and grouped split. The data source is not yet verified and future URLs can differ.
14. **Why exclude HTTPS from the classifier?** In the cleaned sample, HTTPS appears on 1/18,701 legitimate rows (0.0053%) and 7,449/16,801 phishing rows (44.34%). That sampling shortcut caused false alarms, so HTTPS is retained for inspection but excluded from fitting.
15. **Does HTTPS mean a site is safe?** No. HTTPS protects a connection but does not establish that the site is trustworthy.
16. **Why is there an allowlist?** It is a separate hostname rule that reduces false alarms for a small set of established domains. It is outside the saved pipeline and cannot detect a compromised page on an allowed host.
17. **How does the saved pipeline help?** It packages the same feature extraction and preprocessing used in model fitting so serving does not recreate them differently.
18. **Does the API retrain for every request?** No. FastAPI loads the serialized model once when the server starts and uses it for predictions.
19. **What do model probabilities mean?** They are class scores derived from the fitted model and its data. They are not guaranteed calibrated probabilities and not proofs of maliciousness or safety.
20. **What is the difference between Voting and Stacking?** Voting aggregates member predictions using a rule such as soft probability averaging. Stacking trains a second-level model from the base models' predictions. The full run is pending, so no comparative score is claimed.
21. **Why can model diversity matter?** Models that make different errors may provide complementary signals. Disagreement and error correlation can measure that, but different predictions alone do not prove an ensemble is better.
22. **What is permutation importance?** It measures how much a metric changes when one feature is shuffled. It describes model dependence on this dataset and is not causal evidence.
23. **What does SHAP provide?** It attributes a model output across features under SHAP's assumptions. It can help explain a prediction but cannot prove a URL is malicious or a feature caused phishing.
24. **Why is the full experiment incomplete?** XGBoost's macOS library cannot load because `libomp.dylib` is missing. The full trainer correctly stops rather than silently skipping the required booster.
25. **What must happen before submission or deployment?** Verify and cite the dataset source, install the OpenMP runtime and run the required full notebook/training experiment, review every saved metric and chart, deploy and record live URLs, rotate any exposed API key, and present the end-to-end demo.
