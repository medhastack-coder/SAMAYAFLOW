# Slotra — appointment SaaS frontend

React + TypeScript frontend for a multi-purpose appointment booking SaaS. It has four portals (business admin, staff, customer, super admin), plus the public booking page and the marketing site.

The original static HTML prototype is kept in [`prototype/`](prototype/) for reference.

## Getting started

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Type-check, then production build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run typecheck` | TypeScript only |
| `npm run lint` | ESLint |

### Environment

Copy `.env.example` to `.env`.

| Variable | Meaning |
| --- | --- |
| `VITE_API_URL` | Base URL of the REST API, for example `https://api.example.com/v1` |
| `VITE_USE_MOCKS` | `true` serves every request from the in-browser mock API in `src/mocks`, so no backend is needed |
| `VITE_LIVE_API` | With mocks on, the addresses that go to the real API. `.env.example` has the current list |

The mock layer is an Axios adapter and is only loaded when `VITE_USE_MOCKS=true`. It is code-split out of the production bundle otherwise.

### Demo accounts (mock API)

Any password of 8 or more characters works. On the two-factor screen, any 6-digit code except `000000` works.

| Email | Lands in |
| --- | --- |
| `alex@aurawellness.com` | Business admin (owner) |
| `maya@aurawellness.com` | Staff portal (Maya's own bookings and customers only) |
| `superadmin@slotra.app` | Super admin console |

Customer portal: open `/portal`, enter any email, then click **Open the link (demo)**.
Public booking page: `/book/aura-wellness`. It always uses demo data, also when the real API is connected.

## Routes

| Path | Portal |
| --- | --- |
| `/` | Marketing site |
| `/login`, `/register`, `/forgot-password`, `/verify-email` | Auth |
| `/book/:slug` | Public booking wizard. `?service=<id>` opens it with a service chosen |
| `/manage#<token>` | The customer's private link: view, move or cancel a booking |
| `/portal/*` | Customer portal (passwordless sign-in) |
| `/app/*` | Business admin: dashboard, calendar, bookings, services, availability, team, customers, forms, booking pages, payments, automation, analytics, integrations, settings |
| `/staff/*` | Staff: today, my calendar, my availability, my customers |
| `/admin/*` | Super admin: overview, workspaces, plans, system & audit |

## Structure

```
src/
  app/             router, providers (QueryClient, MotionConfig, theme, toasts), route guards
  components/
    ui/            shadcn-style primitives (button, dialog, tabs, table…)
    motion/        Reveal, StaggerGroup, AnimatedNumber, AnimatedOutlet
    *.tsx          shared app components (page header, stat card, charts, empty state…)
  design-system/   tokens.css, motion tokens, status colours, chart styling
  features/<name>/ api.ts (requests) · hooks.ts (TanStack Query) · components/ · pages/
  layouts/         marketing, auth, business, staff, admin shells
  modules/         module registry, permission names, useModules / useCan
  mocks/           mock API used when VITE_USE_MOCKS=true
  services/api/    the single Axios client
  stores/          Zustand: session tokens, theme, UI overlays
  lib/             formatting, CSV, helpers
```

Conventions:

- Components never call Axios. Each feature's `api.ts` holds its requests and `hooks.ts` wraps them in TanStack Query.
- Filters, tabs and calendar views live in URL search params, so a view can be shared.
- Forms use React Hook Form with Zod schemas.
- Overlays that any page can open (booking sheet, customer sheet, new booking, service editor) are driven by `stores/ui-store.ts`.

### Modules and permissions

Navigation, routes and the command palette for `/app`, `/staff` and `/admin` are generated from [`src/modules/registry.ts`](src/modules/registry.ts) and filtered by the permissions the server returns from `GET /me`. To add a module, create its feature folder and add one entry to the registry.

These checks only shape the UI. The API must enforce every permission itself: frontend guards are not security.

## Motion

Animation uses [Motion](https://motion.dev) (`motion/react`).

- **Tokens** live in [`src/design-system/motion.ts`](src/design-system/motion.ts): `ease`, `duration`, `spring.snappy | gentle | bouncy`, and variants `fadeUp`, `fadeIn`, `scaleIn`, `stagger()`, `page`, `slide`. Use these, not one-off values.
- **Reduced motion**: `MotionConfig reducedMotion="user"` in `app/providers.tsx` respects the OS setting everywhere.
- **Page transitions**: portal layouts render `<AnimatedOutlet />` in place of `<Outlet />`.
- **Shared-layout indicators**: tabs, sidebar and portal navigation move the active pill with `layoutId`.
- **Lists**: `StaggerGroup` / `StaggerItem` cascade content in. `Reveal` animates sections as they scroll into view.
- **Numbers**: `AnimatedNumber` counts up stat values.
- **Wizards**: the booking and registration flows slide by direction (`slide` variants with `custom={dir}`).
- **Drag to reorder**: the booking-form builder uses `Reorder`.
- **Dialogs and sheets** animate in and out through `AnimatePresence`.

## Theming

Light and dark themes come from CSS variables in `src/design-system/tokens.css`, mapped to Tailwind v4 in `src/index.css`. The theme toggle saves the choice in `localStorage` (`slotra-theme`). A small script in `index.html` applies it before first paint.
