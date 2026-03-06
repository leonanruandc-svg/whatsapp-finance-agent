# 📱 Agente Financeiro WhatsApp

Bot pessoal de WhatsApp para registrar gastos, gerenciar contas e criar lembretes. Funciona com **texto e áudio** (voz).

## ✨ Funcionalidades

| O que você diz | O que o bot faz |
|---|---|
| "Gastei 50 reais no mercado" | Registra o gasto |
| 🎙️ Áudio: "vinte reais na farmácia" | Transcreve e registra |
| "Quanto gastei hoje?" | Resumo do dia |
| "Resumo do mês" | Resumo mensal por categoria |
| "Me lembra de pagar a conta sexta às 9h" | Cria lembrete e te avisa no horário |
| "Quais são meus lembretes?" | Lista lembretes pendentes |

## 🛠️ Stack

- **Node.js** + Express (backend)
- **Evolution API** (WhatsApp)
- **Google Gemini 1.5 Flash** (NLP gratuito)
- **OpenAI Whisper** (transcrição de áudio)
- **SQLite** (banco de dados local)
- **node-cron** (scheduler de lembretes)

---

## 🚀 Deploy no Railway (gratuito)

### Pré-requisitos
- Conta no [Railway](https://railway.app)
- Conta no [Google AI Studio](https://aistudio.google.com) (Gemini API Key - grátis)
- Conta na [OpenAI](https://platform.openai.com) (opcional, para áudio)

### Passo 1 — Enviar para o GitHub

```bash
git init
git add .
git commit -m "feat: agente financeiro whatsapp"
git remote add origin https://github.com/SEU_USUARIO/whatsapp-finance-agent.git
git push -u origin main
```

### Passo 2 — Criar projeto no Railway

1. Acesse [railway.app](https://railway.app) e faça login
2. Clique em **"New Project"**
3. Escolha **"Deploy from GitHub repo"**
4. Selecione o repositório `whatsapp-finance-agent`

### Passo 3 — Configurar variáveis de ambiente

No Railway, vá em **"Variables"** e adicione:

| Variável | Valor | Nota |
|---|---|---|
| `PORT` | `3000` | |
| `GEMINI_API_KEY` | `AIza...` | Obtenha em aistudio.google.com |
| `OPENAI_API_KEY` | `sk-...` | Opcional (áudio) |
| `EVOLUTION_API_URL` | `http://evolution-api:8080` | URL interna |
| `EVOLUTION_API_KEY` | `minhasenha123` | Qualquer senha segura |
| `EVOLUTION_INSTANCE` | `financeiro` | Nome da instância |
| `YOUR_PHONE` | `5511999999999` | Seu número com DDI |
| `TZ` | `America/Sao_Paulo` | Fuso horário |
| `EVOLUTION_API_PUBLIC_URL` | `https://sua-url.railway.app` | URL pública do Railway |

### Passo 4 — Adicionar Evolution API no Railway

1. No projeto Railway, clique em **"+ New"**
2. Escolha **"Docker Image"**
3. Use a imagem: `atendai/evolution-api:latest`
4. Adicione as variáveis da Evolution API (as mesmas do docker-compose.yml)

### Passo 5 — Configurar o Webhook

1. Acesse: `https://SUA_URL_RAILWAY.app/`  → deve retornar `{"status":"online"}`
2. Crie a instância do WhatsApp:
```bash
curl -X POST https://SUA_EVOLUTION_URL/instance/create \
  -H "apikey: minhasenha123" \
  -H "Content-Type: application/json" \
  -d '{"instanceName":"financeiro","webhook":"https://SEU_BOT_URL/webhook","webhookByEvents":true,"events":["MESSAGES_UPSERT"]}'
```
3. Acesse o QR Code: `https://SUA_EVOLUTION_URL/instance/connect/financeiro`
4. **Escaneie o QR Code** com o WhatsApp no celular

### Passo 6 — Testar

Envie uma mensagem para si mesmo no WhatsApp:
- `ajuda` → ver todos os comandos
- `gastei 50 reais no mercado` → registrar gasto
- `quanto gastei hoje` → ver resumo

---

## 🐳 Rodar Localmente (Desenvolvimento)

```bash
# 1. Instalar dependências
npm install

# 2. Configurar variáveis de ambiente
cp .env.example .env
# Edite o .env com suas chaves

# 3. Rodar com Docker Compose (Evolution API + Bot)
docker-compose up -d

# 4. Ou rodar só o bot (sem Evolution API - para testes)
npm run dev
```

## 📁 Estrutura

```
src/
├── index.js         # Servidor principal
├── webhook.js       # Recebe mensagens do WhatsApp
├── nlp.js           # Interpreta intenções (Gemini)
├── transcriber.js   # Transcreve áudios (Whisper)
├── expenses.js      # Módulo de gastos
├── reminders.js     # Módulo de lembretes + cron
├── database.js      # SQLite
└── whatsapp.js      # Envia mensagens
data/
└── finance.db       # Banco de dados (gerado automaticamente)
```
