FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit
COPY . .
CMD ["npm", "run", "dev"]
