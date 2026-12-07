# Academic ERP – Alumni Details Update

**Use Case 8.3** – A web application that allows alumni to maintain their contact details, education, and work experience, with authorised Outreach employees managing alumni records.

## Features

- Google sign-in with JWT-based sessions.
- Role-based access for **Alumni** and **Outreach Admin**.
- Alumni can update contact details and manage education and work-history records.
- Admins can search the alumni directory and update alumni records.
- Organisation selection from a database-backed dropdown.

## Tech Stack

- **Frontend:** React 18, Vite, React Router
- **Backend:** Java 21, Spring Boot 3.5.7, Spring JDBC
- **Database:** PostgreSQL
- **Authentication:** Google OAuth 2.0 and JWT
- **Build:** Maven

## Project Structure

```text
ESD_Final_Project-main/
├── frontend/                         # React application
├── alumni-springboot/
│   └── alumni-springboot/             # Spring Boot backend
│       ├── database/                  # PostgreSQL scripts
│       ├── src/
│       ├── api-tests/
│       └── pom.xml
└── docs/
    └── Database_Design.pdf
```

## Setup

### 1. Requirements

Install JDK 21, Maven, Node.js 18+ with npm, and PostgreSQL 13+.

### 2. Database

Create the database:

```sql
CREATE DATABASE academic_erp;
```

From the backend directory (`alumni-springboot/alumni-springboot`), run the scripts in this order:

```bash
psql -U postgres -d academic_erp -f database/create_academic_erp.sql
psql -U postgres -d academic_erp -f database/alter_academic_erp.sql
psql -U postgres -d academic_erp -f database/insert_academic_erp.sql
```

Before running the insert script, replace the two sample email placeholders with different Google accounts: one for the Outreach employee (Admin) and one for the alumnus.

### 3. Google OAuth

Create a **Web application** OAuth client in the [Google Cloud Console](https://console.cloud.google.com/). Add this authorised JavaScript origin:

```text
http://localhost:5173
```

Use the same client ID in the backend and frontend configuration.

### 4. Backend

Open a terminal in `alumni-springboot/alumni-springboot` and create a `.env` file using `.env.example` as a template. Set the database credentials, Google client ID, and a strong random `JWT_SECRET` of at least 32 characters.

Example configuration:

```properties
PORT=4000
CORS_ORIGIN=http://localhost:5173
DB_HOST=localhost
DB_PORT=5432
DB_NAME=academic_erp
DB_USER=postgres
DB_PASSWORD=your_postgres_password
GOOGLE_CLIENT_ID=your_google_client_id
JWT_SECRET=your_random_secret_at_least_32_characters
JWT_EXPIRATION=8h
AUTH_MODE=google
```

Start the backend:

```bash
mvn spring-boot:run
```

API: `http://localhost:4000`

Health check: `http://localhost:4000/api/health`

### 5. Frontend

Open another terminal in `frontend/`. Create `.env` using `.env.example` and set:

```properties
VITE_GOOGLE_CLIENT_ID=your_google_client_id
```

Install dependencies and start the app:

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite development server proxies `/api` requests to the backend.

## Testing

Frontend tests:

```bash
cd frontend
npm test
```

Backend API tests are in `alumni-springboot/alumni-springboot/api-tests/`. They use a separate PostgreSQL test database and `AUTH_MODE=mock`; follow the instructions in the backend README before running them.

## Database Design

The database contains departments, employees, students, organisations, alumni, alumni education, and alumni organisation/work-history tables. See [`docs/Database_Design.pdf`](docs/Database_Design.pdf) for the database diagram and design details.

## Security

- Do not commit `.env` files, database passwords, or JWT secrets.
- Keep `.env.example` limited to placeholder values.
- Use different Google accounts for the Admin and Alumni roles.
- `JWT_EXPIRATION=8h` sets the token lifetime; it does not set the lifetime of `JWT_SECRET`.

## Repository

**GitHub:** https://github.com/Rammstone/ESD_Final_Project
