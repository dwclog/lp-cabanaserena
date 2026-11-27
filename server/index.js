import { loadConfig } from './config.js';
import { createApp } from './app.js';
import { isValidHash } from './services/password.js';

try {
  const config = loadConfig();
  const { app, store } = await createApp(config);

  const server = app.listen(config.port, config.host, (error) => {
    if (error) {
      console.error(`Não foi possível abrir a porta ${config.port}: ${error.message}`);
      process.exit(1);
    }
    console.log(`Cabana Serena: API e site em http://localhost:${config.port}`);
    console.log(`Dados: ${store.file}`);
    if (!isValidHash(config.adminPasswordHash)) {
      console.warn('Aviso: painel sem senha configurada. Rode "npm run set-password" e reinicie.');
    }
  });

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 3000).unref();
    });
  }
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
