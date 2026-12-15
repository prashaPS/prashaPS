import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const PORT = Number(process.env.PORT || 4321);

function buildPreviewHtml(config) {
  const projectRows = [];
  for (let i = 0; i < config.projects.length; i += 2) {
    const p1 = `project-${i}`;
    const p2 = config.projects[i + 1] ? `project-${i + 1}` : null;
    projectRows.push(`
      <div class="pair">
        <a href="${config.projects[i].url}" target="_blank" rel="noreferrer">
          <img data-card="${p1}" alt="${config.projects[i].name}" />
        </a>
        ${
          p2
            ? `<a href="${config.projects[i + 1].url}" target="_blank" rel="noreferrer">
                 <img data-card="${p2}" alt="${config.projects[i + 1].name}" />
               </a>`
            : ''
        }
      </div>
    `);
  }

  const linkCards = config.links
    .map(
      (link, i) => `
      <a href="${link.url}" target="_blank" rel="noreferrer" class="link-item">
        <img data-card="link-${i}" alt="${link.label}" />
      </a>
    `
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${config.fullName} — GitHub Profile Preview</title>
  <style>
    :root {
      --bg: #0d1117;
      --panel: #161b22;
      --border: #30363d;
      --text: #e6edf3;
    }
    body.light {
      --bg: #ffffff;
      --panel: #f6f8fa;
      --border: #d0d7de;
      --text: #1f2328;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px 16px 48px;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
      transition: background 0.2s, color 0.2s;
    }
    .toolbar {
      max-width: 896px;
      margin: 0 auto 18px;
      padding: 12px 16px;
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    .btn {
      cursor: pointer;
      padding: 7px 14px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      font-weight: 600;
      font-size: 13px;
    }
    .readme-wrap {
      max-width: 896px;
      margin: 0 auto;
      padding: 24px;
      border: 1px solid var(--border);
      border-radius: 10px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .full img { width: 100%; display: block; }
    .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .pair img { width: 100%; display: block; }
    .links-row { display: flex; justify-content: center; gap: 12px; flex-wrap: wrap; }
    .link-item { width: ${config.links.length <= 2 ? '32%' : '23%'}; min-width: 190px; }
    .link-item img { width: 100%; display: block; }
  </style>
</head>
<body>
  <div class="toolbar">
    <span><strong>${config.username}/${config.username}</strong> — GitHub README Width Preview (896px · Dark Mode)</span>
  </div>
  <main class="readme-wrap">
    <div class="full"><img data-card="header" alt="Header" /></div>
    <div class="full"><img data-card="about" alt="About" /></div>
    <div class="full"><img data-card="stack" alt="Stack" /></div>
    <div class="pair">
      <img data-card="stats" alt="Stats" />
      <img data-card="languages" alt="Languages" />
    </div>
    <div class="full"><img data-card="streak" alt="Streak" /></div>
    <div class="full"><img data-card="projects-heading" alt="Projects" /></div>
    ${projectRows.join('\n')}
    <div class="links-row">${linkCards}</div>
    <div class="full"><img data-card="footer" alt="Footer" /></div>
  </main>
  <script>
    function setMode(mode) {
      document.body.classList.toggle('light', mode === 'light');
      document.querySelectorAll('img[data-card]').forEach((img) => {
        const name = img.getAttribute('data-card');
        img.src = '/profile/cards/' + name + '-' + mode + '.svg?t=' + Date.now();
      });
    }
    setMode('dark');
  </script>
</body>
</html>`;
}

const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/' || urlPath === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(buildPreviewHtml(config));
    return;
  }

  if (urlPath.startsWith('/profile/cards/') && urlPath.endsWith('.svg')) {
    const safeName = path.basename(urlPath);
    const filePath = path.join(ROOT_DIR, 'profile', 'cards', safeName);
    try {
      const svg = await fs.readFile(filePath, 'utf8');
      res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8' });
      res.end(svg);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview running at http://127.0.0.1:${PORT}`);
});
