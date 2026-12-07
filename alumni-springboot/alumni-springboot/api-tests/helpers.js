'use strict';
/**
 * Black-box API tests for the Spring Boot backend.
 *
 * They talk to a RUNNING backend over HTTP and rebuild the database before the run from the real
 * create / alter / insert scripts (using the psql command-line client).
 *
 *   1. Create an empty test database once:      createdb -U postgres academic_erp_test
 *   2. Start the backend against it with mock sign-in (test only):
 *        DB_NAME=academic_erp_test AUTH_MODE=mock JWT_SECRET=<32+ chars> DB_PASSWORD=... mvn spring-boot:run
 *   3. Run:   cd api-tests && PGPASSWORD=... npm test        (Node 18+, no npm packages needed)
 *
 * Environment: API_BASE (default http://127.0.0.1:4000/api), PGHOST, PGPORT, PGUSER, PGPASSWORD, TEST_DB_NAME
 */
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const BASE = process.env.API_BASE || 'http://127.0.0.1:4000/api';
const DB = process.env.TEST_DB_NAME || 'academic_erp_test';
const SQL_DIR = path.join(__dirname, '..', 'database');
const psqlEnv = {
  ...process.env,
  PGHOST: process.env.PGHOST || '127.0.0.1',
  PGPORT: process.env.PGPORT || '5432',
  PGUSER: process.env.PGUSER || 'postgres',
};

const psql = (args) => execFileSync('psql', ['-v', 'ON_ERROR_STOP=1', '-q', '-d', DB, ...args], { env: psqlEnv, stdio: ['ignore', 'pipe', 'pipe'] }).toString();

/** Rebuilds the test database from the real scripts (so the scripts are tested too). */
const resetDatabase = async () => {
  for (const f of ['create_academic_erp.sql', 'alter_academic_erp.sql', 'insert_academic_erp.sql']) {
    psql(['-f', path.join(SQL_DIR, f)]);
  }
};

/** Runs one SQL statement against the test database (used to simulate a deleted alumnus). */
const runSql = (sql) => psql(['-c', sql]);

const startServer = async () => {
  const res = await fetch(`${BASE}/health`).catch(() => null);
  if (!res || !res.ok) throw new Error(`Backend is not reachable at ${BASE}. Start it first (see api-tests/helpers.js).`);
  return { base: BASE, close: async () => {} };
};

const makeClient = (base) => {
  const call = async (method, url, { token, body, raw } = {}) => {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined || raw !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(base + url, {
      method, headers, body: raw !== undefined ? raw : body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { /* non-JSON */ }
    return { status: res.status, body: json, text };
  };
  const login = (email) => call('POST', '/auth/google', { body: { credential: `mock:${email}` } });
  return { call, login };
};

module.exports = { resetDatabase, startServer, makeClient, runSql };
