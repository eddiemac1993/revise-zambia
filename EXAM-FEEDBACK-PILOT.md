# Grade 6 feedback pilot

No learner sign-up. Exam scoring remains local unless the learner chooses to share it. The exam feedback and site-navigation feedback submit fixed categories only. Counts are kept separately. The board re-marks the selected options on the server without storing them; it stores only a generated nickname, score, timestamp and an opaque removal-token digest. It is a practice board, not a secure or credentialed exam. Entries expire from the board after seven days. Configure a daily private cleanup if physical deletion by a fixed deadline is required even when nobody visits.

## Hosting

Use PythonAnywhere's signed-in Revise Zambia dashboard. Stage this branch's exam page and study-chat.js with the learner redesign release. Keep existing tutor, auth and AI settings as-is. Load exam_feedback.py from the trusted release and wrap the existing WSGI callable using mount(application, private_absolute_database_path, "https://revisezambia.pythonanywhere.com"). Use a dedicated owner-only state directory outside every static mapping. Keep request bodies out of logs. Confirm same-origin requests, private-by-default scoring, self-removal, expiry and existing routes before promoting.

The owner can read just the totals by running python3 exam_feedback.py <private-database-path>. The feedback_totals function is available for hookup to the existing superuser-only Django dashboard; never expose it as a public API. Leave any secondary backup or retention policy unchanged unless separately approved.
