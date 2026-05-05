// NOTE: dotenv is loaded in main.ts before this module is imported.
// Do NOT call dotenv.config() here — it would overwrite the correct path
// loaded by main.ts and cause RESEND_API_KEY to come through as undefined.

import db from '../database/db';
import * as crypto from 'crypto';
import nodemailer from 'nodemailer';

// ─── Lazy Nodemailer initialization ──────────────────────────────────────────
function getTransporter() {
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;
    
    if (!user || !pass) {
        throw new Error('[Mailer] EMAIL_USER or EMAIL_PASS is not set. Check your .env file.');
    }
    
    return nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: user,
            pass: pass
        }
    });
}
// ─────────────────────────────────────────────────────────────────────────────

export async function queueEmail(to: string, subject: string, body: string) {
    try {
        const insert = db.prepare('INSERT INTO email_queue (to_email, subject, body, sent) VALUES (?, ?, ?, 0)');
        insert.run(to, subject, body);
    } catch (e: any) {
        if (e.message.includes('NOT NULL constraint failed: email_queue.id')) {
            const id = crypto.randomUUID();
            const insertOld = db.prepare('INSERT INTO email_queue (id, to_email, subject, body, status, attempts) VALUES (?, ?, ?, ?, "PENDING", 0)');
            insertOld.run(id, to, subject, body);
        } else {
            console.error("Failed to queue email:", e);
        }
    }

    // Attempt to send immediately
    processQueue();
}

export async function processQueue() {
    let pendingEmails: any[] = [];

    try {
        pendingEmails = db.prepare("SELECT * FROM email_queue WHERE sent = 0").all() as any[];
    } catch (e: any) {
        try {
            pendingEmails = db.prepare("SELECT * FROM email_queue WHERE status = 'PENDING' OR status = 'FAILED'").all() as any[];
        } catch (err) {
            console.error("Could not fetch pending emails:", err);
            return;
        }
    }

    for (const email of pendingEmails) {
        try {
            console.log(`[Nodemailer] Sending email to ${email.to_email}...`);

            const transporter = getTransporter();

            await transporter.sendMail({
                from: `"Lumen Notifications" <${process.env.EMAIL_USER}>`,
                to: email.to_email,
                subject: email.subject,
                html: email.body,
            });

            try {
                db.prepare("UPDATE email_queue SET sent = 1 WHERE id = ?").run(email.id);
            } catch (e) {
                db.prepare("UPDATE email_queue SET status = 'SENT' WHERE id = ?").run(email.id);
            }

            console.log(`[Nodemailer] Successfully sent email to ${email.to_email}`);
        } catch (error) {
            console.error(`[Nodemailer] Failed to send email to ${email.to_email}`, error);
            try {
                db.prepare("UPDATE email_queue SET status = 'FAILED', attempts = attempts + 1 WHERE id = ?").run(email.id);
            } catch (e) {
                // new schema doesn't have attempts, leave sent=0 so it retries
            }
        }
    }
}

// Retry failed emails every 5 minutes
setInterval(processQueue, 5 * 60 * 1000);