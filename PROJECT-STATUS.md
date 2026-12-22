# Project status

| Step | Status |
| --- | --- |
| 1. Plan and folder structure | Done |
| 2. Project setup, brand file, Khmer test page | Done |
| 3. Six templates, sample data, PNG download | Done |
| 4. `/api/analyze` and `/api/generate` with Gemini | Done |
| 5. Full flow: AI suggestions, three captions, copy, move, resize, undo | Done |
| 6. Home page | Done |
| 6b. Design pass: new look, real-looking photos, skeletons, motion | Done |
| 7. Full test run | Next |
| 8. Final notes | To do |

## Code

- Git repository on GitHub: https://github.com/Vanchha16/v-ai (branch `main`).
- `.env.local`, `node_modules`, `.next` and test output are not committed.

## Not included yet

- The daily AI limit is kept in server memory. It resets when the server restarts and is not shared between servers.
- The AI has not been tried with a real Gemini key yet. All AI tests use a stand-in for Gemini or for the AI routes.
- No login, database or payment.
- Text blocks and the discount badge can be moved and resized. The photo frame and background shapes cannot; the photo itself moves with the zoom and position sliders.
- Undo has no redo yet.
- iPhone HEIC photos may not open in some browsers. The app then shows a message.

## Decisions

- Khmer lines break only between words, found with `Intl.Segmenter`.
- The discount is calculated from the two prices and rounded down. It is hidden if there is no real discount.
- A poster cannot be downloaded with the sample picture.
- AI uses Gemini (`gemini-3.8-flash`, change with `GEMINI_MODEL`) through `generateContent`, called with `fetch` on the server. The key goes in a header, never in the URL.
- The AI is never sent the price, old price, phone or Telegram, and is told not to write any. Any price, percentage, phone or @contact in its answer that is not in the form makes the answer rejected (`src/lib/ai/guard.ts`). After one retry it is an error, and the AI text is not shown.
- One retry is allowed, for bad JSON or invented numbers. The 30 second limit covers both tries.
- The AI is closed until `ACCESS_CODE` is set. People send the code in the `x-access-code` header.
- The AI does not write promotions, because a promotion is a promise only the owner can make.
- AI suggestions never fill the form by themselves. The owner presses "Use" on each one.
- Captions: the AI writes the words; the app adds price, old price, promotion, phone, Telegram and location from the form underneath (`src/lib/caption.ts`).
- The photo is sent to Gemini only when the owner presses "Suggest from my photo", made smaller first (1024 px JPEG).
- The access code is kept in the browser (localStorage) so the owner types it once.
- Moved parts are saved per design and size. Moving keeps a part's centre on the poster; size is between half and double.
- The home page is in Khmer; `?lang=en` shows English. Its links pass `shop` and `lang` to `/create`, so the ad maker opens with that shop type and language. Unknown values fall back to food and Khmer.
- The home page examples are drawn with the real poster code and the made-up sample shops, and are labelled as made-up.
- Look: "photo first, calm" (direction A of three sketches). Text is near-black on white; the discount is a small flat tag; the product photo does the selling.
- Sample photos in `public/samples/*.jpg` were made with Figma's AI image tool. They are only examples, and a poster cannot be downloaded with one.
- Motion is kept to one moment on the home page (the photo and poster changing) plus small answers to taps. Everything stops when the device asks for reduced motion.
- No page-to-page animation: React's view transitions made the ad maker miss a tap right after it opened, so they were taken out.
- When the AI is not set up, shop owners see a plain message; the missing setting is shown only in development (`NODE_ENV` not `production`).
- The home page makes no claims about price or plans, because there is no payment yet.
- Undo covers the form, photo, design, size, colour and moved parts. Fast typing in one field, or quick presses of one move button, are one undo step. Ctrl+Z works when you are not typing in a field.
