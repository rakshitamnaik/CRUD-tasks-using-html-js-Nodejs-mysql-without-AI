# Full-Stack CRUD Interview Questions and Answers

## Project overview

### 1. Explain this project in one minute

This is a full-stack user management CRUD application. HTML and CSS create the UI. Vanilla JavaScript captures and validates form data and sends HTTP fetch requests. Node.js with Express exposes REST-style API routes and handles validation, password hashing, and JSON responses. MySQL2 connects to MySQL and executes parameterized SQL. MySQL stores users in the `crud_task.users` table.

### 2. What is CRUD?

- **Create:** insert a new user.
- **Retrieve:** read all users or one user.
- **Update:** modify existing user data.
- **Delete:** remove an existing user.

### 3. Why is this called a full-stack application?

It contains a browser frontend, an application/backend server, and a database. Data moves from HTML inputs through JavaScript and HTTP to Express and then to MySQL.

## Frontend

### 4. How is data captured?

JavaScript uses `document.getElementById(...)` to read each input value. It trims names and email and places the values in a JavaScript object. `JSON.stringify` converts that object to JSON.

```javascript
const userData = {
    firstName: document.getElementById("firstName").value.trim(),
    lastName: document.getElementById("lastName").value.trim(),
    email: document.getElementById("emailId").value.trim(),
    password: document.getElementById("password").value
};
```

### 5. What frontend validations exist?

The fields use `required`, email input type, and `minlength`. JavaScript additionally checks empty values and password length.

Frontend validation improves user experience, but it is not security. The backend must repeat validation.

### 6. How does the form avoid reloading?

The submit event listener calls `event.preventDefault()`. The JavaScript then calls `fetch()`.

```javascript
registrationForm.addEventListener("submit", (event) => {
    event.preventDefault();
    validateForm();
});
```

### 7. What is an asynchronous function?

An `async` function can pause on `await` while waiting for a promise. In this project, `await fetch(...)` waits for the HTTP response and `await getUsers()` waits for the refreshed list.

### 8. How are API failures handled?

The code parses the JSON response, checks `response.ok`, and assigns an error or success status class. The UI also catches network exceptions with `try/catch`.

```javascript
if (!response.ok) {
    throw new Error(result.message || "Request failed.");
}
```

### 9. What is CORS?

CORS controls whether a browser page can read a response from a different origin. The Express server uses `cors()`. Since the application is normally loaded from Express on port `3000`, it is same-origin.

### 10. What is the DOM?

The DOM is the browser's object representation of HTML. JavaScript updates it by changing `textContent`, classes, values, and `replaceChildren()`.

## JavaScript conditions and loops

### 11. What conditions are used?

Conditions include required-field checks, password checks, HTTP response checks, duplicate-email checks, invalid ID checks, missing-record checks, and sort direction checks.

```javascript
if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid user ID" });
}
```

### 12. What loops are used?

The table uses `forEach` to render rows. Search uses `filter` to retain matching objects. Sorting uses a comparator callback. Event setup uses `forEach` to add Edit, Delete, and View listeners.

```javascript
pageUsers.forEach((user) => {
    const row = document.createElement("tr");
    tableBody.appendChild(row);
});
```

### 13. Difference between `for`, `forEach`, `filter`, and `sort`

- `for`: general imperative loop.
- `forEach`: performs an action for each array element.
- `filter`: creates a new array containing matching elements.
- `sort`: sorts an array using a comparator.

`sort` mutates the array it is called on, while `filter` returns a new array.

### 14. How does pagination work?

The page number and page size calculate an array start index:

```javascript
const start =
    (userTableState.page - 1) * userTableState.pageSize;
const pageUsers = filtered.slice(
    start,
    start + userTableState.pageSize
);
```

## HTTP and Node.js

### 15. What is Node.js?

Node.js is a JavaScript runtime used to execute server code outside the browser. It provides modules for networking, file system access, and cryptography.

### 16. What is Express?

Express is a Node.js framework that simplifies HTTP server creation, middleware, static file delivery, JSON parsing, and routes.

### 17. What happens when `node server.js` runs?

Node loads dependencies, creates the Express app, initializes database configuration, creates the database/table if needed, and calls `app.listen`.

### 18. What is a port?

A port is a numeric endpoint used to route network traffic to an application. The browser requests Node on `3000`; Node requests MySQL on `3306`.

### 19. What is localhost?

`localhost` means the local computer. `http://localhost:3000` identifies the Express application running on the same machine.

### 20. What are HTTP methods?

- `GET`: retrieve data.
- `POST`: create data.
- `PUT`: replace/update data.
- `DELETE`: remove data.

### 21. What is REST?

REST is a resource-oriented API style. `GET /users` retrieves a collection, `GET /users/:id` retrieves one resource, `PUT /users/:id` updates it, and `DELETE /users/:id` removes it.

## Backend validation

### 22. Why validate both frontend and backend?

Frontend validation improves speed and feedback. Backend validation is a security boundary because HTTP clients can bypass the UI.

### 23. How are request values normalized?

Strings are trimmed. Email is lowercased. Password is preserved. Wrong types become empty strings or remain untouched according to the validation rules.

### 24. How are passwords protected?

The backend uses Node.js scrypt with a new random salt for each password. The plaintext password is not inserted into MySQL.

### 25. Why are SQL placeholders used?

Placeholders prevent values from being interpreted as SQL:

```javascript
db.query("SELECT * FROM users WHERE id = ?", [id], callback);
```

This protects against SQL injection.

## CRUD routes

### 26. Which API handles create?

`POST /register` validates fields and executes an `INSERT`.

### 27. Which API handles retrieve?

`GET /users` retrieves all users. `GET /users/:id` retrieves one user.

### 28. Which API handles update?

`PUT /users/:id` executes `UPDATE`. The password is only changed when a new password has a value.

### 29. Which API handles delete?

`DELETE /users/:id` executes `DELETE`.

### 30. Difference between `PUT` and `PATCH`

`PUT` is generally the full update operation. `PATCH` updates selected fields. This project uses `PUT` and sends the editable profile fields together.

## JSON and API responses

### 31. What is JSON?

JSON is a text format for structured data. JavaScript converts objects to JSON with `JSON.stringify`, and Express sends JSON with `res.json(...)`.

### 32. What is `req.body`?

`req.body` contains the parsed request body. `express.json()` creates it from JSON sent by `fetch`.

### 33. What is `res.json(...)`?

It serializes a JavaScript object to JSON and sets the response `Content-Type`.

### 34. What does `201` mean?

`201 Created` means the API created a resource.

### 35. What does `409` mean?

`409 Conflict` is used when the email already exists. The unique database constraint and this backend check prevent duplicate registration.

### 36. What is an error callback?

MySQL operations pass `(error, result)` or `(error, rows)` to callbacks. If `error` exists, the API returns a server error instead of success.

## Database

### 37. What is the primary key?

`id` is an unsigned integer with `AUTO_INCREMENT`. It uniquely identifies every row.

### 38. What is a unique key?

`uq_users_email` prevents the same email from being inserted twice.

### 39. What is `InnoDB`?

`InnoDB` is MySQL's transactional storage engine. It supports constraints and reliable row operations.

### 40. What do `createdAt` and `updatedAt` do?

`createdAt` receives the row creation time. `updatedAt` is automatically updated when a row changes.

### 41. Why omit passwords from retrieve queries?

The API selects only `id`, `firstName`, `lastName`, and `email`. This prevents password hash data from being sent to the browser.

### 42. What does `affectedRows` mean?

It tells how many rows an update or delete changed. Zero means no matching row was modified or deleted.

### 43. What does `insertId` mean?

It is the auto-generated primary key of the newly inserted row.

## package.json and setup

### 44. What is npm?

npm is the Node.js package manager. `npm install` reads `package.json` and installs dependencies.

### 45. What is `package-lock.json`?

It locks the exact dependency tree for consistent installations.

### 46. What does `npm start` do?

It runs the `start` script:

```text
node server.js
```

### 47. Which npm package starts the server?

Express creates the server application. Node executes and listens for connections.

### 48. Why use mysql2?

`mysql2` is a MySQL/MariaDB client for Node.js. It supports connection pools, callbacks, promises, and parameterized queries.

## Architecture and debugging

### 49. Draw the application flow

```text
HTML -> JavaScript -> fetch -> Express route -> validation
-> mysql2 -> MySQL -> result -> JSON -> JavaScript -> DOM
```

### 50. How would you debug create?

1. Confirm the browser form listener is attached.
2. Inspect the `POST /register` Network request.
3. Verify the JSON body.
4. Inspect Express validation and server logs.
5. Execute the insert in MySQL.
6. Verify the `201` response and table row.

### 51. How would you debug retrieve?

Check `GET /users`, verify the MySQL pool connection, inspect the `SELECT`, confirm table data, and inspect browser JSON parsing.

### 52. How would you debug update?

Verify the user ID in the URL, validate form values, inspect the dynamic SQL and parameter array, and check `affectedRows`.

### 53. How would you debug delete?

Verify confirmation logic, the delete request method, the ID, `affectedRows`, and subsequent `GET /users`.

### 54. Why might the browser show `Not found`?

The requested URL is not mapped to an Express route or static file. The server has explicit `/` and `/index.html` routes.

### 55. How is navigation handled?

JavaScript calls `showPage(...)` and toggles the `active` CSS class on sections. It does not use separate HTML redirects.

## Advanced questions

### 56. What is middleware?

Middleware is an Express function that processes a request before or after routes. Examples include CORS, JSON parsing, static file handling, and error handling.

### 57. What is a callback?

A callback is a function supplied to another function and called later with a result or error.

### 58. What is a promise?

A promise represents a future result. `async/await` is a readable way to handle promises.

### 59. What is a connection pool?

A pool maintains reusable database connections. It avoids opening a full new MySQL connection for every operation.

### 60. What security improvements could be added?

- stronger password policy,
- bcrypt or argon2,
- authentication and authorization,
- server sessions or JWT,
- HTTPS,
- rate limiting,
- CSRF protection,
- centralized logging,
- migrations,
- escaping UI text with safe DOM methods,
- an environment-only production configuration.
