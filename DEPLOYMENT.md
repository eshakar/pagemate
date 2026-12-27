# Deploying PageMate

| Part     | Host                            |
| -------- | ------------------------------- |
| Database | MongoDB Atlas                   |
| API      | Railway or Render (one of them) |
| Web app  | Vercel                          |

Deploy in this order: each step needs an address from the one before. All three hosts deploy from a Git repository, so push the project to GitHub first. `.env` files are ignored by Git: enter their values at the host instead.

## 1. Database: MongoDB Atlas

1. Create a cluster and a database user with a long random password.
2. Under **Network Access**, allow the addresses of your API host. Railway and Render use changing addresses unless you pay for fixed ones. In that case you need `0.0.0.0/0`, which lets anyone try to log in, so the password is your only protection.
3. Copy the connection string and put the database name before the `?`: `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/pagemate?retryWrites=true`. Characters such as `@` or `/` in the password must be URL-encoded.

## 2. API: Railway or Render

Use the same variables on both hosts. The host sets `PORT` itself.

| Variable                                  | Value                                                                             |
| ----------------------------------------- | --------------------------------------------------------------------------------- |
| `NODE_ENV`                                | `production`. Login cookies are then sent over HTTPS only                         |
| `MONGODB_URI`                             | The connection string from step 1                                                 |
| `WEB_ORIGIN`                              | The web app's address, such as `https://pagemate.vercel.app`. No slash at the end |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Two new random values. Do not reuse the ones from your computer                   |
| `GEMINI_API_KEY`, `SARVAM_API_KEY`        | Your keys. Without them the app runs without the companion or audio               |

You do not know `WEB_ORIGIN` yet. Enter the address you plan to use and correct it after step 3.

Both apps share one lockfile in the project root, so **leave the root directory empty** on either host.

### Railway

1. Create a service from the repository. If Railway suggests a service for each package, keep only `nest-pagemate`.
2. Build command: `pnpm --filter nest-pagemate build`
3. Start command: `pnpm --filter nest-pagemate start`
4. Healthcheck path: `/health`
5. Generate a public domain under **Networking**.

### Render

1. Create a **Web Service** from the repository, with the Node runtime.
2. Build command: `pnpm install --frozen-lockfile --prod=false --filter nest-pagemate && pnpm --filter nest-pagemate build`
3. Start command: `pnpm --filter nest-pagemate start`
4. Health check path: `/health`

`--prod=false` is needed because the build uses development dependencies, which pnpm skips when `NODE_ENV` is `production`. A free Render service sleeps after 15 minutes without visitors, and the next visitor waits about a minute.

### Check

Open `https://YOUR-API/health`. It should show `"status":"ok"` and `"database":"up"`. If the service does not start, its log names the missing or malformed variable.

## 3. Web app: Vercel

1. Import the repository and set the **Root Directory** to `next-pagemate`. Vercel recognises Next.js, so keep the default commands.
2. Add the variables:

   | Variable                       | Value                                                            |
   | ------------------------------ | ---------------------------------------------------------------- |
   | `API_URL`                      | The address of your API, with `https://` and no slash at the end |
   | `ENABLE_EXPERIMENTAL_COREPACK` | `1`. Vercel then uses the pnpm version from `package.json`       |

3. Deploy, then set `WEB_ORIGIN` at the API host to the final address.

`API_URL` is read during the build. Deploy again after you change it.

## 4. Try it

1. Create an account, reload the page, and check that you are still logged in.
2. Add a book, get a recap, and tap "Listen".

## Before you invite real users

- **Limit login attempts.** The API does not do this yet. Add it at the API, or with a firewall rule at Vercel. The API has its own public address, so a rule at Vercel alone does not cover it.
- **Set spending limits** at Google and Sarvam. The app limits each account to 100 AI requests a day, but anyone can create accounts.
- **Use Gemini's paid tier.** On the free tier, Google may use notes and questions to improve its products, and audio in Gemini's languages stops after 10 requests a day.
- **Run one API process.** The AI limits are counted in its memory.
- **Turn on Atlas backups.** Not every cluster size includes them.
- **Do not seed the demo account** in this database. Its password is public.
