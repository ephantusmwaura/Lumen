const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(__dirname, 'lumen.db');
const db = new Database(dbPath);

try {
    db.prepare("ALTER TABLE interns ADD COLUMN status TEXT DEFAULT 'ACTIVE'").run();
    console.log("Added status column to interns table.");
} catch (e) {
    console.log("Status column already exists or error:", e.message);
}

try {
    db.prepare("ALTER TABLE attendance ADD COLUMN manual INTEGER DEFAULT 0").run();
    console.log("Added manual column to attendance table.");
} catch (e) {
    console.log("Manual column already exists or error:", e.message);
}

db.close();
