# Learnova Zambia
This first version is a static student library. Open dist/index.html in a browser to preview it locally. It has no student accounts, forms, uploads, analytics scripts, or application database. Topic searches and subject filtering happen in the page.

Only the owner publishes materials by updating the site source. To add a paper you have permission to share, put its PDF in dist/papers/ and add an article in the resources section of dist/index.html. Include grade, subject, title, year (for an actual past paper), source, and the PDF link. Keep specimen links and original practice clearly labelled. Update the subject options and initial resource count when necessary. Confirm publication rights before adding third-party copies. The hosting provider's technical logs are a separate consideration before a public launch.

## GitHub and PythonAnywhere
- Put these files in a new private repository named revise-zambia. This export contains no credentials and does not include the ChatGPT preview's hosting metadata.
- On PythonAnywhere, use a separate web app with an available slot. Clone the repository into its own directory. Authorize GitHub access using a read-only repository deploy key, never a token embedded in the URL.
- When setting up the app, keep preview access restricted until the owner approves public access and the hosting log and publication-rights checks are complete.
- Once access is configured, set the web app's static mapping for / to the repository's dist directory, and reload that app only. Confirm its homepage, practice pages and SVG mark. Do not point the static mapping at the repository root.
- Reference: https://help.pythonanywhere.com/pages/HostingAStaticSite/

### Education updates and learning levels

Edit the dated Ministry cards in `dist/index.html`. Write brief summaries in your own words and link directly to the official notice. Label each resource with the grade or form printed on it, using the matching `data-level`. Do not retag older papers as aligned to the 2023 curriculum without verifying the syllabus.

### Study tutor (off by default)

`dist/tutor.html` expects the same-origin `/api/tutor` route, served by `study_tutor.handle`. This is a private, adult-only test build until the learner privacy and safety review is complete. Do not enable it on a public site or give learners access to the adult test. No secrets belong in GitHub, chat, or browser code. For a controlled adult preview only, configure a separate project key and supported model server-side as REVISE_OPENAI_API_KEY and REVISE_OPENAI_MODEL, then set REVISE_ADULT_PRIVATE_TUTOR=1. Keep the hosting password gate on. Confirm PythonAnywhere outbound access and set a provider usage budget. Questions and draft answers are sent to OpenAI for processing and filtering. This app does not store a chat history; provider retention settings are separate. Before student use, review applicable age, consent, privacy and retention requirements and add monitoring/reporting appropriate to the audience. See https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance and https://developers.openai.com/api/docs/guides/your-data.

The browser-only Form 1 practice builder uses original question templates. It generates A4 PDFs without storing learner answers, account details, or progress. Grade/form and source labels must be preserved as more content is added.
