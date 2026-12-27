# PageMate

Turns a yearly reading goal into short daily sessions with streaks and an AI reading companion.

| Folder          | What it is                                                   | Local URL             |
| --------------- | ------------------------------------------------------------ | --------------------- |
| `next-pagemate` | Web app: Next.js, Tailwind CSS, shadcn/ui, TanStack Query    | http://localhost:3000 |
| `nest-pagemate` | REST API: NestJS, Mongoose. Swagger docs are at `/api/docs`. | http://localhost:4000 |

Both are packages in one pnpm workspace. MongoDB runs in Docker for development.

## Setup

You need Node.js 24 (24.15 or newer), pnpm 12 and Docker.

1. Install dependencies:

   ```sh
   pnpm install
   ```

2. Create the env files:

   ```sh
   cp nest-pagemate/.env.example nest-pagemate/.env
   cp next-pagemate/.env.example next-pagemate/.env.local
   ```

   Then fill in the two JWT secrets in `nest-pagemate/.env`. Run this once for each:

   ```sh
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

3. Start MongoDB, then both apps:

   ```sh
   pnpm db:up
   pnpm dev
   ```

4. Open http://localhost:3000. You should land on the login page. Create an account to start.

The API starts listening only after its first database connection, so start MongoDB first.

## How to demo PageMate in 60 seconds

Do this once before the demo. It creates an account with books, a 6-day streak and notes:

```sh
pnpm db:up
pnpm seed
pnpm dev
```

Open http://localhost:3000 and log in as `demo@example.com` with the password `read-every-day`.

| Time | Do this                                                 | Say this                                                                  |
| ---- | ------------------------------------------------------- | ------------------------------------------------------------------------- |
| 0:00 | Show the home screen                                    | "Six books a year sounds big. Ten minutes today does not."                |
| 0:10 | Tap **Recap where I left**                              | "I forgot where I was. The companion reminds me, and never past my page." |
| 0:20 | Pick **Bengali** or **Hindi**, then tap **Listen**      | "The same recap in Bengali or Hindi, out loud."                           |
| 0:35 | Tap **Ask a question** and ask "How does the book end?" | "It knows I'm on page 120, so it won't spoil the ending."                 |
| 0:50 | Go home and tap **Start 10-min session**                | "One tap to start. Reading today makes the streak seven."                 |

- The companion needs `GEMINI_API_KEY`, and Indian languages and most of the audio need `SARVAM_API_KEY`.
- To show the streak grow to 7, start a session at least a minute before the demo, then finish it at the end.
- Run `pnpm seed` again to reset the account. Do not run it against a public database: the password is in this file.

## Commands

Run these from the project root.

| Command                         | What it does                                                                             |
| ------------------------------- | ---------------------------------------------------------------------------------------- |
| `pnpm dev`                      | Runs both apps in watch mode                                                             |
| `pnpm dev:web` / `pnpm dev:api` | Runs one app                                                                             |
| `pnpm build`                    | Builds both apps                                                                         |
| `pnpm test`                     | Runs the API unit tests and the web component tests                                      |
| `pnpm test:e2e`                 | Runs the API e2e tests. Needs MongoDB, and uses only its own `pagemate-test-*` databases |
| `pnpm lint` / `pnpm typecheck`  | Checks both apps                                                                         |
| `pnpm format`                   | Formats everything with Prettier                                                         |
| `pnpm db:up` / `pnpm db:down`   | Starts or stops MongoDB (data is kept)                                                   |
| `pnpm seed`                     | Creates the demo account, or resets it. Other accounts are not touched                   |

See [DEPLOYMENT.md](DEPLOYMENT.md) for putting PageMate online.

## Environment variables

### `nest-pagemate/.env`

The API refuses to start if a required variable is missing or any value is malformed.

| Variable               | Required                     | Description                                                                                                        |
| ---------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `NODE_ENV`             | No (`development`)           | `development`, `test` or `production`                                                                              |
| `PORT`                 | No (`4000`)                  | Port the API listens on                                                                                            |
| `MONGODB_URI`          | Yes                          | MongoDB connection string                                                                                          |
| `WEB_ORIGIN`           | Yes                          | Web app origin allowed by CORS, no trailing slash                                                                  |
| `JWT_ACCESS_SECRET`    | Yes                          | Signs access tokens. At least 32 characters                                                                        |
| `JWT_REFRESH_SECRET`   | Yes                          | Signs refresh tokens. At least 32 characters, different from the other                                             |
| `LLM_PROVIDER`         | No (`gemini`)                | Who writes recaps and answers. Only `gemini` so far                                                                |
| `GEMINI_API_KEY`       | For the companion            | Key from https://aistudio.google.com/apikey. Without it the companion answers 503 and the rest works               |
| `GEMINI_MODEL`         | No (`gemini-3.5-flash-lite`) | Model code from https://ai.google.dev/gemini-api/docs/models                                                       |
| `SARVAM_API_KEY`       | For Indian languages, audio  | Key from https://indus.sarvam.ai/key-management. Without it there are no Indian languages, and no audio in English |
| `OPEN_LIBRARY_CONTACT` | No                           | Email sent to Open Library with each book search. They allow identified apps three times more requests             |

### `next-pagemate/.env.local`

| Variable  | Required                     | Description                                                      |
| --------- | ---------------------------- | ---------------------------------------------------------------- |
| `API_URL` | No (`http://localhost:4000`) | API address, used only by the Next.js server. Read at build time |

## How login works

- The browser only calls the web app. Next.js forwards `/api/*` to the API, so the login cookies belong to the web app's own domain.
- Logging in sets two httpOnly cookies: an access token (15 minutes) and a refresh token (30 days). The web API client renews the access token by itself.
- Each refresh token belongs to a record in the `authsessions` collection. Logging out deletes that record, so the token stops working.
- Every API route needs a login unless it is marked `@Public()`.
- `next-pagemate/src/proxy.ts` redirects visitors without a login cookie. It is only a shortcut: the API makes the real check.

## How books work

- Reaching the last page finishes a book. Marking a book as finished moves it to its last page.
- "Read again" puts a finished book back to page 0 and clears its finish date.
- Book search calls [Open Library](https://openlibrary.org/developers/api) from the API server. Its page counts are medians over all editions, so the add form asks the reader to check them.
- A newspaper is stored as a book with `kind: 'newspaper'`, no author and 0 pages. Its sessions count towards the streak. It is never finished, so it does not count towards the yearly goal, and the companion does not talk about it.
- Every query includes the user's id. Asking for someone else's book returns 404.

## How reading in the app works

"Read here" on a book, a newspaper or the timer opens the reader. A running session keeps counting there.

| What                    | Source                                                                                   | Key  |
| ----------------------- | ---------------------------------------------------------------------------------------- | ---- |
| Finding a free scan     | Internet Archive search: `https://archive.org/advancedsearch.php`                        | None |
| Reading a scan          | Internet Archive reader in a frame: `https://archive.org/embed/{id}`                     | None |
| Previews of newer books | Google Books by ISBN: `https://books.google.com/books?jscmd=viewapi&bibkeys=ISBN:{isbn}` | None |
| Newspapers              | The papers' own RSS feeds, listed in `nest-pagemate/src/books/news-feeds.ts`             | None |

- Only books whose copyright has ended are free to read. For others the reader shows the pages that the publisher allows at Google Books, or else a link to Open Library. The search uses scans made by libraries and leaves out uploads by the public. How long copyright lasts differs between countries, so check the rules where you launch.
- The reader does not tell the app which page is open. The reader enters the page at the end of a session.
- Newspapers own their articles, so the app shows the headline and the summary from the feed and links to the paper's site. Global Voices is the exception: its CC BY 3.0 licence allows whole articles, with the author's name and a link.
- Papers that block feeds, such as Anandabazar Patrika, open on their own site in a new tab. Their links are in `next-pagemate/src/lib/newspaper-sites.ts`.
- The API keeps each feed in memory for ten minutes. Many papers offer their feed for personal use only, so ask them before a commercial launch.
- To add a newspaper, add its feed to `news-feeds.ts`. Set `licence` only if whole articles may be shown.

## How sessions and streaks work

- The timer runs in the browser and is kept in `localStorage`, so a reload or a closed tab does not lose it. The API caps the reported reading time at the real time since the start.
- A day counts towards the streak from one minute of reading in total, in the user's timezone. A session belongs to the day it started.
- The streak survives until a full day is missed. It is worked out from the sessions on each request instead of being stored, so it needs no nightly job and cannot get out of step.
- MongoDB deletes sessions that were never finished after 24 hours.
- The yearly goal is compared with an even pace through the year. In someone's first year the pace starts on the day they joined.

## How the AI companion works

- The model gets the title, author, current page, notes from the last ten sessions and, for questions, the last six questions with their answers. It never gets the reader's name or email.
- Notes, recaps and chat from beyond the current page are left out and hidden, so starting a book again does not spoil it. The rest of the spoiler protection is an instruction to the model, which can make mistakes.
- Everything a reader typed is sent as JSON data, apart from the instructions, and the model has no tools. An answer is only ever shown as plain text.
- A recap is written again only after something changed. Until then the saved one is returned.
- Each user gets 10 requests a minute and 100 a day, for recaps, questions and audio together. Saved recaps and audio count too. The counts live in memory: they reset on a restart, and need a shared store such as Redis before running more than one API process.
- On Google's free tier, Google may use the content to improve its products. Use the paid tier for real users.
- To add another provider, extend `LlmProvider` in `nest-pagemate/src/llm` and register it in `llm.module.ts`.

## How languages and audio work

- Recaps come in English, the 22 scheduled languages of India, Chinese, French, Japanese, Korean and Spanish. Menus and chat are in English.
- Recaps are written in English and then translated, so all languages tell the same story and the model runs once. Each translation is saved as its own recap that points to the English one.
- If a translation fails, the English recap is shown. Chat answers are not translated.
- `nest-pagemate/src/language/language.service.ts` picks the service for each language:

  | Languages                                                                                    | Translation | Audio  |
  | -------------------------------------------------------------------------------------------- | ----------- | ------ |
  | English, Bengali, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil, Telugu | Sarvam      | Sarvam |
  | Assamese, Kashmiri, Maithili, Manipuri, Nepali, Santali                                      | Sarvam      | Gemini |
  | Bodo, Dogri, Konkani, Sanskrit, Sindhi, Urdu                                                 | Sarvam      | None   |
  | Chinese, French, Japanese, Korean, Spanish                                                   | Gemini      | Gemini |

- Gemini's free tier allows 3 audio requests a minute and 10 a day, for all readers together. Use the paid tier for real users.
- The audio is made on the first tap on "Listen" and stored on the recap in MongoDB, so it survives a redeploy on hosts without a permanent disk.
- Text above Sarvam's limits (2000 characters for translation, 2500 for speech) is cut between sentences, and the results are joined again.
- The voices and models are constants in `sarvam/sarvam.service.ts` and `language/gemini-speech.service.ts`.
- To add a language, add its code to `LANGUAGES` in the API's `user.schema.ts` and to `languages.ts` in the web app.
