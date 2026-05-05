"use strict";
// NOTE: dotenv is loaded in main.ts before this module is imported.
// Do NOT call dotenv.config() here — it would overwrite the correct path
// loaded by main.ts and cause RESEND_API_KEY to come through as undefined.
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
exports.queueEmail = queueEmail;
exports.processQueue = processQueue;
const db_1 = __importDefault(require("../database/db"));
const crypto = __importStar(require("crypto"));
const nodemailer_1 = __importDefault(require("nodemailer"));
// ─── Lazy Nodemailer initialization ──────────────────────────────────────────
function getTransporter() {
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;
    if (!user || !pass) {
        throw new Error('[Mailer] EMAIL_USER or EMAIL_PASS is not set. Check your .env file.');
    }
    return nodemailer_1.default.createTransport({
        service: 'gmail',
        auth: {
            user: user,
            pass: pass
        }
    });
}
// ─────────────────────────────────────────────────────────────────────────────
async function queueEmail(to, subject, body) {
    try {
        const insert = db_1.default.prepare('INSERT INTO email_queue (to_email, subject, body, sent) VALUES (?, ?, ?, 0)');
        insert.run(to, subject, body);
    }
    catch (e) {
        if (e.message.includes('NOT NULL constraint failed: email_queue.id')) {
            const id = crypto.randomUUID();
            const insertOld = db_1.default.prepare('INSERT INTO email_queue (id, to_email, subject, body, status, attempts) VALUES (?, ?, ?, ?, "PENDING", 0)');
            insertOld.run(id, to, subject, body);
        }
        else {
            console.error("Failed to queue email:", e);
        }
    }
    // Attempt to send immediately
    processQueue();
}
async function processQueue() {
    let pendingEmails = [];
    try {
        pendingEmails = db_1.default.prepare("SELECT * FROM email_queue WHERE sent = 0").all();
    }
    catch (e) {
        try {
            pendingEmails = db_1.default.prepare("SELECT * FROM email_queue WHERE status = 'PENDING' OR status = 'FAILED'").all();
        }
        catch (err) {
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
                db_1.default.prepare("UPDATE email_queue SET sent = 1 WHERE id = ?").run(email.id);
            }
            catch (e) {
                db_1.default.prepare("UPDATE email_queue SET status = 'SENT' WHERE id = ?").run(email.id);
            }
            console.log(`[Nodemailer] Successfully sent email to ${email.to_email}`);
        }
        catch (error) {
            console.error(`[Nodemailer] Failed to send email to ${email.to_email}`, error);
            try {
                db_1.default.prepare("UPDATE email_queue SET status = 'FAILED', attempts = attempts + 1 WHERE id = ?").run(email.id);
            }
            catch (e) {
                // new schema doesn't have attempts, leave sent=0 so it retries
            }
        }
    }
}
// Retry failed emails every 5 minutes
setInterval(processQueue, 5 * 60 * 1000);
