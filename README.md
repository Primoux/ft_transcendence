*This project has been created as part of the 42 curriculum by alpayet, cviel, enchevri, kbarru, mlouis.*

# ft_transcendence

## Description

**MagicDle** is a daily guessing game (a "-dle" game) about Magic: The Gathering cards. A card is selected at random every day, and each player must guess which one it is.
With every guess, the similarities and differences between the guessed card and the correct one are shown (colours, mana value, types, rarity, set, power/toughness…). The player must deduce from their knowledge of MTG which card has been selected today.

Around the game, MagicDle is a small social website:

+ accounts with verified emails, Discord login and optional two-factor authentication;
+ public or private profiles with avatars, game statistics and achievements;
+ friends with online status, and real-time direct messages between friends;
+ daily and all-time leaderboards, global or among friends;
+ an admin page for moderators, admins and the owner;
+ personal data export and account deletion (GDPR), privacy policy and terms of service;
+ monitoring of the server and the game with Prometheus and Grafana, with alerts posted to Discord.

## Instructions

### Prerequisites :

+ Docker with the Compose plugin (`docker compose`)
+ A UNIX-like environment with recent versions of `sh` and `make` installed
+ OpenSSL 3 (to create the self-signed HTTPS certificate)
+ NodeJS 24+ and npm 11+, only to work on the code from the host (editor types, `make prisma`)

### Starting

Clone the project, then create your `.env` from the example and fill in its values:

```sh
cp .env.example .env
```

Then run `make prod`. It will:

1. create a self-signed HTTPS certificate in `certs/` if there is none;
2. build and start every service: database, backend, frontend (nginx), card import, Prometheus and Grafana.

The app is then available at `https://localhost:8443` (accept the certificate warning once).
On the first start, the card pool is imported from Scryfall before the game can be played.

In production the backend needs a mail server to send verification codes: set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and `SMTP_PASS` in `.env`, or the backend refuses to start.
Discord login needs `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` and `DISCORD_REDIRECT_URI`. Every variable is described in [DEV_DOC.md](DEV_DOC.md#secrets-handling).

The owner account is created on first start; its password is printed once in the backend logs: `docker compose logs backend | grep -i password`.

### Other commands

| Command | What it does |
|---|---|
| `make` | List the available targets |
| `make dev` | Start in dev mode with hot reload: app on `http://localhost:5173`, Mailpit (catches every email) on `http://localhost:8025`, ten seeded fake accounts |
| `make ingest` | Import the card pool in dev mode (done automatically in prod) |
| `make ci` | Run the lint, type check and build of the CI locally (formatting: `npm run format:check`) |
| `make logs` / `make ps` | Show the logs / the running containers |
| `make down` | Stop everything and remove the prod volumes |
| `make down-dev` | Stop everything and remove the dev database |

Grafana is available at `http://localhost:3000` (login: `GRAFANA_USER` / `GRAFANA_PASSWORD` from `.env`).

See [DEV_DOC.md](DEV_DOC.md) for the developer workflow (migrations, API, monitoring, deployment).

## MagicDle: project sections

> Draft of the sections the subject requires on top of the main README. Every `[TODO]` is
> something the team has to fill in or confirm. Feature and module ownership was inferred from
> the git history.

## Team Information

| Login | Name | Role(s) | Responsibilities |
|---|---|---|---|
| alpayet | Alexandre Payet | Tech Lead / Architect, Developer | Data layer (Prisma schema, migrations, repositories), Scryfall card ingestion, data model and repositories of friendships, achievements and messages, messages API, leaderboard API |
| cviel | Corentin Viel | Developer | Game logic on the backend (daily card, guesses, attribute comparison, game sessions), achievement routes and unlocks |
| enchevri | Enzo Chevrier | Product Owner, Developer | Monitoring and alerting (Prometheus, Grafana, Discord alerts), permissions and admin page, frontend of friends, achievements, leaderboard, profile and profile settings, daily card route, CI, Prettier, dev seed |
| kbarru | Killian Barru | Project Manager / Scrum Master, Developer | Project setup and containers, authentication and sessions, email verification, 2FA, Discord login, avatars, GDPR, HTTPS + ModSecurity, deployment, redesign of the landing and game pages |
| mlouis | Marylène Louis | Developer | Game page (search bar, hint table, summary, history), card cache in IndexedDB, Socket.IO setup, online status and notifications, messages page |

## Project Management

- **Work organization:** [TODO: how tasks were split (by feature? by layer?), how often the team met, sprint or not].
- **Tools:**
  - GitHub Issues, with issue forms for bugs and feature requests (`.github/ISSUE_TEMPLATE/`).
  - GitHub pull requests with a shared template (`.github/pull_request_template.md`); work happens on feature branches merged into `dev`.
  - GitHub Actions CI on every pull request and every push to `dev` (Prettier format check, lint, type check, build, then `make prod` and a container health check).
  - [TODO: project board, Trello, Notion…?]
- **Communication:** Discord [TODO: confirm, and list other channels]. Deploys and monitoring alerts are also posted to Discord channels through webhooks.

## Technical Stack

### Frontend
- **React 19 + TypeScript**, built with **Vite**.
- **React Router** for pages.
- **Tailwind CSS v4 + daisyUI 5** with a custom theme (`magicdle`): one colour palette and shared typography (Beleren and Matrix fonts for titles, the system font for body text).
- **lucide-react** icons, **sonner** toasts, **socket.io-client** for real-time events.
- **Dexie** (IndexedDB) to cache card search data in the browser.

### Backend
- **Node.js + Express 5 + TypeScript**.
- **Prisma ORM** with the `pg` adapter.
- **Zod** to validate every request body.
- **Socket.IO** for presence, friend notifications and chat.
- **bcryptjs** for password hashes, **nodemailer** for emails (Brevo SMTP relay in prod, Mailpit in dev), **sharp** + **multer** for avatar uploads.

### Database
- **PostgreSQL 16.** The data is strongly relational (users, friendships, messages, game sessions, guesses, cards), and integrity matters: unique constraints (one session per user per day, one friendship per pair), cascading deletes when an account is deleted (GDPR). Postgres also offers native arrays and enums, used for card types and colours, and is first-class in Prisma.

### Infrastructure and other tools
- **Docker Compose** runs the whole stack with one command (`make prod`); `make dev` adds hot reload and Mailpit.
- **nginx with ModSecurity and the OWASP Core Rule Set** serves the frontend over HTTPS, proxies `/api` and `/socket.io` to the backend, and blocks common attacks.
- **Prometheus + postgres-exporter + Grafana** for metrics, dashboards and Discord alerts. The backend exposes its metrics (`@prometheus-io/client`) on port 9100, inside the Docker network only; Grafana dashboards and alert rules are provisioned from files in `grafana/`.
- **Prettier** (one config for both apps, checked in CI) and **oxlint** for the frontend.
- **Scryfall API** as the source of card data, imported by a one-shot ingestion job.
- **GitHub Actions** CI; a pull-based deploy on the server (a systemd timer deploys the newest `dev` commit that passed CI).

### Justification of major choices
- **Express:** minimal and well documented, a good fit for a team coming from C/C++ that had to learn web development.
- **Prisma:** typed queries checked at compile time, and versioned migrations shared by the whole team.
- **React + Vite:** component model for a UI with a lot of shared pieces; Vite gives a fast dev server.
- **Tailwind + daisyUI:** a theme-driven design system without writing a CSS framework by hand.
- **Socket.IO:** reconnection and per-user rooms out of the box, needed for presence and chat.
- [TODO: add or adjust reasons the team actually had]

## Database Schema

Diagrams: [conceptual model](docs/db/MCD.svg), [Prisma UML](docs/db/MLD%20prisma-uml.png).

```mermaid
erDiagram
    User ||--o{ AuthSession : has
    User ||--o{ OAuthAccount : "logs in with"
    User ||--o{ OtpVerification : "has pending codes"
    User ||--o{ Friendship : sends
    User ||--o{ Friendship : receives
    User ||--o{ Message : sends
    User ||--o{ Message : receives
    User ||--o{ GameSession : plays
    User ||--o{ UserAchievement : unlocks
    Achievement ||--o{ UserAchievement : "is unlocked as"
    DailyGame ||--o{ GameSession : "is played in"
    MagicCard ||--o{ DailyGame : "is the target of"
    GameSession ||--o{ Guess : contains
    MagicCard ||--o{ Guess : "is guessed in"
```

| Table | Purpose | Key fields |
|---|---|---|
| `User` | Accounts | `id` (cuid), `username` (unique), `email` (unique, set once verified), `passwordHash` (nullable for Discord-only accounts), `emailVerifiedAt`, `twoFactorEnabledAt`, `privateProfile` (bool), `role` (USER, MODERATOR, ADMIN, OWNER), `avatarKey` |
| `AuthSession` | Login sessions | `id` (SHA-256 of the cookie token, the raw token is never stored), `expiresAt` (idle), `absoluteExpiresAt` (hard cap), `lastSeenAt` |
| `OAuthAccount` | Discord accounts linked to users | primary key (`provider`, `providerAccountId`) |
| `OtpVerification` | 6-digit email codes | primary key (`type`, `userId`), `codeHash` (HMAC-SHA256), `expiresAt`, `sentAt`, `attempts`, `type` (email check, login, 2FA, delete account, data export…) |
| `Friendship` | Friend requests and friendships | `senderId`, `receiverId` (unique pair), `status` (PENDING, ACCEPTED) |
| `Message` | Direct messages | `senderId`, `receiverId`, `content`, `createdAt` (indexed for conversations) |
| `MagicCard` | Card pool imported from Scryfall | `oracleId` (PK), `name`, `manaValue` (int), `types` / `supertypes` / `subtypes` (text arrays), `colorIdentity` (enum array), `power` / `toughness` (text: can be `*`), `rarity`, `releaseSet`, `releaseDate`, `edhrecRank` (popularity) |
| `DailyGame` | The card to find for one day and mode | `date`, `mode` (CLASSIC, HARDCORE, ARTWORK), unique (`mode`, `date`), `targetCardId` |
| `GameSession` | One user's attempt at one daily game | unique (`userId`, `dailyGameId`), `status` (IN_PROGRESS, WON, LOST), `elapsedTimeMs` |
| `Guess` | Each card guessed in a session | primary key (`gameSessionId`, `attemptNumber`), unique (`gameSessionId`, `guessedCardId`) |
| `Achievement` / `UserAchievement` | Achievement definitions and unlocks | `category` (WIN, GUESS, OTHER), `targetValue`, `unlockedAt` |
| `ScryfallSyncCard`, `StagingOracleCard`, `StagingCardHistory` | Working tables of the card ingestion job | — |

Every table that belongs to a user cascades on delete, so deleting an account removes all of its data.

## Features List

| Feature | Description | Team member(s) |
|---|---|---|
| Classic daily game | Guess the day's Magic card; each guess shows hints per attribute (colours, mana value, types, rarity, set, power/toughness…), higher/lower for numbers. Progress is restored on reload. | cviel (game logic), alpayet (data layer), mlouis (game page) |
| Card search | Search bar with keyboard navigation and suggestions, backed by the card list cached in IndexedDB and refreshed once a day. | mlouis |
| Card data import | One-shot job that imports and updates the card pool from Scryfall. | alpayet |
| Accounts | Sign-up with email and password; every account needs a verified email (6-digit code). | kbarru (auth routes, sessions, email codes), enchevri (sign-up and login forms) |
| Discord login | OAuth2 with PKCE; the Discord email is used when it's verified and free. | kbarru |
| Two-factor authentication | Optional email code at login. | kbarru |
| Profile and settings | Profile page with stats, achievements and friends; avatar upload and removal, username, email and password changes (Discord accounts can add a password), private profile, account deletion. | kbarru (first profile page, editing routes, avatars), enchevri (profile and settings pages as they are now) |
| Personal data (GDPR) | Data export, account deletion (confirmed by code), privacy policy and terms pages, minimal server logs. | kbarru |
| Friends | Requests by username, accept/decline/remove, friend list with each friend's stats, online status, real-time notification of new requests. | alpayet (data model), enchevri (routes and pages), mlouis (online status and notifications) |
| Direct messages | Real-time chat between friends, with pagination, a length limit and new-message notifications. | alpayet (model and routes), mlouis (page and WebSocket) |
| Achievements | Unlocked by wins, guess counts and special events (e.g. first try); shown on the profile as a sorted grid with progress bars. | alpayet (model, seed), cviel (routes, unlocks), enchevri (display, milestone achievements) |
| Leaderboard | Daily ranking (with the day's card once you've found it) and all-time ranking, global or among friends; podium and your own row highlighted. | enchevri (page), alpayet (routes) |
| Roles and admin page | Four roles (user, moderator, admin, owner). Staff can list and filter users, reset a username (the user is emailed), remove an avatar, delete an account; admins change roles; only the single, undeletable owner manages admins. | enchevri |
| Monitoring and alerting | Prometheus metrics, Grafana dashboards, alerts posted to Discord. | enchevri |
| Security of the server | HTTPS, nginx with ModSecurity and the OWASP Core Rule Set in front of the app, server-side sessions instead of JWT. | kbarru |
| CI and deployment | GitHub Actions; automatic pull-based deploys of `dev`, announced on Discord. | enchevri (CI), kbarru (deployment) |
| Design system | daisyUI `magicdle` theme, MTG fonts, shared form components, 3D card on the auth pages; later landing page, game page and navbar redesign. | enchevri, kbarru |
| Responsive layout | Every page usable on phones and tablets. | enchevri |
| Seed | Seed script with the achievements and a set of Magic cards; owner account; in dev, ten fake users with friendships and 14 days of games, to test the leaderboard and profiles. | alpayet (seed script, cards, achievements), enchevri (owner, fake users, games) |
| [TODO: anything missing] | | |

## Modules

Subject: ft_transcendence v21.2: 14 points required, up to 5 bonus points (Major = 2 pts, Minor = 1 pt).

> [TODO] Module names below are the team's working names: replace them with the exact names from
> the subject and check each Major/Minor value before the evaluation.

| Module | Type | Points | Why we chose it | How it was implemented | Member(s) |
|---|---|---|---|---|---|
| Frameworks for the frontend and the backend | Major | 2 | A component model for a UI with many shared pieces, and a minimal, well documented backend | React + Vite + Tailwind/daisyUI; Express 5 + TypeScript | all |
| ORM | Minor | 1 | Typed queries checked at compile time, versioned migrations shared by the team | Prisma with PostgreSQL | alpayet |
| User management | Major | 2 | Accounts are needed for daily progress, stats and friends | Sign-up with verified email, sessions, profiles, avatars, settings | kbarru, enchevri |
| Remote authentication (OAuth) | Minor | 1 | Sign in without creating a password | Discord OAuth2 with PKCE | kbarru |
| Two-factor authentication (2FA) | Minor | 1 | Protect accounts beyond the password | Email codes (HMAC-hashed, 5 min, attempt limit) | kbarru |
| Permissions and roles | Major | 2 | Moderate users without database access | Four roles (user, moderator, admin, owner), role middleware on the API, admin page | enchevri |
| GDPR compliance | Minor | 1 | Users keep control over their personal data | Data export, account deletion confirmed by code, privacy policy and terms pages, minimal logs | kbarru |
| Monitoring with Prometheus and Grafana | Major | 2 | See the state of the server and the game, and be warned of problems | Backend metrics (HTTP traffic, logins, games, online users), Prometheus, postgres-exporter, 3 provisioned Grafana dashboards, alert rules routed to Discord by severity | enchevri |
| Gamification | Minor | 1 | Give players a reason to come back every day | Achievements with progress, daily and all-time leaderboards | alpayet, cviel, enchevri |
| Real-time features with WebSockets / user interaction | Major | 2 | A social game needs live presence and messages | Socket.IO rooms per user: direct messages, online status, friend request notifications; friends and profiles | mlouis, alpayet, enchevri |
| Custom-made design system with reusable components | Minor | 1 | One consistent look across pages, and new pages built from existing pieces instead of near-duplicates | A daisyUI theme (`magicdle`) holding the colour palette as tokens, so components never use raw colours; typography with Magic's Beleren and Matrix fonts for titles, headings, navbar and footer, and the system font for body text; lucide icons throughout; 10 reusable components: Avatar, Spinner, ErrorMessage, TextField, PasswordField, SubmitButton, CodeForm, Card3D, Backdrop, Panel (plus AuthLayout, LegalPage and DiscordButton) | enchevri, kbarru |
| Module of choice: CI/CD pipeline | Minor | 1 | See below | See below | enchevri, kbarru |

**Total:** 17 points (14 required + 3 bonus).

Also implemented, not counted above: a WAF (nginx + ModSecurity + OWASP Core Rule Set; kbarru).

### Module of choice: CI/CD pipeline

**Why it deserves a module.** Five people push to the same `dev` branch, and the project is evaluated by running `make prod` on a clean machine the team doesn't control. A change that builds on one laptop can still break the shared branch, or only fail once containers start together. The pipeline checks every change the way the evaluation will run it, and it puts each passing change online without anyone touching the server. That is continuous integration and continuous delivery, which the subject's other modules don't cover. It took real work beyond the app itself: a test environment rebuilt from scratch on every run, health checks for every service, and a deployment that needs no open port and no secret stored on GitHub.

**Continuous integration** (`.github/workflows/ci.yml`, GitHub Actions), on every pull request to `dev` or `main` and every push to `dev`:
- in parallel: the Prettier format check, then lint (oxlint), type check and build for the frontend and for the backend;
- then a full production run: a fresh `.env` from `make_env.sh`, `make prod`, and a wait until every container reports healthy;
- a failure if any container stays unhealthy or exits with an error (the one-shot card ingestion job must exit with code 0);
- smoke tests: the backend's `/health`, then the site and `/api/health` over HTTPS through nginx, checking the certificate;
- the containers' logs printed on failure, and a cleanup in every case;
- a newer push to the same branch cancels the run in progress.

**Continuous delivery** (`deploy/`), on the server:
- a systemd timer runs `deploy/poll.sh` every 2 minutes;
- the script asks GitHub's public API for the newest `dev` commit whose CI run passed, and deploys it only if it's ahead of what's running: checkout, `make prod`, then a wait for `/api/health`;
- it never goes back to an older commit, and refuses to deploy if tracked files were edited on the server;
- each deploy, and each failure, is announced in a Discord channel;
- GitHub never connects to the server: there is no inbound port to open and no secret to store on GitHub;
- `deploy/install.sh` sets up a new server: it creates `.env`, starts the app and installs the timer.

## Individual Contributions

### alpayet
- **Work:**
  - Data layer: Prisma schema, migrations and repositories used by the whole backend; database diagrams.
  - Card ingestion: downloads Scryfall's bulk data, filters playable cards, stages them and upserts the card pool.
  - Data model and repositories of friendships (unique unordered pairs), achievements and messages.
  - Seed script, with the achievements and the seeded Magic cards.
  - Messages API (conversation with a user, send with Zod validation) and leaderboard API (daily and all-time, UTC days).
- **Challenges:** [TODO: confirm] From the git history: the ingestion used too much RAM with in-memory maps, so it was moved to staging tables; card names aren't unique across reprints.

### cviel
- **Work:**
  - Game logic on the backend: daily card selection, game creation, guess checking and attribute comparison (higher/lower for numbers, power and toughness), Zod validation of guesses.
  - Game sessions: guesses tied to the logged-in user, status set to won in the database, guess history.
  - The card pool sent to the client is stripped of the information that would give the answer away.
  - Achievement routes and unlocks, including the special "first try" achievement.
- **Challenges:** [TODO: confirm] From the git history: learning the database layer while writing the game logic, and keeping the client from getting the answer.

### enchevri
- **Work:**
  - Monitoring: backend metrics, Prometheus and postgres-exporter, the Server and Game Grafana dashboards, alert rules (5xx ratio and bursts, failed logins, memory, database) sent to Discord.
  - Roles and admin page, backend and frontend, with the owner/admin rules.
  - Friends: routes, profile integration, add by username, request notifications.
  - Leaderboard page (daily and all-time, friends/global), on top of alpayet's routes, and the daily card route (the day's card, hidden until you've won).
  - Profile page and profile settings (`EditProfilePage`): stats, achievements grid, sections, avatar removal, account deletion.
  - Early frontend: daisyUI theme and fonts, navbar, auth pages and their form components, Card3D, Spinner.
  - CI workflow (GitHub Actions), Prettier setup and its CI check, owner and dev data in the seed (fake users, friendships, past games), on top of alpayet's seed script, responsive pass on every page.
- **Challenges:**
  - Grafana provisioning: dashboards and alerts are files, not UI edits, and a single mistake in an alerting file stops Grafana entirely.
  - Getting counters that make sense in Prometheus: counters must exist at zero from startup, and labels per route made the 5xx ratio wrong until it was based on label-free counters.
  - ModSecurity blocking `DELETE` requests, which broke friend removal until the allowed methods were set.
  - The owner/admin/moderator rules: staff can't change their own role, and the single owner can't be deleted. [TODO: confirm]

### kbarru
- **Work:**
  - Project setup: first backend and frontend, containers, Makefile, env script, prod build and dev workflow with `compose watch`.
  - Authentication: register/login routes, then server-side sessions instead of JWT; email verification with generic OTP codes, email 2FA, Discord login; real emails through Brevo in production.
  - First profile page and profile editing routes, privacy setting, avatars.
  - GDPR: data export, account deletion, minimal logs, no IP or user agent stored, Privacy Policy and Terms pages, periodic cleanup of expired data.
  - Infrastructure: HTTPS and ModSecurity in front of the app (Vault was tried, then dropped for `.env`), pull-based deployment of `dev` with Discord notifications.
  - Design: redesign of the landing page, game page and navbar, shared Panel and ErrorMessage components, illustrations.
- **Challenges:**
  - Switching from imperative to asynchronous development: promises, `async`/`await`, and code that waits on the network or the database instead of running line by line.
  - Finding a balance between security and tedium: HashiCorp Vault was set up for secrets, then dropped for a `.env` readable by its owner only, as it made every setup and deploy heavier than the project needed.
  - Enabling good coding practices through containerization and dev environments: one command to start the whole stack, hot reload in dev, a separate dev database, and the same images in CI and in production.

### mlouis
- **Work:**
  - Game page: comparison table revealed one cell at a time, summary of what is known so far (number ranges, arrays), colour images, win screen, history after a reload.
  - Search bar: dropdown with suggestions, keyboard and mouse navigation, guess with Enter.
  - Card cache in IndexedDB (about 30,000 cards), refreshed once a day.
  - Socket.IO setup, friends' online status and toast notifications when they come online.
  - Messages page: chat between friends over WebSockets, pagination, length limit, new-message notifications.
- **Challenges:** [TODO: confirm] From the git history: localStorage was too small for the card list, so it moved to IndexedDB; online status stayed wrong with several tabs open.



## Resources

+ [ExpressJS docs](https://expressjs.com/en/5x/starter/hello-world/)
+ [Prisma docs](https://www.prisma.io/docs/v7/prisma-orm/quickstart/prisma-postgres)
+ [Backend Full Course | NodeJS ExpressJS PostgreSQL Prisma & Dockee](https://www.youtube.com/watch?v=9BD9eK9VqXA&t=11807s)

### AI Usage

Artificial intelligence was used at lengths to provide explanations on key concepts in web development such as **async programming**
It was a great help to have a artificial mentor for transitionning from C/C++ programming into designing a full-stack web application.
As helpful as it was in teching concepts and warning of common pitfalls, AI was instructed to not provide heavy code snippets.
As most parts of this readme were not maintained during the development, AI was also used to write its structure by infering from chats and repo history. Every missing piece was then added by hand by the adequate team member. 