const { GoogleGenerativeAI } = require('@google/generative-ai');

let genAI = null;
let model = null;

function getModel() {
    if (!model) {
        genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    }
    return model;
}

const SYSTEM_PROMPT = `Você é um assistente financeiro pessoal via WhatsApp.
Analise a mensagem do usuário e retorne um JSON com a intenção e os dados extraídos.

Intenções possíveis:
- "registrar_gasto": usuário quer registrar um gasto/despesa
- "resumo_hoje": usuário quer ver os gastos de hoje
- "resumo_mes": usuário quer ver os gastos do mês
- "adicionar_lembrete": usuário quer criar um lembrete ou compromisso
- "listar_lembretes": usuário quer ver seus lembretes pendentes
- "ajuda": usuário quer saber o que o bot pode fazer
- "desconhecido": não foi possível identificar

Para "registrar_gasto", extraia:
- amount: valor numérico (ex: 50.00)
- category: categoria do gasto baseado na descrição (ex: "Mercado", "Transporte", "Saúde", "Alimentação", "Lazer", "Contas", "Farmácia", "Combustível", "Outros")
- description: descrição breve do gasto

Para "adicionar_lembrete", extraia:
- message: o que deve ser lembrado
- remind_at: data e hora do lembrete em formato ISO 8601 (YYYY-MM-DDTHH:mm:00)
  - Use a data/hora atual fornecida como referência
  - "amanhã" = próximo dia, "segunda" = próxima segunda-feira, etc.
  - Se não houver hora específica, use 08:00

Retorne SOMENTE o JSON, sem markdown, sem explicações.

Exemplos:
Mensagem: "gastei 50 reais no mercado"
{"intent":"registrar_gasto","amount":50,"category":"Mercado","description":"Mercado"}

Mensagem: "quanto gastei hoje"
{"intent":"resumo_hoje"}

Mensagem: "me lembra de pagar a conta de luz sexta às 9h"
{"intent":"adicionar_lembrete","message":"Pagar a conta de luz","remind_at":"2025-03-07T09:00:00"}

Mensagem: "quais lembretes tenho"
{"intent":"listar_lembretes"}
`;

/**
 * Analisa uma mensagem de texto e retorna a intenção e dados extraídos
 * @param {string} message - Mensagem do usuário
 * @param {string} now - Data/hora atual (ISO)
 * @returns {Object} - { intent, amount?, category?, description?, message?, remind_at? }
 */
async function parseMessage(message, now) {
    try {
        const geminiModel = getModel();

        const prompt = `Data/hora atual: ${now}\n\nMensagem do usuário: "${message}"`;

        const result = await geminiModel.generateContent([
            { text: SYSTEM_PROMPT },
            { text: prompt },
        ]);

        const text = result.response.text().trim();

        // Remove possíveis blocos de markdown se o modelo os incluir
        const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

        return JSON.parse(clean);
    } catch (err) {
        console.error('❌ Erro no NLP:', err.message);
        return { intent: 'desconhecido' };
    }
}

module.exports = { parseMessage };
