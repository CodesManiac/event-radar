# Event Radar Nigeria

Event Radar aggregates public event listings from multiple providers into one searchable, filterable discovery interface. It helps visitors find upcoming events in Nigeria and then visit the original source for details, registration or ticket purchases. Event Radar does not sell tickets or host events.

![Event Radar desktop discovery feed](docs/event-radar-desktop.jpg)

## Features

- Multi-provider aggregation from Bushdrum and nawhe.
- Keyword search and supported-location filtering.
- Category navigation via shareable links.
- Date presets and custom date ranges.
- URL-driven filters that can be copied, bookmarked and shared.
- Responsive event discovery with a mobile filter drawer enhanced by JavaScript.
- Real provider imagery with decorative category artwork as a fallback.
- Provider attribution on every card and in the site footer.
- Timezone-aware date and time rendering.
- Expired-event filtering while preserving ongoing events with a valid future end date.
- Qualified result counts and bounded pagination.
- Defensive normalization of untyped provider payloads.
- Honest partial and complete provider-failure states.
- Progressive enhancement: native GET forms and links work without JavaScript; JavaScript adds client-side navigation and the mobile drawer.
- Accessible focus handling, keyboard operation and reduced-motion support.

## Technology stack

Versions below are the resolved versions in `package-lock.json`.

| Area | Installed versions |
| --- | --- |
| Runtime | Node.js 24 (developed and validated); Node.js ≥ 20.9 expected for Next.js 16 |
| Framework | Next.js 16.4.6 (App Router), React 19.3.0, React DOM 19.3.0 |
| Language | TypeScript 5.9.3 |
| Styling | Tailwind CSS 4.3.3 with `@tailwindcss/turbopack` 4.3.3 |
| Tests | Vitest 5.0.5, Testing Library React 16.3.3, jsdom 30.1.3 |
| Linting | ESLint 9.39.5, `eslint-config-next` 16.4.6 |
| Types | `@types/node` 24.19.2, React type packages 19.x |

No database, authentication, API keys or paid services are required.

## Architecture

```mermaid
flowchart LR
  A[Browser] --> B{Next.js entry}
  B -->|Page request| C[Server-rendered home page]
  B -->|GET /api/events| D[Route handler]
  C --> E[Query validation]
  D --> E
  E --> F[Events service]
  F --> G[TTL cache and in-flight coalescing]
  G -->|Cache hit| J[Filter, merge, sort and paginate]
  G -->|Cache miss| H[Provider adapters in parallel]
  H --> I[Normalization and price/image guards]
  I --> J
  J --> K[HTML or JSON response]
  K --> A
```

### Rendering and caching

- The home page uses **dynamic server-side rendering**. Query-dependent results are present in the initial HTML and work before hydration and with JavaScript disabled.
- React Server Components render the page, results grid and provider-derived content. Client components are limited to interactive enhancements such as search navigation, the mobile drawer and the header location selector.
- Cache Components, partial prerendering and streamed event-result placeholders are **not** active. The configuration sets `cacheComponents: false` and `partialPrefetching: false`, and there is no route-level loading boundary for the feed.
- Provider adapters issue parallel fetches with per-provider `revalidate` windows: 120 seconds for Bushdrum and 60 seconds for nawhe.
- The service keeps a 60-second, bounded in-process response cache (100 entries maximum). This cache is **per server instance** and is not a shared distributed cache.
- Identical concurrent queries share one in-flight provider round-trip.
- The trade-off is that an uncached page request waits for the relevant provider responses before returning HTML. In exchange, the feed is reliable without client JavaScript and provider failures can be represented directly in the server response.
- `GET /api/events` exposes the same validated pipeline as JSON: `{ events, total, page, size, hasMore, totalIsExact, sources }`. Invalid queries return `400`; total provider failure returns `502`; provider rate limits return `503`.

### Data integrity

- A provider record must have a title, valid absolute source URL and usable start time; unusable records are skipped rather than fabricated.
- Price values are never converted between currencies or rewritten. Numeric prices require a recognized ISO currency code, finite positive amounts and an ordered range. minor-unit fields are converted with currency-specific ISO exponents rather than a universal divisor. Numeric prices are suppressed when a provider label or explicit ticket-price statement reliably names a different currency; explicit Free and `Paid · see source` states remain.
- Image URLs must be absolute HTTPS URLs. Non-network schemes fail closed, external images use `no-referrer` and lazy loading, and broken images fall back to category artwork. Only allowlisted hosts are routed through the Next.js image optimizer; the app is not an open image proxy.
- Provider failures are isolated. One failing provider produces partial results with a visible notice; all relevant providers failing produces an error state. Raw provider errors and payloads never cross the API boundary.

## Data sources and attribution

Event data comes from:

- [Bushdrum](https://bushdrum.com) — public events API, documented at [bushdrum.com/developers](https://bushdrum.com/developers). Bushdrum fair use requires visible credit and links back to the source.
- [nawhe](https://nawhe.com) — public Events API, documented at [nawhe.com/developers/events-api](https://nawhe.com/developers/events-api) with an OpenAPI specification at `/api/v1/openapi.json`.

Both providers are credited in the site footer, and each event card links to its original listing. Current location filters cover all available Nigerian results plus Lagos and Ibadan; the unfiltered Bushdrum view is Lagos-scoped because its API requires a city. Coverage is partial and varies by provider and city, so this app does not claim comprehensive nationwide inventory.

TechLinkUp is **not** an integrated provider.

## Local development

### Prerequisites

- Node.js ≥ 20.9 (Node.js 24 was used for validation)
- npm
- Network access to the two public provider APIs

No environment variables or API keys are required.

### Commands

```bash
npm ci
npm run dev        # http://localhost:3000
```

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the development server with Turbopack |
| `npm run build` | Create the production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Generate route types and run `tsc --noEmit` |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm audit` | Audit production and development dependencies |
| `npm audit --omit=dev` | Audit production dependencies only |

## Testing and security

The final suite contains **155 tests in 18 files**. It covers provider adapters against contract fixtures and degraded payloads, query validation, price and image normalization, currency-specific minor-unit conversion, service caching and in-flight coalescing, pagination, component states, mobile drawer behaviour and accessibility interactions. Tests are offline and do not call live providers.

Final dependency audits reported **0 vulnerabilities** for both `npm audit` and `npm audit --omit=dev`. Non-advisory npm notices remain for a deprecated `eslint` release line and blocked optional install scripts on this machine.

Image handling is deliberately narrow: only absolute HTTPS URLs are accepted, relative and unsafe schemes are rejected, external images send `no-referrer`, and only an explicit host allowlist is proxied through the optimizer. Provider failures are tested at both adapter and UI levels. These measures reduce risk; they are not a guarantee of security or full WCAG compliance.

## Known limitations

- The feed depends on upstream provider coverage and data quality.
- Geographic coverage is limited to the Nigerian locations exposed by the current adapters.
- Cross-provider duplicates may remain where event identity cannot be reliably established.
- Provider fetches are bounded, so totals can be qualified rather than exact.
- Pagination is bounded to a reachable offset window.
- The service cache is per Node.js instance rather than shared across instances.
- Uncached requests wait for relevant provider responses before initial HTML is returned.
- External provider images may become unavailable or change without notice.
- Provider-supplied price data can still be unreliable; suspicious but structurally valid values are shown verbatim or omitted only when there is reliable contradictory evidence.
- Event Radar does not sell tickets, manage registrations or host events.

## Future improvements

Possible future work includes authorized additional providers, broader geographic coverage and stronger cross-provider event matching. No delivery schedule is promised.

## Screenshot

The current production interface is shown above and saved at `docs/event-radar-desktop.jpg`.
