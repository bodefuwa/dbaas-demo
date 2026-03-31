// app/postgres/app.js
// Sample DBaaS demo application — PostgreSQL
//
// This minimal Express app demonstrates:
//   1. Reading DB credentials from environment variables (injected from the Secret)
//   2. Connecting to the CNPG-provisioned PostgreSQL cluster
//   3. Exposing a /health endpoint and a /demo endpoint for the live demo

const http = require("http");
const { Client } = require("pg");

// ---------------------------------------------------------------------------
// Configuration — all values come from the Secret injected by the operator.
// No credentials are hard-coded here.
// ---------------------------------------------------------------------------
const DB_CONFIG = {
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || "5432"),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: { rejectUnauthorized: false }, // required for CNPG TLS
  connectionTimeoutMillis: 5000,
};

const PORT = parseInt(process.env.PORT || "3000");

// ---------------------------------------------------------------------------
// Database helpers
// ---------------------------------------------------------------------------

async function queryDb(sql, params = []) {
  const client = new Client(DB_CONFIG);
  await client.connect();
  try {
    const result = await client.query(sql, params);
    return result.rows;
  } finally {
    await client.end();
  }
}

async function seedDemoTable() {
  await queryDb(`
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      price NUMERIC(10,2),
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  const existing = await queryDb("SELECT COUNT(*) AS cnt FROM products");
  if (parseInt(existing[0].cnt) === 0) {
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

  // Health check — used by the OpenShift readiness/liveness probes
  if (url.pathname === "/health") {
    try {
      await queryDb("SELECT 1");
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok", db: "connected", type: "postgresql" }));
    } catch (err) {
      res.writeHead(503, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "error", message: err.message }));
    }
    return;
  }

  // Demo endpoint — returns products from the PostgreSQL database
  if (url.pathname === "/demo") {
    try {
      const products = await queryDb(
        "SELECT id, name, price::text, created_at FROM products ORDER BY id"
      );
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          message: "Live data from DBaaS-provisioned PostgreSQL on OpenShift",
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

  // Default — short info page
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end(
    [
      "OpenShift DBaaS Demo — PostgreSQL",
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
  console.log("Starting DBaaS demo app (PostgreSQL)...");
  console.log(`DB host : ${DB_CONFIG.host}`);
  console.log(`DB name : ${DB_CONFIG.database}`);

  try {
    await seedDemoTable();
    console.log("Database ready.");
  } catch (err) {
    // Non-fatal — the app will still start; health endpoint will report error
    console.error("Database seed failed:", err.message);
  }

  server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
})();
