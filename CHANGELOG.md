# Changelog

## 0.2.0 (2026-12-21)

- Added `/api/analyze` (photo to name, description and three headlines) and `/api/generate` (form to three headlines, a description and three captions), using Gemini on the server.
- Added Zod checks for what is sent and what the AI answers, with one retry if the answer is not valid JSON.
- Added a check that rejects any price, percentage, phone number or contact the AI wrote that is not in the form.
- Added an access code, a daily limit and a 30 second time limit.
- The ad maker now says on screen when `GEMINI_API_KEY` or `ACCESS_CODE` is missing on the server.
- Set up git and pushed to GitHub. Test output is ignored and line endings are kept as LF.
- Added `.env.example`, unit tests for the AI routes and the invented price check, and browser tests for the API.

## 0.1.0 (2026-12-21)

- Added project setup, four self-hosted Khmer fonts and a font test page.
- Added six poster designs in two sizes, 1080x1350 and 1080x1920.
- Added photo upload, zoom and position, live preview and PNG download.
- Added Khmer and English interface text.
- Added unit tests and phone-size browser tests.
