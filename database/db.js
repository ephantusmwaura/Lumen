"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.appendLog = appendLog;
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const electron_1 = require("electron");
const crypto_1 = __importDefault(require("crypto"));
// Get app user data path for persistent storage
const dbPath = electron_1.app.isPackaged
    ? path_1.default.join(electron_1.app.getPath('userData'), 'lumen.db')
    : path_1.default.join(__dirname, '../lumen.db');
const db = new better_sqlite3_1.default(dbPath);
db.pragma('journal_mode = WAL');
// Initialize schema
const schemaPath = electron_1.app.isPackaged
    ? path_1.default.join(process.resourcesPath, 'database/schema.sql')
    : path_1.default.join(__dirname, 'schema.sql');
try {
    const schema = fs_1.default.readFileSync(schemaPath, 'utf8');
    db.exec(schema);
}
catch (error) {
    console.error("Failed to load schema.sql", error);
}
// Log function with hash chaining
function appendLog(eventType, details) {
    const lastLog = db.prepare('SELECT current_hash FROM logs ORDER BY timestamp DESC LIMIT 1').get();
    const previousHash = lastLog ? lastLog.current_hash : 'GENESIS';
    const id = crypto_1.default.randomUUID();
    const timestamp = new Date().toISOString();
    const dataString = `${id}${timestamp}${eventType}${details}${previousHash}`;
    const currentHash = crypto_1.default.createHash('sha256').update(dataString).digest('hex');
    const insert = db.prepare('INSERT INTO logs (id, timestamp, event_type, details, previous_hash, current_hash) VALUES (?, ?, ?, ?, ?, ?)');
    insert.run(id, timestamp, eventType, details, previousHash, currentHash);
}
exports.default = db;
