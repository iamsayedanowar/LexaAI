import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function localApiProxy(env) {
  return {
    name: 'local-api-proxy',
    configureServer(server) {
      server.middlewares.use('/api/chat', async (req, res) => {
        if (env.OPENROUTER_API_KEY && !process.env.OPENROUTER_API_KEY) {
          process.env.OPENROUTER_API_KEY = env.OPENROUTER_API_KEY;
        }

        const chunks = [];
        for await (const chunk of req) {
          chunks.push(chunk);
        }
        const rawBody = Buffer.concat(chunks).toString('utf8');
        try {
          req.body = rawBody ? JSON.parse(rawBody) : {};
        } catch {
          req.body = {};
        }

        res.status = (code) => {
          res.statusCode = code;
          return res;
        };
        res.json = (payload) => {
          if (!res.headersSent) {
            res.setHeader('Content-Type', 'application/json');
          }
          res.end(JSON.stringify(payload));
          return res;
        };

        const { default: handler } = await import('./api/chat.js');
        return handler(req, res);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), localApiProxy(env)],
    server: {
      port: 3000,
    },
  };
});
