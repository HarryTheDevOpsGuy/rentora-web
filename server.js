import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use((req, res, next) => {
  if (req.path === '/app') {
    return res.redirect(301, '/app/');
  }
  next();
});

app.use(express.static(__dirname, { dotfiles: 'ignore', extensions: ['html'] }));

app.get('/app/*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'app', 'index.html'));
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Rentora static server listening on http://0.0.0.0:${PORT}`);
});
