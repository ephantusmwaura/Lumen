import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { app } from 'electron';
import crypto from 'crypto';

// Get app user data path for persistent storage
const dbPath = app.isPackaged 
  ? path.join(app.getPath('userData'), 'lumen.db')
  : path.join(__dirname, '../lumen.db');

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

// Initialize schema
const schemaPath = app.isPackaged
  ? path.join(process.resourcesPath, 'database/schema.sql')
  : path.join(__dirname, 'schema.sql');

try {
    const schema = fs.readFileSync(schemaPath, 'utf8');
    db.exec(schema);
} catch (error) {
    console.error("Failed to load schema.sql", error);
}

// Log function with hash chaining
export function appendLog(eventType: string, details: string) {
    const lastLog = db.prepare('SELECT current_hash FROM logs ORDER BY timestamp DESC LIMIT 1').get() as { current_hash: string } | undefined;
    const previousHash = lastLog ? lastLog.current_hash : 'GENESIS';
    
    const id = crypto.randomUUID();
    const timestamp = new Date().toISOString();
    const dataString = `${id}${timestamp}${eventType}${details}${previousHash}`;
    const currentHash = crypto.createHash('sha256').update(dataString).digest('hex');
    
    const insert = db.prepare('INSERT INTO logs (id, timestamp, event_type, details, previous_hash, current_hash) VALUES (?, ?, ?, ?, ?, ?)');
    insert.run(id, timestamp, eventType, details, previousHash, currentHash);
}

export default db;
