# MemeHub Platform

MemeHub is a meme sharing app with a React client and an Express API. The API uses MySQL through Sequelize.

## Repository layout

```text
MemeHub_Platform/
├── client/                         # React + Vite application
│   ├── public/                     # Static assets
│   └── src/
│       ├── app/                    # Route tree and app-level pages
│       ├── features/
│       │   ├── auth/               # Login, registration, password reset
│       │   ├── dashboard/          # Creator dashboard
│       │   ├── leaderboard/        # Creator rankings
│       │   ├── memes/              # Feed, meme detail, meme studio
│       │   └── profile/            # Profile settings and user API
│       ├── shared/                 # Reusable UI, hooks, config, API client
│       ├── index.css               # Global styles
│       └── main.jsx                # Browser entry point and providers
├── server/                         # Express API and database setup
│   ├── config/                     # Sequelize CLI configuration
│   ├── db/migrations/              # Versioned MySQL schema changes
│   ├── src/
│   │   ├── database/               # Sequelize connection
│   │   ├── middleware/             # Request authentication
│   │   ├── models/                 # Sequelize models and associations
│   │   ├── modules/                # API routes grouped by feature
│   │   ├── utils/                  # IDs, serialization, image storage
│   │   ├── app.js                  # Express app and API mounting
│   │   └── server.js               # Database connection and HTTP startup
│   ├── uploads/                    # Local user uploads (ignored by Git)
│   └── index.js                    # Backend entry point
├── .gitignore
└── package.json                    # Commands for the full project
```

Client code lives in its feature folder. Shared UI and infrastructure live in `client/src/shared`. Backend route handlers are grouped in `server/src/modules`; database models and shared middleware stay in their own folders.

## Requirements

- Node.js 20.19+ or 22.12+
- MySQL 8.x

## Local setup

1. Install each app's dependencies:

   ```bash
   npm install --prefix client
   npm install --prefix server
   ```

2. Create the server environment file and set your local database URL and a long random JWT secret:

   ```bash
   cp server/.env.example server/.env
   ```

3. Run the database migrations:

   ```bash
   npm run db:migrate
   ```

4. Optionally copy `client/.env.example` to `client/.env` and add the Google OAuth client ID. The API URL defaults to `http://localhost:5001`.

5. Start the frontend and backend together:

   ```bash
   npm run dev
   ```

   The client runs at `http://localhost:5173`; the API runs at `http://localhost:5001`.

To start one side only, use `npm run dev:client` or `npm run dev:server`. To build the client, use `npm run build`.

## Optional integrations

- Google sign-in uses `GOOGLE_CLIENT_ID` in `server/.env` and `VITE_GOOGLE_CLIENT_ID` in `client/.env`.
- Password reset emails use the Brevo SMTP settings in `server/.env.example`.
- User uploads are stored locally under `server/uploads` in development.
