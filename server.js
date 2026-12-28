const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const crypto = require("crypto");

const app = express();
app.use(cors());
app.use(express.json({ limit: "10kb" }));
app.disable("etag");
app.get("/", (_req, res) => {
    res.set("Cache-Control", "no-store");
    return res.sendFile(__dirname + "/index.html");
});
app.get("/index.html", (_req, res) => {
    res.set("Cache-Control", "no-store");
    return res.sendFile(__dirname + "/index.html");
});
app.use(express.static(__dirname, {
    etag: false,
    lastModified: false,
    maxAge: 0,
    setHeaders: (res) => {
        res.set("Cache-Control", "no-store");
    }
}));
app.use((error, _req, res, next) => {
    if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
        return res.status(400).json({ message: "Request body must be valid JSON" });
    }
    return next(error);
});

const dbConfig = {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT) || 10000
};
const databaseName = process.env.DB_NAME || "crud_task";
const db = mysql.createPool({ ...dbConfig, database: databaseName });

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(password, salt, 64).toString("hex");
    return `scrypt$${salt}$${hash}`;
}

function normalizeUser(body) {
    return {
        firstName: typeof body.firstName === "string" ? body.firstName.trim() : "",
        lastName: typeof body.lastName === "string" ? body.lastName.trim() : "",
        email: typeof body.email === "string" ? body.email.trim().toLowerCase() : "",
        password: typeof body.password === "string" ? body.password : ""
    };
}

function validateUser(user, requirePassword = true) {
    if (!user.firstName || !user.lastName || !user.email ||
        (requirePassword && !user.password)) {
        return "All fields are required";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)) {
        return "Enter a valid email address";
    }
    if (user.firstName.length > 50 || user.lastName.length > 50) {
        return "Names must be 50 characters or fewer";
    }
    if (user.password && user.password.length < 6) {
        return "Password must be at least 6 characters";
    }
    return null;
}

async function initializeDatabase() {
    const bootstrap = mysql.createConnection(dbConfig);
    await bootstrap.promise().query(
        `CREATE DATABASE IF NOT EXISTS \`${databaseName.replace(/`/g, "``")}\`
         CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await bootstrap.promise().query(
        `USE \`${databaseName.replace(/`/g, "``")}\``
    );
    await bootstrap.promise().query(`
        CREATE TABLE IF NOT EXISTS users (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            firstName VARCHAR(50) NOT NULL,
            lastName VARCHAR(50) NOT NULL,
            email VARCHAR(255) NOT NULL,
            password VARCHAR(255) NOT NULL,
            createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY uq_users_email (email)
        ) ENGINE=InnoDB
    `);
    await bootstrap.promise().end();
}

app.get("/health", async (_req, res) => {
    try {
        await db.promise().query("SELECT 1");
        return res.json({ status: "ok", database: "connected" });
    } catch (error) {
        return res.status(503).json({
            status: "error",
            database: "disconnected",
            message: error.code || "MySQL connection failed"
        });
    }
});

app.get("/users", (_req, res) => {
    const selectSql =
        "SELECT id, firstName, lastName, email FROM users";

    db.query(selectSql, (error, users) => {
        if (error) {
            console.error("Database query failed:", error);
            return res.status(500).json({ message: "Database error" });
        }

        return res.json(users);
    });
});

app.get("/users/:id", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid user ID" });
    }

    const selectSql =
        "SELECT id, firstName, lastName, email FROM users WHERE id = ?";

    db.query(selectSql, [id], (error, users) => {
        if (error) {
            console.error("Database query failed:", error);
            return res.status(500).json({ message: "Database error" });
        }

        if (users.length === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.json(users[0]);
    });
});

app.post("/register", (req, res) => {
    const user = normalizeUser(req.body);
    const validationError = validateUser(user);
    if (validationError) {
        return res.status(400).json({ message: validationError });
    }

    const insertSql =
        "INSERT INTO users (firstName, lastName, email, password) VALUES (?, ?, ?, ?)";

    db.query(insertSql,
        [user.firstName, user.lastName, user.email, hashPassword(user.password)],
        (error, result) => {
        if (error) {
            if (error.code === "ER_DUP_ENTRY") {
                return res.status(409).json({ message: "An account with this email already exists" });
            }

            console.error("Database query failed:", error);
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
    });
});

app.put("/users/:id", (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid user ID" });
    }

    const user = normalizeUser(req.body);
    const validationError = validateUser(user, false);
    if (validationError) {
        return res.status(400).json({ message: validationError });
    }

    const values = [user.firstName, user.lastName, user.email];
    let updateSql =
        "UPDATE users SET firstName = ?, lastName = ?, email = ?";

    if (user.password) {
        updateSql += ", password = ?";
        values.push(hashPassword(user.password));
    }
    updateSql += " WHERE id = ?";
    values.push(id);

    db.query(updateSql, values, (error, result) => {
        if (error) {
            if (error.code === "ER_DUP_ENTRY") {
                return res.status(409).json({ message: "An account with this email already exists" });
            }
            console.error("Database update failed:", error);
            return res.status(500).json({ message: "Database error" });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "User not found" });
        }
        return res.json({
            message: "User updated successfully",
            user: { id, firstName: user.firstName, lastName: user.lastName, email: user.email }
        });
    });
});

app.delete("/users/:id", (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid user ID" });
    }

    db.query("DELETE FROM users WHERE id = ?", [id], (error, result) => {
        if (error) {
            console.error("Database delete failed:", error);
            return res.status(500).json({ message: "Database error" });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "User not found" });
        }
        return res.json({ message: "User deleted successfully" });
    });
});

app.use((_req, res) => {
    res.status(404).json({ message: "Not found" });
});

function startServer() {
    initializeDatabase().then(() => {
        console.log("Connected to MySQL");
        const port = Number(process.env.PORT) || 3000;
        app.listen(port, () => {
            console.log(`Server running at http://localhost:${port}`);
        });
    }).catch((error) => {
        console.error(
            "Unable to initialize MySQL:",
            error.code || "UNKNOWN",
            error.message || error.sqlMessage || "No details returned"
        );
        process.exitCode = 1;
    });
}

if (require.main === module) {
    startServer();
}

module.exports = { app, db, startServer };
