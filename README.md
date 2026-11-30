# AniTracker

A Vue 3 anime tracker with Supabase auth/profiles and a Jikan-powered anime search.

## Recommended IDE Setup

[VSCode](https://code.visualstudio.com/) + [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Project Setup

This project uses [Bun](https://bun.sh/) as its package manager.

```sh
bun install
```

Create a local `.env` with your Supabase project values:

```sh
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON=your-anon-key
```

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
