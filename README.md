# MediVault

A personal health archive: medical reports, prescriptions, allergies and doctor visits in one timeline,
with search and a printable emergency card.

- **Frontend:** React, TypeScript, Tailwind CSS, Vite
- **Backend:** Node.js, Express (sessions, bcrypt)
- **Database:** MySQL / MariaDB

## Setup (once)

Needs Node.js 20.19+ (or 22.12+) and MySQL or MariaDB.

```sh
npm install
sudo mariadb < backend/schema.sql
```

With XAMPP, start MySQL and import `backend/schema.sql` in phpMyAdmin instead.

## Run

In two terminals:

```sh
npm run backend   # API on http://localhost:3000
npm run dev       # app on http://localhost:5173
```

For a demo with one terminal, run `npm run build` and then `npm run backend`, and open
http://localhost:3000.

## Backend files

| File | Purpose |
|---|---|
| `backend/schema.sql` | Creates the database, its user and the tables |
| `backend/server.js` | Express server, sessions and error handling |
| `backend/db.js` | MySQL connection pool |
| `backend/auth.js` | Register, log in, log out |
| `backend/vault.js` | Load and save the logged-in user's records |

The database password in `schema.sql` is for local development only. Set `DB_HOST`, `DB_NAME`, `DB_USER`
and `DB_PASS` to use another database.
