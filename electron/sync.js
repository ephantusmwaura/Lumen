"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.syncToSupabase = syncToSupabase;
const db_1 = __importDefault(require("../database/db"));
const supabase_1 = require("../lib/supabase");
async function syncToSupabase() {
    console.log("[Sync Worker] Checking for unsynced data...");
    try {
        // 1. Sync Interns
        const unsyncedInterns = db_1.default.prepare("SELECT * FROM interns WHERE synced = 0").all();
        if (unsyncedInterns.length > 0) {
            const { error } = await supabase_1.supabase.from('interns').upsert(unsyncedInterns.map(({ synced, ...rest }) => rest));
            if (!error) {
                const ids = unsyncedInterns.map(i => i.id);
                db_1.default.prepare(`UPDATE interns SET synced = 1 WHERE id IN (${ids.map(() => '?').join(',')})`).run(...ids);
                console.log(`[Sync Worker] Synced ${unsyncedInterns.length} interns.`);
            }
        }
        // 2. Sync Attendance
        const unsyncedAttendance = db_1.default.prepare("SELECT * FROM attendance WHERE synced = 0").all();
        if (unsyncedAttendance.length > 0) {
            const { error } = await supabase_1.supabase.from('attendance').upsert(unsyncedAttendance.map(({ synced, ...rest }) => rest));
            if (!error) {
                const ids = unsyncedAttendance.map(a => a.id);
                db_1.default.prepare(`UPDATE attendance SET synced = 1 WHERE id IN (${ids.map(() => '?').join(',')})`).run(...ids);
                console.log(`[Sync Worker] Synced ${unsyncedAttendance.length} attendance records.`);
            }
        }
        // 3. Sync Logs
        const unsyncedLogs = db_1.default.prepare("SELECT * FROM logs WHERE synced = 0").all();
        if (unsyncedLogs.length > 0) {
            const { error } = await supabase_1.supabase.from('logs').upsert(unsyncedLogs.map(({ synced, ...rest }) => rest));
            if (!error) {
                const ids = unsyncedLogs.map(l => l.id);
                db_1.default.prepare(`UPDATE logs SET synced = 1 WHERE id IN (${ids.map(() => '?').join(',')})`).run(...ids);
                console.log(`[Sync Worker] Synced ${unsyncedLogs.length} logs.`);
            }
        }
    }
    catch (e) {
        console.warn("[Sync Worker] Sync failed (possible offline):", e);
    }
}
// Start a background worker to sync every minute
setInterval(syncToSupabase, 60 * 1000);
