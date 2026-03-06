const { parseMessage } = require('./nlp');
const { transcribeAudio } = require('./transcriber');
const { downloadMedia } = require('./whatsapp');
const { sendMessage } = require('./whatsapp');
const { saveExpense, formatDailySummary, formatMonthlySummary } = require('./expenses');
const { saveReminder, formatReminderList } = require('./reminders');

const HELP_TEXT = `👋 *Olá! Sou seu assistente financeiro pessoal!*

📝 *O que posso fazer por você:*

💸 *Registrar gastos:*
• "Gastei 50 reais no mercado"
• "30 reais no uber"
• 🎙️ Pode mandar áudio também!

📊 *Ver resumo:*
• "Quanto gastei hoje?"
• "Resumo do mês"
• "Quanto gastei esse mês?"

⏰ *Lembretes:*
• "Me lembra de pagar a conta de luz sexta às 9h"
• "Lembrete: academia amanhã às 7h"
• "Quais são meus lembretes?"

É só falar ou mandar áudio! 🚀`;

/**
 * Processa uma mensagem recebida do WhatsApp
 * @param {Object} event - Evento da Evolution API
 */
async function handleIncomingMessage(event) {
    try {
        const data = event.data;
        if (!data?.message) return;

        const from = data.key?.remoteJid?.replace('@s.whatsapp.net', '');
        if (!from) return;

        // Só processa mensagens do próprio número (segurança: bot pessoal)
        const myPhone = process.env.YOUR_PHONE?.replace(/\D/g, '');
        if (myPhone && from !== myPhone) {
            console.log(`⚠️  Mensagem ignorada de número desconhecido: ${from}`);
            return;
        }

        let text = '';
        const msg = data.message;

        // Detecta tipo da mensagem
        if (msg.conversation) {
            // Texto simples
            text = msg.conversation;
        } else if (msg.extendedTextMessage) {
            // Texto com citação
            text = msg.extendedTextMessage.text;
        } else if (msg.audioMessage || msg.pttMessage) {
            // Áudio / mensagem de voz
            await sendMessage(from, '🎙️ Recebi seu áudio, transcrevendo...');
            try {
                const mediaUrl = data.message_context?.mediaUrl
                    || msg.audioMessage?.url
                    || msg.pttMessage?.url;

                if (!mediaUrl) throw new Error('URL do áudio não encontrada');

                const buffer = await downloadMedia(mediaUrl);
                text = await transcribeAudio(buffer, 'audio/ogg');
                console.log(`🎙️ Áudio transcrito: "${text}"`);
            } catch (err) {
                await sendMessage(from, `❌ Não consegui transcrever o áudio. Tente digitar a mensagem.\n\nErro: ${err.message}`);
                return;
            }
        } else {
            // Tipo de mensagem não suportado (imagem, sticker, etc.)
            return;
        }

        if (!text.trim()) return;
        console.log(`📩 Mensagem de ${from}: "${text}"`);

        // Data/hora atual para referência do NLP
        const now = new Date().toISOString();

        // Analisa a intenção com Gemini
        const parsed = await parseMessage(text, now);
        console.log('🧠 Intenção:', parsed);

        let reply = '';

        switch (parsed.intent) {
            case 'registrar_gasto': {
                if (!parsed.amount || isNaN(parsed.amount)) {
                    reply = '❓ Não consegui identificar o valor. Tente: "gastei 50 reais no mercado"';
                    break;
                }
                saveExpense(parsed.amount, parsed.category, parsed.description);
                reply = `✅ *Anotado!*\n\n💰 R$${Number(parsed.amount).toFixed(2)}\n🏷️ ${parsed.category || 'Geral'}\n📝 ${parsed.description || ''}`;
                break;
            }

            case 'resumo_hoje': {
                reply = formatDailySummary();
                break;
            }

            case 'resumo_mes': {
                reply = formatMonthlySummary();
                break;
            }

            case 'adicionar_lembrete': {
                if (!parsed.message || !parsed.remind_at) {
                    reply = '❓ Não entendi o lembrete. Tente: "me lembra de pagar a conta de luz sexta às 9h"';
                    break;
                }
                saveReminder(parsed.message, parsed.remind_at);
                const dt = new Date(parsed.remind_at);
                const formattedDate = dt.toLocaleString('pt-BR', {
                    timeZone: process.env.TZ || 'America/Sao_Paulo',
                    weekday: 'long', day: '2-digit', month: '2-digit',
                    hour: '2-digit', minute: '2-digit'
                });
                reply = `⏰ *Lembrete criado!*\n\n📝 ${parsed.message}\n📅 ${formattedDate}`;
                break;
            }

            case 'listar_lembretes': {
                reply = formatReminderList();
                break;
            }

            case 'ajuda': {
                reply = HELP_TEXT;
                break;
            }

            default: {
                reply = `🤔 Não entendi direito. Digite *ajuda* para ver o que posso fazer!`;
            }
        }

        await sendMessage(from, reply);
    } catch (err) {
        console.error('❌ Erro ao processar mensagem:', err);
    }
}

module.exports = { handleIncomingMessage };
