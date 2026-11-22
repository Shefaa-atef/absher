import { createApp } from './app.js';
import { config } from './config/index.js';

const app = await createApp();

app.listen(config.port, () => {
  console.log(`${config.appName} API [${config.edition}] on http://localhost:${config.port}/api`);
});
