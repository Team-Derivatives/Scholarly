FROM node:22-alpine

WORKDIR /app

# dependencies install
COPY package*.json ./
RUN npm install

# Baki sorce code copy
COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]