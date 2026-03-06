const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const DB_PATH = path.join(dataDir, 'finance.db');

let db = null;

/**
 * Inicializa o banco de dados SQLite via sql.js (WebAssembly)
 * Carrega do arquivo existente ou cria novo
 */
async function initDatabase() {
  if (db) return db;

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  // Cria as tabelas se não existirem
  db.run(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount REAL NOT NULL,
      category TEXT NOT NULL DEFAULT 'Geral',
      description TEXT,
      date TEXT NOT NULL DEFAULT (date('now', 'localtime')),
      created_at DATETIME DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      message TEXT NOT NULL,
      remind_at DATETIME NOT NULL,
      sent INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT (datetime('now', 'localtime'))
    );
  `);

  // Salva em arquivo a cada mudança
  saveToFile();

  console.log('✅ Banco de dados inicializado');
  return db;
}

/**
 * Persiste o banco de dados no arquivo
 */
function saveToFile() {
  if (!db) return;
  try {
    const data = db.export();
    fs.writeFileSync(DB_PATH, Buffer.from(data));
  } catch (err) {
    console.error('❌ Erro ao salvar banco:', err.message);
  }
}

/**
 * Executa um comando SQL (INSERT, UPDATE, DELETE)
 * @param {string} sql - SQL query
 * @param {Array} params - Parâmetros
 */
function run(sql, params = []) {
  if (!db) throw new Error('DB não inicializado. Aguarde initDatabase()');
  db.run(sql, params);
  saveToFile();
  // Retorna o último ID inserido
  const result = db.exec('SELECT last_insert_rowid() as id');
  return result[0]?.values[0]?.[0];
}

/**
 * Executa uma query SELECT e retorna todos os resultados como objetos
 * @param {string} sql - SQL query
 * @param {Array} params - Parâmetros
 * @returns {Array<Object>}
 */
function all(sql, params = []) {
  if (!db) throw new Error('DB não inicializado. Aguarde initDatabase()');
  const result = db.exec(sql, params);
  if (!result.length) return [];
  const { columns, values } = result[0];
  return values.map(row =>
    Object.fromEntries(columns.map((col, i) => [col, row[i]]))
  );
}

/**
 * Executa uma query SELECT e retorna o primeiro resultado
 * @param {string} sql - SQL query
 * @param {Array} params - Parâmetros
 * @returns {Object|null}
 */
function get(sql, params = []) {
  const rows = all(sql, params);
  return rows[0] || null;
}

module.exports = { initDatabase, run, all, get, saveToFile };
