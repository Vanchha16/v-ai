# V-AI Production

Turn one product photo into a finished Khmer ad, with AI suggestions and captions. You can move and resize text on the poster, and undo.

## Start

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

For the AI, copy `.env.example` to `.env.local`, add your Gemini key and choose an access code, then restart `npm run dev`. Keys stay on the server and `.env.local` is never committed.

- Home page: http://localhost:3000 (English: http://localhost:3000/?lang=en)
- Ad maker: http://localhost:3000/create
- Khmer font test (development only): http://localhost:3000/dev/khmer

To try it on your phone, connect the phone to the same Wi-Fi and open `http://YOUR-COMPUTER-IP:3000/create`. If the page stays on "loading", add your computer's IP to `allowedDevOrigins` in `next.config.ts` and restart.

## Check your work

```bash
npm run check                    # code style, types, unit tests
npx playwright install chromium  # first time only
npm run test:e2e                 # makes a real poster in a browser
npm run build
```

## Where things are

| Change this | File |
| --- | --- |
| Product name and brand colours | `src/config/brand.ts` |
| Poster designs | `src/templates/index.ts` |
| Khmer line breaking | `src/lib/khmer-text.ts` |
| How a design becomes a drawing | `src/lib/layout.ts` |
| Home page | `src/app/page.tsx` |
| Ad maker screen | `src/components/AdMaker.tsx` |
| Khmer and English interface text | `src/lib/i18n.ts` |
| Sample shops (made up) | `src/lib/ad.ts` |
| AI routes | `src/app/api/analyze`, `src/app/api/generate` |
| AI help box and captions | `src/components/AiHelper.tsx` |
| Price and contacts under captions | `src/lib/caption.ts` |
| Undo | `src/lib/history.ts` |
| What the AI is asked | `src/lib/ai/prompts.ts` |
| Invented price, percentage and phone check | `src/lib/ai/guard.ts` |
| Access code, daily limit, time limit, retry | `src/lib/ai/server.ts` |

Photos are opened in the browser and are not uploaded. The sample product photos in `public/samples` were made with an AI image tool, for examples only. The fonts use the SIL Open Font License; each licence is in `public/fonts`.
