const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json({ limit: "10kb" }));
app.use(express.static(__dirname));

const db = mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "crud task"
});

app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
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
    const firstName = typeof req.body.firstName === "string" ? req.body.firstName.trim() : "";
    const lastName = typeof req.body.lastName === "string" ? req.body.lastName.trim() : "";
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!firstName || !lastName || !email || !password) {
        return res.status(400).json({ message: "All fields are required" });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ message: "Enter a valid email address" });
    }

    if (password.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const insertSql =
        "INSERT INTO users (firstName, lastName, email, password) VALUES (?, ?, ?, ?)";

    db.query(insertSql, [firstName, lastName, email, password], (error, result) => {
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
                firstName,
                lastName,
                email
            }
        });
    });
});

app.use((_req, res) => {
    res.status(404).json({ message: "Not found" });
});

function startServer() {
    db.connect((error) => {
        if (error) {
            console.error("Unable to connect to MySQL:", error.message);
            process.exitCode = 1;
            return;
        }

        console.log("Connected to MySQL");
        const port = Number(process.env.PORT) || 3000;
        app.listen(port, () => {
            console.log(`Server running at http://localhost:${port}`);
        });
    });
}

if (require.main === module) {
    startServer();
}

module.exports = { app, db, startServer };
