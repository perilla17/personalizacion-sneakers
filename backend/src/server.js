import 'dotenv/config';
import app from './app.js';

const port = Number(process.env.PORT) || 3000;

app.listen(port, '127.0.0.1', () => {
  console.log(`API lista en http://localhost:${port}/api/health`);
  console.log(`Documentación en http://localhost:${port}/api/docs`);
});
