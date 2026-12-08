// Builds the static site into ./dist from data/universe.json
import fs from 'node:fs';
import path from 'node:path';
import { gradeAll, PILLARS, WEIGHTS, CUTS, BENCH, BENCH_DEFAULT, GRADE_VERSION } from './grade.mjs';

const SITE = 'https://everythingetfs.com';
const GA = process.env.GA_ID || '';
const OUT = 'dist';
const U = JSON.parse(fs.readFileSync('data/universe.json', 'utf8'));
const UPDATED = new Date(U.updated);
const UPD = UPDATED.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' });
let GRADES = {};
try { GRADES = JSON.parse(fs.readFileSync('data/grades.json', 'utf8')); } catch (e) {}

/* ---------------- helpers ---------------- */
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pct = (v, d = 1) => v == null || !isFinite(v) ? '—' : (v > 0 ? '+' : '') + v.toFixed(d) + '%';
const cls = v => v == null ? '' : v >= 0 ? 'up' : 'dn';
const money = v => v == null ? '—' : '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const slug = s => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const fmtDate = t => new Date(t * 1000).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
function write(rel, html) { const p = path.join(OUT, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, html); }
function spark(a, w, h, col, fill) {
  if (!a || a.length < 2) return '';
  const mn = Math.min(...a), mx = Math.max(...a), r = (mx - mn) || 1;
  const p = a.map((v, i) => `${(i / (a.length - 1) * w).toFixed(1)},${(h - 2 - (v - mn) / r * (h - 4)).toFixed(1)}`).join(' ');
  const ar = fill ? `<polygon points="0,${h} ${p} ${w},${h}" fill="${fill}"/>` : '';
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width:100%;height:${h}px;display:block" aria-hidden="true">${ar}<polyline fill="none" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke" points="${p}"/></svg>`;
}

/* ---------------- issuer + category ---------------- */
const ISSUERS = [['iShares', 'iShares'], ['Vanguard', 'Vanguard'], ['Schwab', 'Schwab'], ['SPDR', 'State Street'], ['State Street', 'State Street'], ['Invesco', 'Invesco'], ['JPMorgan', 'JPMorgan'], ['J.P. Morgan', 'JPMorgan'], ['Global X', 'Global X'], ['VanEck', 'VanEck'], ['ProShares', 'ProShares'], ['Direxion', 'Direxion'], ['First Trust', 'First Trust'], ['FT ', 'First Trust'], ['FT Vest', 'First Trust'], ['WisdomTree', 'WisdomTree'], ['ARK', 'ARK Invest'], ['NEOS', 'NEOS'], ['Neos', 'NEOS'], ['Roundhill', 'Roundhill'], ['YieldMax', 'YieldMax'], ['Amplify', 'Amplify'], ['Defiance', 'Defiance'], ['GraniteShares', 'GraniteShares'], ['Simplify', 'Simplify'], ['Pacer', 'Pacer'], ['Franklin', 'Franklin Templeton'], ['Fidelity', 'Fidelity'], ['Dimensional', 'Dimensional'], ['Avantis', 'Avantis'], ['Goldman Sachs', 'Goldman Sachs'], ['Xtrackers', 'Xtrackers'], ['Capital Group', 'Capital Group'], ['T. Rowe Price', 'T. Rowe Price'], ['T. Rowe', 'T. Rowe Price'], ['Innovator', 'Innovator'], ['Leverage Shares', 'Leverage Shares'], ['Tradr', 'Tradr'], ['T-REX', 'REX Shares'], ['REX', 'REX Shares'], ['Northern Trust', 'Northern Trust'], ['FlexShares', 'Northern Trust'], ['PGIM', 'PGIM'], ['AllianzIM', 'Allianz'], ['Calamos', 'Calamos'], ['Harbor', 'Harbor'], ['MicroSectors', 'MicroSectors'], ['Nuveen', 'Nuveen'], ['KraneShares', 'KraneShares'], ['American Century', 'American Century'], ['Virtus', 'Virtus'], ['AB ', 'AllianceBernstein'], ['Columbia', 'Columbia'], ['VictoryShares', 'Victory Capital'], ['Hartford', 'Hartford'], ['BNY Mellon', 'BNY Mellon'], ['PIMCO', 'PIMCO'], ['TrueShares', 'TrueShares'], ['NYLI', 'New York Life'], ['ALPS', 'ALPS'], ['BondBloxx', 'BondBloxx'], ['Cambria', 'Cambria'], ['Janus', 'Janus Henderson'], ['John Hancock', 'John Hancock'], ['Aptus', 'Aptus'], ['Principal', 'Principal'], ['Corgi', 'Corgi'], ['Grayscale', 'Grayscale'], ['Bitwise', 'Bitwise'], ['Kurv', 'Kurv'], ['Tuttle', 'Tuttle Capital'], ['TappAlpha', 'TappAlpha'], ['Rex', 'REX Shares'], ['Strive', 'Strive'], ['Sprott', 'Sprott'], ['Range', 'Range'], ['Themes', 'Themes'], ['Matthews', 'Matthews'], ['Morgan Stanley', 'Morgan Stanley'], ['Eaton Vance', 'Eaton Vance'], ['Putnam', 'Putnam'], ['Thrivent', 'Thrivent'], ['Mairs', 'Mairs & Power'], ['Sterling', 'Sterling'], ['Distillate', 'Distillate'], ['Adaptive', 'Adaptive'], ['Vest', 'Vest'], ['Teucrium', 'Teucrium'], ['United States', 'USCF'], ['abrdn', 'abrdn'], ['Volatility Shares', 'Volatility Shares'], ['2x', 'Volatility Shares'], ['Intelligent', 'Intelligent'], ['Hashdex', 'Hashdex'], ['21Shares', '21Shares'], ['Canary', 'Canary'], ['Valkyrie', 'CoinShares'], ['CoinShares', 'CoinShares'], ['Franklin Templeton', 'Franklin Templeton'], ['Inspire', 'Inspire'], ['Global Beta', 'Global Beta'], ['Cboe', 'Cboe'], ['Alerian', 'Alerian'], ['Kingsbarn', 'Kingsbarn'], ['Rayliant', 'Rayliant'], ['Subversive', 'Subversive'], ['Unusual Whales', 'Unusual Whales'], ['Bancreek', 'Bancreek'], ['Liquid Strategies', 'Liquid Strategies'], ['Overlay Shares', 'Liquid Strategies'], ['IncomeShares', 'IncomeShares'], ['VistaShares', 'VistaShares'], ['Quantify', 'Quantify Funds'], ['Tema', 'Tema'], ['Aware', 'Aware'], ['Militia', 'Militia'], ['ProFunds', 'ProShares'], ['Ultra', 'ProShares']];
function issuer(name) {
  for (const [k, v] of ISSUERS) if (name.startsWith(k)) return v;
  const w = name.replace(/^The /, '').split(' ')[0].replace(/[,®]/g, '');
  return w;
}
const CATS = [
  ['option-income', 'Covered Call & Option Income', /covered call|buy-?write|option income|premium income|income strategy|weeklypay|0dte|yieldmax|enhanced income|high income|option strategy|target \d+|income blast|autocallable|put ?write/i],
  ['leveraged', 'Leveraged & Inverse', /\b(1\.25x|1\.5x|1\.75x|2x|3x|-1x|-2x|-3x|ultra|ultrapro|inverse|bear|bull|leveraged|daily target|short)\b/i],
  ['crypto', 'Crypto & Bitcoin', /bitcoin|ether(eum)?\b|crypto|solana|xrp|blockchain|digital asset|litecoin|dogecoin|avalanche|cardano|polkadot|sui\b|chainlink/i],
  ['buffer', 'Buffer & Defined Outcome', /buffer|defined outcome|structured outcome|\bfloor\b|accelerated|barrier|max buffer|defined protection|protect/i],
  ['bonds', 'Bonds & Fixed Income', /bond|treasury|t-bill|fixed income|municipal|\bmuni|credit|duration|\bclo\b|mortgage|aggregate|corporate|tips\b|floating rate|government|ultra-?short|money market|cash|loan|securitized|income opportunit|preferred|convertible|\baaa\b|\bmbs\b/i],
  ['commodities', 'Commodities & Gold', /gold|silver|\boil\b|crude|commodit|natural gas|copper|platinum|palladium|agricultur|metals|grain|wheat|corn/i],
  ['real-estate', 'Real Estate & REITs', /real estate|reit|realty|homebuild|infrastructure/i],
  ['dividend', 'Dividend', /dividend|income|yield|aristocrat|payer|distribution/i],
  ['international', 'International', /international|emerging|europe|japan|china|india|developed|ex-?us|ex-u\.s|global|world|asia|brazil|korea|taiwan|latin|canada|mexico|eafe|acwi|pacific|germany|united kingdom|\buk\b|africa|vietnam|frontier|saudi|israel|australia|swiss|france|italy|spain/i],
  ['tech-ai', 'Tech & AI', /technolog|\btech\b|semiconductor|\bai\b|artificial intelligence|robot|cyber|cloud|software|internet|innovation|nasdaq-?100|fintech|\b5g\b|data center|quantum|space|digital|autonomous|electric vehicle|\bev\b|machine/i],
  ['sector', 'Sector', /energy|health|financial|utilit|industrial|material|consumer|biotech|pharma|\bbank|insurance|aerospace|defense|transport|retail|media|communication|telecom|medical|water|clean|solar|uranium|nuclear|lithium|battery|cannabis|gaming|sports|travel|airline/i],
  ['small-mid', 'Small & Mid Cap', /small[- ]cap|mid[- ]cap|russell 2000|smallcap|midcap|micro[- ]cap|s&p 600|s&p 400|\bsmid\b/i],
  ['growth', 'Growth', /growth|momentum/i],
  ['value', 'Value', /value|quality|equal weight|low volatility|minimum volatility|min vol|factor|multifactor/i],
  ['core', 'Core Index', /s&p 500|total (stock )?market|total stock|large[- ]cap|russell 1000|\b500\b|core|dow jones|broad|index|nasdaq[- ]?100|\bqqq\b/i],
];
const CAT_INFO = {
  'option-income': 'ETFs that sell options (covered calls, put writes and similar strategies) on stocks or indexes to generate high monthly or weekly income.',
  'leveraged': 'ETFs that aim for a multiple (like 2x or 3x) or the inverse of a stock or index over a single day. Built for short-term trading, not buy-and-hold.',
  'crypto': 'ETFs that hold Bitcoin, Ether and other digital assets, or the companies and futures tied to them.',
  'buffer': 'Defined outcome ETFs that cap upside in exchange for a buffer against a set amount of losses over a set period.',
  'bonds': 'Treasury, corporate, municipal, preferred and other income-focused fixed income ETFs, including T-bill and cash-like funds.',
  'commodities': 'ETFs that track gold, silver, oil, natural gas, agriculture and other commodities.',
  'real-estate': 'REIT and real estate ETFs, plus infrastructure and homebuilder funds.',
  'dividend': 'ETFs that focus on dividend-paying stocks: high yield, dividend growth, aristocrats and income equity funds.',
  'international': 'ETFs that invest outside the U.S.: developed markets, emerging markets, single countries and global funds.',
  'tech-ai': 'Technology, semiconductor, AI, robotics, cybersecurity, cloud and other innovation ETFs.',
  'sector': 'ETFs that target a single sector or industry, from energy and health care to banks, utilities and clean energy.',
  'small-mid': 'Small cap and mid cap U.S. stock ETFs.',
  'growth': 'ETFs that focus on fast-growing companies and momentum stocks.',
  'value': 'Value, quality, equal-weight, low-volatility and other factor ETFs.',
  'core': 'Broad market index ETFs: S&P 500, total market and large cap core funds.',
  'thematic': 'Thematic, active and specialty ETFs that do not fit a single category.',
};
function category(name) { for (const [id, , re] of CATS) if (re.test(name)) return id; return 'thematic'; }
const CAT_NAME = Object.fromEntries([...CATS.map(c => [c[0], c[1]]), ['thematic', 'Thematic & Other']]);
const freq = n => n >= 40 ? 'Weekly' : n >= 10 ? 'Monthly' : n >= 3 ? 'Quarterly' : n === 2 ? 'Semi-annually' : n === 1 ? 'Annually' : null;
const POP = ['VOO', 'SPY', 'QQQ', 'SCHD', 'VTI', 'JEPI', 'JEPQ', 'IBIT', 'SMH', 'VIG', 'IVV', 'QQQM', 'VYM', 'DGRO', 'SCHG', 'VUG', 'GLD', 'TLT', 'IWM', 'VXUS', 'BND', 'AGG', 'SPYI', 'QQQI', 'GPIX', 'DIVO', 'ARKK', 'XLE', 'XLK', 'VNQ', 'SGOV', 'BIL', 'JEPQ', 'MSTY', 'ULTY', 'SOXL', 'TQQQ', 'VGT', 'SCHX', 'HDV', 'NOBL', 'SPLG', 'VEA', 'VWO', 'COWZ', 'DIA', 'XLF', 'XLV', 'ETHA', 'FBTC'];

/* ---------------- enrich ---------------- */
const ALL = U.etfs.filter(e => e.price).map(e => {
  const name = (e.ln && e.ln.length > 6 ? e.ln : e.name).replace(/\s+/g, ' ').trim();
  const y = e.price && e.ttm ? e.ttm / e.price * 100 : null;
  const young = e.ft && (Date.now() / 1000 - e.ft) < 330 * 86400;
  const gr = GRADES[e.s];
  return { ...e, name, i: issuer(name), c: category(name), y: y && y < 400 ? y : null, f: freq(e.npay || 0), young, tg: gr || null, g: null, pop: POP.includes(e.s) ? 50 - POP.indexOf(e.s) * .5 : 0 };
});
/* ---------------- EverythingETFs Grade (re-graded weekly) ---------------- */
let EGF = null;
try { EGF = JSON.parse(fs.readFileSync('data/ee-grades.json', 'utf8')); } catch (e) {}
const regrade = process.env.FORCE_GRADE || !EGF || EGF.v !== GRADE_VERSION || (Date.now() - Date.parse(EGF.graded)) > 6.5 * 86400000;
if (regrade) { EGF = { v: GRADE_VERSION, graded: new Date().toISOString(), grades: gradeAll(ALL, (EGF && EGF.grades) || {}) }; fs.mkdirSync('data', { recursive: true }); fs.writeFileSync('data/ee-grades.json', JSON.stringify(EGF)); console.log('re-graded', Object.keys(EGF.grades).length); }
const EG = EGF.grades;
const GRADED_ON = new Date(EGF.graded).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' });
ALL.forEach(e => { e.eg = EG[e.s] || { nr: 'Not graded yet.' }; e.g = e.eg.g || null; e.sc = e.eg.sc ?? null; });
const RATED = ALL.filter(e => e.g).sort((a, b) => b.sc - a.sc);
RATED.forEach((e, i) => { e.rk = i + 1; e.beat = Math.round((1 - (i + 0.5) / RATED.length) * 100); });
{ const rc = {}; RATED.forEach(e => { rc[e.c] = (rc[e.c] || 0) + 1; e.crk = rc[e.c]; }); ALL.forEach(e => { e.cn_rated = rc[e.c] || 0; }); }
const BY = Object.fromEntries(ALL.map(e => [e.s, e]));
const GUIDES = JSON.parse(fs.readFileSync('content/guides.json', 'utf8'));
const readMin = h => Math.max(2, Math.round(h.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length / 220));
const pDate = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
let POSTS = JSON.parse(fs.readFileSync('content/blog.json', 'utf8'));
try { const rem = JSON.parse(fs.readFileSync('data/blog-remote.json', 'utf8')); const have = new Set(POSTS.map(p => p.slug)); for (const p of rem) if (p && p.slug && p.html && !have.has(p.slug)) POSTS.push(p); } catch (e) {}
POSTS = POSTS.filter(p => p.date <= new Date().toISOString().slice(0, 10)).sort((a, b) => b.date.localeCompare(a.date));

const N = ALL.length;
const byCat = {}; ALL.forEach(e => (byCat[e.c] = byCat[e.c] || []).push(e));
const byIss = {}; ALL.forEach(e => (byIss[e.i] = byIss[e.i] || []).push(e));
const ISS_LIST = Object.entries(byIss).filter(([, a]) => a.length >= 3).sort((a, b) => b[1].length - a[1].length);
const issSlug = Object.fromEntries(ISS_LIST.map(([n]) => [n, slug(n)]));
const CAT_ICON = {
  dividend: '<path d="M12 3v18M16.5 7.5c0-1.7-2-3-4.5-3s-4.5 1.3-4.5 3 2 2.6 4.5 3 4.5 1.3 4.5 3-2 3-4.5 3-4.5-1.3-4.5-3"/>',
  'option-income': '<path d="M4 17l5-5 4 4 7-8"/><path d="M15 8h5v5"/>',
  core: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>',
  growth: '<path d="M4 20h16"/><path d="M7 16v-4M12 16V8M17 16V5"/>',
  'tech-ai': '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
  bonds: '<rect x="4" y="6" width="16" height="12" rx="2"/><path d="M4 10h16M8 14h4"/>',
  international: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.3 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.3-3.5-8.5s1-6 3.5-8.5z"/>',
  crypto: '<path d="M9 5v14M13 5v2M13 17v2M7 7h7a2.5 2.5 0 010 5H7M7 12h8a2.5 2.5 0 010 5H7"/>',
  sector: '<path d="M12 3v9h9"/><path d="M20.5 15A9 9 0 119 3.5"/>',
  value: '<path d="M3 12l9-9 9 9-9 9z"/><path d="M12 8v8M8 12h8"/>',
  'small-mid': '<rect x="4" y="12" width="6" height="8" rx="1"/><rect x="14" y="6" width="6" height="14" rx="1"/>',
  'real-estate': '<path d="M4 11l8-6 8 6v9H4z"/><path d="M10 20v-5h4v5"/>',
  commodities: '<path d="M6 18h12l-2-8H8z"/><path d="M9 10V7a3 3 0 016 0v3"/>',
  buffer: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
  leveraged: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  thematic: '<path d="M12 3l2.6 5.5 6 .8-4.4 4.1 1.1 6L12 16.6 6.7 19.4l1.1-6L3.4 9.3l6-.8z"/>'
};
const ci = c => `<i><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${CAT_ICON[c] || CAT_ICON.thematic}</svg></i>`;
const CAT_ORDER = ['dividend', 'option-income', 'core', 'growth', 'tech-ai', 'bonds', 'international', 'crypto', 'sector', 'value', 'small-mid', 'real-estate', 'commodities', 'buffer', 'leveraged', 'thematic'];

/* ---------------- layout ---------------- */
const ICON = {
  search: '<path d="M21 21l-5-5"/><circle cx="10.5" cy="10.5" r="7"/><path d="M7.5 9.5c.6-1.4 1.8-2.3 3.3-2.4"/>',
  compare: '<rect x="3" y="5" width="7" height="15" rx="2"/><rect x="14" y="3" width="7" height="17" rx="2"/><path d="M6.5 9v7M17.5 7v9"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12.5l2.4 2.4 4.6-5"/>',
  book: '<path d="M4 5.5C6 4 9 4 12 6c3-2 6-2 8-.5V19c-2-1.5-5-1.5-8 .5-3-2-6-2-8-.5z"/><path d="M12 6v13.5"/>',
};
const SVG_S = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
function head({ title, desc, canon, extra = '', ld = '' }) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${canon}">
<meta property="og:type" content="website"><meta property="og:site_name" content="EverythingETFs"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${canon}"><meta property="og:image" content="${SITE}/assets/og.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#E9F7EF">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css?v=${UPDATED.getTime()}">
${GA ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA}');</script>` : ''}
${ld ? `<script type="application/ld+json">${ld}</script>` : ''}${extra}</head><body>`;
}
function nav() {
  return `<nav class="top"><a class="logo" href="/"><i></i>everythingetfs</a><div class="nl"><a href="/etfs" class="hide-m">Directory</a><a href="/categories" class="hide-m">Categories</a><a href="/compare" class="hide-m">Compare</a><a href="/top-rated" class="hide-m">Top Rated</a><a href="/guides" class="hide-m">Guides</a><a href="/blog" class="hide-m">Blog</a><div class="srch">${SVG_S}<input data-search placeholder="Search any ETF…" aria-label="Search ETFs"></div><a class="k" href="/etfs">All ETFs</a></div></nav>`;
}
function blobs(set) {
  const S = { a: [[260, 160, 'right:-50px;top:110px'], [170, 105, 'right:120px;top:160px']], b: [[300, 180, 'right:-60px;top:140px'], [200, 120, 'right:90px;top:200px'], [280, 170, 'left:-80px;top:420px'], [170, 110, 'left:120px;top:470px']], f: [[300, 180, 'left:-60px;bottom:-40px'], [260, 160, 'right:-40px;bottom:-30px']] };
  return (S[set] || []).map(b => `<div class="blob" style="width:${b[0]}px;height:${b[1]}px;${b[2]}"></div>`).join('');
}
function foot() {
  const topCats = CAT_ORDER.slice(0, 6).map(c => `<a href="/category/${c}">${CAT_NAME[c]}</a>`).join('');
  const topIss = ISS_LIST.slice(0, 6).map(([n]) => `<a href="/issuer/${issSlug[n]}">${esc(n)}</a>`).join('');
  return `<footer class="foot">${blobs('f')}<div class="w"><div class="sub2"><div><b>Get 7 free ETF picks</b><p>Our favorite ETFs for growth and income, straight to your inbox.</p></div><form data-ml="footer"><input type="email" placeholder="Your email" aria-label="Email"><button>Send my picks</button></form></div>
<div class="fcol"><div><a class="logo" href="/"><i></i>everythingetfs</a><p>The encyclopedia for every U.S.-listed exchange-traded fund. ${N.toLocaleString()} ETFs, updated daily.</p></div>
<div><h5>Explore</h5><a href="/etfs">ETF Directory</a><a href="/categories">Categories</a><a href="/issuers">Issuers</a><a href="/new-etfs">New ETFs</a><a href="/compare">Compare ETFs</a></div>
<div><h5>Categories</h5>${topCats}</div><div><h5>Issuers</h5>${topIss}</div>
<div><h5>Company</h5><a href="/top-rated">Top-rated ETFs</a><a href="/methodology">Grading methodology</a><a href="/guides">Guides</a><a href="/about">About</a><a href="/advertise">Advertise</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></div></div>
<div class="legal">© ${new Date().getFullYear()} EverythingETFs.com · Data updated ${UPD}. Prices and dividends are from public market data and may be delayed or inaccurate. Yields shown are trailing 12-month distributions divided by price. For educational purposes only. Nothing here is financial advice or a recommendation to buy or sell any security.</div></div></footer>
<script src="/assets/globe.js" defer></script><script src="/assets/app.js?v=${UPDATED.getTime()}" defer></script></body></html>`;
}
const page = (o, body) => head(o) + body + foot();
function gcls(g) { return !g ? '' : g[0] === 'A' ? '' : g[0].toLowerCase(); }
function rowHTML(e, i) {
  return `<tr><td><div class="tk"><span class="lg">${e.s}</span><div><b><a href="/etf/${e.s.toLowerCase()}">${e.s}</a></b><small>${esc(e.name)}</small></div></div></td><td class="hm" style="text-align:left;color:#56625B;font-size:13px">${esc(e.i)}</td><td>${money(e.price)}</td><td class="hm ${cls(e.chg)}">${pct(e.chg, 2)}</td><td class="${cls(e.r1)}">${pct(e.r1)}</td><td>${e.y ? e.y.toFixed(2) + '%' : '—'}</td><td class="hm" style="width:110px">${spark(e.w ? e.w.slice(-52) : null, 110, 30, (e.r1 || 0) >= 0 ? '#13804A' : '#D9381E')}</td></tr>`;
}
const TH = '<thead><tr><th>ETF</th><th class="hm" style="text-align:left">Issuer</th><th>Price</th><th class="hm">Today</th><th>1-Year</th><th>Yield</th><th class="hm">Trend</th></tr></thead>';
function tile(e) {
  return `<a class="tile" href="/etf/${e.s.toLowerCase()}"><div class="th"><b>${e.s}</b><span class="${cls(e.r1)}">${pct(e.r1)}</span></div><small>${esc(e.name)}</small><div class="px">${money(e.price)}</div>${spark(e.w ? e.w.slice(-52) : null, 200, 50, '#0F1A14')}<div class="tf2"><span>${e.y ? 'Yield ' + e.y.toFixed(2) + '%' : 'No dividend'}</span><span>1Y</span></div></a>`;
}
function li(e, val) { return `<a href="/etf/${e.s.toLowerCase()}"><span class="lg">${e.s}</span><div><b>${e.s}</b><small>${esc(e.name)}</small></div><em class="${val[1]}">${val[0]}</em></a>`; }

const bigMoney = v => v >= 1e12 ? '$' + (v / 1e12).toFixed(2) + 'T' : v >= 1e9 ? '$' + (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? '$' + (v / 1e6).toFixed(1) + 'M' : '$' + Math.round(v / 1e3) + 'K';

/* ---------------- grade card ---------------- */
const PNAME = Object.fromEntries(PILLARS);
const gcl = g => !g ? '' : g[0] === 'A' ? 'ga' : g[0] === 'B' ? 'gb' : g[0] === 'C' ? 'gc' : g[0] === 'D' ? 'gd' : 'gf';
const winTxt = w => w >= 4.75 ? '5 years' : w >= 1.95 ? `${w.toFixed(1)} years (since launch)` : 'since launch';
function gradeWhy(e) {
  const x = e.eg; if (!x || !x.p) return [];
  const out = [];
  if (x.ex != null && x.bench && x.bench !== e.s) out.push(`${x.ex >= 0 ? 'Beat' : 'Trailed'} ${x.bench} by ${Math.abs(x.ex).toFixed(1)} points a year on total return over ${winTxt(x.win)} (${x.tr.toFixed(1)}% vs. ${x.btr.toFixed(1)}%).`);
  else if (x.bench === null && (BENCH[e.c] || BENCH_DEFAULT) === e.s) out.push(`This is our ${CAT_NAME[e.c].toLowerCase()} benchmark: ${x.tr.toFixed(1)}% a year total return over ${winTxt(x.win)}.`);
  const P = x.p, W = x.w;
  const ks = Object.keys(P).filter(k => P[k] != null && W[k] > 0);
  const strong = ks.filter(k => P[k] >= 75).sort((a, b) => P[b] - P[a]).slice(0, 2);
  const weak = ks.filter(k => P[k] <= 40).sort((a, b) => P[a] - P[b]).slice(0, 2);
  const say = { perf: 'returns', income: 'income quality', risk: 'downside protection', cost: 'low fees', tax: 'tax efficiency', liq: 'easy, cheap trading', size: 'size and track record' };
  if (strong.length) out.push(`Strongest: ${strong.map(k => say[k]).join(' and ')}.`);
  if (weak.length) out.push(`Holding it back: ${weak.map(k => k === 'cost' ? 'higher fees' : k === 'perf' ? 'returns' : k === 'liq' ? 'thin trading volume' : k === 'risk' ? 'bigger drops in bad markets' : say[k]).join(' and ')}.`);
  if (x.dcap != null && x.bench && x.bench !== e.s && x.dcap >= 0) out.push(`In weeks ${x.bench} fell, ${e.s} fell ${x.dcap < 95 ? 'less' : x.dcap > 105 ? 'more' : 'about the same'}: ${x.dcap}% of the drop on average.`);
  if (x.wr != null && x.bench !== e.s) out.push(`Beat or matched ${x.bench} in ${x.wr}% of rolling 12-month periods.`);
  if (x.look) out.push(`Moves almost exactly like ${x.bench} (${(x.corr * 100).toFixed(0)}% correlation) but charges more, so it loses points on value.`);
  if (x.dg != null && W.income >= 25) out.push(`Dividend ${x.dg >= 0 ? 'growth' : 'change'}: ${x.dg >= 0 ? '+' : ''}${x.dg.toFixed(1)}% a year${x.cuts ? `, with ${x.cuts} payout cut${x.cuts > 1 ? 's' : ''} of 20%+` : ''}.`);
  return out;
}
function gradeCard(e) {
  const x = e.eg;
  if (!x || !x.g) return `<div class="card gcard"><div class="gch"><div class="gbig gnr">NR</div><div><h3>EverythingETFs Grade</h3><p class="gsub">Not rated. ${esc(x && x.nr || '')}</p><a class="gm" href="/methodology">How we grade ETFs →</a></div></div></div>`;
  const rows = PILLARS.filter(([k]) => x.w[k] > 0 && x.p[k] != null).map(([k, n]) => `<div class="gp"><span>${n}<em>${x.w[k]}%</em></span><i><b class="${x.p[k] >= 70 ? 'hi' : x.p[k] >= 45 ? 'md' : 'lo'}" style="width:${Math.max(3, x.p[k])}%"></b></i><strong>${x.p[k]}</strong></div>`).join('');
  return `<div class="card gcard"><div class="gch"><div class="gbig ${gcl(x.g)}">${x.g}</div><div><h3>EverythingETFs Grade</h3><p class="gsub"><b>${x.sc.toFixed(0)}/100</b> · better than ${e.beat}% of graded ETFs · #${e.crk} of ${e.cn_rated} in ${CAT_NAME[e.c]}</p></div></div>
<div class="gps">${rows}</div>
<ul class="gwhy">${gradeWhy(e).map(t => `<li>${t}</li>`).join('')}</ul>
<div class="gft"><span>Graded ${GRADED_ON} · updated weekly · ${x.style === 'income' ? 'income' : 'growth'} weighting</span><a class="gm" href="/methodology">How we grade →</a></div></div>`;
}

/* ---------------- data files ---------------- */
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT + '/data', { recursive: true });
const MIN = ALL.map(e => ({ s: e.s, n: e.name, i: e.i, c: e.c, cn: CAT_NAME[e.c], p: e.price ? +e.price.toFixed(2) : null, chg: e.chg != null ? +e.chg.toFixed(2) : null, r1: e.r1 != null ? +e.r1.toFixed(1) : null, r3: e.r3 != null ? +e.r3.toFixed(1) : null, r5: e.r5 != null ? +e.r5.toFixed(1) : null, y: e.y ? +e.y.toFixed(2) : null, f: e.f, g: e.g, ft: e.ft, sc: e.sc ?? undefined, a: e.aum ? Math.round(e.aum / 1e5) / 10 : undefined, er: e.er ?? undefined, pop: e.pop || undefined, sp: e.w ? e.w.slice(-52).filter((_, i) => i % 2 === 0) : [] }));
fs.writeFileSync(OUT + '/data/etfs.json', JSON.stringify({ updated: U.updated, etfs: MIN }));

/* ---------------- home ---------------- */
{
  const tiles = ['SCHD', 'QQQ', 'VOO', 'JEPQ'].filter(t => BY[t]).map(t => tile(BY[t])).join('');
  const sane = ALL.filter(e => e.price > 5 && !e.young);
  const hy = sane.filter(e => e.y && e.c !== 'leveraged' && e.npay >= 10 && e.y < 150).sort((a, b) => b.y - a.y).slice(0, 6);
  const gain = sane.filter(e => e.r1 != null && e.c !== 'leveraged' && !/2x|3x|1\.5x|1\.25x/i.test(e.name) && e.r1 < 400).sort((a, b) => b.r1 - a.r1).slice(0, 6);
  const newl = ALL.filter(e => e.ft).sort((a, b) => b.ft - a.ft).slice(0, 6);
  const cats = CAT_ORDER.slice(0, 12).map(c => `<a class="cat" href="/category/${c}">${ci(c)}<b>${CAT_NAME[c]}</b><span>${(byCat[c] || []).length.toLocaleString()} ETFs</span></a>`).join('');
  const feats = [['search', 'Every ETF, one search', `All ${N.toLocaleString()} U.S.-listed ETFs, searchable by ticker, name or issuer.`], ['compare', 'Compare side by side', 'Line up any funds on yield, returns, payout frequency and more.'], ['shield', 'Honest data', 'Price, dividends and returns pulled fresh every day, no marketing spin.'], ['book', 'Plain-English guides', 'Explainers for every type of ETF, from covered calls to buffers.']].map(([i, t, d]) => `<div class="ft"><svg viewBox="0 0 24 24" width="62" height="62" fill="none" stroke="#0F1A14" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${ICON[i]}</svg><b>${t}</b><p>${d}</p></div>`).join('');
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'EverythingETFs', url: SITE, potentialAction: { '@type': 'SearchAction', target: SITE + '/etfs?q={q}', 'query-input': 'required name=q' } });
  const S = BY.SCHD, Q = BY.QQQI;
  const GLOBE_TK = (() => { const a = ALL.filter(e => e.aum && e.price > 3).sort((x, y) => y.aum - x.aum).slice(0, 250).map(e => e.s); let s = 20261208; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.join(' '); })();
  write('index.html', page({ title: 'EverythingETFs: Every U.S. ETF in One Place', desc: `Research all ${N.toLocaleString()} U.S.-listed ETFs in one place. Prices, dividend yields, returns, payout schedules and side-by-side comparisons, updated daily.`, canon: '/', ld },
    `<div class="hero" style="padding-bottom:30px">${blobs('b')}${nav()}
<div class="hc"><h1 class="big">Every ETF on earth.<br>One place.</h1><p class="lede">Every U.S.-listed ETF with prices, yields, returns and payout schedules, compared and explained in plain English. Free.</p>
<div class="bs"><input data-search placeholder="Search SCHD, QQQ or &ldquo;covered call&rdquo;" aria-label="Search ETFs"><button class="k">Search</button></div>
<div class="note"><i></i>${N.toLocaleString()} ETFs tracked · updated ${UPD}</div></div>
<div class="gw"><canvas id="globe" aria-label="Spinning globe of ETF tickers. Drag to spin it, click a ticker to open that fund." data-tk="${GLOBE_TK}"></canvas><div class="ghint">Drag to spin · <span class="hv">click</span><span class="tp">tap</span> any ticker</div>${S ? `<a class="chip" href="/etf/schd" style="left:-120px;top:120px"><b>SCHD</b><span class="${cls(S.r1)}">${pct(S.r1)} past year</span></a>` : ''}${Q && Q.y ? `<a class="chip" href="/etf/qqqi" style="right:-110px;top:310px"><b>QQQI</b>${Q.y.toFixed(1)}% yield</a>` : ''}</div></div>
<div class="w"><div class="feats">${feats}</div>
<div class="bar" style="margin-top:30px"><div><b>Run an ETF? Sponsor EverythingETFs</b><p>One exclusive partner across every page of the site.</p></div><a class="k" href="/advertise">See sponsorship</a></div>
<div class="stats"><div><b>${N.toLocaleString()}</b><span>U.S. ETFs tracked</span></div><div><b>${ISS_LIST.length}+</b><span>issuers covered</span></div><div><b>${CAT_ORDER.length}</b><span>categories to browse</span></div></div>
<div class="beg"><div class="begl"><span class="gt">New to ETFs?</span><h2>Start here. No finance degree needed.</h2><p>I started investing with no background at all. These short guides are the ones I wish I'd had: what an ETF is, where to buy one, and how to put your first dollars to work.</p><a class="k" href="/guides">Browse all guides</a></div><ol class="begs">${GUIDES.filter(g => g.section === 'Start here').slice(0, 4).map((g, i) => `<li><a href="/guides/${g.slug}"><i>${i + 1}</i><b>${esc(g.title.split(':')[0])}</b><em>${readMin(g.html)} min</em></a></li>`).join('')}</ol></div>
${POSTS.length ? `<div class="sec"><div class="sh"><h2>Today's ETF breakdown</h2><p>One fund a day, explained like a friend would.</p></div><a class="card blead" href="/blog/${POSTS[0].slug}"><span class="gt">${esc(POSTS[0].tag || 'ETF of the Day')} · ${pDate(POSTS[0].date)}</span><h2>${esc(POSTS[0].title)}</h2><p>${esc(POSTS[0].desc)}</p><span class="b2" style="display:inline-block;margin-top:14px">Read today's post →</span></a><p style="text-align:center;margin-top:18px"><a class="b2" href="/blog">See every post →</a></p></div>` : ''}
<div class="sec"><div class="sh"><h2>Most popular right now</h2><p>Live prices, yields and 1-year returns.</p></div><div class="tiles">${tiles}</div></div>
<a class="ad h" href="/advertise"><span>Advertise your ETF here</span><b>Become the exclusive sponsor of EverythingETFs →</b></a>
<div class="sec"><div class="three">
<div class="card"><div class="sh2"><h2 style="font-size:20px">Highest yields</h2><a href="/category/option-income">See all</a></div><div class="lst">${hy.map(e => li(e, [e.y.toFixed(1) + '%', 'up'])).join('')}</div></div>
<div class="card"><div class="sh2"><h2 style="font-size:20px">Top 1-year returns</h2><a href="/etfs?sort=r1">See all</a></div><div class="lst">${gain.map(e => li(e, [pct(e.r1), cls(e.r1)])).join('')}</div></div>
<div class="card"><div class="sh2"><h2 style="font-size:20px">Newest ETFs</h2><a href="/new-etfs">See all</a></div><div class="lst">${newl.map(e => li(e, [new Date(e.ft * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }), ''])).join('')}</div></div>
</div></div>
<div class="sec"><div class="sh"><h2>Top-rated ETFs this week</h2><p>Every ETF graded A+ to F on returns, income, risk, cost, taxes, liquidity and size. <a href="/methodology" style="color:#13804A;font-weight:700">How it works</a></p></div><div class="trg">${RATED.filter(e => e.aum > 1e9).slice(0, 12).map(e => `<a href="/etf/${e.s.toLowerCase()}"><span class="hgr ${gcl(e.g)}" style="margin:0">${e.g}</span><div><b>${e.s}</b><small>${esc(e.name)}</small></div><em>${e.sc.toFixed(0)}</em></a>`).join('')}</div><p style="text-align:center;margin-top:18px"><a class="b2" href="/top-rated">See all top-rated ETFs →</a></p></div>
<div class="sec"><div class="sh"><h2>Browse by category</h2><p>From dividend payers to Bitcoin funds.</p></div><div class="cats">${cats}</div><p style="text-align:center;margin-top:18px"><a class="b2" href="/categories">All categories →</a></p></div>
<div class="sec"><div class="sh"><h2>Browse by issuer</h2><p>Every fund family, from Vanguard to the newest launch shops.</p></div><div class="pills" style="justify-content:center">${ISS_LIST.slice(0, 24).map(([n, a]) => `<a href="/issuer/${issSlug[n]}">${esc(n)}<em>${a.length}</em></a>`).join('')}</div></div>
</div>`));
}

/* ---------------- directory ---------------- */
function dirPage(rel, { title, desc, h1, lede, crumb, cat = '', iss = '', ssr = [] }) {
  const catOpts = `<option value="">All categories</option>` + CAT_ORDER.map(c => `<option value="${c}"${c === cat ? ' selected' : ''}>${CAT_NAME[c]}</option>`).join('');
  write(rel, page({ title, desc, canon: '/' + rel.replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '') },
    `<div class="hero">${blobs('a')}${nav()}<div class="w ph"><div class="crumb">${crumb}</div><h1>${esc(h1)}</h1><p>${lede}</p>
<div class="bs" style="margin:22px 0 0"><input id="dq" placeholder="Filter by ticker, name or issuer" aria-label="Filter ETFs"><button class="k" type="button">Filter</button></div>
${cat || iss ? '' : `<div class="pills">${CAT_ORDER.slice(0, 10).map(c => `<a href="/category/${c}">${CAT_NAME[c]}<em>${(byCat[c] || []).length}</em></a>`).join('')}</div>`}</div></div>
<div class="w" style="margin-top:26px"><div class="lay"><div class="side">
${cat || iss ? '' : `<div class="fb"><h4>Category</h4><select id="fcat">${catOpts}</select></div>`}
<div class="fb"><h4>Pays dividends</h4>${['Weekly', 'Monthly', 'Quarterly', 'Annually'].map(f => `<label><input type="checkbox" data-f="${f}">${f}</label>`).join('')}</div>
<div class="fb"><h4>Minimum yield</h4><select id="fym"><option value="">Any</option><option>1</option><option>2</option><option>3</option><option>5</option><option>8</option><option>12</option></select></div>
<div class="fb"><h4>Graded ETFs</h4><label><input type="checkbox" id="fgr">Only show graded funds</label></div>
<a class="ad s" href="/advertise"><span>Your ETF here</span><b>Sponsor this spot →</b></a></div>
<div><div class="card" id="dir" data-cat="${cat}" data-iss="${esc(iss)}" style="padding:10px 18px"><div class="tbar"><b id="dcount">${ssr.length.toLocaleString()} ETFs</b><div class="seg"><button data-s="pop" class="on">Popular</button><button data-s="sc">Top rated</button><button data-s="y">Highest yield</button><button data-s="r1">Best 1-yr</button><button data-s="chg">Today</button><button data-s="ft">Newest</button><button data-s="s">A–Z</button></div></div>
<div class="tbw"><table class="t"><thead><tr><th>ETF</th><th class="hm" style="text-align:left">Category</th><th>Grade</th><th>Price</th><th class="hm">Today</th><th>1-Year</th><th>Yield</th><th class="hm">Trend</th></tr></thead><tbody id="dbody">${ssr.slice(0, 50).map(e => `<tr><td><div class="tk"><span class="lg">${e.s}</span><div><b><a href="/etf/${e.s.toLowerCase()}">${e.s}</a></b><small>${esc(e.name)}</small></div></div></td><td class="hm" style="text-align:left;color:#56625B;font-size:13px">${CAT_NAME[e.c]}</td><td>${e.g ? `<span class="gr ${gcls(e.g)}">${e.g}</span>` : '—'}</td><td>${money(e.price)}</td><td class="hm ${cls(e.chg)}">${pct(e.chg, 2)}</td><td class="${cls(e.r1)}">${pct(e.r1)}</td><td>${e.y ? e.y.toFixed(2) + '%' : '—'}</td><td class="hm" style="width:110px">${spark(e.w ? e.w.slice(-52) : null, 110, 30, (e.r1 || 0) >= 0 ? '#13804A' : '#D9381E')}</td></tr>`).join('')}</tbody></table></div>
<div class="pg" id="dpg"></div></div>
<noscript><p style="padding:20px">Full list: ${ssr.map(e => `<a href="/etf/${e.s.toLowerCase()}">${e.s}</a>`).join(', ')}</p></noscript>
<a class="ad h" href="/advertise" style="margin-top:22px"><span>Advertise your ETF here</span><b>Become the exclusive sponsor →</b></a></div></div></div>`));
}
const popSort = a => [...a].sort((x, y) => (y.pop || 0) - (x.pop || 0) || (y.g ? 1 : 0) - (x.g ? 1 : 0) || x.s.localeCompare(y.s));
dirPage('etfs/index.html', { title: `ETF Directory: All ${N.toLocaleString()} U.S. ETFs`, desc: `Browse, filter and sort all ${N.toLocaleString()} U.S.-listed ETFs by category, yield, returns and payout frequency.`, h1: 'The ETF Directory', lede: `${N.toLocaleString()} U.S.-listed ETFs. Filter, sort and compare every one.`, crumb: '<a href="/">Home</a> › Directory', ssr: popSort(ALL) });

/* ---------------- categories ---------------- */
for (const c of CAT_ORDER) {
  const a = byCat[c] || [];
  const ys = a.filter(e => e.y).map(e => e.y).sort((x, y) => x - y);
  const med = ys.length ? ys[Math.floor(ys.length / 2)] : null;
  dirPage(`category/${c}/index.html`, { title: `${CAT_NAME[c]} ETFs: All ${a.length} Funds Ranked (${UPDATED.getFullYear()})`, desc: `${CAT_INFO[c]} Compare all ${a.length} ${CAT_NAME[c].toLowerCase()} ETFs by yield, returns and payout schedule.`, h1: `${CAT_NAME[c]} ETFs`, lede: `${CAT_INFO[c]} ${a.length.toLocaleString()} funds${med ? `, median yield ${med.toFixed(2)}%` : ''}.`, crumb: `<a href="/">Home</a> › <a href="/categories">Categories</a> › ${CAT_NAME[c]}`, cat: c, ssr: popSort(a) });
}
write('categories/index.html', page({ title: 'ETF Categories: Browse Every Type of ETF', desc: 'Browse U.S. ETFs by category: dividend, covered call, growth, tech and AI, bonds, international, crypto, sector and more.', canon: '/categories' },
  `<div class="hero">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Categories</div><h1>ETF Categories</h1><p>Every U.S. ETF, sorted into ${CAT_ORDER.length} plain-English categories.</p></div></div>
<div class="w" style="margin-top:30px"><div class="cats">${CAT_ORDER.map(c => `<a class="cat" href="/category/${c}">${ci(c)}<b>${CAT_NAME[c]}</b><span>${(byCat[c] || []).length.toLocaleString()} ETFs</span><p style="font-size:13px;color:#56625B;margin-top:8px">${CAT_INFO[c]}</p></a>`).join('')}</div></div>`));

/* ---------------- issuers ---------------- */
for (const [n, a] of ISS_LIST) {
  dirPage(`issuer/${issSlug[n]}/index.html`, { title: `${n} ETFs: All ${a.length} Funds, Yields and Returns`, desc: `See all ${a.length} ${n} ETFs with prices, dividend yields, 1-year returns and payout schedules, updated daily.`, h1: `${n} ETFs`, lede: `All ${a.length} ETFs from ${esc(n)}, with live prices, yields and returns.`, crumb: `<a href="/">Home</a> › <a href="/issuers">Issuers</a> › ${esc(n)}`, iss: n, ssr: popSort(a) });
}
write('issuers/index.html', page({ title: 'ETF Issuers: Every Fund Family', desc: `Browse ${ISS_LIST.length}+ ETF issuers and every fund they offer.`, canon: '/issuers' },
  `<div class="hero">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Issuers</div><h1>ETF Issuers</h1><p>${ISS_LIST.length} fund families with three or more U.S.-listed ETFs.</p></div></div>
<div class="w" style="margin-top:30px"><div class="cats">${ISS_LIST.map(([n, a]) => `<a class="cat" href="/issuer/${issSlug[n]}"><b>${esc(n)}</b><span>${a.length} ETFs</span></a>`).join('')}</div></div>`));

/* ---------------- new etfs ---------------- */
{
  const a = ALL.filter(e => e.ft && e.ft > Date.now() / 1000 - 180 * 86400).sort((x, y) => y.ft - x.ft);
  write('new-etfs/index.html', page({ title: `New ETFs: Every Fund Launched in the Last 6 Months`, desc: `${a.length} new ETFs launched in the last six months, with launch dates, issuers and early performance.`, canon: '/new-etfs' },
    `<div class="hero">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › New ETFs</div><h1>New ETF Launches</h1><p>${a.length} ETFs started trading in the last six months. Newest first.</p></div></div>
<div class="w" style="margin-top:26px"><div class="card"><div class="tbw"><table class="t"><thead><tr><th>ETF</th><th class="hm" style="text-align:left">Issuer</th><th>Launched</th><th>Price</th><th class="hm">Category</th></tr></thead><tbody>${a.map(e => `<tr><td><div class="tk"><span class="lg">${e.s}</span><div><b><a href="/etf/${e.s.toLowerCase()}">${e.s}</a></b><small>${esc(e.name)}</small></div></div></td><td class="hm" style="text-align:left">${esc(e.i)}</td><td>${new Date(e.ft * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}</td><td>${money(e.price)}</td><td class="hm" style="color:#56625B">${CAT_NAME[e.c]}</td></tr>`).join('')}</tbody></table></div></div></div>`));
}


/* ---------------- top rated ---------------- */
{
  const row = (e, i) => `<tr onclick="location.href='/etf/${e.s.toLowerCase()}'" style="cursor:pointer"><td style="color:#8A948E;width:44px;text-align:left">${i + 1}</td><td style="text-align:left"><div class="tk"><span class="lg">${e.s}</span><div><b><a href="/etf/${e.s.toLowerCase()}">${e.s}</a></b><small>${esc(e.name)}</small></div></div></td><td class="hm" style="text-align:left;color:#56625B;font-size:13px">${CAT_NAME[e.c]}</td><td><span class="hgr ${gcl(e.g)}" style="margin:0;height:30px;min-width:40px;font-size:15px">${e.g}</span></td><td>${e.sc.toFixed(0)}</td><td class="hm">${e.eg.tr != null ? pct(e.eg.tr) : '—'}</td><td>${e.y ? e.y.toFixed(2) + '%' : '—'}</td><td class="hm">${e.er != null ? (+e.er).toFixed(2) + '%' : '—'}</td></tr>`;
  const head = `<thead><tr><th style="text-align:left">#</th><th style="text-align:left">ETF</th><th class="hm" style="text-align:left">Category</th><th>Grade</th><th>Score</th><th class="hm">Total return / yr</th><th>Yield</th><th class="hm">Fee</th></tr></thead>`;
  const top = RATED.slice(0, 100);
  const dist = {}; RATED.forEach(e => { const k = e.g[0]; dist[k] = (dist[k] || 0) + 1; });
  const catSecs = CAT_ORDER.filter(c => c !== 'leveraged').map(c => { const a = RATED.filter(e => e.c === c).slice(0, 10); return a.length ? `<div class="card" style="margin-top:22px" id="${c}"><div class="sh2"><h2 style="font-size:22px">Top-rated ${CAT_NAME[c]} ETFs</h2><a href="/category/${c}">All ${CAT_NAME[c]} →</a></div><div class="tbw"><table class="t">${head}<tbody>${a.map(row).join('')}</tbody></table></div></div>` : ''; }).join('');
  write('top-rated/index.html', page({ title: `Top-Rated ETFs: Every ETF Graded A+ to F (${GRADED_ON})`, desc: `The highest-rated ETFs by EverythingETFs Grade, out of ${RATED.length.toLocaleString()} graded funds. Scored on returns vs. benchmark, income, downside risk, cost, tax efficiency, liquidity and size. Updated weekly.`, canon: '/top-rated' },
    `<div class="hero">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Top Rated</div><h1>Top-Rated ETFs</h1><p>We grade ${RATED.length.toLocaleString()} U.S. ETFs from A+ to F every week. These are the best of them, overall and in every category. <a href="/methodology" style="color:#13804A;font-weight:700">See how grades work →</a></p></div></div>
<div class="w" style="margin-top:26px">
<div class="gdist">${['A', 'B', 'C', 'D', 'F'].map(k => `<div><span class="hgr ${gcl(k)}" style="margin:0">${k}</span><b>${(dist[k] || 0).toLocaleString()}</b><small>ETFs</small></div>`).join('')}<div><span class="hgr gnr" style="margin:0">NR</span><b>${(N - RATED.length).toLocaleString()}</b><small>not rated</small></div></div>
<div class="pills" style="margin-top:18px">${CAT_ORDER.filter(c => c !== 'leveraged').map(c => `<a href="#${c}">${CAT_NAME[c]}</a>`).join('')}</div>
<div class="card" style="margin-top:22px"><div class="sh2"><h2 style="font-size:22px">The 100 highest-rated ETFs</h2><span style="color:#8A948E;font-size:13px">Graded ${GRADED_ON}</span></div><div class="tbw"><table class="t">${head}<tbody>${top.map(row).join('')}</tbody></table></div></div>
${catSecs}
<p style="color:#8A948E;font-size:12.5px;margin-top:18px">Grades are a data-driven summary of past results and fund features, not a recommendation to buy or sell. Past performance does not predict future returns.</p></div>`));
}

/* ---------------- methodology ---------------- */
{
  const ex = ['VOO', 'SCHD', 'JEPQ', 'TLT'].filter(t => BY[t] && BY[t].g).map(t => BY[t]);
  const wrow = st => PILLARS.map(([k, n]) => `<td>${WEIGHTS[st][k]}%</td>`).join('');
  const body = `
<p><b>The EverythingETFs Grade</b> is a single A+ to F rating for every U.S.-listed ETF we can measure. It answers one question: <i>for an investor holding this fund today, how good has it been, and how well is it built?</i> Every fund is re-graded every week from the same data and the same rules. Nobody can pay for a grade.</p>
<p>The grade blends <b>more than 25 measurements</b> across seven pillars. This week we graded <b>${RATED.length.toLocaleString()}</b> ETFs. Another ${(N - RATED.length).toLocaleString()} are listed as <b>NR (not rated)</b>, mostly because they are less than a year old or are daily-reset leveraged and inverse funds.</p>
<h2>The seven pillars</h2>
<p>Each fund gets a 0 to 100 score on seven pillars. The pillars are weighted based on what the fund is built to do, and the weighted total becomes the letter grade.</p>
<h3>1. Performance vs. benchmark</h3>
<p>We rebuild each fund's <b>total return</b> from its weekly prices with every distribution reinvested, then annualize it over the longest window available: 5 years, or since launch for younger funds. We compare it with a benchmark fund over the exact same dates:</p>
<ul><li>U.S. stock funds, including dividend, growth, sector, thematic and covered call funds: <b>VOO</b> (S&amp;P 500)</li><li>International stock funds: <b>VXUS</b></li><li>Bond funds: <b>AGG</b></li><li>Real estate funds: <b>VNQ</b></li><li>Commodity funds: <b>DBC</b></li><li>Crypto funds: <b>IBIT</b></li></ul>
<p>This pillar blends three measurements:</p>
<ul><li><b>Excess return (50%)</b>: matching the benchmark scores 66, and each point a year above or below moves the score 4 points.</li><li><b>Category rank (25%)</b>: the fund's return percentile among funds in its own category.</li><li><b>Consistency (25%)</b>: the share of rolling 12-month periods in which the fund beat or matched its benchmark. A fund that won big once and lagged every other year does not score like a fund that wins year after year.</li></ul>
<p>Covered call funds are compared with the S&amp;P 500 on purpose: an income fund should be judged on what you actually earned, payouts included, against simply owning the index.</p>
<h3>2. Income quality</h3>
<p>For funds that pay a distribution, we look past the headline yield:</p>
<ul><li><b>Yield (30%)</b>: trailing 12-month yield, ranked against its category.</li><li><b>Sustainability (30%)</b>: the share price return over the window. A fund paying 15% while its price melts away scores poorly here. This is how we catch price decay.</li><li><b>Dividend growth (20%)</b>: compound annual growth of full calendar-year payouts over up to five years.</li><li><b>Consistency (10%)</b>: we deduct for every year the payout dropped 20% or more.</li><li><b>Payout momentum (10%)</b>: the last 12 months of payouts compared with the 12 months before.</li></ul>
<h3>3. Risk and downside protection</h3>
<p>Every fund is compared with funds in its own category, so bond funds are judged against bond funds and crypto funds against crypto funds:</p>
<ul><li><b>Return per unit of risk (40%)</b>: a Sharpe-style ratio.</li><li><b>Volatility (20%)</b>: how much the fund swings from week to week.</li><li><b>Worst drop (20%)</b>: the deepest peak-to-trough decline.</li><li><b>Downside capture (12%)</b>: in the weeks the benchmark fell, how much the fund fell on average. 70% means it took 70% of the hit.</li><li><b>Recovery (8%)</b>: how many weeks it took to climb back to its old high after the worst drop. Funds still well below that high score lowest.</li></ul>
<h3>4. Cost and value</h3>
<p>Mostly the net expense ratio: a fund charging 0.03% scores about 98, and one charging 1% scores about 45. We also check for <b>index look-alikes</b>. If a fund moves almost exactly like its benchmark (more than 97% correlated week to week) but charges 0.20% or more extra, its cost score is capped, because you could own nearly the same thing for less.</p>
<h3>5. Tax efficiency (estimated)</h3>
<p>How the fund's payouts are usually taxed in a regular brokerage account, estimated from the fund's structure and type:</p>
<ul><li>Broad stock index funds, which mostly pay qualified dividends and rarely distribute capital gains, score highest.</li><li>Covered call and option income funds, taxable bond funds and REIT funds, which mostly pay ordinary income, score lower.</li><li>Commodity funds (K-1 forms or collectibles rates) and leveraged funds score lowest.</li><li>Municipal bond funds score near the top because their income is generally federal tax-free.</li></ul>
<p>Stock funds yielding above 3% lose some points, since a bigger payout means a bigger yearly tax bill. This pillar is an estimate. Check each fund's tax documents, and in an IRA or Roth it matters much less.</p>
<h3>6. Trading and liquidity</h3>
<p>What it costs to actually get in and out. We rank each fund's <b>average daily dollar volume</b> over the last three months against every ETF (60%) and score its <b>bid-ask spread</b> (40%). A wide spread is a hidden fee you pay every time you trade.</p>
<h3>7. Size, flows and track record</h3>
<ul><li><b>Total assets (55%)</b>, on a log scale, so a $10 billion fund is not 10 times better than a $1 billion one.</li><li><b>Years since launch (25%)</b>, capped at 10 years.</li><li><b>Money flows (20%)</b>: whether investors are adding money or pulling it out. We compare the change in assets since the last weekly grading with the change in price, so market moves don't count as flows.</li></ul>
<p>Bigger, older funds with steady inflows tend to trade with tighter spreads and are less likely to close.</p>
<h2>Weights: income funds vs. growth funds</h2>
<p>Dividend, covered call, bond and real estate funds, plus any fund yielding 4% or more, use <b>income</b> weights. Everything else uses <b>growth</b> weights. A fund that pays no distribution moves its income weight to performance.</p>
<div class="tbw"><table class="t"><thead><tr><th style="text-align:left">Style</th>${PILLARS.map(([, n]) => `<th>${n}</th>`).join('')}</tr></thead><tbody><tr><td style="text-align:left"><b>Income funds</b></td>${wrow('income')}</tr><tr><td style="text-align:left"><b>Growth and core funds</b></td>${wrow('growth')}</tr></tbody></table></div>
<h2>Guardrails</h2>
<ul><li>A fund that trails its benchmark by more than 6 points a year can't score above 64 (a B), and one that trails by more than 12 points can't score above 52 (a C-), however cheap or big it is.</li><li>Funds with less than two years of history have their scores pulled toward the middle, so a lucky first year can't earn an A+.</li><li>Daily-reset leveraged and inverse funds are not rated. Their long-term results depend on the path the market takes, and their issuers design them for short holding periods.</li></ul>
<h2>From score to letter</h2>
<div class="tbw"><table class="t"><thead><tr><th style="text-align:left">Score</th>${CUTS.map(c => `<th><span class="hgr ${gcl(c[1])}" style="margin:0;height:28px;min-width:36px;font-size:14px">${c[1]}</span></th>`).join('')}</tr></thead><tbody><tr><td style="text-align:left">At least</td>${CUTS.map(c => `<td>${c[0]}</td>`).join('')}</tr></tbody></table></div>
<h2>Examples this week</h2>
<ul>${ex.map(e => `<li><a href="/etf/${e.s.toLowerCase()}"><b>${e.s}</b></a>: <b>${e.g}</b> (${e.sc.toFixed(0)}/100). ${gradeWhy(e)[0] || ''}</li>`).join('')}</ul>
<h2>Data and schedule</h2>
<p>Prices, distributions, assets and expense ratios come from public market data and refresh every trading day. Grades are recalculated every week, most recently on <b>${GRADED_ON}</b>. A fund's grade can change from week to week as its returns, yield and assets change.</p>
<p style="color:#8A948E;font-size:13px">The EverythingETFs Grade is an educational, data-driven summary of past results and fund features. It is not investment advice or a recommendation to buy or sell any security. Past performance does not guarantee future results. Always read a fund's prospectus before investing.</p>`;
  simple('methodology/index.html', 'How We Grade Every ETF: The EverythingETFs Grade Methodology', `How the EverythingETFs Grade rates ${RATED.length.toLocaleString()} ETFs from A+ to F on seven pillars: returns vs. benchmark, income quality, downside risk, cost, tax efficiency, liquidity and size.`, 'How we grade every ETF', 'Seven pillars, more than 25 measurements, one letter, re-graded every week.', body);
}

/* ---------------- compare ---------------- */
write('compare/index.html', page({ title: 'Compare ETFs Side by Side', desc: 'Compare up to four ETFs side by side: yield, 1, 3 and 5-year returns, payout frequency, grade and more.', canon: '/compare' },
  `<div class="hero">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Compare</div><h1>Compare ETFs</h1><p>Line up to four ETFs side by side. Type tickers below.</p>
<div class="cmp-in" style="margin-top:22px"><input aria-label="ETF 1"><input aria-label="ETF 2"><input aria-label="ETF 3"><input aria-label="ETF 4"><button class="k" id="cmpgo">Compare</button></div></div></div>
<div class="w" style="margin-top:26px"><div class="card"><div class="tbw" id="cmp"></div></div>
<div class="sec" style="margin-top:40px"><div class="sh2"><h2>Popular comparisons</h2></div><div class="pills">${[['SCHD', 'VIG', 'DGRO'], ['VOO', 'SPY', 'IVV'], ['QQQ', 'QQQM', 'VGT'], ['JEPI', 'JEPQ', 'SPYI'], ['QQQI', 'JEPQ', 'GPIQ'], ['IBIT', 'FBTC', 'GBTC'], ['VTI', 'VOO', 'SCHB'], ['SCHD', 'JEPI', 'DIVO']].filter(x => x.every(t => BY[t])).map(x => `<a href="/compare?t=${x.join(',')}">${x.join(' vs ')}</a>`).join('')}</div></div></div>`));

/* ---------------- fund pages ---------------- */
function divByYear(e) {
  const m = {}; (e.dv || []).forEach(([t, a]) => { const y = new Date(t * 1000).getUTCFullYear(); m[y] = (m[y] || 0) + a; });
  const cy = new Date().getUTCFullYear();
  const st = Math.max((e.wt && e.wt[0]) || 0, e.ft || 0) * 1000; const sd = new Date(st);
  const firstFull = sd.getUTCFullYear() + ((sd.getUTCMonth() > 0 || sd.getUTCDate() > 20) ? 1 : 0);
  return Object.entries(m).filter(([y]) => +y < cy && +y >= firstFull).sort((a, b) => a[0] - b[0]).slice(-6);
}
let fundCount = 0;
for (const e of ALL) {
  const T = e.s, tl = T.toLowerCase();
  const cn = CAT_NAME[e.c];
  const since = e.ft ? fmtDate(e.ft) : null;
  const dy = divByYear(e);
  const mx = Math.max(...dy.map(d => d[1]), 0.0001);
  const growing = dy.length >= 3 && dy.every((d, i) => i === 0 || d[1] >= dy[i - 1][1] * 0.999);
  const sim = (byCat[e.c] || []).filter(x => x.s !== T).sort((a, b) => (b.pop || 0) - (a.pop || 0) || Math.abs((a.y || 0) - (e.y || 0)) - Math.abs((b.y || 0) - (e.y || 0))).slice(0, 3);
  const issN = byIss[e.i] ? byIss[e.i].length : 1;
  const about = [
    `${esc(e.name)} (${T}) is ${/^[AEIOU]/.test(cn) ? 'an' : 'a'} ${cn.toLowerCase()} ETF${e.i ? ` from ${esc(e.i)}` : ''}, listed on ${e.exch}${since ? ` and trading since ${since}` : ''}.`,
    e.r1 != null ? `Over the past year, ${T}'s share price ${e.r1 >= 0 ? 'rose' : 'fell'} ${Math.abs(e.r1).toFixed(1)}%${e.tr1 != null && e.ttm ? `, or ${pct(e.tr1)} including dividends paid` : ''}.` : `${T} has traded for less than a year, so it does not have a full 1-year return yet.`,
    e.ttm ? `It pays dividends ${e.f ? e.f.toLowerCase() : 'periodically'}, distributing ${money(e.ttm)} per share over the last 12 months for a trailing yield of ${e.y ? e.y.toFixed(2) + '%' : 'n/a'}.` : `${T} has not paid a dividend in the last 12 months.`,
    e.aum || e.er != null ? `${e.aum ? `It holds about ${bigMoney(e.aum)} in assets` : 'It'}${e.er != null ? `${e.aum ? ' and' : ''} charges a ${(+e.er).toFixed(2)}% expense ratio` : ''}.` : '',
    e.r5 != null ? `Over five years, the price has ${e.r5 >= 0 ? 'grown' : 'declined'} about ${Math.abs(e.r5).toFixed(1)}% per year.` : '',
  ].filter(Boolean).join(' ');
  const faq = [
    [`What is ${T}'s EverythingETFs grade?`, e.g ? `${T} has an EverythingETFs Grade of ${e.g} (${e.sc.toFixed(0)} out of 100), better than ${e.beat}% of the ETFs we grade. The grade combines performance against its benchmark, income quality, downside risk, cost, tax efficiency, trading liquidity and size, and is updated weekly.` : `${T} is not rated yet. ${e.eg.nr}`],
    [`What is ${T}'s dividend yield?`, e.y ? `${T} has a trailing 12-month dividend yield of ${e.y.toFixed(2)}%, based on ${money(e.ttm)} in distributions per share and a price of ${money(e.price)}.` : `${T} has not paid a dividend in the last 12 months.`],
    [`How often does ${T} pay dividends?`, e.f ? `${T} paid ${e.npay} distribution${e.npay === 1 ? '' : 's'} in the last 12 months, which means it pays ${e.f.toLowerCase()}.` : `${T} has not paid a distribution in the last 12 months.`],
    [`How has ${T} performed?`, e.r1 != null ? `${T}'s share price changed ${pct(e.r1)} over the past year${e.r3 != null ? ` and ${pct(e.r3)} per year over three years` : ''}.` : `${T} launched recently and does not have a full year of performance yet.`],
    ...(e.er != null ? [[`What is ${T}'s expense ratio?`, `${T} has a net expense ratio of ${(+e.er).toFixed(2)}%, which works out to about $${(+e.er * 100).toFixed(0)} a year on a $10,000 investment.`]] : []),
    [`Who issues ${T}?`, `${T} is offered by ${esc(e.i)}${issN > 1 ? `, which has ${issN} U.S.-listed ETFs` : ''}.`],
  ];
  const ld = JSON.stringify([{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })) },
  { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: cn, item: `${SITE}/category/${e.c}` }, { '@type': 'ListItem', position: 3, name: T, item: `${SITE}/etf/${tl}` }] }]);
  const yTitle = e.y ? ` ${e.y.toFixed(2)}% Yield,` : '';
  const html = page({ title: `${T} ETF:${yTitle} Price, Dividends & Returns | ${e.name.replace(/ ETF$/i, '')}`.slice(0, 120), desc: `${T} (${e.name}): price ${money(e.price)}, ${e.y ? `${e.y.toFixed(2)}% dividend yield, pays ${e.f ? e.f.toLowerCase() : 'periodically'}, ` : ''}${e.r1 != null ? `1-year return ${pct(e.r1)}` : 'recently launched'}. Charts, dividend history and similar ETFs.`, canon: `/etf/${tl}`, ld },
    `<div class="hero" style="padding-bottom:100px">${blobs('a')}${nav()}<div class="w"><div class="crumb"><a href="/">Home</a> › <a href="/category/${e.c}">${cn}</a> › ${T}</div>
<div class="fh"><div class="t"><div class="lgo">${T}</div><div><h1>${T}${e.g ? ` <a class="hgr ${gcl(e.g)}" href="#grade" title="EverythingETFs Grade">${e.g}</a>` : ''}</h1><div class="nm">${esc(e.name)}</div></div></div>
<div class="fpx"><b>${money(e.price)}</b><span class="${cls(e.chg)}">${pct(e.chg, 2)} today</span>${e.r1 != null ? ` · <span class="${cls(e.r1)}">${pct(e.r1)} 1Y</span>` : ''}<div class="fbtn"><a class="b2" href="/compare?t=${T}${sim[0] ? ',' + sim[0].s : ''}">Compare</a><a class="k" href="/category/${e.c}">More ${cn}</a></div></div></div>
<div class="pills"><a href="/category/${e.c}">${cn}</a>${issSlug[e.i] ? `<a href="/issuer/${issSlug[e.i]}">Issuer: ${esc(e.i)}</a>` : `<span>Issuer: ${esc(e.i)}</span>`}${e.f ? `<span>Pays ${e.f.toLowerCase()}</span>` : ''}<span>${e.exch}</span>${since ? `<span>Since ${since}</span>` : ''}</div></div></div>
<div class="w"><div class="fmain"><div>
<div class="card"><div class="ch"><div><h3>Price</h3><div id="fchg" style="font-size:13px;color:#56625B"></div></div><div class="tfs">${e.w && e.w.length > 52 ? '<button data-n="26">6M</button><button data-n="52" class="on">1Y</button><button data-n="156">3Y</button><button data-n="0">5Y</button>' : '<button data-n="0" class="on">Since launch</button>'}</div></div>
<div id="fchart" data-w='${JSON.stringify(e.w || [])}' data-t='${JSON.stringify(e.wt || [])}' style="margin-top:12px">${spark(e.w ? e.w.slice(-52) : null, 800, 280, '#13804A', 'rgba(32,178,107,.10)')}</div>
<div class="kp"><div><small>Dividend yield (TTM)</small><b>${e.y ? e.y.toFixed(2) + '%' : '—'}</b></div><div><small>1-year price return</small><b class="${cls(e.r1)}">${pct(e.r1)}</b></div><div><small>3-year (per year)</small><b class="${cls(e.r3)}">${pct(e.r3)}</b></div><div><small>5-year (per year)</small><b class="${cls(e.r5)}">${pct(e.r5)}</b></div></div></div>
<div style="margin-top:22px" id="grade">${gradeCard(e)}</div>
${dy.length ? `<div class="card" style="margin-top:22px"><h3>Dividends per share, by year</h3><div style="color:#56625B;font-size:13.5px">Total distributions paid each calendar year.${growing ? ' Payouts have grown every year shown.' : ''}</div><div class="bars">${dy.map(([y, v]) => `<div><b>$${v.toFixed(2)}</b><i style="height:${Math.max(4, v / mx * 100).toFixed(1)}%"></i><small>${y}</small></div>`).join('')}</div></div>` : ''}
<div class="card" style="margin-top:22px"><h3>About ${T}</h3><div class="prose"><p>${about}</p></div></div>
${sim.length ? `<div class="card" style="margin-top:22px"><h3>Similar ${cn} ETFs</h3><div class="sim">${sim.map(x => `<a href="/etf/${x.s.toLowerCase()}"><b>${x.s}</b><small>${esc(x.name)}</small>${spark(x.w ? x.w.slice(-52) : null, 200, 36, (x.r1 || 0) >= 0 ? '#13804A' : '#D9381E')}<div style="display:flex;justify-content:space-between;font-size:12.5px;margin-top:6px"><span>${x.y ? 'Yield ' + x.y.toFixed(2) + '%' : 'No dividend'}</span><span class="${cls(x.r1)}">${pct(x.r1)}</span></div></a>`).join('')}</div></div>` : ''}
<div class="card faq" style="margin-top:22px"><h3>${T} FAQ</h3>${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
</div><div style="display:grid;gap:22px;align-content:start">
<div class="card"><h3>Key facts</h3><div class="rows"><div><span>Price</span><b>${money(e.price)}</b></div>${e.aum ? `<div><span>Total assets</span><b>${bigMoney(e.aum)}</b></div>` : ''}${e.er != null ? `<div><span>Expense ratio</span><b>${(+e.er).toFixed(2)}%</b></div>` : ''}<div><span>Dividends (12 mo)</span><b>${e.ttm ? money(e.ttm) : '—'}</b></div>${e.tg ? `<div><span>TopDividendETFs income grade</span><b><a href="https://topdividendetfs.com/etfs/${tl}" style="color:#13804A">${e.tg}</a></b></div>` : ''}<div><span>Payments (12 mo)</span><b>${e.npay || 0}</b></div><div><span>Pays</span><b>${e.f || '—'}</b></div><div><span>Category</span><b>${cn}</b></div><div><span>Issuer</span><b>${esc(e.i)}</b></div><div><span>Exchange</span><b>${e.exch}</b></div>${since ? `<div><span>Trading since</span><b>${since}</b></div>` : ''}</div></div>
<a class="ad s" href="/advertise"><span>Your ETF here</span><b>Sponsor this spot →</b></a>
<div class="nlc"><b>Get 7 free ETF picks</b><p>Our favorite ETFs for growth and income, plus updates when funds like ${T} change their payouts.</p><form data-ml="fund"><input type="email" placeholder="you@email.com" aria-label="Email"><button>Send</button></form></div>
<div class="card"><h3>Explore</h3><div class="rows"><div><a href="/category/${e.c}" style="color:#13804A;font-weight:700">All ${cn} ETFs →</a></div>${issSlug[e.i] ? `<div><a href="/issuer/${issSlug[e.i]}" style="color:#13804A;font-weight:700">All ${esc(e.i)} ETFs →</a></div>` : ''}<div><a href="/compare?t=${T}${sim.slice(0, 2).map(x => ',' + x.s).join('')}" style="color:#13804A;font-weight:700">Compare ${T} →</a></div></div></div>
</div></div></div>`);
  write(`etf/${tl}/index.html`, html);
  fundCount++;
}

/* ---------------- static pages ---------------- */
function simple(rel, title, desc, h1, lede, body) {
  write(rel, page({ title, desc, canon: '/' + rel.replace(/\/?index\.html$/, '') }, `<div class="hero">${blobs('a')}${nav()}<div class="w ph"><h1>${h1}</h1><p>${lede}</p></div></div><div class="w" style="margin-top:30px"><div class="card prose" style="max-width:860px;margin:0 auto">${body}</div></div>`));
}
simple('about/index.html', 'About EverythingETFs: Built by an Everyday Investor', 'EverythingETFs was built by an everyday investor with no finance background who spent a decade learning ETFs the hard way, to help others do it faster.', 'Hi, I’m Benjie.', 'I built EverythingETFs for the investor I was ten years ago.',
  `<p class="lead">I don't have a finance degree. I never worked on Wall Street. About a decade ago I was just a regular guy who wanted his money to work harder, and I had no idea where to start.</p>
<p>So I taught myself. I read everything I could find, made plenty of mistakes, and slowly figured out what actually works: owning great funds, keeping costs low, reinvesting every dividend and staying patient for years at a time. ETFs were the tool that made it all click.</p>
<p>That approach changed my life. By building my portfolio one paycheck and one dividend at a time, I was able to build real, generational wealth at a young age, all on my own and all from lessons I learned the hard way. No inheritance, no outside money, no special connections.</p>
<h2>Why I build websites like this one</h2>
<p>Along the way I realized how much of the investing world is built to confuse people. Jargon, paywalls, flashy yields with hidden catches, and "research" that's really just marketing. Everyday investors deserve better than that.</p>
<p>So I started building the tools I wished I'd had. Today that's a whole family of free, focused websites, including <a href="https://topdividendetfs.com">TopDividendETFs.com</a>, <a href="https://weeklyetfs.com">WeeklyETFs.com</a>, <a href="https://monthlyetfs.com">MonthlyETFs.com</a> and <a href="https://dividendprojection.com">DividendProjection.com</a>. EverythingETFs is the biggest of them: one place for every ETF in the country, explained in plain English.</p>
<h2>What you'll find here</h2>
<ul><li><b>Every U.S. ETF</b>: ${N.toLocaleString()} funds, each with its own page, updated every trading day.</li><li><b>The <a href="/methodology">EverythingETFs Grade</a></b>: our own A+ to F rating, built from more than 25 measurements and recalculated every week.</li><li><b><a href="/guides">Beginner guides</a></b> and free calculators for people just getting started.</li><li><b><a href="/blog">A daily blog</a></b> where I break down one ETF at a time, honestly.</li></ul>
<h2>How we keep it honest</h2>
<ul><li>Grades come from data and the same published rules for every fund. Nobody can pay for a grade.</li><li>Sponsored placements are always labeled, and they never change a fund's grade or ranking.</li><li>When a fund has a real weakness, we say so, even if it's a popular one.</li></ul>
<h2>Where the data comes from</h2>
<p>The list of ETFs comes from the official Nasdaq Trader symbol directory, which covers every ETF listed on U.S. exchanges. Prices, distributions, assets and fees come from public market data and refresh every trading day. Data can be delayed or occasionally wrong, so always confirm important details with the fund's issuer before investing.</p>
<h2>Say hello</h2>
<p>Questions, corrections or ideas for the site? I read everything. Email <a href="mailto:business@topdividendetfs.com">business@topdividendetfs.com</a></p>
<p style="color:#8A948E;font-size:13px">Everything on EverythingETFs is for educational purposes. I share what I've learned and how I think about funds, but nothing here is personalized financial advice or a recommendation to buy or sell any security. Always do your own research.</p>`);
simple('privacy/index.html', 'Privacy Policy | EverythingETFs', 'How EverythingETFs.com collects, uses and protects information.', 'Privacy Policy', 'Last updated ' + UPD + '.',
  `<p>Your privacy matters to us. This policy explains what information EverythingETFs.com ("we", "us") collects, how we use it and the choices you have. EverythingETFs.com is operated by Dividend Empire Co LLC.</p>
<h2>Information we collect</h2>
<ul><li><b>Information you give us.</b> If you sign up for our email list, we collect your email address. If you email us, we receive whatever you choose to send.</li><li><b>Usage information.</b> We use Google Analytics to understand how visitors use the site, such as pages viewed, time on page, device and browser type, and approximate location (city or region). This is collected using cookies and similar technologies.</li><li><b>Information stored in your browser.</b> Some features may remember settings on your own device. That information stays in your browser.</li></ul>
<h2>How we use information</h2>
<ul><li>To run, maintain and improve the site.</li><li>To send the emails you asked for, such as our free ETF picks. Every email includes an unsubscribe link.</li><li>To understand which pages and tools are most useful.</li><li>To respond to your messages.</li></ul>
<p>We do not sell your personal information.</p>
<h2>Who we share it with</h2>
<p>We share information only with service providers that help us run the site, such as our web host, analytics provider (Google) and email provider (MailerLite), and only as needed for them to provide those services. We may also disclose information if required by law.</p>
<h2>Cookies and your choices</h2>
<p>You can block or delete cookies in your browser settings, and you can opt out of Google Analytics with Google's browser add-on. You can unsubscribe from our emails at any time using the link in any email.</p>
<h2>Advertising</h2>
<p>We may show sponsored placements from ETF issuers and financial companies. These are labeled. If you click one, the sponsor's own privacy policy applies on their site.</p>
<h2>Children</h2>
<p>EverythingETFs is not directed to children under 13, and we do not knowingly collect information from them.</p>
<h2>Your rights</h2>
<p>Depending on where you live, you may have the right to access, correct or delete personal information we hold about you. To make a request, email business@topdividendetfs.com</p>
<h2>Changes</h2>
<p>We may update this policy from time to time. The date at the top shows when it last changed.</p>
<h2>Contact</h2>
<p>Dividend Empire Co LLC, Wellington, Florida. Email business@topdividendetfs.com</p>`);
simple('terms/index.html', 'Terms of Use | EverythingETFs', 'The terms that apply when you use EverythingETFs.com.', 'Terms of Use', 'Last updated ' + UPD + '.',
  `<p>By using EverythingETFs.com (the "site"), operated by Dividend Empire Co LLC, you agree to these terms. If you don't agree, please don't use the site.</p>
<h2>Educational purposes only</h2>
<p>Everything on this site, including fund pages, grades, rankings, lists, calculators, guides and blog posts, is for general educational and informational purposes. It is not investment, tax, legal or financial advice, and it is not a recommendation or offer to buy or sell any security. We are not a registered investment adviser or broker-dealer. Consider talking with a licensed professional about your own situation.</p>
<h2>Grades, opinions and data</h2>
<p>The EverythingETFs Grade and any rankings are our own opinions, produced by the published methodology from data we believe to be reliable. Data comes from public and third-party sources, may be delayed, incomplete or inaccurate, and is provided "as is". Past performance does not guarantee future results. Investing involves risk, including the possible loss of principal. Always read a fund's prospectus and confirm details with the issuer before investing.</p>
<h2>Calculators</h2>
<p>Calculators use simplified assumptions, such as steady returns or yields, for illustration only. Real results will differ.</p>
<h2>Sponsored content</h2>
<p>Some placements on the site are paid sponsorships and are labeled as such. Sponsorships never change a fund's grade or ranking.</p>
<h2>Acceptable use</h2>
<p>You may use the site for personal, non-commercial purposes. Please don't scrape the site at scale, copy large portions of its content or data for redistribution, or interfere with how the site works.</p>
<h2>Intellectual property</h2>
<p>The site's design, text, grades, lists and graphics belong to Dividend Empire Co LLC. Fund names and trademarks belong to their owners.</p>
<h2>Links</h2>
<p>We link to other websites for convenience. We are not responsible for their content or practices.</p>
<h2>Limitation of liability</h2>
<p>To the fullest extent allowed by law, Dividend Empire Co LLC is not liable for any losses or damages arising from your use of the site or reliance on its content.</p>
<h2>Changes</h2>
<p>We may update these terms at any time. Continued use of the site means you accept the current terms.</p>
<h2>Contact</h2>
<p>Questions about these terms? Email business@topdividendetfs.com</p>`);
simple('advertise/index.html', 'Advertise on EverythingETFs: Exclusive ETF Sponsorship', 'Put your ETF in front of investors researching every U.S. ETF. One exclusive sponsor across every page.', 'Advertise on EverythingETFs', 'One exclusive sponsor. Every page. Every ETF investor.',
  `<p>EverythingETFs has a dedicated page for every one of the ${N.toLocaleString()} ETFs listed in the U.S., plus category, issuer and comparison pages. Investors come here at the exact moment they are researching which fund to buy.</p>
<h2>What sponsors get</h2><ul><li>An exclusive 728 × 90 banner at the top and bottom of every page</li><li>A 300 × 250 placement on every ETF page and directory page</li><li>Optional sponsored deep-dive articles about your funds</li><li>Promotion across our network: TopDividendETFs, WeeklyETFs, MonthlyETFs and @DevotedDividend on X</li></ul>
<h2>Who we are</h2><p>EverythingETFs is part of a network of ETF research sites run by a long-time dividend investor with a large, highly engaged following on X and YouTube. Many of our sponsors have renewed multiple times.</p>
<p style="margin-top:22px"><a class="k" href="mailto:business@topdividendetfs.com?subject=EverythingETFs%20sponsorship" style="color:#fff;text-decoration:none">Email business@topdividendetfs.com</a></p>`);

/* ---------------- guides ---------------- */
const G_SECTIONS = [['Start here', 'New to ETFs? Start at the top and work down. No jargon, no finance degree needed.'], ['Building wealth', 'Turning a few ETFs into a plan that grows.'], ['Income strategies', 'How income and covered call ETFs really pay you.'], ['Costs and taxes', 'The quiet things that eat returns, and how to keep more.'], ['Advanced', 'Powerful tools that need extra care.']];
const START_ORDER = ['what-is-an-etf', 'where-to-buy-etfs', 'how-to-buy-your-first-etf', 'etf-vs-individual-stocks', 'etf-vs-mutual-fund', 'how-to-choose-an-etf', 'how-to-read-an-etf-page'];
GUIDES.sort((x, y) => { const i = START_ORDER.indexOf(x.slug), j = START_ORDER.indexOf(y.slug); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
const fill = h => h.replace(/\{N\}/g, N.toLocaleString()).replace(/\{CAT:([a-z-]+)\}/g, (_, c) => (byCat[c] || []).length.toLocaleString());
const TOOLS = [['/guides/dollar-cost-averaging', 'Growth calculator', 'See what monthly investing can grow into.'], ['/guides/expense-ratios-explained', 'Fee calculator', 'What a fund’s fee really costs over decades.'], ['/guides/dividend-income-calculator', 'Dividend income calculator', 'Pick any ETF and see the paycheck it pays.'], ['/compare', 'Compare ETFs', 'Line up to four funds side by side.']];
const AUTHOR = { '@type': 'Person', name: 'Benjie', url: SITE + '/about' };
for (const g of GUIDES) {
  const sec = GUIDES.filter(x => x.section === g.section && x.slug !== g.slug).slice(0, 6);
  write(`guides/${g.slug}/index.html`, page({ title: g.title + ' | EverythingETFs', desc: g.desc, canon: `/guides/${g.slug}`, ld: JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: g.title, description: g.desc, datePublished: g.date, author: AUTHOR, publisher: { '@type': 'Organization', name: 'EverythingETFs', url: SITE } }) },
    `<div class="hero">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/guides">Guides</a> › ${esc(g.section || 'Guides')}</div><h1>${esc(g.title)}</h1><p>${esc(g.desc)}</p><div class="byl"><span class="av">B</span><span>By <a href="/about">Benjie</a> · ${readMin(g.html)} min read · Updated ${UPD}</span></div></div></div>
<div class="w" style="margin-top:30px"><div class="lay lay2"><article class="card prose guide">${fill(g.html)}</article>
<div class="side"><div class="nlc"><b>Get 7 free ETF picks</b><p>Our favorite ETFs for growth and income.</p><form data-ml="guide"><input type="email" placeholder="you@email.com" aria-label="Email"><button>Send</button></form></div>
<div class="card"><h3>${esc(g.section || 'More guides')}</h3><div class="rows">${sec.map(x => `<div><a href="/guides/${x.slug}" style="font-weight:600">${esc(x.title)}</a></div>`).join('') || `<div><a href="/guides">All guides →</a></div>`}</div></div>
<div class="card"><h3>Free tools</h3><div class="rows">${TOOLS.map(t => `<div><a href="${t[0]}" style="font-weight:600;color:#13804A">${t[1]} →</a></div>`).join('')}</div></div>
<a class="ad s" href="/advertise"><span>Your ETF here</span><b>Sponsor this spot →</b></a></div></div></div>`));
}
{
  const startList = GUIDES.filter(g => g.section === 'Start here');
  const secHtml = G_SECTIONS.slice(1).map(([name, blurb]) => { const a = GUIDES.filter(g => g.section === name); return a.length ? `<div class="sec" style="margin-top:46px"><div class="sh2"><h2 style="font-size:26px">${name}</h2><span style="color:#56625B">${blurb}</span></div><div class="three" style="margin-top:16px">${a.map(g => `<a class="card gcardl" href="/guides/${g.slug}"><span class="gt">${esc(g.tag)}</span><h3>${esc(g.title)}</h3><p>${esc(g.desc)}</p><em>${readMin(g.html)} min read</em></a>`).join('')}</div></div>` : ''; }).join('');
  write('guides/index.html', page({ title: 'ETF Guides for Beginners: Learn ETFs in Plain English | EverythingETFs', desc: 'Free, plain-English ETF guides for everyday investors: what an ETF is, where to buy one, how dividends and taxes work, plus free calculators.', canon: '/guides' },
    `<div class="hero">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Guides</div><h1>ETF guides for real people</h1><p>No finance degree needed. I didn't have one either. Start with the basics, use the free calculators, and build from there.</p></div></div>
<div class="w" style="margin-top:30px">
<div class="card path"><div class="sh2"><h2 style="font-size:24px">Start here: your first ETF in ${startList.length} steps</h2><span style="color:#56625B">${startList.reduce((a, g) => a + readMin(g.html), 0)} minutes of reading, total</span></div><ol class="pathl">${startList.map((g, i) => `<li><a href="/guides/${g.slug}"><i>${i + 1}</i><div><b>${esc(g.title)}</b><small>${esc(g.desc)}</small></div><em>${readMin(g.html)} min</em></a></li>`).join('')}</ol></div>
<div class="sec" style="margin-top:46px"><div class="sh2"><h2 style="font-size:26px">Free calculators and tools</h2></div><div class="tlg">${TOOLS.map(t => `<a href="${t[0]}"><b>${t[1]}</b><p>${t[2]}</p><span>Open →</span></a>`).join('')}</div></div>
${secHtml}</div>`));
}

/* ---------------- blog ---------------- */
function snap(t) {
  const e = BY[t]; if (!e) return '';
  return `<aside class="snap"><div class="snh"><div><b><a href="/etf/${t.toLowerCase()}">${t}</a></b><small>${esc(e.name)}</small></div>${e.g ? `<a class="hgr ${gcl(e.g)}" href="/etf/${t.toLowerCase()}#grade" style="margin:0">${e.g}</a>` : ''}</div>
<div class="sng"><div><small>Price</small><b>${money(e.price)}</b></div><div><small>Yield (TTM)</small><b>${e.y ? e.y.toFixed(2) + '%' : '—'}</b></div><div><small>1-year price</small><b class="${cls(e.r1)}">${pct(e.r1)}</b></div><div><small>Expense ratio</small><b>${e.er != null ? (+e.er).toFixed(2) + '%' : '—'}</b></div></div>
${spark(e.w ? e.w.slice(-52) : null, 300, 60, (e.r1 || 0) >= 0 ? '#13804A' : '#D9381E', 'rgba(32,178,107,.10)')}<a class="b2" href="/etf/${t.toLowerCase()}" style="display:block;text-align:center;margin-top:10px">Full ${t} page and grade →</a><small style="color:#8A948E;display:block;margin-top:8px">Live data, updated daily.</small></aside>`;
}
for (const p of POSTS) {
  const more = POSTS.filter(x => x.slug !== p.slug).slice(0, 5);
  write(`blog/${p.slug}/index.html`, page({ title: p.title + ' | EverythingETFs', desc: p.desc, canon: `/blog/${p.slug}`, ld: JSON.stringify({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.desc, datePublished: p.date, author: AUTHOR, publisher: { '@type': 'Organization', name: 'EverythingETFs', url: SITE } }) },
    `<div class="hero">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/blog">Blog</a>${p.ticker ? ` › <a href="/etf/${p.ticker.toLowerCase()}">${p.ticker}</a>` : ''}</div><span class="gt">${esc(p.tag || 'ETF of the Day')}</span><h1>${esc(p.title)}</h1><p>${esc(p.desc)}</p><div class="byl"><span class="av">B</span><span>By <a href="/about">Benjie</a> · ${pDate(p.date)} · ${readMin(p.html)} min read</span></div></div></div>
<div class="w" style="margin-top:30px"><div class="lay lay2"><article class="card prose guide">${fill(p.html)}</article>
<div class="side">${p.ticker ? snap(p.ticker) : ''}<div class="nlc"><b>Get 7 free ETF picks</b><p>One email, our favorite ETFs for growth and income.</p><form data-ml="blog"><input type="email" placeholder="you@email.com" aria-label="Email"><button>Send</button></form></div>
${more.length ? `<div class="card"><h3>More from the blog</h3><div class="rows">${more.map(x => `<div><a href="/blog/${x.slug}" style="font-weight:600">${esc(x.title)}</a></div>`).join('')}</div></div>` : ''}
<a class="ad s" href="/advertise"><span>Your ETF here</span><b>Sponsor this spot →</b></a></div></div></div>`));
}
write('blog/index.html', page({ title: 'The EverythingETFs Blog: One ETF, Explained Every Day', desc: 'One ETF a day, explained by a real investor: what it owns, what it pays, what I like and what would make me pause.', canon: '/blog' },
  `<div class="hero">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Blog</div><h1>One ETF, every day</h1><p>Each day I pick one fund and break it down the way I'd explain it to a friend: what it really owns, what it pays, how it holds up when markets drop, and whether I'd own it.</p></div></div>
<div class="w" style="margin-top:30px">${POSTS.length ? `<a class="card blead" href="/blog/${POSTS[0].slug}"><span class="gt">${esc(POSTS[0].tag || 'ETF of the Day')} · ${pDate(POSTS[0].date)}</span><h2>${esc(POSTS[0].title)}</h2><p>${esc(POSTS[0].desc)}</p><span class="b2" style="display:inline-block;margin-top:14px">Read it →</span></a>
<div class="three" style="margin-top:22px">${POSTS.slice(1).map(p => `<a class="card gcardl" href="/blog/${p.slug}"><span class="gt">${p.ticker ? '$' + p.ticker + ' · ' : ''}${pDate(p.date)}</span><h3>${esc(p.title)}</h3><p>${esc(p.desc)}</p></a>`).join('')}</div>` : '<p>First post coming soon.</p>'}</div>`));

/* ---------------- 404, robots, sitemap, CNAME ---------------- */
write('404.html', page({ title: 'Page not found | EverythingETFs', desc: 'Page not found.', canon: '/404' }, `<div class="hero" style="padding-bottom:80px">${blobs('b')}${nav()}<div class="hc"><h1 class="big">Lost in the ETF universe</h1><p class="lede">That page doesn't exist. Try searching for a fund.</p><div class="bs"><input data-search placeholder="Search any ETF" aria-label="Search ETFs"><button class="k">Search</button></div></div></div>`));
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
write('CNAME', 'everythingetfs.com\n');
const today = new Date().toISOString().slice(0, 10);
const urls = ['/', '/etfs', '/top-rated', '/methodology', '/categories', '/issuers', '/new-etfs', '/compare', '/guides', '/blog', '/about', '/advertise', '/privacy', '/terms', ...POSTS.map(p => '/blog/' + p.slug), ...CAT_ORDER.map(c => '/category/' + c), ...ISS_LIST.map(([n]) => '/issuer/' + issSlug[n]), ...GUIDES.map(g => '/guides/' + g.slug), ...ALL.map(e => '/etf/' + e.s.toLowerCase())];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.mkdirSync(OUT + '/assets', { recursive: true });
for (const f of fs.readdirSync('assets')) fs.copyFileSync('assets/' + f, OUT + '/assets/' + f);
console.log('built', fundCount, 'fund pages,', ISS_LIST.length, 'issuers,', N, 'etfs');
