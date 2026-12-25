import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createApp } from '../src/main.js';

let bootstrap: Promise<(req: VercelRequest, res: VercelResponse) => unknown>;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  bootstrap ??= (async () => {
    const app = await createApp();
    await app.init();
    return app.getHttpAdapter().getInstance();
  })();

  const expressApp = await bootstrap;
  return expressApp(req, res);
}
