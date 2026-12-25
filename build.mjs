// Builds the static site from content/*.json into index.html + articles/<slug>.html
// Add an article: drop a new JSON file in content/ and run `node build.mjs`.
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const SITE = 'القلعة البيضاء';
const TAGLINE = 'مقالات عن نادي الزمالك';
const CONTENT_DIR = 'content';
const OUT_DIR = '.';

const esc = (s) => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

const head = ({ title, description, cssHref, canonical }) => `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#d21f2b">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ar_EG">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;800;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${cssHref}">
${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ''}
</head>
<body>
<header class="topbar">
  <a class="brand" href="${cssHref.includes('../') ? '../index.html' : 'index.html'}">
    <span class="mark" aria-hidden="true"></span>
    <span class="brand-text">${esc(SITE)}</span>
  </a>
  <nav class="topnav"><a href="${cssHref.includes('../') ? '../index.html' : 'index.html'}">الرئيسية</a></nav>
</header>`;

const footer = `<footer class="site-footer">
  <p>${esc(SITE)} — ${esc(TAGLINE)}. موقع غير رسمي وغير تابع لنادي الزمالك.</p>
  <p class="fine">كل مقال يُكتب من مصادر منشورة ومذكورة في نهايته. تُحدَّث الصفحات عند إضافة مقالات جديدة.</p>
</footer>
</body>
</html>
`;

const minutes = (html) => Math.max(2, Math.round(html.replace(/<[^>]+>/g,' ').trim().split(/\s+/).length / 180));

const articles = [];
for (const f of (await readdir(CONTENT_DIR)).filter(f => f.endsWith('.json'))) {
  const data = JSON.parse(await readFile(path.join(CONTENT_DIR, f), 'utf8'));
  articles.push({ ...data, file: f });
}
articles.sort((a, b) => (b.date || '').localeCompare(a.date || '') || a.file.localeCompare(b.file));

await mkdir('articles', { recursive: true });

for (const a of articles) {
  const sources = (a.sources || []).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join('\n');
  const page = `${head({ title: `${a.title} — ${SITE}`, description: a.excerpt, cssHref: '../assets/style.css' })}
<main class="wrap">
  <a class="back" href="../index.html">← كل المقالات</a>
  <article>
    <h1>${esc(a.title)}</h1>
    <p class="meta"><time datetime="${esc(a.date)}">${esc(a.dateLabel || a.date)}</time><span class="dot">•</span>قراءة ${minutes(a.body)} دقائق</p>
    ${a.body}
    ${sources ? `<section class="sources"><h2>المصادر</h2><ul>${sources}</ul></section>` : ''}
  </article>
</main>
${footer}`;
  await writeFile(path.join('articles', `${a.slug}.html`), page, 'utf8');
}

const cards = articles.map((a, i) => `
  <li class="card">
    <a class="card-link" href="articles/${esc(a.slug)}.html">
      <span class="card-num">${String(i + 1).padStart(2, '0')}</span>
      <h2 class="card-title">${esc(a.title)}</h2>
      <p class="card-excerpt">${esc(a.excerpt)}</p>
      <span class="card-meta"><time datetime="${esc(a.date)}">${esc(a.dateLabel || a.date)}</time><span class="dot">•</span>قراءة ${minutes(a.body)} دقائق</span>
    </a>
  </li>`).join('\n');

const index = `${head({ title: `${SITE} — ${TAGLINE}`, description: 'مقالات موثقة عن نادي الزمالك: تاريخه، بطولاته الأفريقية، ديربي القاهرة، أساطيره، جمهوره، وموسمه الحالي.', cssHref: 'assets/style.css' })}
<main class="wrap">
  <section class="hero">
    <p class="kicker">${esc(TAGLINE)}</p>
    <h1>حكاية القلعة البيضاء، مكتوبة بالتفاصيل</h1>
    <p class="hero-sub">ستة ملفات عن الزمالك: كيف تأسس، وكيف فاز بخمسة ألقاب أفريقية، ولماذا مباراة القمة مختلفة، ومن صنع أساطيره، وكيف غيّر جمهوره مدرجات مصر، وأين وصل الفريق في آخر موسم.</p>
  </section>
  <ul class="cards">
${cards}
  </ul>
</main>
${footer}`;
await writeFile('index.html', index, 'utf8');
console.log(`built ${articles.length} articles + index.html`);
