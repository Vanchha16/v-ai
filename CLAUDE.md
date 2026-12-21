@AGENTS.md

# V-AI Production

An ad maker for food, clothing and cosmetics shops in Cambodia. Explain work in simple English. Read `PROJECT-STATUS.md` before starting and update it, with `CHANGELOG.md`, after each step.

## Rules

- Do one step at a time. Then run `npm run check`, `npm run test:e2e` and `npm run build`, say how to check it, and wait.
- Never use letter spacing on Khmer or split Khmer by character. Use `wrapText` and `fitText`.
- Prices, discounts and contacts on a poster come only from the form. Never let AI write them.
- Never show fake AI output. If the API key is missing, say so on screen.
- API keys stay on the server, in `.env.local`. Never commit them.
- The product name comes only from `src/config/brand.ts`.
- New interface text goes in `src/lib/i18n.ts`, in Khmer and English.
- Use Conventional Commits. Do not buy, deploy or publish without asking.
