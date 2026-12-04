#!/bin/sh

if [ -f .env ]
then
    echo "[WARN].env file already present."
    echo "Press enter to replace and DROP YOUR CURRENT DB. ctrl+c to abort"
    read _
    docker compose down -v
else
    echo "[WARN] no .env file present."
    echo "creating one with default values"
fi

    DB_USER=`whoami`
    DB_PASSWORD=`openssl rand -hex 32`
    DB_NAME="dev_db"

    echo "DB_USER=$DB_USER" > .env
    echo "DB_PASSWORD=$DB_PASSWORD" >> .env
    echo "DB_NAME=$DB_NAME" >> .env

    # Only read by prisma from the host: containers build their own URL, reaching the database as `postgres`.
    echo "DATABASE_URL=\"postgresql://$DB_USER:$DB_PASSWORD@localhost:5432/$DB_NAME\"" >> .env

    echo "GRAFANA_USER=admin" >> .env
    echo "GRAFANA_PASSWORD=`openssl rand -hex 12`" >> .env
    # Postgres creates the exporter's read-only role with it: see postgres/exporter-role.sh.
    echo "EXPORTER_PASSWORD=`openssl rand -hex 32`" >> .env
    echo "CODE_HMAC_KEY=`openssl rand -hex 32`" >> .env

    # The public address of the site, e.g. https://example.com on a server. Empty: https://localhost:8443.
    # Ignored in dev, where compose.dev.yml sets its own.
    echo "FRONTEND_URL=" >> .env

    echo "MAIL_FROM=noreply@magic-dle.com" >> .env
    echo "SMTP_HOST=" >> .env
    echo "SMTP_PORT=" >> .env
    echo "SMTP_USER=" >> .env
    echo "SMTP_PASS=" >> .env

    # The seed creates this account with the OWNER role on first startup and prints its password
    # in the backend logs: see backend/src/scripts/seed/registry.ts.
    echo "OWNER_USERNAME=Owner" >> .env

    echo "DISCORD_CLIENT_ID=CHANGEME" >> .env
    echo "DISCORD_CLIENT_SECRET=CHANGEME" >> .env
    echo "DISCORD_REDIRECT_URI=CHANGEME" >> .env
    # Left empty on purpose: compose.yml then falls back to a placeholder URL for Grafana alerts.
    echo "DISCORD_WEBHOOK_URL=" >> .env
    # Read by deploy/poll.sh on the server. Empty: deploy messages go to DISCORD_WEBHOOK_URL, if set.
    echo "DEPLOY_WEBHOOK_URL=" >> .env

    # The prod secrets live here now: readable by you only.
    chmod 600 .env
