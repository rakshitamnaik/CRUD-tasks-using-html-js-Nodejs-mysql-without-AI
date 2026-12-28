# MySQL Database Guide

This document explains the database setup, schema, SQL queries, constraints, and data operations used by the Full-Stack CRUD application.

## 1. Database configuration

- Database system: MySQL or MariaDB
- Database name: `crud_task`
- Table name: `users`
- Default host: `127.0.0.1`
- Default port: `3306`
- Storage engine: `InnoDB`
- Character set: `utf8mb4`
- Collation: `utf8mb4_unicode_ci`

The Node server creates a connection pool using `mysql2`:

```javascript
const db = mysql.createPool({
    host: "127.0.0.1",
    port: 3306,
    user: "root",
    password: "",
    database: "crud_task"
});
```

Environment variables can replace the default host, port, user, password, and database name.

## 2. Database and table creation

Create the database:

```sql
CREATE DATABASE IF NOT EXISTS crud_task
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
```

Select it:

```sql
USE crud_task;
```

Create the table:

```sql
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

## 3. Column descriptions

| Column | SQL type | Meaning |
|---|---|---|
| `id` | `INT UNSIGNED` | Unique row identifier |
| `firstName` | `VARCHAR(50)` | User first name |
| `lastName` | `VARCHAR(50)` | User last name |
| `email` | `VARCHAR(255)` | Normalized and unique email |
| `password` | `VARCHAR(255)` | Salted scrypt password string |
| `createdAt` | `TIMESTAMP` | Automatically set when inserted |
| `updatedAt` | `TIMESTAMP` | Automatically updated when modified |

## 4. Primary key and auto increment

```sql
PRIMARY KEY (id)
```

The primary key is unique and non-null. `AUTO_INCREMENT` generates the next `id`:

```sql
id INT UNSIGNED NOT NULL AUTO_INCREMENT
```

After an insert, Node.js reads the generated value as `result.insertId`.

## 5. Unique email constraint

```sql
UNIQUE KEY uq_users_email (email)
```

This stops the database from storing duplicate email values. Node.js also handles `ER_DUP_ENTRY` and returns HTTP `409 Conflict`.

## 6. Timestamp behavior

`createdAt` receives the current database time at insert:

```sql
createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
```

`updatedAt` changes after an update:

```sql
updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP
```

No frontend value or SQL parameter is needed for either timestamp.

## 7. Password storage

Passwords are not stored as plain text. The backend combines a random salt with scrypt:

```javascript
function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(password, salt, 64).toString("hex");
    return `scrypt$${salt}$${hash}`;
}
```

The stored value format is:

```text
scrypt$randomSalt$derivedHash
```

The salt is unique for every password operation.

## 8. Automatic server initialization

Before Express starts listening, `initializeDatabase()` connects without selecting a database and executes:

```sql
CREATE DATABASE IF NOT EXISTS crud_task;
USE crud_task;
CREATE TABLE IF NOT EXISTS users (...);
```

This is useful for a clean development setup. For production, schema migrations are preferred because migrations record changes and allow controlled rollback.

## 9. Create operation

SQL:

```sql
INSERT INTO users
    (firstName, lastName, email, password)
VALUES
    (?, ?, ?, ?);
```

Node code:

```javascript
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
            user: { id: result.insertId, email: user.email }
        });
    }
);
```

SQL placeholder positions correspond to the parameter array.

## 10. Retrieve all operation

SQL:

```sql
SELECT id, firstName, lastName, email
FROM users;
```

The password column is deliberately excluded from retrieval responses.

Node code:

```javascript
db.query(
    "SELECT id, firstName, lastName, email FROM users",
    (error, users) => {
        if (error) {
            return res.status(500).json({ message: "Database error" });
        }
        return res.json(users);
    }
);
```

## 11. Retrieve one operation

SQL:

```sql
SELECT id, firstName, lastName, email
FROM users
WHERE id = ?;
```

Node code:

```javascript
db.query(
    "SELECT id, firstName, lastName, email FROM users WHERE id = ?",
    [id],
    (error, users) => {
        if (users.length === 0) {
            return res.status(404).json({ message: "User not found" });
        }
        return res.json(users[0]);
    }
);
```

## 12. Update profile operation

SQL:

```sql
UPDATE users
SET firstName = ?, lastName = ?, email = ?
WHERE id = ?;
```

Example parameters:

```javascript
[user.firstName, user.lastName, user.email, id]
```

The timestamp `updatedAt` changes automatically.

## 13. Optional password update

When a new password is supplied:

```sql
UPDATE users
SET
    firstName = ?,
    lastName = ?,
    email = ?,
    password = ?
WHERE id = ?;
```

The parameter array contains the newly hashed password. An empty password means “keep the existing password,” so the SQL does not update the password column.

## 14. Delete operation

SQL:

```sql
DELETE FROM users
WHERE id = ?;
```

Node code:

```javascript
db.query(
    "DELETE FROM users WHERE id = ?",
    [id],
    (error, result) => {
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "User not found" });
        }
        return res.json({ message: "User deleted successfully" });
    }
);
```

## 15. Parameterized SQL and SQL injection

The application uses `?` placeholders:

```javascript
db.query("SELECT * FROM users WHERE id = ?", [id], callback);
```

Do not use direct string interpolation for data values:

```javascript
// Unsafe
`SELECT * FROM users WHERE id = ${id}`
```

Parameterized queries keep values separate from SQL structure.

## 16. `affectedRows`

Update and delete operations inspect:

```javascript
if (result.affectedRows === 0) {
    return res.status(404).json({ message: "User not found" });
}
```

No affected row means no matching row was changed or deleted.

## 17. Duplicate email behavior

`ER_DUP_ENTRY` occurs when MySQL rejects a duplicate unique value.

```javascript
if (error.code === "ER_DUP_ENTRY") {
    return res.status(409).json({
        message: "An account with this email already exists"
    });
}
```

## 18. Useful inspection queries

View databases:

```sql
SHOW DATABASES;
```

View tables:

```sql
USE crud_task;
SHOW TABLES;
```

View the schema:

```sql
DESCRIBE users;
```

View the complete table SQL:

```sql
SHOW CREATE TABLE users;
```

View public user fields:

```sql
SELECT id, firstName, lastName, email, createdAt, updatedAt
FROM users;
```

Count rows:

```sql
SELECT COUNT(*) AS totalUsers
FROM users;
```

Search:

```sql
SELECT id, firstName, lastName, email
FROM users
WHERE firstName LIKE '%Alex%'
   OR lastName LIKE '%Alex%'
   OR email LIKE '%alex%';
```

Find duplicate emails:

```sql
SELECT email, COUNT(*) AS duplicateCount
FROM users
GROUP BY email
HAVING COUNT(*) > 1;
```

## 19. Schema changes

Add a column:

```sql
ALTER TABLE users
ADD COLUMN phone VARCHAR(20) NULL;
```

Change a column:

```sql
ALTER TABLE users
MODIFY COLUMN firstName VARCHAR(100) NOT NULL;
```

Add an index:

```sql
CREATE INDEX idx_users_lastName
ON users(lastName);
```

Application validation must change when schema constraints change.

## 20. Backup and restore

Export:

```bash
mysqldump -u root crud_task users > users.sql
```

Import:

```bash
mysql -u root crud_task < users.sql
```

Backups should be tested regularly and stored outside the server's data directory.

## 21. Development data reset

Remove all rows and reset auto-increment behavior:

```sql
TRUNCATE TABLE crud_task.users;
```

This is destructive. It should not be used with production data.

## 22. Recreate a corrupted table

Development-only repair:

```sql
DROP TABLE IF EXISTS crud_task.users;

CREATE TABLE crud_task.users (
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

Dropping a table permanently deletes its rows. Make a backup first.

## 23. XAMPP database setup

1. Start MySQL in XAMPP Control Panel.
2. Open `http://localhost/phpmyadmin`.
3. Confirm `crud_task` exists.
4. Open `crud_task`.
5. Confirm `users` exists.
6. Use the SQL tab for manual queries.

Port `3306` is the normal MariaDB/MySQL port.

## 24. Troubleshooting

### `ECONNREFUSED`

MySQL is not running or is not listening on `127.0.0.1:3306`.

### `Access denied`

Check `DB_USER` and `DB_PASSWORD`.

### `Unknown database`

Create `crud_task` or restart `server.js` so initialization creates it.

### `Table doesn't exist`

Create or restart initialization for the `users` table.

### `Duplicate entry`

Use another email or update the existing row.

### `Table doesn't exist in engine`

An InnoDB tablespace or table metadata may be orphaned. Stop MariaDB, back up `C:\xampp\mysql\data`, remove or repair only the affected database folder, and recreate the table. Do not delete shared InnoDB system files.
