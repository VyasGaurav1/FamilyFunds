# Family Finance Management Platform

A production-quality, full-stack family finance management application that enables parents to monitor and manage their children's finances through a unified dashboard.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Zustand |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL, Prisma ORM |
| Auth | JWT, bcrypt |

## Prerequisites

- **Node.js** >= 18
- **PostgreSQL** >= 14 (running locally)

## Quick Setup

### 1. Database Setup

Create a PostgreSQL database:

```sql
CREATE DATABASE family_finance;
```

### 2. Server Setup

```bash
cd server

# Install dependencies
npm install

# Copy environment file and update DATABASE_URL if needed
cp .env.example .env

# Push schema to database
npx prisma db push

# Generate Prisma client
npx prisma generate

# (Optional) Seed with sample data
npm run db:seed

# Start the server
npm run dev
```

### 3. Client Setup

```bash
cd client

# Install dependencies
npm install

# Start the dev server
npm run dev
```

The app will be available at **http://localhost:5173**

## Demo Credentials (after seeding)

| Role | Login | Password |
|---|---|---|
| Parent | parent@example.com | parent123 |
| Child (Aarav) | aarav | child123 |
| Child (Ananya) | ananya | child123 |
| Child (Rohan) | rohan | child123 |

## Project Structure

```
family-finance/
├── client/          # React frontend (Vite)
│   └── src/
│       ├── components/  # Reusable UI components
│       ├── pages/       # Route pages
│       ├── hooks/       # TanStack Query hooks
│       ├── stores/      # Zustand state
│       ├── lib/         # API client, utilities
│       └── types/       # TypeScript interfaces
│
├── server/          # Express backend
│   ├── src/
│   │   ├── routes/        # API route handlers
│   │   ├── controllers/   # Request handling
│   │   ├── services/      # Business logic
│   │   ├── middleware/    # Auth, validation, errors
│   │   ├── validators/   # Zod schemas
│   │   └── utils/        # JWT, bcrypt, DB client
│   └── prisma/
│       ├── schema.prisma  # Database schema
│       └── seed.ts        # Sample data
│
└── README.md
```

## API Endpoints

### Auth
- `POST /api/auth/register` — Register parent
- `POST /api/auth/login` — Login (parent/child)
- `GET /api/auth/me` — Get profile

### Children (Parent only)
- `GET /api/children` — List children
- `POST /api/children` — Create child
- `GET /api/children/:id` — Get child details

### Transactions
- `POST /api/transactions` — Create transaction (child only)
- `GET /api/transactions/:childId` — List with filters
- `GET /api/transactions/:childId/stats` — Statistics

### Dashboard
- `GET /api/dashboard/parent` — Family summary
- `GET /api/dashboard/child` — Child summary
