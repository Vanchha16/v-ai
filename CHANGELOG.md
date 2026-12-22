# Changelog

## 0.5.0 (2026-12-21)

- New look, chosen from three sketches: photo first and calm, with black and white text and a small flat red discount tag.
- The sample drawings are now realistic product photos (iced coffee, T-shirt, serum), made with an AI image tool.
- The six poster designs were redrawn in the new style, using four layouts: photo and price strip, printed photo, full photo with card, photo and column. The discount badge can now be a flat tag.
- The home page has a big shop photo that slowly changes between the three shops, with the poster the app makes from it printing in front. It pauses when you pick a shop or press pause, and stays still if your device asks for less motion.
- Added a logo, used in both headers.
- Added skeleton loading: grey shapes in the real layout while the home stage, the ad maker, the poster fonts and AI suggestions load.
- Small motion when you act: buttons sink when pressed, a new step slides in on phones, the poster fades in when you change design or size, and AI suggestions fade in.
- Shop owners now see a plain "AI help is not available right now" message. The technical reason shows only while developing.
- Fixed: the headers no longer run off the side on very narrow screens (under 320 px).
- Fixed: tapping Download while a new photo was still being read could say there was no photo. Download now waits for the photo.

## 0.4.0 (2026-12-21)

- Added a home page in Khmer and English: what the app does, three example posters, a card for each shop type, how it works in three steps, and why it suits Cambodian shops.
- The home page buttons open the ad maker with the chosen shop type and language.
- The product name at the top of the ad maker now goes back to the home page.
- Added browser tests for the home page.

## 0.3.0 (2026-12-21)

- Added an AI help box: an access code, "Suggest from my photo" and "Write headlines and captions". Each suggestion has a "Use" button.
- Added three captions with copy buttons. The price and contacts under each caption come from the form.
- Text blocks and the discount badge can be dragged and resized on the poster, or moved with arrow and size buttons. The selection frame is not in the downloaded PNG.
- Added Undo (button and Ctrl+Z).
- Form fields now have the same length limits as the server.
- The photo note now says the photo is sent to the AI only when you ask.
- Added unit tests for undo, captions and moving, and browser tests for the AI flow, moving and undo.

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
