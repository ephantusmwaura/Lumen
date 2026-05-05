// ─── DOTENV MUST BE FIRST — before ANY other import ──────────────────────────
import dotenv from 'dotenv';
import * as path from 'path';
import { app as electronApp } from 'electron';

dotenv.config({
  path: electronApp.isPackaged
    ? path.join(process.resourcesPath, '.env')
    : path.join(__dirname, '../.env')
});
// ─────────────────────────────────────────────────────────────────────────────

import { app, BrowserWindow, ipcMain, IpcMainInvokeEvent, dialog } from 'electron';
import { createClient } from '@supabase/supabase-js';
import * as crypto from 'crypto';
import * as XLSX from 'xlsx';
import * as fs from 'fs';
import db from '../database/db';
import { queueEmail } from './mailer';

const createWindow = () => {
  const mainWindow = new BrowserWindow({
    width: 1024,
    height: 768,
    fullscreen: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  if (app.isPackaged) {
    mainWindow.loadFile(path.join(__dirname, '../out/index.html'));
  } else {
    mainWindow.loadURL('http://localhost:3000');
  }

  if (!app.isPackaged) {
    mainWindow.webContents.openDevTools();
  }
};

app.on('ready', createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// ─── Initialize Database Schema ───────────────────────────────────────────────
db.exec(`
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
try { db.exec("ALTER TABLE attendance ADD COLUMN synced INTEGER DEFAULT 0"); } catch { }
try { db.exec("ALTER TABLE attendance ADD COLUMN manual INTEGER DEFAULT 0"); } catch { }
try { db.exec("ALTER TABLE interns ADD COLUMN synced INTEGER DEFAULT 0"); } catch { }
try { db.exec("ALTER TABLE email_queue ADD COLUMN sent INTEGER DEFAULT 0"); } catch { }
// ──────────────────────────────────────────────────────────────────────────────

// Seed default config values if they don't exist yet
const seedConfig = db.prepare("INSERT OR IGNORE INTO config (key, value) VALUES (?, ?)");
seedConfig.run('admin_password', '1234');
seedConfig.run('maintenance_mode', 'false');

// ─── IPC Handlers ─────────────────────────────────────────────────────────────
ipcMain.handle('ping', () => 'pong');

ipcMain.handle('getAdminPassword', () => {
  const row = db.prepare("SELECT value FROM config WHERE key = 'admin_password'").get() as { value: string } | undefined;
  return row ? row.value : '1234';
});

ipcMain.handle('updateAdminPassword', (_: IpcMainInvokeEvent, newPassword: string) => {
  db.prepare("INSERT INTO config (key, value) VALUES ('admin_password', ?) ON CONFLICT(key) DO UPDATE SET value = ?").run(newPassword, newPassword);
  return true;
});

ipcMain.handle('getInterns', () => {
  return db.prepare("SELECT * FROM interns").all();
});

ipcMain.handle('deleteIntern', (_: IpcMainInvokeEvent, internId: string) => {
  try {
    db.prepare("DELETE FROM attendance WHERE intern_id = ?").run(internId);
    db.prepare("DELETE FROM interns WHERE id = ?").run(internId);
    return true;
  } catch (error) {
    console.error('Error deleting intern:', error);
    return false;
  }
});

const addInternHandler = async (_: IpcMainInvokeEvent, name: string, email: string) => {
  try {
    console.log(`[ipc] addIntern handler called for: ${name} <${email}>`);
    const id = crypto.randomUUID();
    const pin = Math.floor(1000 + Math.random() * 9000).toString();
    const pin_hash = crypto.createHash('sha256').update(pin).digest('hex');

    db.prepare("INSERT INTO interns (id, name, email, pin_hash, department) VALUES (?, ?, ?, ?, 'Unassigned')").run(id, name, email, pin_hash);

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

    await queueEmail(email, 'Welcome to Lumen - Your Access PIN', emailBody);
    console.log(`[Student Created] Name: ${name}, Email: ${email}, PIN: ${pin}`);
    return true;
  } catch (error) {
    console.error('Error adding intern:', error);
    return false;
  }
};

console.log("[ipc] registering handlers: addIntern + addintern");
ipcMain.handle('addIntern', addInternHandler);
ipcMain.handle('addintern', addInternHandler);

ipcMain.handle('verifyPin', (_: IpcMainInvokeEvent, internId: string, pin: string) => {
  try {
    const pin_hash = crypto.createHash('sha256').update(pin).digest('hex');
    const row = db.prepare("SELECT * FROM interns WHERE id = ? AND pin_hash = ?").get(internId, pin_hash);
    return !!row;
  } catch (error) {
    console.error('Error verifying pin:', error);
    return false;
  }
});

ipcMain.handle('logAttendance', (_: IpcMainInvokeEvent, internId: string, type: 'CLOCK_IN' | 'CLOCK_OUT') => {
  try {
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    const localTimestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const localDate = localTimestamp.split(' ')[0];

    if (type === 'CLOCK_OUT') {
      const hasClockedIn = db.prepare("SELECT 1 FROM attendance WHERE intern_id = ? AND type = 'CLOCK_IN' AND DATE(timestamp) = ?").get(internId, localDate);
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
    db.prepare("INSERT INTO attendance (id, intern_id, type, timestamp, status) VALUES (?, ?, ?, ?, ?)").run(id, internId, type, localTimestamp, status);
    return { success: true };
  } catch (error) {
    console.error('Error logging attendance:', error);
    return { success: false, error: 'Database error occurred' };
  }
});

ipcMain.handle('importDatabase', async (_: IpcMainInvokeEvent, url: string, key: string) => {
  try {
    const supabase = createClient(url, key);

    const { error: testError } = await supabase.from('interns').select('id').limit(1);
    if (testError) {
      console.error('Supabase connection error:', testError);
      return { success: false, error: 'Failed to connect. Please check credentials and ensure tables exist.' };
    }

    const { data: interns, error: internsError } = await supabase.from('interns').select('*');
    if (!internsError && interns) {
      const insertIntern = db.prepare("INSERT OR REPLACE INTO interns (id, name, email, pin_hash, department, status, created_at, synced) VALUES (?, ?, ?, ?, ?, ?, ?, 1)");
      db.transaction(() => {
        for (const intern of interns) {
          insertIntern.run(intern.id, intern.name, intern.email, intern.pin_hash, intern.department, intern.status, intern.created_at);
        }
      })();
    }

    const { data: attendance, error: attendanceError } = await supabase.from('attendance').select('*');
    if (!attendanceError && attendance) {
      const insertAttendance = db.prepare("INSERT OR REPLACE INTO attendance (id, intern_id, type, timestamp, status, manual, synced) VALUES (?, ?, ?, ?, ?, ?, 1)");
      db.transaction(() => {
        for (const att of attendance) {
          insertAttendance.run(att.id, att.intern_id, att.type, att.timestamp, att.status, att.manual || 0);
        }
      })();
    }

    db.prepare("INSERT OR REPLACE INTO config (key, value) VALUES ('supabase_url', ?)").run(url);
    db.prepare("INSERT OR REPLACE INTO config (key, value) VALUES ('supabase_key', ?)").run(key);

    return { success: true };
  } catch (err: any) {
    console.error('Import Error:', err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('syncNow', async () => {
  try {
    const urlRow = db.prepare("SELECT value FROM config WHERE key = 'supabase_url'").get() as { value: string } | undefined;
    const keyRow = db.prepare("SELECT value FROM config WHERE key = 'supabase_key'").get() as { value: string } | undefined;

    const supabaseUrl = urlRow?.value || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = keyRow?.value || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return { success: false, error: 'Supabase credentials not configured. Please import database first or check your .env file.' };
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const unsyncedInterns = db.prepare("SELECT * FROM interns WHERE synced = 0").all() as any[];
    if (unsyncedInterns.length > 0) {
      const payload = unsyncedInterns.map(i => { const { synced, ...rest } = i; return rest; });
      const { error } = await supabase.from('interns').upsert(payload);
      if (!error) {
        const markSynced = db.prepare("UPDATE interns SET synced = 1 WHERE id = ?");
        db.transaction(() => { for (const intern of unsyncedInterns) markSynced.run(intern.id); })();
      }
    }

    const unsyncedAttendance = db.prepare("SELECT * FROM attendance WHERE synced = 0").all() as any[];
    if (unsyncedAttendance.length > 0) {
      const payload = unsyncedAttendance.map(a => { const { synced, ...rest } = a; return rest; });
      const { error } = await supabase.from('attendance').upsert(payload);
      if (!error) {
        const markSynced = db.prepare("UPDATE attendance SET synced = 1 WHERE id = ?");
        db.transaction(() => { for (const att of unsyncedAttendance) markSynced.run(att.id); })();
      }
    }

    return { success: true };
  } catch (err: any) {
    console.error('Sync Error:', err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('getPulseData', () => {
  return db.prepare("SELECT a.*, i.name FROM attendance a JOIN interns i ON a.intern_id = i.id ORDER BY a.timestamp DESC LIMIT 50").all();
});

ipcMain.handle('getAnalytics', () => {
  try {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const now = new Date();
    const result = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = days[d.getDay()];

      const stats = db.prepare(`
        SELECT 
          COUNT(*) as present,
          SUM(CASE WHEN status = 'LATE' THEN 1 ELSE 0 END) as late,
          SUM(CASE WHEN status = 'ON_TIME' THEN 1 ELSE 0 END) as onTime
        FROM attendance 
        WHERE DATE(timestamp) = ? AND type = 'CLOCK_IN'
      `).get(dateStr) as { present: number, late: number, onTime: number };

      result.push({
        name: dayName,
        present: stats.present || 0,
        late: stats.late || 0,
        onTime: stats.onTime || 0
      });
    }

    return result;
  } catch (error) {
    console.error('Error in getAnalytics:', error);
    return [];
  }
});

ipcMain.handle('getQuickStats', () => {
  const totalPresent = db.prepare("SELECT COUNT(DISTINCT intern_id) as count FROM attendance WHERE DATE(timestamp) = DATE('now') AND type = 'CLOCK_IN'").get() as { count: number };
  const lateToday = db.prepare("SELECT COUNT(*) as count FROM attendance WHERE DATE(timestamp) = DATE('now') AND type = 'CLOCK_IN' AND status = 'LATE'").get() as { count: number };
  const totalClockIns = db.prepare("SELECT COUNT(*) as count FROM attendance WHERE DATE(timestamp) = DATE('now') AND type = 'CLOCK_IN'").get() as { count: number };
  const onTimeToday = db.prepare("SELECT COUNT(*) as count FROM attendance WHERE DATE(timestamp) = DATE('now') AND type = 'CLOCK_IN' AND status = 'ON_TIME'").get() as { count: number };
  const onTimeRate = totalClockIns.count > 0 ? Math.round((onTimeToday.count / totalClockIns.count) * 100) : 100;

  return {
    totalPresent: totalPresent.count,
    onTimeRate: onTimeRate,
    lateToday: lateToday.count
  };
});

ipcMain.handle('getDetailedAttendance', () => {
  return db.prepare(`
    SELECT a.*, i.name, i.email, i.department 
    FROM attendance a 
    JOIN interns i ON a.intern_id = i.id 
    ORDER BY a.timestamp DESC
  `).all();
});

ipcMain.handle('addManualLog', (_: IpcMainInvokeEvent, internId: string, type: string, timestamp: string, status: string) => {
  const id = crypto.randomUUID();
  db.prepare("INSERT INTO attendance (id, intern_id, type, timestamp, status, manual) VALUES (?, ?, ?, ?, ?, 1)").run(id, internId, type, timestamp, status);
  return true;
});

ipcMain.handle('setStudentStatus', (_: IpcMainInvokeEvent, internId: string, status: string) => {
  db.prepare("UPDATE interns SET status = ? WHERE id = ?").run(status, internId);
  return true;
});

ipcMain.handle('toggleMaintenanceMode', (_: IpcMainInvokeEvent, enabled: boolean) => {
  const value = enabled ? 'true' : 'false';
  db.prepare("INSERT INTO config (key, value) VALUES ('maintenance_mode', ?) ON CONFLICT(key) DO UPDATE SET value = ?").run(value, value);
  return true;
});

ipcMain.handle('getMaintenanceMode', () => {
  const row = db.prepare("SELECT value FROM config WHERE key = 'maintenance_mode'").get() as { value: string } | undefined;
  return row ? row.value === 'true' : false;
});

ipcMain.handle('exportToExcel', async () => {
  const attendance = db.prepare(`
    SELECT i.name as Student, i.email as Email, a.type as Type, a.timestamp as Time, a.status as Status, a.manual as Manual
    FROM attendance a 
    JOIN interns i ON a.intern_id = i.id
  `).all();

  const worksheet = XLSX.utils.json_to_sheet(attendance);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Attendance");

  const result = await dialog.showSaveDialog({
    title: 'Export Attendance Data',
    defaultPath: path.join(app.getPath('documents'), 'Lumen_Attendance_Export.xlsx'),
    filters: [{ name: 'Excel Files', extensions: ['xlsx'] }]
  });

  if (!result.canceled && result.filePath) {
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    fs.writeFileSync(result.filePath, buffer);
    return true;
  }
  return false;
});

ipcMain.handle('resetStorage', () => {
  try {
    db.prepare("DELETE FROM attendance").run();
    console.log("Local attendance storage reset.");
    return { success: true };
  } catch (err) {
    console.error("Error resetting storage:", err);
    return { success: false, error: err };
  }
});