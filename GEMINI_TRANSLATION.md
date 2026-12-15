# Gemini translation

The language menu already serves translated UI at `/en`, `/vi`, and `/ko`. For new blog posts and tours, the editor can fill only Vietnamese. Empty English and Korean fields remain empty in the database. When a visitor opens `/en` or `/ko`, Gemini translates the missing text and caches it; translations entered by an editor take priority. The endpoint supports VI, EN, and KO pairs. Existing static UI copy continues to use its hand-written translations.

1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/app/apikey) for a project on the **Free tier**, without paid billing. Check its model quota in AI Studio.
2. Copy `.env.example` to `.env.local`; set `GEMINI_API_KEY` there. Set `GEMINI_MODEL` if needed. The default is `gemini-3.8-flash`. For production, set these as private server environment variables. Restart the app after changing them.
3. Run `npm install`, then `npm run dev`. Add a blog post or tour in Vietnamese in Admin and leave EN/KO blank. Opening its English or Korean page triggers translation of supported blog, card, and tour detail fields. `npm run build` and `npm run start` run the production app.

The server sends no more than 20 new Gemini requests per UTC day, never retries HTTP 429, and stops after a quota response until the next UTC day. This is a conservative local cap, not a guarantee that a paid Gemini project cannot incur charges; keep the key on a Free tier project. Temporary failures get at most one retry, with a 12-second timeout per try. Translations are stored in ignored `data/gemini-translations.json`, keyed by a hash of the source text, language pair, and model. Editing source text produces a new key. The file also stores the daily request counter; preserve the `data` directory across deployments. If the API is unavailable, the original text remains visible.

## cPanel / VPS deployment

The repository's `deploy.sh` reads the private `.env` in `~/danangdriverguide`, copies it into the standalone build, then restarts the application. On the VPS, edit that existing file and add:

```dotenv
GEMINI_API_KEY=your_real_key_here
GEMINI_MODEL=gemini-3.8-flash
```

Do not put the key in `.env.example` or Git. Keep `.env` private (`chmod 600 .env`). After the code is on `main`, run `cd ~/danangdriverguide && bash deploy.sh`. The script pulls `main`; verify the VPS checkout tracks `main` before running it. The translation cache in `~/danangdriverguide/data` survives the script's rebuild because the script removes `.next`, not `data`.

Request example:

```json
{"source":"vi","target":"en","items":[{"id":"title","text":"Xin chào {name}"}]}
```

Response:

```json
{"items":[{"id":"title","text":"Hello {name}"}]}
```

The endpoint accepts plain text only, up to 20 items and 6,000 characters per item. It validates IDs, item count, variables, URLs, email addresses, and numbers before returning Gemini output. HTML is rendered by the site and is never sent for translation. The browser modifies only text nodes, leaving elements, links, and page behavior in place.
