const db = require('./database');
const cron = require('node-cron');
const { sendMessage } = require('./whatsapp');

/**
 * Salva um lembrete no banco
 */
function saveReminder(message, remindAt) {
    return db.run(
        `INSERT INTO reminders (message, remind_at) VALUES (?, ?)`,
        [message, remindAt]
    );
}

/**
 * Lista lembretes futuros não enviados
 */
function listPendingReminders() {
    return db.all(`
    SELECT * FROM reminders
    WHERE sent = 0 AND remind_at > datetime('now', 'localtime')
    ORDER BY remind_at ASC
  `);
}

/**
 * Formata lista de lembretes para WhatsApp
 */
function formatReminderList() {
    const reminders = listPendingReminders();

    if (reminders.length === 0) {
        return '📭 Você não tem lembretes pendentes.';
    }

    let msg = `⏰ *Seus lembretes:*\n\n`;
    reminders.forEach((r, i) => {
        const dt = new Date(r.remind_at);
        const formatted = dt.toLocaleString('pt-BR', {
            timeZone: process.env.TZ || 'America/Sao_Paulo',
            day: '2-digit', month: '2-digit',
            hour: '2-digit', minute: '2-digit'
        });
        msg += `${i + 1}. ${r.message}\n   📅 ${formatted}\n\n`;
    });

    return msg.trim();
}

/**
 * Verifica e envia lembretes cujo horário chegou
 */
async function checkAndSendReminders() {
    const due = db.all(`
    SELECT * FROM reminders
    WHERE sent = 0
      AND remind_at <= datetime('now', '+1 minute', 'localtime')
      AND remind_at >= datetime('now', '-2 minutes', 'localtime')
  `);

    for (const reminder of due) {
        try {
            await sendMessage(
                process.env.YOUR_PHONE,
                `🔔 *Lembrete!*\n\n${reminder.message}`
            );
            db.run(`UPDATE reminders SET sent = 1 WHERE id = ?`, [reminder.id]);
            console.log(`✅ Lembrete enviado: ${reminder.message}`);
        } catch (err) {
            console.error(`❌ Erro ao enviar lembrete ${reminder.id}:`, err.message);
        }
    }
}

/**
 * Inicia o job de verificação de lembretes (a cada minuto)
 */
function startReminderScheduler() {
    cron.schedule('* * * * *', checkAndSendReminders, {
        timezone: process.env.TZ || 'America/Sao_Paulo'
    });
    console.log('✅ Scheduler de lembretes iniciado');
}

module.exports = {
    saveReminder,
    listPendingReminders,
    formatReminderList,
    startReminderScheduler,
};
