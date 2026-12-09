# Revise Zambia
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
