const OpenAI = require('openai');
const fs = require('fs');
const path = require('path');
const os = require('os');

let openai = null;

function getOpenAI() {
    if (!openai && process.env.OPENAI_API_KEY) {
        openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }
    return openai;
}

/**
 * Transcreve um buffer de áudio usando Whisper (OpenAI)
 * @param {Buffer} audioBuffer - Buffer com o arquivo de áudio
 * @param {string} mimeType - Tipo MIME do áudio (ex: 'audio/ogg')
 * @returns {string} - Texto transcrito
 */
async function transcribeAudio(audioBuffer, mimeType = 'audio/ogg') {
    const client = getOpenAI();

    if (!client) {
        throw new Error('OPENAI_API_KEY não configurada. Transcrição de áudio indisponível.');
    }

    // Salva o buffer em arquivo temporário
    const ext = mimeType.includes('ogg') ? '.ogg'
        : mimeType.includes('mp4') ? '.mp4'
            : mimeType.includes('webm') ? '.webm'
                : '.ogg';

    const tmpFile = path.join(os.tmpdir(), `audio_${Date.now()}${ext}`);

    try {
        fs.writeFileSync(tmpFile, audioBuffer);

        const transcription = await client.audio.transcriptions.create({
            file: fs.createReadStream(tmpFile),
            model: 'whisper-1',
            language: 'pt', // Português
            response_format: 'text',
        });

        return transcription;
    } finally {
        // Remove o arquivo temp
        if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    }
}

module.exports = { transcribeAudio };
