from html import escape
from pathlib import Path
sheets={
'math':('Mathematics','Algebra and percentages',[
('Solve 3(2x − 5) = 21.','Expand: 6x − 15 = 21. Add 15 to both sides and divide by 6. x = 6.'),
('Factorise x² − x − 12, then solve x² − x − 12 = 0.','The factors are (x − 4)(x + 3), so x = 4 or x = −3.'),
('A book costing K240 is reduced by 15%. What is the sale price?','The discount is 0.15 × 240 = K36. The sale price is K204.')]),
'english':('English','Reading and summary',[
('Read the passage. Give two actions the pupils took to keep the garden watered.','They collected water from the school roof and watered the plants before lessons.'),
('Why might the pupils have changed when they watered the plants?','Watering before lessons meant watering earlier, when it was cooler and less water would evaporate. This is an inference, not a statement made directly in the passage.'),
('Summarise the problem, the two changes and the result in no more than 30 words.','Example: With water scarce, pupils collected rainwater and watered before lessons. The garden survived the dry weeks, and the school started a second bed.')]),
'science':('Science','Energy and electricity',[
('A lamp uses 12 W and runs for 5 hours. Calculate the energy in watt-hours.','Energy = power × time = 12 × 5 = 60 Wh.'),
('A 6 Ω resistor is connected to a 12 V source. Find the current.','Using I = V/R, 12 ÷ 6 = 2 A.'),
('A 3 Ω resistor and a 9 Ω resistor are connected in series to 12 V. Find total resistance and circuit current.','Series resistances add: 3 + 9 = 12 Ω. The current is 12 V ÷ 12 Ω = 1 A.')])}
for slug,(subject,title,items) in sheets.items():
 passage='<aside><b>Passage</b><p>Water was scarce at Mupalo School during the dry weeks. The pupils placed a drum under the roof gutter to collect rainwater when it did rain. They also began watering their vegetable garden before lessons rather than in the heat of the afternoon. The garden survived, and the school later started a second bed.</p></aside>' if slug=='english' else ''
 parts=''.join('<li><p>'+escape(q)+'</p><details><summary><span class="open-label">Show answer</span><span class="close-label">Hide answer</span></summary><p>'+escape(a)+'</p></details></li>' for q,a in items)
 Path(f'dist/{slug}.html').write_text(f"""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(title)} | Learnova Zambia</title><link rel="icon" type="image/svg+xml" href="revise-logo.svg"><style>body{{margin:0;background:#f7f9f6;color:#182c27;font:1rem/1.6 system-ui,sans-serif}}main{{max-width:760px;width:calc(100% - 38px);margin:24px auto}}a{{color:#175041;text-underline-offset:.25em}} .home{{display:inline-flex;gap:.55rem;align-items:center;font-weight:750}}.home img{{width:24px;height:24px}}h1{{line-height:1.1;font-size:clamp(2rem,6vw,3rem)}}aside,li{{background:white;border:1px solid #d7e4d9;border-radius:12px;padding:.75rem 1rem;margin:1rem 0}}ol{{padding-left:1.4rem}}summary{{cursor:pointer;color:#175041;font-weight:750;min-height:44px;align-content:center}}@media print{{body{{background:white}}a{{display:none}}main{{margin:0;max-width:none}}li{{break-inside:avoid}}}}</style><link rel="stylesheet" href="responsive.css"><body class="sheet"><main><a class="home" href="index.html#library"><img src="revise-logo.svg" width="24" height="24" alt="">Back to the library</a><p><strong>Grade 12 · {subject}</strong></p><h1>{escape(title)}</h1><p>Original practice sheet · Not an official ECZ paper</p>{passage}<ol>{parts}</ol><p>Learnova Zambia · A Dreambolt project</p></main></body></html>""",encoding='utf-8')
