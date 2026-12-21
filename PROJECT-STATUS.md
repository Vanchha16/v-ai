# Project status

| Step | Status |
| --- | --- |
| 1. Plan and folder structure | Done |
| 2. Project setup, brand file, Khmer test page | Done |
| 3. Six templates, sample data, PNG download | Done |
| 4. `/api/analyze` and `/api/generate` with Gemini | Done. The screen does not use them yet |
| 5. Full flow: AI suggestions, three captions, copy, move, resize, undo | Next |
| 6. Home page | To do. `/` opens the ad maker for now |
| 7. Full test run | To do |
| 8. Final notes | To do |

## Code

- Git repository on GitHub: https://github.com/Vanchha16/v-ai (branch `main`).
- `.env.local`, `node_modules`, `.next` and test output are not committed.

## Not included yet

- The AI routes work, but the ad maker has no AI buttons yet (step 5). People still type the text themselves.
- The daily AI limit is kept in server memory. It resets when the server restarts and is not shared between servers.
- The AI has not been tried with a real Gemini key yet. All AI tests use a fake Gemini.
- No login, database or payment.
- Text and colours can be edited. Parts of the poster cannot be moved by hand.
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
