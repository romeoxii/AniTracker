# AniTracker

A Vue 3 anime tracker with Supabase auth/profiles and an AniList-powered anime catalog.

## Recommended IDE Setup

[VSCode](https://code.visualstudio.com/) + [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Project Setup

This project uses [Bun](https://bun.sh/) as its package manager.

```sh
bun install
```

Create a local `.env` with your Supabase project values:

```sh
cp .env.example .env
```

```sh
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON=your-anon-key
```

### Database Setup

Apply the watchlist migration before relying on duplicate prevention or RLS:

```sh
supabase db push
```

Or paste `supabase/migrations/20261130120000_watchlist_hardening.sql` into the
Supabase SQL editor. The app falls back to the old insert shape until this has
been applied, but `anilist_id`, the unique watchlist index, the status check, and
the RLS policies only take effect after the migration runs.

If the table already has permissive policies from the dashboard, remove them:
PostgreSQL combines multiple policies with OR, so an old "allow all" policy would
override the per-user policies in the migration.

### Compile and Hot-Reload for Development

```sh
bun run dev
```

### Compile and Minify for Production

```sh
bun run build
```

### Lint with [ESLint](https://eslint.org/)

```sh
bun run lint
```

## Architecture

Shared client state lives in Pinia stores under `src/stores/`:

- `auth.js` — auth session, profile, avatar, and profile updates
- `watchlist.js` — watchlist items, grouped getters, and statistics
- `toast.js` — global toast notifications
- `ui.js` — global UI state such as the search modal

Supabase calls are made from store actions. The router guard reads authentication
state from the auth store, so the app does not rely on component providers or
module-level reactive refs.

Anime data comes from the AniList GraphQL API through `src/services/animeApi.js`.
That module normalizes AniList responses into the shape used by the UI, caches
recent results, and spaces out requests to stay within the public rate limit.
