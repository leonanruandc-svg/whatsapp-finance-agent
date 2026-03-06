const axios = require('axios');

const BASE_URL = process.env.EVOLUTION_API_URL || 'http://localhost:8080';
const API_KEY = process.env.EVOLUTION_API_KEY || '';
const INSTANCE = process.env.EVOLUTION_INSTANCE || 'financeiro';

const client = axios.create({
    baseURL: BASE_URL,
    headers: {
        'apikey': API_KEY,
        'Content-Type': 'application/json',
    },
    timeout: 15000,
});

/**
 * Envia uma mensagem de texto via Evolution API
 * @param {string} phone - Número do destinatário (ex: 5511999999999)
 * @param {string} text - Texto da mensagem
 */
async function sendMessage(phone, text) {
    try {
        const response = await client.post(`/message/sendText/${INSTANCE}`, {
            number: phone,
            text: text,
            options: {
                delay: 500,
                presence: 'composing',
            },
        });
        return response.data;
    } catch (err) {
        console.error('❌ Erro ao enviar mensagem WhatsApp:', err.response?.data || err.message);
        throw err;
    }
}

/**
 * Baixa um arquivo de mídia da Evolution API (áudio, imagem, etc.)
 * @param {string} mediaUrl - URL do arquivo
 * @returns {Buffer} - Buffer com o conteúdo do arquivo
 */
async function downloadMedia(mediaUrl) {
    const response = await axios.get(mediaUrl, {
        responseType: 'arraybuffer',
        headers: { 'apikey': API_KEY },
        timeout: 30000,
    });
    return Buffer.from(response.data);
}

module.exports = { sendMessage, downloadMedia };
