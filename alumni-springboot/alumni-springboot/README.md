# Alumni Portal: Spring Boot backend (PostgreSQL)

Backend for **use case 8.3, Alumni Details Update** of the Academic ERP:

> Allow alumni to login and update their details such as contact information, educational qualification and
> add/update/delete organisations (drop-down select) worked/working for.

Java 21, Spring Boot 3.5.7 (Web, Security, JDBC), **PostgreSQL 13+**, Google Sign-In, JWT sessions.
It serves the existing React front end without any change to the front end.

## 1. What it implements

| Role | Who | What they can do |
|---|---|---|
| **ALUMNI** (normal user) | Google account stored in `alumni.email` | view own profile; change / remove phone number; add, edit, delete further education; add, edit, delete organisations worked / working for (organisation chosen from a drop-down) |
| **ADMIN** | Google account of an employee of the **Outreach** department | searchable, paged alumni directory; view and edit any alumnus (same operations as above) |

The role is decided on the server from the *verified* Google e-mail. A Google account that is neither an alumnus nor an Outreach employee gets 403. An alumnus can never read or change another alumnus's data: the id comes from the signed token, and records belonging to somebody else answer 404.

## 2. Requirements
* JDK 21, Maven 3.9+
* PostgreSQL 13 or newer (`psql` client)
* A Google OAuth 2.0 **Web** client ID (same one the React app uses)

## 3. Database (PostgreSQL)
Scripts are in `database/` and must run in this order against an empty database:

```bash
createdb -U postgres academic_erp
psql -U postgres -d academic_erp -f database/create_academic_erp.sql
psql -U postgres -d academic_erp -f database/alter_academic_erp.sql
psql -U postgres -d academic_erp -f database/insert_academic_erp.sql
```
(In pgAdmin: create the database `academic_erp`, open the Query Tool on it, and run the three files in order.)
`create_academic_erp.sql` drops and recreates the module's tables, so the scripts can be re-run from scratch.

Point the sample data at your two real Google accounts (store e-mails in lower case):
```sql
UPDATE employees SET email = 'your.admin@gmail.com'   WHERE employee_id = 1;  -- ADMIN
UPDATE alumni    SET email = 'your.alumnus@gmail.com' WHERE alumni_id    = 1;  -- ALUMNI (Aarav Sharma)
```

## 4. Configuration
Spring Boot does **not** read `.env` files. Set these as environment variables or IDE run-configuration values (see `.env.example`):

| Variable | Meaning | Default |
|---|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME` | PostgreSQL location | `localhost`, `5432`, `academic_erp` |
| `DB_USER`, `DB_PASSWORD` | PostgreSQL login | `postgres`, *(empty: set it)* |
| `GOOGLE_CLIENT_ID` | OAuth Web client ID. **Required** | *(none)* |
| `JWT_SECRET` | Signing secret, **at least 32 characters**. **Required** | *(none)* |
| `JWT_EXPIRATION` | Session length | `8h` |
| `CORS_ORIGIN` | Allowed browser origin(s), comma separated | `http://localhost:5173` |
| `PORT` | HTTP port | `4000` |
| `AUTH_MODE` | `google` (real) or `mock` (automated tests only) | `google` |

The application refuses to start (with a clear message) if `GOOGLE_CLIENT_ID` or `JWT_SECRET` is missing or too weak, or if `AUTH_MODE=mock` is combined with the `prod` profile.
No passwords or secrets are stored in the source.

macOS / Linux:
```bash
export DB_PASSWORD='your-postgres-password'
export GOOGLE_CLIENT_ID='xxxx.apps.googleusercontent.com'
export JWT_SECRET="$(openssl rand -hex 32)"
```
Windows PowerShell:
```powershell
$env:DB_PASSWORD = 'your-postgres-password'
$env:GOOGLE_CLIENT_ID = 'xxxx.apps.googleusercontent.com'
$env:JWT_SECRET = -join ((48..57)+(97..102) | Get-Random -Count 64 | % {[char]$_})
```

## 5. Run
```bash
mvn spring-boot:run                      # http://localhost:4000
# or
mvn clean package && java -jar target/alumni-portal-1.0.0.jar
```
Health check: `GET http://localhost:4000/api/health` returns `{"status":"ok"}`.
Then start the React app (`npm run dev`, port 5173). Its Vite proxy already forwards `/api` to port 4000.

## 6. REST API
All bodies are JSON. Errors always look like `{"error":{"code","message","details":{field:message}}}`.

| Method and path | Role | Purpose |
|---|---|---|
| `GET /api/health` | public | liveness |
| `POST /api/auth/google` `{credential}` | public | verify Google ID token, returns `{token,user}` |
| `GET /api/auth/me` | any signed-in | `{user}` |
| `GET /api/organisations` | any signed-in | `{items}` for the drop-down |
| `GET /api/alumni/me` | ALUMNI | own profile with `education[]` and `organisations[]` |
| `PUT /api/alumni/me/contact` `{contactNumber}` | ALUMNI | update / clear phone number |
| `POST /api/alumni/me/education` (201) | ALUMNI | add qualification |
| `PUT` / `DELETE /api/alumni/me/education/{educationId}` (204) | ALUMNI | edit / delete |
| `POST /api/alumni/me/organisations` (201) | ALUMNI | add organisation worked / working for |
| `PUT` / `DELETE /api/alumni/me/organisations/{recordId}` (204) | ALUMNI | edit / delete |
| `GET /api/admin/alumni?q=&graduationYear=&page=&pageSize=` | ADMIN | directory `{items,total,page,pageSize}` |
| `GET /api/admin/alumni/{alumniId}` and the same `/contact`, `/education[/{id}]`, `/organisations[/{id}]` sub-routes | ADMIN | view / edit any alumnus |

Request bodies: education `{degree, collegeName, address, joiningYear, passingYear}`; organisation `{organisationId, position, joiningDate, leavingDate}` (dates `YYYY-MM-DD`, empty `leavingDate` = still working there).

## 7. Business rules and validation
| Input | Rule | Result |
|---|---|---|
| Phone number | empty clears it; otherwise 7 to 15 digits with optional leading `+` (spaces and hyphens ignored) | 400 |
| Degree / college / address | required; trimmed; 2-100 / 2-200 / 3-500 characters | 400 |
| Joining / passing year | whole numbers; 1950 to this year (joining) or this year + 10 (passing); passing not before joining | 400 |
| Same degree + college + passing year twice | duplicate | 409 |
| Organisation | must exist in `organisations` | 400 |
| Position | required, 2-100 characters | 400 |
| Joining / leaving date | real calendar dates, not in the future, not before 1950; leaving not before joining; leaving empty = current job | 400 |
| Same organisation + position + joining date twice | duplicate | 409 |
| Unknown record, or a record of another alumnus | | 404 |
| Malformed id, malformed JSON, body that is not an object, bad query parameters | | 400 |
| Missing / invalid / expired token | | 401 |
| Wrong role, or Google account not registered | | 403 |
| Wrong method / content type, body over 50 KB | | 405 / 415 / 413 |
| Database down | | 503 |
| Anything genuinely unexpected | logged, generic message | 500 |

The database enforces the same rules with constraints (`alter_academic_erp.sql`), so bad data is rejected even if the API is bypassed.

## 8. Tests
`api-tests/` holds 59 black-box HTTP tests (Node 18+, no npm packages). They rebuild a **separate** test database from the three SQL scripts and exercise login, RBAC, every endpoint, validation, duplicates, ownership and robustness against a running backend:

```bash
createdb -U postgres academic_erp_test
DB_NAME=academic_erp_test AUTH_MODE=mock DB_PASSWORD=... JWT_SECRET=<32+ chars> mvn spring-boot:run   # terminal 1
cd api-tests && PGPASSWORD=... npm test                                                                # terminal 2
```
Use `AUTH_MODE=mock` only for this: it accepts `mock:<email>` instead of a Google token. Never use it against a real database.

## 9. Project structure
```
database/                 create_ / alter_ / insert_academic_erp.sql   (PostgreSQL)
api-tests/                HTTP test suite
src/main/java/com/alumni/portal/
  AlumniPortalApplication
  config/        AppProperties, StartupChecks, SecurityConfig (RBAC rules), RequestSizeLimitFilter
  controller/    AuthController, OrganisationController, AlumniSelfController (/alumni/me), AdminAlumniController, HealthController
  service/       AuthService (role resolution), AlumniService (business logic), Google/Mock IdentityVerifier
  validation/    InputValidator + EducationInput, WorkInput, SearchQuery
  repository/    AlumniRepository, EducationRepository, AlumniOrganisationRepository, OrganisationRepository, EmployeeRepository
  dto/           response records (their field names are the JSON contract)
  security/      JwtService, JwtFilter, AuthenticatedUser, Role
  exception/     ApiException, GlobalExceptionHandler, ApiErrorWriter
src/main/resources/application.properties
```

## 10. Where to change things
| To change... | Edit |
|---|---|
| a validation rule | `validation/InputValidator.java` (mirror in the front end's `lib/validate.js`) and the CHECK in `alter_academic_erp.sql` |
| business rules (duplicates, ownership) | `service/AlumniService.java` |
| an SQL query / a column | the matching class in `repository/` + `database/*.sql` + the record in `dto/` |
| who is Admin | `repository/EmployeeRepository.OUTREACH_DEPARTMENT`, `service/AuthService.java` |
| endpoint access per role | `config/SecurityConfig.java` |
| error to HTTP status mapping | `exception/GlobalExceptionHandler.java` |
| session length, secrets, CORS | environment variables (section 4) |

## 11. What was fixed in the supplied backend
The supplied code was MySQL-based underneath and could not work on PostgreSQL. Run unchanged against the PostgreSQL schema it returned lower-cased JSON keys (`alumniid`, `joiningyear`...), a 500 when adding any record, a 500 on admin search, and a 500 on unknown URLs.

| Problem | Fix |
|---|---|
| SQL scripts were MySQL (`AUTO_INCREMENT`, `ENGINE`, `REGEXP`, `ON UPDATE`) | New PostgreSQL scripts (identity columns, `~` regex check, trigger for `updated_at`, sequence reset after sample data) |
| `SELECT LAST_INSERT_ID()` after inserts (MySQL only) | `INSERT ... RETURNING id` |
| Column aliases like `AS contactNumber` are lower-cased by PostgreSQL, so JSON keys were wrong and ownership checks broke | Explicit row mappers into typed records |
| `LIKE` is case-sensitive in PostgreSQL (search for "diya" missed "Diya") | `ILIKE` with a proper `ESCAPE`; e-mail look-ups use `LOWER()` and unique indexes on `LOWER(email)` |
| `application.properties` mixed MySQL port/user defaults, a hard-coded DB password and unused JPA/Hibernate settings | PostgreSQL settings only; no secrets in source |
| A stale / expired token sent to the login endpoint made login fail with 401 | An invalid token no longer fails public endpoints |
| Unknown URL, wrong method, wrong content type answered 500 | Proper 404 / 405 / 415 JSON errors |
| Database outage answered 500 for transactional calls | 503 |
| New Google verifier created for every login (re-downloads Google keys) | One shared verifier; deprecated `JacksonFactory` replaced by `GsonFactory` |
| JWT filter was a `@Component` as well as part of the security chain (double registration) | Registered once, in the chain |
| Unreadable one-line Java files | Readable, layered code with the same package layout and the same API contract |
| Nulls were dropped from JSON (`leavingDate`, `contactNumber`) | Nulls are returned, as the front end contract expects |
| Stale `target/` folder shipped in the zip | Removed |
