import db from '../database/db';
import { supabase } from '../lib/supabase';

export async function syncToSupabase() {
    console.log("[Sync Worker] Checking for unsynced data...");
    
    try {
        // 1. Sync Interns
        const unsyncedInterns = db.prepare("SELECT * FROM interns WHERE synced = 0").all() as any[];
        if (unsyncedInterns.length > 0) {
            const { error } = await supabase.from('interns').upsert(
                unsyncedInterns.map(({ synced, ...rest }) => rest)
            );
            if (!error) {
                const ids = unsyncedInterns.map(i => i.id);
                db.prepare(`UPDATE interns SET synced = 1 WHERE id IN (${ids.map(() => '?').join(',')})`).run(...ids);
                console.log(`[Sync Worker] Synced ${unsyncedInterns.length} interns.`);
            }
        }

        // 2. Sync Attendance
        const unsyncedAttendance = db.prepare("SELECT * FROM attendance WHERE synced = 0").all() as any[];
        if (unsyncedAttendance.length > 0) {
            const { error } = await supabase.from('attendance').upsert(
                unsyncedAttendance.map(({ synced, ...rest }) => rest)
            );
            if (!error) {
                const ids = unsyncedAttendance.map(a => a.id);
                db.prepare(`UPDATE attendance SET synced = 1 WHERE id IN (${ids.map(() => '?').join(',')})`).run(...ids);
                console.log(`[Sync Worker] Synced ${unsyncedAttendance.length} attendance records.`);
            }
        }

        // 3. Sync Logs
        const unsyncedLogs = db.prepare("SELECT * FROM logs WHERE synced = 0").all() as any[];
        if (unsyncedLogs.length > 0) {
            const { error } = await supabase.from('logs').upsert(
                unsyncedLogs.map(({ synced, ...rest }) => rest)
            );
            if (!error) {
                const ids = unsyncedLogs.map(l => l.id);
                db.prepare(`UPDATE logs SET synced = 1 WHERE id IN (${ids.map(() => '?').join(',')})`).run(...ids);
                console.log(`[Sync Worker] Synced ${unsyncedLogs.length} logs.`);
            }
        }

    } catch (e) {
        console.warn("[Sync Worker] Sync failed (possible offline):", e);
    }
}

// Start a background worker to sync every minute
setInterval(syncToSupabase, 60 * 1000);
