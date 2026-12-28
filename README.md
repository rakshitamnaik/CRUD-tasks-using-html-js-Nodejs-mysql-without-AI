# Full-Stack User CRUD Application

A complete Create, Retrieve, Update, and Delete application using HTML, CSS, vanilla JavaScript, Node.js, Express, CORS, and MySQL2.

## 1. What this application does

The application manages registered users.

- **Create:** registers a user with first name, last name, email, and password.
- **Retrieve:** lists all users and supports search, sorting, pagination, view details, and CSV export.
- **Update:** edits a user's name and email and can optionally replace the password.
- **Delete:** removes a user after browser confirmation.
- **Health:** reports whether the server can query MySQL.

The browser application starts from `index.html`, while Express serves that file and the JavaScript/CSS at one HTTP origin. Navigation uses JavaScript to show in-page sections, so it does not perform page redirects.

## 2. Project structure

| File | Responsibility |
|---|---|
| `index.html` | Registration page, users page, table, modals, navigation, and UI |
| `script.js` | DOM capture, validation, fetch requests, filtering, sorting, pagination, CRUD actions |
| `server.js` | Express HTTP server, routes, validation, password hashing, and MySQL operations |
| `package.json` | Project metadata, npm scripts, and dependencies |
| `package-lock.json` | Exact dependency versions and reproducible npm installation |
| `DATABASE.md` | Database schema, SQL queries, constraints, and troubleshooting |
| `INTERVIEW-QA.md` | Full-stack CRUD interview questions and answers |

## 3. Technology overview

### Frontend

- HTML creates form fields and semantic UI elements.
- CSS provides layout, colors, cards, table styling, states, and responsive behavior.
- JavaScript reads form values, validates them, calls APIs, receives JSON, and updates the DOM.

### Backend

- Node.js executes JavaScript outside the browser.
- Express creates HTTP routes and serves static files.
- CORS enables controlled cross-origin browser access. The app is mainly same-origin when served through Express.
- MySQL2 executes parameterized MySQL queries through a connection pool.
- Node's built-in `crypto` module hashes passwords with scrypt and a random salt.

### Database

- MySQL or MariaDB stores records in the `crud_task.users` table.
- The table uses `InnoDB`, an auto-increment primary key, `createdAt`, `updatedAt`, and a unique email constraint.

## 4. Complete implementation steps

### Step 1: Install Node.js and MySQL

Install Node.js 18 or newer, npm, and one MySQL-compatible server:

- MySQL 8, or
- MariaDB through XAMPP.

For XAMPP, start the MySQL module and confirm it is listening on port `3306`.

### Step 2: Install npm packages

Run this in the project directory:

```bash
npm install
```

This reads `package.json` and installs:

- `express`
- `cors`
- `mysql2`

The exact resolved versions are stored in `package-lock.json`.

### Step 3: Configure MySQL

The defaults in `server.js` are:

```text
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=crud_task
PORT=3000
DB_CONNECT_TIMEOUT=10000
```

PowerShell example:

```powershell
$env:DB_HOST="127.0.0.1"
$env:DB_PORT="3306"
$env:DB_USER="root"
$env:DB_PASSWORD="your_mysql_password"
$env:DB_NAME="crud_task"
$env:PORT="3000"
node server.js
```

If a variable is not provided, the corresponding default is used. Environment variables keep credentials outside source code.

### Step 4: Start the Node server

```bash
npm start
```

`npm start` maps to:

```bash
node server.js
```

Server startup performs these actions:

1. Creates the Express application.
2. Enables JSON parsing and CORS.
3. Serves frontend files.
4. Creates the database if it is missing.
5. Creates the `users` table if it is missing.
6. Starts listening on port `3000` or the `PORT` environment value.

### Step 5: Open the application

Open:

```text
http://localhost:3000
```

Do not open `index.html` by clicking it in Windows Explorer. Opening a `file://` page creates a separate browser origin and can prevent API communication.

### Step 6: Verify startup

Open:

```text
http://localhost:3000/health
```

Expected response:

```json
{
  "status": "ok",
  "database": "connected"
}
```

## 5. How the application runs

The execution path is:

```text
Browser
  -> http://localhost:3000/
  -> Express sendFile(index.html)
  -> Browser loads script.js
  -> JavaScript sends fetch requests
  -> Express validates the request
  -> MySQL2 executes SQL
  -> MySQL returns a result
  -> Express sends JSON
  -> JavaScript updates the DOM
```

### HTTP and port

- `localhost` is the browser name for this computer.
- `3000` is the application port.
- HTTP is the protocol used for browser-to-server communication.
- `/register`, `/users`, and `/health` are URL paths.
- JSON is the request and response format.

MySQL independently listens on port `3306` by default. Node communicates with MySQL on `3306`; the browser communicates with Node on `3000`.

## 6. Importance of `package.json`

`package.json` is the npm project manifest.

```json
{
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "type": "commonjs",
  "dependencies": {
    "cors": "^2.8.6",
    "express": "^5.3.0",
    "mysql2": "^3.27.0"
  }
}
```

Important fields:

- `name` and `version`: identify the package.
- `main`: identifies the primary Node file.
- `scripts.start`: allows `npm start`.
- `type: "commonjs"`: enables `require(...)` syntax.
- `dependencies`: lists runtime packages that must be installed.
- `package-lock.json`: locks resolved dependency versions.

Do not place database passwords or private tokens in `package.json`.

## 7. How frontend data is captured

The registration form has four named input fields:

```html
<input type="text" id="firstName" placeholder="First name" required>
<input type="text" id="lastName" placeholder="Last name" required>
<input type="email" id="emailId" placeholder="Email address" required>
<input type="password" id="password" minlength="6" required>
```

JavaScript uses `getElementById` to capture and trim the values:

```javascript
const userData = {
    firstName: document.getElementById("firstName").value.trim(),
    lastName: document.getElementById("lastName").value.trim(),
    email: document.getElementById("emailId").value.trim(),
    password: document.getElementById("password").value
};
```

Trimming removes accidental leading and trailing spaces. The password is not trimmed because spaces can be intentionally part of a password.

The submit listener is attached after the DOM loads:

```javascript
window.addEventListener("DOMContentLoaded", () => {
    const registrationForm = document.getElementById("regId");
    registrationForm.addEventListener("submit", (event) => {
        event.preventDefault();
        validateForm();
    });
});
```

The browser-side listener prevents normal form navigation. `fetch` sends an asynchronous API request instead.

## 8. Frontend validation

The frontend checks that every field has a value:

```javascript
if (Object.values(userData).some((value) => value.length === 0)) {
    status.textContent = "Please complete all fields.";
    status.className = "error";
    return false;
}
```

It separately checks password length:

```javascript
if (userData.password.length < 6) {
    status.textContent = "Password must be at least 6 characters.";
    status.className = "error";
    return false;
}
```

HTML also provides `required`, `type="email"`, and `minlength="6"`, but JavaScript validation is still necessary because HTML rules can be bypassed through developer tools or direct API requests.

## 9. Frontend-to-backend API interaction

The frontend decides which API base to use:

```javascript
const API_BASE = window.location.protocol === "file:"
    ? "http://127.0.0.1:3000"
    : "";
```

Normal use is same-origin, so an endpoint remains `/register`. If `index.html` is opened as a `file://` page, it instead calls `http://127.0.0.1:3000`.

### Create request

```javascript
const response = await fetch(`${API_BASE}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(userData)
});
```

What happens:

1. `fetch` sends an HTTP `POST`.
2. `Content-Type: application/json` describes the body.
3. `JSON.stringify` converts the JavaScript object to JSON text.
4. Express's `express.json()` middleware converts JSON back into `req.body`.
5. The backend validates and inserts the user.
6. Express returns JSON and a status code.

### Response handling

```javascript
const result = await response.json().catch(() => ({
    message: "The server returned an invalid response."
}));

if (!response.ok) {
    status.textContent = result.message || "Registration failed.";
    status.className = "error";
    return false;
}

status.textContent = "User registered successfully.";
status.className = "success";
```

`response.ok` is true for status codes from `200` through `299`. Errors are handled explicitly rather than displaying success for every response.

## 10. Backend validation

The backend normalizes request values:

```javascript
const normalizeUser = (body) => ({
    firstName: typeof body.firstName === "string" ? body.firstName.trim() : "",
    lastName: typeof body.lastName === "string" ? body.lastName.trim() : "",
    email: typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "",
    password: typeof body.password === "string" ? body.password : ""
});
```

The backend independently validates types and values:

- First and last names must not be empty.
- Email must match a basic email pattern.
- Names cannot exceed 50 characters.
- Password must contain at least six characters.
- Email is lowercased and normalized.

For updates, password is optional:

```javascript
validateUser(user, false)
```

The `false` argument means an empty password is allowed because it represents "keep the existing password."

## 11. Password handling

The backend uses scrypt:

```javascript
function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(password, salt, 64).toString("hex");
    return `scrypt$${salt}$${hash}`;
}
```

Every password receives a random 16-byte salt. The stored string includes the algorithm, salt, and hash. The plain password is not stored.

## 12. CRUD API code

### Retrieve all

```javascript
app.get("/users", (_req, res) => {
    db.query(
        "SELECT id, firstName, lastName, email FROM users",
        (error, users) => {
            if (error) {
                return res.status(500).json({ message: "Database error" });
            }
            return res.json(users);
        }
    );
});
```

### Retrieve one

```javascript
app.get("/users/:id", (req, res) => {
    const id = Number(req.params.id);
    db.query(
        "SELECT id, firstName, lastName, email FROM users WHERE id = ?",
        [id],
        (error, users) => {
            if (error) {
                return res.status(500).json({ message: "Database error" });
            }
            if (users.length === 0) {
                return res.status(404).json({ message: "User not found" });
            }
            return res.json(users[0]);
        }
    );
});
```

### Create

```javascript
app.post("/register", (req, res) => {
    const user = normalizeUser(req.body);
    const validationError = validateUser(user);

    if (validationError) {
        return res.status(400).json({ message: validationError });
    }

    db.query(
        "INSERT INTO users (firstName, lastName, email, password) VALUES (?, ?, ?, ?)",
        [user.firstName, user.lastName, user.email, hashPassword(user.password)],
        (error, result) => {
            if (error) {
                if (error.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({
                        message: "An account with this email already exists"
                    });
                }
                return res.status(500).json({ message: "Database error" });
            }
            return res.status(201).json({
                message: "User registered successfully",
                user: {
                    id: result.insertId,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    email: user.email
                }
            });
        }
    );
});
```

### Update

```javascript
app.put("/users/:id", (req, res) => {
    const id = Number(req.params.id);
    const user = normalizeUser(req.body);

    db.query(
        "UPDATE users SET firstName = ?, lastName = ?, email = ? WHERE id = ?",
        [user.firstName, user.lastName, user.email, id],
        (error, result) => {
            if (error) {
                return res.status(500).json({ message: "Database error" });
            }
            if (result.affectedRows === 0) {
                return res.status(404).json({ message: "User not found" });
            }
            return res.json({ message: "User updated successfully" });
        }
    );
});
```

The implementation also adds the password column dynamically if a new password is entered.

### Delete

```javascript
app.delete("/users/:id", (req, res) => {
    const id = Number(req.params.id);

    db.query(
        "DELETE FROM users WHERE id = ?",
        [id],
        (error, result) => {
            if (error) {
                return res.status(500).json({ message: "Database error" });
            }
            if (result.affectedRows === 0) {
                return res.status(404).json({ message: "User not found" });
            }
            return res.json({ message: "User deleted successfully" });
        }
    );
});
```

## 13. SQL parameter placeholders

The application uses `?` placeholders instead of concatenating values into SQL:

```javascript
db.query(
    "SELECT id, firstName, lastName, email FROM users WHERE id = ?",
    [id],
    callback
);
```

MySQL2 replaces placeholders safely. This prevents SQL injection and keeps values as data rather than executable SQL.

## 14. Conditions and loops

The project uses JavaScript conditions and loops to control behavior.

### Conditions

```javascript
if (!response.ok) {
    status.textContent = result.message;
    status.className = "error";
}
```

Other conditions distinguish `CREATE`, `UPDATE`, and `DELETE` results, validate IDs, detect duplicate emails, handle missing users, and determine which page is active.

### Filter loop

```javascript
const filtered = userTableState.users.filter((user) =>
    `${user.id} ${user.firstName} ${user.lastName} ${user.email}`
        .toLowerCase()
        .includes(search)
);
```

`filter` executes once for every array element and keeps only elements that satisfy the condition.

### Render loop

```javascript
pageUsers.forEach((user) => {
    const row = document.createElement("tr");
    row.textContent = `${user.firstName} ${user.lastName}`;
    tableBody.appendChild(row);
});
```

`forEach` creates a table row for each user on the current page.

### Sorting loop

```javascript
return filtered.sort((a, b) => {
    const comparison = String(a[field] || "").localeCompare(
        String(b[field] || "")
    );
    return direction === "asc" ? comparison : -comparison;
});
```

The comparator is repeatedly called while sorting user objects.

### DOM event loops

```javascript
document.querySelectorAll("[data-edit-id]").forEach((button) => {
    button.addEventListener("click", () => {
        openEditModal(Number(button.dataset.editId));
    });
});
```

Each Edit button receives a separate click listener.

## 15. Search, sorting, and pagination

Search combines ID, first name, last name, and email into one searchable string. Sorting is handled in memory on the retrieved array. Pagination calculates a start index:

```javascript
const start =
    (userTableState.page - 1) * userTableState.pageSize;
const pageUsers = filtered.slice(
    start,
    start + userTableState.pageSize
);
```

`slice` copies the requested segment. It does not delete or modify the original array.

## 16. Frontend DOM update flow

After a successful create:

1. The form is reset.
2. The success status text is assigned.
3. The success CSS class is assigned.
4. The users list refreshes by calling `getUsers()`.
5. `getUsers()` calls `GET /users`.
6. `applyUserFilters()` renders the table.

Success message:

```javascript
status.textContent = "User registered successfully.";
status.className = "success";
status.style.display = "block";
```

## 17. API response status codes

| Status | Meaning |
|---|---|
| `200` | Successful retrieval, update, or delete |
| `201` | New user created |
| `400` | Invalid request or validation failure |
| `404` | User or route not found |
| `409` | Duplicate email |
| `500` | Database/server error |
| `503` | Health check found MySQL unavailable |

## 18. CORS

```javascript
app.use(cors());
```

The CORS package adds an `Access-Control-Allow-Origin` response header. Normal application use is same-origin, so CORS is mainly useful for direct API calls or the file-open fallback.

## 19. Database initialization

Server startup creates the database and table with SQL:

```sql
CREATE DATABASE IF NOT EXISTS crud_task
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    firstName VARCHAR(50) NOT NULL,
    lastName VARCHAR(50) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;
```

See [DATABASE.md](DATABASE.md) for the complete database explanation.

## 20. Running in XAMPP

1. Open XAMPP Control Panel.
2. Start **MySQL**.
3. Confirm port `3306` is active.
4. Open PowerShell in the project directory.
5. Run `npm install`.
6. Run `node server.js`.
7. Open `http://localhost:3000`.
8. Use the browser Registration and Registered Users sections.

Do not use `Live Server` for the HTML unless MySQL API calls are configured for port `3000`. Express already serves the HTML.

## 21. Manual API testing

Create:

```powershell
$body = @{
    firstName="Alex"
    lastName="Taylor"
    email="alex@example.com"
    password="secure123"
} | ConvertTo-Json

Invoke-RestMethod `
    -Uri "http://127.0.0.1:3000/register" `
    -Method Post `
    -ContentType "application/json" `
    -Body $body
```

Retrieve:

```powershell
Invoke-RestMethod -Uri "http://127.0.0.1:3000/users"
```

Update:

```powershell
$body = @{
    firstName="Alexandra"
    lastName="Taylor"
    email="alexandra@example.com"
    password=""
} | ConvertTo-Json

Invoke-RestMethod `
    -Uri "http://127.0.0.1:3000/users/1" `
    -Method Put `
    -ContentType "application/json" `
    -Body $body
```

Delete:

```powershell
Invoke-RestMethod `
    -Uri "http://127.0.0.1:3000/users/1" `
    -Method Delete
```

## 22. Troubleshooting

### `ECONNREFUSED`

The Node server cannot connect to MySQL. Start MySQL and verify `127.0.0.1:3306`.

### `Access denied`

Check `DB_USER` and `DB_PASSWORD`.

### `Database error`

Check the Node terminal. Common causes are:

- missing or corrupted table,
- duplicate email,
- invalid SQL,
- insufficient database privileges.

### `Not found`

Confirm the URL is `/`, `/index.html`, or a valid API route. Refresh the browser with `Ctrl+F5`.

### Server is running but browser shows old UI

Disable cache or refresh with `Ctrl+F5`. The server sends `Cache-Control: no-store` for frontend files.

### Port already in use

Stop the process using port `3000`, or set another port:

```powershell
$env:PORT="3001"
node server.js
```

## 23. Suggested learning sequence

1. Open `index.html` and identify form fields and status elements.
2. Open `script.js` and follow `validateForm()`.
3. Use browser Network tab to inspect the `POST /register` request.
4. Open `server.js` and follow `app.post("/register")`.
5. Execute the matching SQL in MySQL.
6. Inspect the response JSON.
7. Repeat with retrieve, update, and delete.

## 24. Interview and database guides

- [Full-stack CRUD interview questions and answers](INTERVIEW-QA.md)
- [MySQL database guide](DATABASE.md)
