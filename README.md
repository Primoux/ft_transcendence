*This project has been created as part of the 42 curriculum by alpayet, cviel, enchevri, kbarru, mlouis.*

# ft_transcendence

## Description

a GameDLe game with the theme of Magic: The Gathering Cards. A card is selected at random everyday, and each player must guess which one it is.
With every guess, the similarities and differences between the guessed card and the correct one are shown. The player must deduct from their knowledge of MTG which card has been selected today.

## Instructions

### Prerequisites :

+ NodeJS 24+
+ npm 11+
+ A UNIX-like environment with recent versions of `sh` and `make` installed
+ openSSL 3.6 (for generating env variables)

### Starting

Clone the project, then run `make`.
a .env file will be created with random values, then every service will be launched.

If you rather use custom values, create and populate a `.env` file at the root of the repo,
using the `.env.example` file as reference, then run `docker compose up -d` to start the backend, frontend, and db.

## MagicDle: project sections

> Draft of the sections the subject requires on top of the main README. Every `[TODO]` is
> something the team has to fill in or confirm. Feature and module ownership was inferred from
> the git history.

## Team Information

| Login | Name | Role(s) | Responsibilities |
|---|---|---|---|
| alpayet | Alexandre Payet | [TODO: e.g. Developer] | Card data pipeline (Scryfall ingestion), game API, direct messages backend, friendships. [TODO: confirm] |
| cviel | Corentin Viel | [TODO] | Game logic on the backend (daily card, guesses, comparison of attributes), achievements. [TODO: confirm] |
| enchevri | Enzo Chevrier | [TODO] | Monitoring and alerting (Prometheus, Grafana, Discord alerts), admin page, leaderboard page, frontend design system, CI [TODO: confirm] |
| kbarru | Killian Barru | [TODO] | Authentication (email codes, 2FA, Discord login), GDPR features, CD. [TODO: confirm] |
| mlouis | Marylène Louis. | [TODO] | Game page (search bar, hint table, history), Socket.IO setup, messages page. [TODO: confirm] |

Roles to assign: [TODO: PO, PM, Tech Lead, Developers… and who holds each].

## Project Management

- **Work organization:** [TODO: how tasks were split (by feature? by layer?), how often the team met, sprint or not].
- **Tools:**
  - GitHub Issues, with issue forms for bugs and feature requests (`.github/ISSUE_TEMPLATE/`).
  - GitHub pull requests with a shared template (`.github/pull_request_template.md`); work happens on feature branches merged into `dev`.
  - GitHub Actions CI on every pull request and every push to `dev` (lint, type check, build, smoke test).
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
- **nginx with ModSecurity and the OWASP Core Rule Set** serves the frontend over HTTPS, proxies `/api`, `/socket.io` and `/grafana`, and blocks common attacks.
- **Prometheus + postgres-exporter + Grafana** for metrics, dashboards and Discord alerts.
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
| Classic daily game | Guess the day's Magic card; each guess shows hints per attribute (colours, mana value, types, rarity, set, power/toughness…), higher/lower for numbers. Progress is restored on reload. | cviel, alpayet (backend), mlouis (frontend) [TODO: confirm] |
| Card search | Search bar with keyboard navigation and suggestions, backed by a cached card list. | mlouis [TODO: confirm] |
| Card data import | One-shot job that imports and updates the card pool from Scryfall. | alpayet |
| Accounts | Sign-up with email and password; every account needs a verified email (6-digit code). | [TODO] |
| Discord login | OAuth2 with PKCE; the Discord email is used when it's verified and free. | kbarru |
| Two-factor authentication | Optional email code at login. | kbarru |
| Profile and settings | Avatar upload, username, email and password changes, private profile. | [TODO] |
| Personal data (GDPR) | Data export, account deletion (confirmed by code), privacy policy and terms pages, minimal server logs. | kbarru [TODO: confirm] |
| Friends | Requests, accept/decline/remove, online status, real-time notifications. | enchevri, alpayet [TODO: confirm] |
| Direct messages | Real-time chat between friends. | alpayet (backend), mlouis (frontend) |
| Achievements | Unlocked by wins, guess counts and special events (e.g. first try). | cviel, alpayet |
| Leaderboard | Ranking of players. | enchevri, alpayet |
| Admin page | Role-based moderation (moderator, admin, owner). | enchevri |
| Monitoring and alerting | Prometheus metrics, Grafana dashboards, alerts posted to Discord. | enchevri |
| CI and deployment | GitHub Actions; automatic pull-based deploys of `dev`. | kbarru, enchevri |
| Design system | Landing page, game page and navbar redesign; shared components and theme. | kbarru |
| [TODO: anything missing] | | |

## Modules

> [TODO] Replace this list with the modules the team actually chose, using the exact names from
> the subject, and check each one's Major/Minor value. The candidates below are guesses based on
> what is implemented.

| Module | Type | Points | Why we chose it | How it was implemented | Member(s) |
|---|---|---|---|---|---|
| [TODO: backend framework module] | [TODO] | [TODO] | [TODO] | Express + TypeScript | [TODO] |
| [TODO: frontend framework module] | [TODO] | [TODO] | [TODO] | React + Vite + Tailwind | [TODO] |
| [TODO: database / ORM module] | [TODO] | [TODO] | [TODO] | PostgreSQL + Prisma | [TODO] |
| [TODO: user management / authentication] | [TODO] | [TODO] | [TODO] | Email codes, sessions, profiles, avatars | [TODO] |
| [TODO: remote authentication (OAuth)] | [TODO] | [TODO] | [TODO] | Discord OAuth2 with PKCE | kbarru |
| [TODO: 2FA module] | [TODO] | [TODO] | [TODO] | Email codes (HMAC-hashed, 5 min, attempt limit) | kbarru |
| [TODO: real-time / chat module] | [TODO] | [TODO] | [TODO] | Socket.IO rooms per user | mlouis, alpayet |
| [TODO: monitoring module] | [TODO] | [TODO] | [TODO] | Prometheus, Grafana, Discord alerts | enchevri |
| [TODO: WAF / security module] | [TODO] | [TODO] | [TODO] | nginx + ModSecurity + OWASP CRS | [TODO] |
| [TODO: GDPR module] | [TODO] | [TODO] | [TODO] | Export, deletion, legal pages | kbarru |
| Custom-made design system (min. 10 reusable components) | Minor [TODO: confirm] | 1 | Keep a consistent look across pages | daisyUI theme tokens, shared typography, lucide icons; components: Avatar, Spinner, ErrorMessage, TextField, PasswordField, SubmitButton, CodeForm, Card3D, Backdrop, Panel (+ AuthLayout, LegalPage, DiscordButton) | kbarru |
| [TODO: module of choice] | [TODO] | [TODO] | [TODO: justify the custom module] | [TODO] | [TODO] |

**Total:** [TODO] points (Major = 2 pts, Minor = 1 pt).

## Individual Contributions

### alpayet
- **Work:** Scryfall ingestion pipeline and its staging tables; game routes; direct messages backend; friendships; leaderboard and achievement backend. [TODO: confirm and complete]
- **Challenges:** [TODO]

### cviel
- **Work:** Backend game logic (daily card selection, game sessions, guess history, attribute comparison, Zod validation of guesses); achievement unlocks, including "first try". [TODO: confirm and complete]
- **Challenges:** [TODO]

### enchevri
- **Work:** Monitoring stack (metrics, Grafana dashboards, alert rules and Discord contact point); admin page; leaderboard page; friends features; Compose setup and parts of CI. [TODO: confirm and complete]
- **Challenges:** [TODO]

### kbarru
- **Work:** Authentication (email verification codes, 2FA, Discord login), GDPR features and legal pages, session cleanup, CI and the pull-based deployment, landing page, game page and navbar redesign, design system components. [TODO: confirm and complete]
- **Challenges:** [TODO: e.g. moving from C/C++ to async web development, the CSS-only dropdowns and responsive navbar, designing a deploy with no secret stored on GitHub]

### mlouis
- **Work:** Game page (search bar with suggestions and keyboard navigation, hint table, win screen, history after reload); Socket.IO setup; messages page. [TODO: confirm and complete]
- **Challenges:** [TODO]



## Resources

+ [ExpressJS docs](https://expressjs.com/en/5x/starter/hello-world/)
+ [Prisma docs](https://www.prisma.io/docs/v7/prisma-orm/quickstart/prisma-postgres)
+ [Backend Full Course | NodeJS ExpressJS PostgreSQL Prisma & Dockee](https://www.youtube.com/watch?v=9BD9eK9VqXA&t=11807s)

### AI Usage

Artificial intelligence was used at lengths to provide explanations on key concepts in web development such as **async programming**
It was a great help to have a artificial mentor for transitionning from C/C++ programming into designing a full-stack web application.
As helpful as it was in teching concepts and warning of common pitfalls, AI was instructed to not provide heavy code snippets.
As most parts of this readme were not maintained during the development, AI was also used to write its structure by infering from chats and repo history. Every missing piece was then added by hand by the adequate team member. 