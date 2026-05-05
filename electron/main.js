"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ─── DOTENV MUST BE FIRST — before ANY other import ──────────────────────────
const dotenv_1 = __importDefault(require("dotenv"));
const path = __importStar(require("path"));
const electron_1 = require("electron");
dotenv_1.default.config({
    path: electron_1.app.isPackaged
        ? path.join(process.resourcesPath, '.env')
        : path.join(__dirname, '../.env')
});
// ─────────────────────────────────────────────────────────────────────────────
const electron_2 = require("electron");
const supabase_js_1 = require("@supabase/supabase-js");
const crypto = __importStar(require("crypto"));
const XLSX = __importStar(require("xlsx"));
const fs = __importStar(require("fs"));
const db_1 = __importDefault(require("../database/db"));
const mailer_1 = require("./mailer");
const createWindow = () => {
    const mainWindow = new electron_2.BrowserWindow({
        width: 1024,
        height: 768,
        fullscreen: true,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
        },
    });
    if (electron_2.app.isPackaged) {
        mainWindow.loadFile(path.join(__dirname, '../out/index.html'));
    }
    else {
        mainWindow.loadURL('http://localhost:3000');
    }
    if (!electron_2.app.isPackaged) {
        mainWindow.webContents.openDevTools();
    }
};
electron_2.app.on('ready', createWindow);
electron_2.app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        electron_2.app.quit();
    }
});
electron_2.app.on('activate', () => {
    if (electron_2.BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});
// ─── Initialize Database Schema ───────────────────────────────────────────────
db_1.default.exec(`
  CREATE TABLE IF NOT EXISTS interns (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    pin_hash TEXT NOT NULL,
    department TEXT DEFAULT 'Unassigned',
    status TEXT DEFAULT 'ACTIVE',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS attendance (
    id TEXT PRIMARY KEY,
    intern_id TEXT NOT NULL,
    type TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT,
    manual INTEGER DEFAULT 0,
    synced INTEGER DEFAULT 0,
    FOREIGN KEY (intern_id) REFERENCES interns(id)
  );

  CREATE TABLE IF NOT EXISTS email_queue (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    to_email TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    sent INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);
// ─── Safe Migrations (for existing databases missing columns) ─────────────────
try {
    db_1.default.exec("ALTER TABLE attendance ADD COLUMN synced INTEGER DEFAULT 0");
}
catch { }
try {
    db_1.default.exec("ALTER TABLE attendance ADD COLUMN manual INTEGER DEFAULT 0");
}
catch { }
try {
    db_1.default.exec("ALTER TABLE interns ADD COLUMN synced INTEGER DEFAULT 0");
}
catch { }
try {
    db_1.default.exec("ALTER TABLE email_queue ADD COLUMN sent INTEGER DEFAULT 0");
}
catch { }
// ──────────────────────────────────────────────────────────────────────────────
// Seed default config values if they don't exist yet
const seedConfig = db_1.default.prepare("INSERT OR IGNORE INTO config (key, value) VALUES (?, ?)");
seedConfig.run('admin_password', '1234');
seedConfig.run('maintenance_mode', 'false');
// ─── IPC Handlers ─────────────────────────────────────────────────────────────
electron_2.ipcMain.handle('ping', () => 'pong');
electron_2.ipcMain.handle('getAdminPassword', () => {
    const row = db_1.default.prepare("SELECT value FROM config WHERE key = 'admin_password'").get();
    return row ? row.value : '1234';
});
electron_2.ipcMain.handle('updateAdminPassword', (_, newPassword) => {
    db_1.default.prepare("INSERT INTO config (key, value) VALUES ('admin_password', ?) ON CONFLICT(key) DO UPDATE SET value = ?").run(newPassword, newPassword);
    return true;
});
electron_2.ipcMain.handle('getInterns', () => {
    return db_1.default.prepare("SELECT * FROM interns").all();
});
electron_2.ipcMain.handle('deleteIntern', (_, internId) => {
    try {
        db_1.default.prepare("DELETE FROM attendance WHERE intern_id = ?").run(internId);
        db_1.default.prepare("DELETE FROM interns WHERE id = ?").run(internId);
        return true;
    }
    catch (error) {
        console.error('Error deleting intern:', error);
        return false;
    }
});
const addInternHandler = async (_, name, email) => {
    try {
        console.log(`[ipc] addIntern handler called for: ${name} <${email}>`);
        const id = crypto.randomUUID();
        const pin = Math.floor(1000 + Math.random() * 9000).toString();
        const pin_hash = crypto.createHash('sha256').update(pin).digest('hex');
        db_1.default.prepare("INSERT INTO interns (id, name, email, pin_hash, department) VALUES (?, ?, ?, ?, 'Unassigned')").run(id, name, email, pin_hash);
        const emailBody = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 12px;">
        <h2 style="color: #000; margin-bottom: 24px;">Welcome to Lumen</h2>
        <p>Hello ${name},</p>
        <p>Your account has been created. Use the following 4-digit PIN to access the terminal:</p>
        <div style="background: #f4f4f4; padding: 20px; border-radius: 8px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; margin: 24px 0;">
          ${pin}
        </div>
        <p style="color: #666; font-size: 14px;">Please keep this PIN confidential. Do not share it with anyone.</p>
        <hr style="border: 0; border-top: 1px solid #eee; margin: 32px 0;" />
        <p style="color: #999; font-size: 12px;">This is an automated message from the Lumen OS Admin Suite.</p>
      </div>
    `;
        await (0, mailer_1.queueEmail)(email, 'Welcome to Lumen - Your Access PIN', emailBody);
        console.log(`[Student Created] Name: ${name}, Email: ${email}, PIN: ${pin}`);
        return true;
    }
    catch (error) {
        console.error('Error adding intern:', error);
        return false;
    }
};
console.log("[ipc] registering handlers: addIntern + addintern");
electron_2.ipcMain.handle('addIntern', addInternHandler);
electron_2.ipcMain.handle('addintern', addInternHandler);
electron_2.ipcMain.handle('verifyPin', (_, internId, pin) => {
    try {
        const pin_hash = crypto.createHash('sha256').update(pin).digest('hex');
        const row = db_1.default.prepare("SELECT * FROM interns WHERE id = ? AND pin_hash = ?").get(internId, pin_hash);
        return !!row;
    }
    catch (error) {
        console.error('Error verifying pin:', error);
        return false;
    }
});
electron_2.ipcMain.handle('logAttendance', (_, internId, type) => {
    try {
        const now = new Date();
        const pad = (n) => n.toString().padStart(2, '0');
        const localTimestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
        const localDate = localTimestamp.split(' ')[0];
        if (type === 'CLOCK_OUT') {
            const hasClockedIn = db_1.default.prepare("SELECT 1 FROM attendance WHERE intern_id = ? AND type = 'CLOCK_IN' AND DATE(timestamp) = ?").get(internId, localDate);
            if (!hasClockedIn) {
                return { success: false, error: 'You must clock in first before you can clock out today.' };
            }
        }
        let status = 'ON_TIME';
        if (type === 'CLOCK_IN') {
            if (now.getHours() > 9 || (now.getHours() === 9 && now.getMinutes() > 0)) {
                status = 'LATE';
            }
        }
        const id = crypto.randomUUID();
        db_1.default.prepare("INSERT INTO attendance (id, intern_id, type, timestamp, status) VALUES (?, ?, ?, ?, ?)").run(id, internId, type, localTimestamp, status);
        return { success: true };
    }
    catch (error) {
        console.error('Error logging attendance:', error);
        return { success: false, error: 'Database error occurred' };
    }
});
electron_2.ipcMain.handle('importDatabase', async (_, url, key) => {
    try {
        const supabase = (0, supabase_js_1.createClient)(url, key);
        const { error: testError } = await supabase.from('interns').select('id').limit(1);
        if (testError) {
            console.error('Supabase connection error:', testError);
            return { success: false, error: 'Failed to connect. Please check credentials and ensure tables exist.' };
        }
        const { data: interns, error: internsError } = await supabase.from('interns').select('*');
        if (!internsError && interns) {
            const insertIntern = db_1.default.prepare("INSERT OR REPLACE INTO interns (id, name, email, pin_hash, department, status, created_at, synced) VALUES (?, ?, ?, ?, ?, ?, ?, 1)");
            db_1.default.transaction(() => {
                for (const intern of interns) {
                    insertIntern.run(intern.id, intern.name, intern.email, intern.pin_hash, intern.department, intern.status, intern.created_at);
                }
            })();
        }
        const { data: attendance, error: attendanceError } = await supabase.from('attendance').select('*');
        if (!attendanceError && attendance) {
            const insertAttendance = db_1.default.prepare("INSERT OR REPLACE INTO attendance (id, intern_id, type, timestamp, status, manual, synced) VALUES (?, ?, ?, ?, ?, ?, 1)");
            db_1.default.transaction(() => {
                for (const att of attendance) {
                    insertAttendance.run(att.id, att.intern_id, att.type, att.timestamp, att.status, att.manual || 0);
                }
            })();
        }
        db_1.default.prepare("INSERT OR REPLACE INTO config (key, value) VALUES ('supabase_url', ?)").run(url);
        db_1.default.prepare("INSERT OR REPLACE INTO config (key, value) VALUES ('supabase_key', ?)").run(key);
        return { success: true };
    }
    catch (err) {
        console.error('Import Error:', err);
        return { success: false, error: err.message };
    }
});
electron_2.ipcMain.handle('syncNow', async () => {
    try {
        const urlRow = db_1.default.prepare("SELECT value FROM config WHERE key = 'supabase_url'").get();
        const keyRow = db_1.default.prepare("SELECT value FROM config WHERE key = 'supabase_key'").get();
        const supabaseUrl = urlRow?.value || process.env.NEXT_PUBLIC_SUPABASE_URL;
        const supabaseKey = keyRow?.value || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
        if (!supabaseUrl || !supabaseKey) {
            return { success: false, error: 'Supabase credentials not configured. Please import database first or check your .env file.' };
        }
        const supabase = (0, supabase_js_1.createClient)(supabaseUrl, supabaseKey);
        const unsyncedInterns = db_1.default.prepare("SELECT * FROM interns WHERE synced = 0").all();
        if (unsyncedInterns.length > 0) {
            const payload = unsyncedInterns.map(i => { const { synced, ...rest } = i; return rest; });
            const { error } = await supabase.from('interns').upsert(payload);
            if (!error) {
                const markSynced = db_1.default.prepare("UPDATE interns SET synced = 1 WHERE id = ?");
                db_1.default.transaction(() => { for (const intern of unsyncedInterns)
                    markSynced.run(intern.id); })();
            }
        }
        const unsyncedAttendance = db_1.default.prepare("SELECT * FROM attendance WHERE synced = 0").all();
        if (unsyncedAttendance.length > 0) {
            const payload = unsyncedAttendance.map(a => { const { synced, ...rest } = a; return rest; });
            const { error } = await supabase.from('attendance').upsert(payload);
            if (!error) {
                const markSynced = db_1.default.prepare("UPDATE attendance SET synced = 1 WHERE id = ?");
                db_1.default.transaction(() => { for (const att of unsyncedAttendance)
                    markSynced.run(att.id); })();
            }
        }
        return { success: true };
    }
    catch (err) {
        console.error('Sync Error:', err);
        return { success: false, error: err.message };
    }
});
electron_2.ipcMain.handle('getPulseData', () => {
    return db_1.default.prepare("SELECT a.*, i.name FROM attendance a JOIN interns i ON a.intern_id = i.id ORDER BY a.timestamp DESC LIMIT 50").all();
});
electron_2.ipcMain.handle('getAnalytics', () => {
    try {
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const now = new Date();
        const result = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(now.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];
            const dayName = days[d.getDay()];
            const stats = db_1.default.prepare(`
        SELECT 
          COUNT(*) as present,
          SUM(CASE WHEN status = 'LATE' THEN 1 ELSE 0 END) as late,
          SUM(CASE WHEN status = 'ON_TIME' THEN 1 ELSE 0 END) as onTime
        FROM attendance 
        WHERE DATE(timestamp) = ? AND type = 'CLOCK_IN'
      `).get(dateStr);
            result.push({
                name: dayName,
                present: stats.present || 0,
                late: stats.late || 0,
                onTime: stats.onTime || 0
            });
        }
        return result;
    }
    catch (error) {
        console.error('Error in getAnalytics:', error);
        return [];
    }
});
electron_2.ipcMain.handle('getQuickStats', () => {
    const totalPresent = db_1.default.prepare("SELECT COUNT(DISTINCT intern_id) as count FROM attendance WHERE DATE(timestamp) = DATE('now') AND type = 'CLOCK_IN'").get();
    const lateToday = db_1.default.prepare("SELECT COUNT(*) as count FROM attendance WHERE DATE(timestamp) = DATE('now') AND type = 'CLOCK_IN' AND status = 'LATE'").get();
    const totalClockIns = db_1.default.prepare("SELECT COUNT(*) as count FROM attendance WHERE DATE(timestamp) = DATE('now') AND type = 'CLOCK_IN'").get();
    const onTimeToday = db_1.default.prepare("SELECT COUNT(*) as count FROM attendance WHERE DATE(timestamp) = DATE('now') AND type = 'CLOCK_IN' AND status = 'ON_TIME'").get();
    const onTimeRate = totalClockIns.count > 0 ? Math.round((onTimeToday.count / totalClockIns.count) * 100) : 100;
    return {
        totalPresent: totalPresent.count,
        onTimeRate: onTimeRate,
        lateToday: lateToday.count
    };
});
electron_2.ipcMain.handle('getDetailedAttendance', () => {
    return db_1.default.prepare(`
    SELECT a.*, i.name, i.email, i.department 
    FROM attendance a 
    JOIN interns i ON a.intern_id = i.id 
    ORDER BY a.timestamp DESC
  `).all();
});
electron_2.ipcMain.handle('addManualLog', (_, internId, type, timestamp, status) => {
    const id = crypto.randomUUID();
    db_1.default.prepare("INSERT INTO attendance (id, intern_id, type, timestamp, status, manual) VALUES (?, ?, ?, ?, ?, 1)").run(id, internId, type, timestamp, status);
    return true;
});
electron_2.ipcMain.handle('setStudentStatus', (_, internId, status) => {
    db_1.default.prepare("UPDATE interns SET status = ? WHERE id = ?").run(status, internId);
    return true;
});
electron_2.ipcMain.handle('toggleMaintenanceMode', (_, enabled) => {
    const value = enabled ? 'true' : 'false';
    db_1.default.prepare("INSERT INTO config (key, value) VALUES ('maintenance_mode', ?) ON CONFLICT(key) DO UPDATE SET value = ?").run(value, value);
    return true;
});
electron_2.ipcMain.handle('getMaintenanceMode', () => {
    const row = db_1.default.prepare("SELECT value FROM config WHERE key = 'maintenance_mode'").get();
    return row ? row.value === 'true' : false;
});
electron_2.ipcMain.handle('exportToExcel', async () => {
    const attendance = db_1.default.prepare(`
    SELECT i.name as Student, i.email as Email, a.type as Type, a.timestamp as Time, a.status as Status, a.manual as Manual
    FROM attendance a 
    JOIN interns i ON a.intern_id = i.id
  `).all();
    const worksheet = XLSX.utils.json_to_sheet(attendance);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Attendance");
    const result = await electron_2.dialog.showSaveDialog({
        title: 'Export Attendance Data',
        defaultPath: path.join(electron_2.app.getPath('documents'), 'Lumen_Attendance_Export.xlsx'),
        filters: [{ name: 'Excel Files', extensions: ['xlsx'] }]
    });
    if (!result.canceled && result.filePath) {
        const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
        fs.writeFileSync(result.filePath, buffer);
        return true;
    }
    return false;
});
electron_2.ipcMain.handle('resetStorage', () => {
    try {
        db_1.default.prepare("DELETE FROM attendance").run();
        console.log("Local attendance storage reset.");
        return { success: true };
    }
    catch (err) {
        console.error("Error resetting storage:", err);
        return { success: false, error: err };
    }
});
