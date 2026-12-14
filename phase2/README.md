# Learnova Zambia · Form 1 Intelligent Practice

Open `dist/form-1-intelligent-practice.html` through a static web server. The four new runtime assets require no library, API, accounts, or backend generation. Marks, timer and PDFs stay in the browser; local storage keeps per-topic counts and last score, not learner input text. Existing chat and feedback are separate features. Adaptive questions adjust on 3 correct / 2 incorrect in a row. Answers revealed or skipped are unscored. An adaptive paper can be exported after its questions are fixed; a timed run fills any remaining positions as unanswered when time expires.

## Curriculum
[Zambia Ministry of Education Mathematics I syllabus](https://www.edu.gov.zm/wp-content/uploads/2025/04/MATHEMATICS-O-LEVEL-FORMS-1-4.pdf#page=16), Form 1, sections 1.1–1.9. Fractions/decimals and percentages are supporting practice for the Form 1 numbers and estimation skills, not standalone Form 1 strands. Linear equations, ratios/proportions and standalone mensuration are not listed Form 1 Mathematics I strands; this release does not label them as such. All examples are original practice, not ECZ examination papers.

## Build and checks
From the repository root:
```
node phase2/engine.test.cjs
node phase2/pdf.test.cjs
python phase2/build.py --source dist/form-1-maths-practice.html --out dist
```
The PDF tests use Poppler and Python/PyMuPDF for print checks; these are test-time tools only.

For PythonAnywhere, use the release generator `phase2/package.py` with the current public Form 1 page bytes `--source` (fetch a fresh baseline before deployment), matching generated `--dist` assets and an output script `--out`. The script dry-runs by default; `--publish` checks the current baseline, keeps a verified compressed backup, then replaces atomically. Reload only the existing Learnova app after passing checks. Do not deploy the entire GitHub tree over production: not all previously published lessons are present in this checkout.
