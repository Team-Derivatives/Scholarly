FROM node:22-alpine

WORKDIR /app

# dependencies install
COPY package*.json ./
RUN npm install

# prisma 
# COPY prisma ./prisma/
# COPY prisma7.config.ts ./
# RUN npx prisma generate --config prisma7.config.ts

# Baki sorce code copy
COPY . .

EXPOSE 5000

CMD ["npm", "run", "dev"]