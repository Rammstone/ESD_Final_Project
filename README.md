# Academic ERP – Alumni Details Update

**Use case 8.3:** Allow alumni to sign in and maintain their contact information, educational qualifications, and organisation/work-history details.

This repository contains the Alumni Details Update module for the Academic ERP. It provides a React frontend and a Spring Boot REST backend backed by PostgreSQL. Google Sign-In is used for authentication, and the backend assigns application roles using the verified Google account email.

## Contents

1. [Features](#1-features)
2. [Technology stack](#2-technology-stack)
3. [Application architecture](#3-application-architecture)
4. [Database design](#4-database-design)
5. [Prerequisites](#5-prerequisites)
6. [Database setup](#6-database-setup)
7. [Google OAuth configuration](#7-google-oauth-configuration)
8. [Backend configuration and startup](#8-backend-configuration-and-startup)
9. [Frontend configuration and startup](#9-frontend-configuration-and-startup)
10. [Authentication and role-based access](#10-authentication-and-role-based-access)
11. [Main application workflows](#11-main-application-workflows)
12. [API overview](#12-api-overview)
13. [Validation and error handling](#13-validation-and-error-handling)
14. [Testing](#14-testing)
15. [Demo guide](#15-demo-guide)
16. [Repository structure](#16-repository-structure)
17. [Security notes](#17-security-notes)
18. [Future enhancements](#18-future-enhancements)
19. [Project documentation](#19-project-documentation)

---

## 1. Features

### Alumni

An alumnus signs in using the Google account whose email address is registered in `alumni.email`. An alumnus can:

- View their own profile, including name, roll number, and graduation/class information.
- Update or clear their contact number.
- View, add, edit, and delete educational qualifications.
- View, add, edit, and delete organisation/work-history records.
- Select an organisation from the available organisation list.
- Indicate that they are currently working at an organisation by leaving the leaving date empty.

The email address used for Google sign-in is the account identity and is not editable through the alumni profile.

### Outreach administrator

An employee whose record belongs to the Outreach department signs in using the Google account registered in `employees.email`. An administrator can:

- Browse and search the alumni directory.
- View alumni records.
- Correct alumni contact, education, and work-history details.

The backend determines the role from the verified Google account email and database records. A Google account that is not registered as an alumnus or an eligible Outreach employee is denied access.

---

## 2. Technology stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, React Router |
| Google sign-in UI | `@react-oauth/google` |
| Backend | Java 21, Spring Boot 3.5.x |
| REST/data access | Spring Web, Spring JDBC (`JdbcTemplate`) |
| Database | PostgreSQL |
| Authentication | Google ID-token verification and JWT |
| Build tool | Maven |
| Development ports | Frontend `5173`, backend `4000` |

**Database implementation note:** The backend uses Spring JDBC/`JdbcTemplate` for database access. The schema is created using the SQL scripts in the `database/` directory; do not expect Hibernate/JPA automatic schema generation to create these tables.

---

## 3. Application architecture

The application follows a frontend–backend–database architecture:

1. The React frontend presents the sign-in, alumni profile, education, work-history, and administrator directory screens.
2. The frontend sends HTTP requests to the Spring Boot REST API.
3. The backend verifies Google ID tokens during sign-in, issues JWTs, applies role-based authorization, validates requests, and executes application logic.
4. Spring JDBC communicates with PostgreSQL.
5. The backend returns JSON responses to the frontend.

The frontend development server proxies API requests under `/api` to the backend running on port `4000`.

---

## 4. Database design

The database is named **`academic_erp`**.

The schema contains the following main tables:

| Table | Purpose |
|---|---|
| `departments` | Stores department information. |
| `employees` | Stores employee details and department association. Outreach employees are eligible for the administrator role. |
| `students` | Stores student/academic records used by the ERP. |
| `organisations` | Stores organisations available for alumni work-history selection. |
| `alumni` | Stores alumni profile and contact details, including the Google login email. |
| `alumni_education` | Stores an alumnus's educational qualifications. |
| `alumni_organisation` | Stores an alumnus's organisation, position, and employment dates. |

### Entity relationships

- A department can have multiple employees.
- An alumnus may have multiple education records.
- An alumnus may have multiple organisation/work-history records.
- An organisation may be referenced by multiple alumni work-history records.
- The employee and alumni email fields are used to resolve the user's application role after Google authentication.

### ER diagram

The database design document should contain the complete ER diagram, relationships, and schema details. See the documentation section for the project report and database design deliverable.

---

## 5. Prerequisites

Install the following before running the application:

- **Java Development Kit (JDK) 21**
- **Apache Maven** (or use the Maven Wrapper if one is included in the repository)
- **PostgreSQL 18** (or a compatible supported PostgreSQL version)
- **Node.js 18 or newer** and npm
- A Google account and access to the Google Cloud Console
- Git (if cloning the repository)

Check the installed tools:

```bash
java -version
mvn -version
node --version
npm --version
psql --version
```

---

## 6. Database setup

### 6.1 Create the database

Start the PostgreSQL service and create the database if it does not already exist:

```sql
CREATE DATABASE academic_erp;
```

You can execute this statement using `psql` or a PostgreSQL administration tool such as pgAdmin.

### 6.2 Run the SQL scripts

The SQL scripts must be executed against the `academic_erp` database in the order shown below. The scripts initialise the schema and sample data; run them against a new/empty database unless you have checked their contents and prepared the database for re-execution.

From PowerShell, run:

```powershell
psql -U postgres -h localhost -p 5432 -d academic_erp -v ON_ERROR_STOP=1 -f .\database\01_create_academic_erp_postgresql.sql

psql -U postgres -h localhost -p 5432 -d academic_erp -v ON_ERROR_STOP=1 -f .\database\02_alter_academic_erp_postgresql.sql

psql -U postgres -h localhost -p 5432 -d academic_erp -v ON_ERROR_STOP=1 -f .\database\03_insert_academic_erp_postgresql.sql
```

If the SQL files are stored in a different location in your checkout, update the file paths accordingly. If you received the migration scripts separately, place them in the `database/` directory or adjust the commands.

### 6.3 Configure the sample account emails

The sample-data script contains placeholder Google email addresses for the sample Outreach employee and alumnus. Before signing in:

1. Open `03_insert_academic_erp_postgresql.sql`.
2. Replace the administrator email placeholder with the Google email address you will use as the Outreach administrator.
3. Replace the alumnus email placeholder with the Google email address you will use as the alumnus.
4. Run the insert script as part of the initial database setup.

Use two different Google accounts for the administrator and alumnus demonstrations. The email address must match the corresponding database record exactly.

> **Important:** Do not rerun the create/alter/insert scripts blindly on a database that already contains application data. Back up the database first and inspect the scripts before reapplying them.

---

## 7. Google OAuth configuration

Google Sign-In requires a Web application OAuth client ID.

1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Select or create a Google Cloud project.
3. Configure the OAuth consent screen.
4. Create an OAuth client ID with application type **Web application**.
5. Add the frontend development origin to **Authorised JavaScript origins**:
   - `http://localhost:5173`
6. If the consent screen is in Testing mode, add the Google accounts used for the administrator and alumnus demonstrations as test users.
7. Copy the generated client ID. It should end in `apps.googleusercontent.com`.

Use the same client ID in the backend's `GOOGLE_CLIENT_ID` and the frontend's `VITE_GOOGLE_CLIENT_ID` settings.

---

## 8. Backend configuration and startup

### 8.1 Configure environment variables

Create a `.env` file in the Spring Boot backend project directory. Use the following as a template and replace the placeholder values:

```properties
PORT=4000
CORS_ORIGIN=http://localhost:5173

DB_HOST=localhost
DB_PORT=5432
DB_NAME=academic_erp
DB_USER=postgres
DB_PASSWORD=YOUR_POSTGRES_PASSWORD

GOOGLE_CLIENT_ID=YOUR_GOOGLE_OAUTH_CLIENT_ID

JWT_SECRET=YOUR_GENERATED_RANDOM_SECRET
JWT_EXPIRATION=8h

AUTH_MODE=google
```

The backend's `application.properties` is configured to import the `.env` file using Spring Boot's config import support. Run Maven from the backend project directory so the relative `.env` path resolves as expected.

**JWT configuration:**

- `JWT_SECRET` is a private signing secret used by the backend to sign and verify JWTs. Generate a strong random value of at least 32 characters; a 64-character or longer random value is recommended.
- `JWT_EXPIRATION=8h` means an issued access/session token expires after eight hours. It does **not** mean the signing secret expires after eight hours.
- Keep the same `JWT_SECRET` across normal restarts. Changing it invalidates tokens signed with the previous secret.

### 8.2 Start the backend

Open a terminal in the Spring Boot backend directory and run:

```bash
mvn spring-boot:run
```

The API should be available at:

```text
http://localhost:4000
```

To build the application:

```bash
mvn clean package
```

Run the generated JAR (adjust the filename to match the build output):

```bash
java -jar target/<application-name>.jar
```

Check the startup logs if the application does not start. Common causes include incorrect database credentials, a database that has not been initialised, a missing Google client ID, or an invalid/missing JWT secret.

---

## 9. Frontend configuration and startup

In the React/Vite frontend directory, create or update the `.env` file:

```properties
VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_OAUTH_CLIENT_ID
```

The value must be the same Google OAuth Web client ID configured in the backend.

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open:

```text
http://localhost:5173
```

The Vite development configuration should proxy `/api` requests to `http://localhost:4000`. If the backend runs on a different port, update the proxy configuration accordingly.

---

## 10. Authentication and role-based access

The application uses Google Sign-In followed by backend-issued JWT authentication.

1. The user signs in through the Google sign-in interface.
2. The frontend sends the Google credential to the backend.
3. The backend verifies the Google ID token and obtains the verified email address.
4. The backend checks the email against the database:
   - A matching alumni record receives the `ALUMNI` role.
   - A matching employee record in the Outreach department receives the `ADMIN` role.
   - An unregistered account or an employee who is not eligible for the administrator role is denied access.
5. The backend issues a signed JWT for subsequent API requests.
6. Protected API routes verify the JWT and enforce the required role.

The administrator and alumnus demonstration accounts should be different Google accounts.

---

## 11. Main application workflows

### Alumni workflow

- Sign in with the Google account registered in the alumni record.
- View the profile.
- Update or clear the contact number.
- Add, edit, or delete education records.
- Add a work-history record by selecting an organisation from the dropdown.
- Edit or delete work-history records.
- Leave the leaving date empty to indicate current employment.

### Administrator workflow

- Sign in with the Google account registered to an eligible Outreach employee.
- Open the alumni directory.
- Search/filter the directory.
- Open an alumnus record.
- Correct profile/contact information and maintain education or work-history details.

---

## 12. API overview

The backend exposes REST endpoints under `/api`. Requests and responses use JSON. Protected endpoints require the JWT issued after successful sign-in, normally sent as a Bearer token:

```http
Authorization: Bearer <access-token>
```

The API is organised around these functional areas:

| Area | Typical operations | Access |
|---|---|---|
| Authentication | Google sign-in and current-session lookup | Public / authenticated |
| Organisations | Retrieve organisation options for dropdowns | Authenticated |
| Alumni profile | Retrieve own profile and update contact information | `ALUMNI` |
| Education | Create, read, update, and delete education records | `ALUMNI`; administrator operations are role-protected |
| Work history | Create, read, update, and delete organisation records | `ALUMNI`; administrator operations are role-protected |
| Alumni directory | Search and view alumni records | `ADMIN` |

The exact request mappings and payload fields are defined by the Spring Boot controller classes. Check the backend source when making API changes; do not assume that an endpoint exists solely because it appears in an older Node.js version of this project.

---

## 13. Validation and error handling

The application validates data on the backend before persisting it. The frontend may also perform validation to provide immediate feedback, but backend validation remains authoritative.

Examples of validation rules include:

| Field | Validation expectation |
|---|---|
| Contact number | May be cleared; otherwise must be a valid 7–15 digit number, with optional leading `+`. |
| Degree | Required and must contain a meaningful value. |
| College name | Required. |
| Education address | Required where applicable. |
| Joining and passing year | Must be valid years; passing year must not precede joining year. |
| Organisation | Must refer to an organisation that exists in the database. |
| Position | Required. |
| Joining date | Must be a valid date. |
| Leaving date | Optional for current employment; if supplied, it must not precede the joining date. |

The API uses appropriate HTTP status codes for expected failures. In general:

| Status | Meaning |
|---|---|
| `400` | Invalid request or validation failure |
| `401` | Missing, invalid, or expired authentication token |
| `403` | Authenticated user does not have permission, or account is not registered for the application |
| `404` | Requested record does not exist or is not accessible |
| `409` | Conflict, such as a duplicate record, where applicable |
| `500` | Unexpected server-side error |

The exact error response structure is determined by the backend's exception-handling implementation.

---

## 14. Testing

Run the backend tests from the Spring Boot backend directory:

```bash
mvn test
```

Run frontend tests from the frontend directory if the frontend test scripts are configured:

```bash
npm test
```

If the test command is not defined in `package.json`, inspect the available scripts with:

```bash
npm run
```

For manual integration testing, verify at least the following:

- A registered alumnus can sign in and access only the alumnus features.
- An eligible Outreach employee can sign in and access the administrator directory.
- An unregistered Google account is denied access.
- An alumnus cannot access administrator-only operations.
- An administrator cannot accidentally use the alumnus self-service role.
- Contact information can be updated and cleared.
- Education and work-history records can be added, edited, and deleted.
- Invalid dates, years, organisation IDs, and malformed requests are rejected.
- Expired or missing JWTs cannot access protected endpoints.

---

## 15. Demo guide

The following sequence can be used for a project demonstration or viva.

### 1. Demonstrate authentication and roles

1. Open `http://localhost:5173`.
2. Sign in using the alumnus Google account.
3. Show the alumnus profile.
4. Sign out and sign in using the Outreach administrator Google account.
5. Show the administrator alumni directory.
6. If available, demonstrate that an unregistered Google account is refused.

### 2. Demonstrate alumni profile updates

1. Update the contact number and save.
2. Clear the contact number and save.
3. Add an education record.
4. Edit the education record.
5. Delete the education record, confirming the action if prompted.
6. Add a work-history record using the organisation dropdown.
7. Mark it as current employment by leaving the leaving date empty.
8. Edit the record and provide a leaving date.
9. Delete the work-history record.

### 3. Demonstrate validation and access control

1. Enter an invalid contact number.
2. Enter an invalid education year combination.
3. Try saving incomplete required fields.
4. Try using an invalid or non-existent organisation selection, if the UI/API permits testing it.
5. Try opening a protected page or calling a protected endpoint without a token.
6. Demonstrate that an account without the required role cannot perform a restricted operation.

### 4. Demonstrate administrator functions

1. Sign in as the Outreach administrator.
2. Search for an alumnus in the directory.
3. Open the alumnus record.
4. Correct a contact number or update an education/work-history entry.
5. Confirm that the changes are reflected in the profile.

---

## 16. Repository structure

The following is a logical overview. Folder names may differ slightly in the checked-out repository:

```text
academic-erp-alumni-portal/
├── backend/                     # Spring Boot application
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/            # Controllers, services, repositories, security/config
│   │   │   └── resources/       # application.properties
│   │   └── test/                # Backend tests
│   ├── .env                     # Local configuration; do not commit
│   └── pom.xml
├── frontend/                    # React + Vite application
│   ├── src/
│   ├── public/
│   └── package.json
├── database/                    # PostgreSQL schema and seed scripts
├── docs/                        # Project and database documentation
├── .gitignore
└── README.md
```

---

## 17. Security notes

- **Never commit `.env` files, database passwords, JWT secrets, or other private credentials.**
- Keep `.env.example` as a template containing placeholder values only.
- Use a newly generated, strong `JWT_SECRET`; do not use a sample value from documentation.
- Do not regenerate the JWT secret on every application restart.
- The Google OAuth client ID is an application identifier, not the JWT signing secret. It must be configured in both frontend and backend.
- Restrict CORS to the frontend origin(s) that should be allowed to call the API.
- Use HTTPS and secure deployment configuration outside local development.
- If a credential has ever been committed to a public or shared Git repository, rotate it. Adding it to `.gitignore` does not remove it from Git history.
- Do not store real passwords or tokens in screenshots, reports, or demonstration recordings.

---

## 18. Future enhancements

Possible future improvements include:

- Profile photo and document upload.
- Alumni profile completion indicators.
- Advanced directory filtering and export.
- Email notifications for profile changes.
- Audit logs for administrator updates.
- Pagination and performance improvements for large alumni datasets.
- Deployment with HTTPS, managed PostgreSQL, and environment-based secrets.

---

## 19. Project documentation

Add or maintain the following project documents in the `docs/` directory:

- **Project report:** system overview, requirements, architecture, implementation, testing, and conclusion.
- **Database design:** ER diagram, table descriptions, keys, relationships, and SQL scripts.
- **Screenshots:** key alumni and administrator workflows, if required for submission.

### GitHub repository

**Repository URL:**  

`[Add your GitHub repository URL here]`

### Project details

| Item | Details |
|---|---|
| Project title | Academic ERP – Alumni Details Update |
| Use case | 8.3 |
| Frontend | React |
| Backend | Java 21, Spring Boot |
| Database | PostgreSQL |
| Authentication | Google OAuth and JWT |
| Maintainer / student | `[Add name]` |
| Institution / programme | `[Add details]` |

---

## Acknowledgement

This project implements the Alumni Details Update use case of the Academic ERP. It provides alumni with a way to maintain their own profile, education, and work-history information, while allowing authorised Outreach employees to administer alumni records.
