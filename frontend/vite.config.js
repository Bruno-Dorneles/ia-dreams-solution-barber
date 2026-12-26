import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { build, defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const barberProBase = '/apps/barberpro';
const siteRoot = resolve(import.meta.dirname, '../ia-dreams-site');
const siteOutput = resolve(import.meta.dirname, 'dist/iadreams');
const siteRoutes = new Set(['/', '/index.html', '/solucoes', '/automacoes', '/trafego-pago', '/produtos/barberpro']);

// Railway builds and previews the frontend service under /apps/barberpro/.
// Keep both bundles isolated and let Vite serve their static files as usual.
function institutionalSite() {
  return {
    name: 'ia-dreams-site',
    apply: 'build',
    async writeBundle() {
      await build({
        root: siteRoot,
        configFile: resolve(siteRoot, 'vite.config.js'),
        build: { outDir: siteOutput, emptyOutDir: true },
      });
    },
  };
}

function siteRoutesPreview() {
  return {
    name: 'ia-dreams-routes',
    configurePreviewServer(server) {
      if (!existsSync(resolve(siteOutput, 'index.html'))) return;
      server.middlewares.use((req, res, next) => {
        const url = req.url || '';
        const path = url.split('?')[0];
        if (siteRoutes.has(path.replace(/\/$/, '') || '/')) {
          req.url = barberProBase + '/iadreams/index.html';
        } else if (/^\/assets\/(?:formatos\/)?[\w.-]+\.(?:png|jpg|webp|svg|js|css)$/.test(path)) {
          req.url = barberProBase + '/iadreams' + url;
        } else if (/^\/(agendar|legal)\//.test(path)) {
          res.writeHead(302, { Location: barberProBase + url });
          return res.end();
        }
        next();
      });
    },
  };
}

function barberProBaseRedirect() {
  function redirectBasePath(req, res, next) {
    const url = req.url || '';
    const suffix = url.slice(barberProBase.length);

    if (url === barberProBase || suffix.startsWith('?')) {
      req.url = `${barberProBase}/${suffix}`;
    }

    next();
  }

  return {
    name: 'barberpro-base-redirect',
    configureServer(server) {
      server.middlewares.use(redirectBasePath);
    },
    configurePreviewServer(server) {
      server.middlewares.use(redirectBasePath);
    },
  };
}

export default defineConfig({
  base: process.env.VITE_APP_BASE || `${barberProBase}/`,
  plugins: [barberProBaseRedirect(), react(), institutionalSite(), siteRoutesPreview()],
  preview: {
    allowedHosts: true,
  },
});
