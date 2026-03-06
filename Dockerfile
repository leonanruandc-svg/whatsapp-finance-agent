FROM node:20-alpine

# Instala ffmpeg para suporte a áudio
RUN apk add --no-cache ffmpeg python3 make g++

WORKDIR /app

# Copia package.json e instala dependências
COPY package*.json ./
RUN npm install --production

# Copia o código fonte
COPY src/ ./src/

# Cria diretório de dados
RUN mkdir -p /app/data

EXPOSE 3000

CMD ["node", "src/index.js"]
