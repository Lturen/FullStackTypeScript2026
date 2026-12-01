# Kehityskäyttöön tarkoitettu image
FROM node:24-slim
WORKDIR /app
RUN apt-get update && apt-get install -y openssl
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
EXPOSE 8000
CMD ["sh", "-c", "npx prisma migrate deploy && npm run dev"]
