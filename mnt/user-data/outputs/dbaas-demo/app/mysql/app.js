// app/mysql/app.js
// Sample DBaaS demo application — MySQL
//
// Mirrors the PostgreSQL demo app — demonstrates the same developer
// experience regardless of the database engine chosen at provisioning time.

const http = require("http");
const mysql = require("mysql2/promise");

// ---------------------------------------------------------------------------
// Configuration — all values come from the Secret injected by the operator.
// ---------------------------------------------------------------------------
const DB_CONFIG = {
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || "3306"),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: { rejectUnauthorized: false },
  connectTimeout: 5000,
};

const PORT = parseInt(process.env.PORT || "3000");

// ---------------------------------------------------------------------------
// Database helpers
// ---------------------------------------------------------------------------

async function getConnection() {
  return mysql.createConnection(DB_CONFIG);
}

async function queryDb(sql, params = []) {
  const conn = await getConnection();
  try {
    const [rows] = await conn.execute(sql, params);
    return rows;
  } finally {
    await conn.end();
  }
}

async function seedDemoTable() {
  await queryDb(`
    CREATE TABLE IF NOT EXISTS products (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      price DECIMAL(10,2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const rows = await queryDb("SELECT COUNT(*) AS cnt FROM products");
  if (parseInt(rows[0].cnt) === 0) {
    await queryDb(`
      INSERT INTO products (name, price) VALUES
        ('Widget A', 9.99),
        ('Widget B', 19.99),
        ('Widget C', 4.99)
    `);
    console.log("Demo table seeded.");
  }
}

// ---------------------------------------------------------------------------
// HTTP server
// ---------------------------------------------------------------------------

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost`);

  if (url.pathname === "/health") {
    try {
      await queryDb("SELECT 1");
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok", db: "connected", type: "mysql" }));
    } catch (err) {
      res.writeHead(503, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "error", message: err.message }));
    }
    return;
  }

  if (url.pathname === "/demo") {
    try {
      const products = await queryDb(
        "SELECT id, name, CAST(price AS CHAR) AS price, created_at FROM products ORDER BY id"
      );
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          message: "Live data from DBaaS-provisioned MySQL on OpenShift",
          db_host: DB_CONFIG.host,
          db_name: DB_CONFIG.database,
          products,
        })
      );
    } catch (err) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end(
    [
      "OpenShift DBaaS Demo — MySQL",
      "",
      "Endpoints:",
      "  GET /health  — readiness/liveness probe",
      "  GET /demo    — live query against the provisioned database",
      "",
      `Connected to: ${DB_CONFIG.host}:${DB_CONFIG.port}/${DB_CONFIG.database}`,
    ].join("\n")
  );
});

// ---------------------------------------------------------------------------
// Startup
// ---------------------------------------------------------------------------

(async () => {
  console.log("Starting DBaaS demo app (MySQL)...");
  console.log(`DB host : ${DB_CONFIG.host}`);
  console.log(`DB name : ${DB_CONFIG.database}`);

  try {
    await seedDemoTable();
    console.log("Database ready.");
  } catch (err) {
    console.error("Database seed failed:", err.message);
  }

  server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
})();
