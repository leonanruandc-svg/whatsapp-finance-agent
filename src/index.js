require('dotenv').config();
const express = require('express');
const { initDatabase } = require('./database');
const { handleIncomingMessage } = require('./webhook');
const { startReminderScheduler } = require('./reminders');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/', (req, res) => {
    res.json({
        status: 'online',
        name: 'WhatsApp Finance Agent',
        time: new Date().toISOString(),
    });
});

// Webhook da Evolution API
app.post('/webhook', async (req, res) => {
    res.sendStatus(200);

    const event = req.body;
    const eventType = event?.event;

    console.log(`📨 Evento: ${eventType}`);

    if (eventType === 'messages.upsert' && event?.data?.key?.fromMe === false) {
        await handleIncomingMessage(event);
    }
});

// Inicializa o banco de dados e depois sobe o servidor
async function main() {
    try {
        await initDatabase();

        app.listen(PORT, () => {
            console.log(`\n🚀 Agente Financeiro WhatsApp iniciado na porta ${PORT}`);
            console.log(`📡 Webhook: http://localhost:${PORT}/webhook`);
            console.log(`🏥 Health: http://localhost:${PORT}/\n`);
            startReminderScheduler();
        });
    } catch (err) {
        console.error('❌ Falha ao inicializar:', err);
        process.exit(1);
    }
}

main();
