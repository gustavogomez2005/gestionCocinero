import https from 'https';
import fs from 'fs';
import dotenv from 'dotenv';
import app from './src/index.js';

dotenv.config();

const PORT = process.env.PORT || 3443;

const sslOptions = {
  key: fs.readFileSync('./certs/key.pem'),
  cert: fs.readFileSync('./certs/cert.pem'),
};

https.createServer(sslOptions, app).listen(PORT, () => {
  console.log(`Servidor HTTPS activo en https://localhost:${PORT}`);
});
