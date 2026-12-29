import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';
import { config } from '../config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

let SQLPromise = null;

function getSqlJs() {
  if (!SQLPromise) {
    SQLPromise = initSqlJs();
  }
  return SQLPromise;
}

export class Database {
  constructor(sqlDb, filePath) {
    this._db = sqlDb;
    this.filePath = filePath;
    this._inTx = false;
  }

  static async open(filePath = config.dbPath) {
    const SQL = await getSqlJs();
    const isMemory = filePath === ':memory:';
    let sqlDb;
    if (!isMemory && fs.existsSync(filePath)) {
      const buf = fs.readFileSync(filePath);
      sqlDb = new SQL.Database(buf);
    } else {
      sqlDb = new SQL.Database();
    }
    const db = new Database(sqlDb, filePath);
    const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
    db._db.exec(schema);
    if (!isMemory) {
      db.save();
    }
    return db;
  }

  save() {
    if (this.filePath === ':memory:' || this._inTx) return;
    const dir = path.dirname(this.filePath);
    fs.mkdirSync(dir, { recursive: true });
    const data = this._db.export();
    const tmpPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tmpPath, Buffer.from(data));
    fs.renameSync(tmpPath, this.filePath);
  }

  all(sql, params = []) {
    const stmt = this._db.prepare(sql);
    try {
      stmt.bind(params);
      const rows = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject());
      }
      return rows;
    } finally {
      stmt.free();
    }
  }

  get(sql, params = []) {
    const stmt = this._db.prepare(sql);
    try {
      stmt.bind(params);
      if (stmt.step()) {
        return stmt.getAsObject();
      }
      return undefined;
    } finally {
      stmt.free();
    }
  }

  run(sql, params = []) {
    const stmt = this._db.prepare(sql);
    try {
      stmt.run(params);
    } finally {
      stmt.free();
    }
    const row = this.get('SELECT last_insert_rowid() AS lastInsertRowid, changes() AS changes');
    this.save();
    return {
      lastInsertRowid: row ? Number(row.lastInsertRowid) : 0,
      changes: row ? Number(row.changes) : 0,
    };
  }

  exec(sql) {
    this._db.exec(sql);
    this.save();
  }

  transaction(fn) {
    this._inTx = true;
    this._db.exec('BEGIN TRANSACTION');
    try {
      const result = fn();
      this._db.exec('COMMIT');
      this._inTx = false;
      this.save();
      return result;
    } catch (err) {
      try {
        this._db.exec('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      this._inTx = false;
      throw err;
    }
  }

  close() {
    this.save();
    this._db.close();
  }
}

let singletonDb = null;

export async function getDb(customPath) {
  if (customPath) {
    return Database.open(customPath);
  }
  if (!singletonDb) {
    singletonDb = await Database.open(config.dbPath);
  }
  return singletonDb;
}
