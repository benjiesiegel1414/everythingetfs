// Builds the static site into ./dist from data/universe.json
import fs from 'node:fs';
import path from 'node:path';
import { gradeAll, PILLARS, WEIGHTS, CUTS, BENCH, BENCH_DEFAULT, GRADE_VERSION, trSeries } from './grade.mjs';
import { periodReturns, divHistory, valuation, underlyingOf } from './insights.mjs';
import { ogInit, og } from './og.mjs';
const OGON = await ogInit(); let ogCount = 0;
const ogImg = (rel, o) => { if (!OGON) return '/assets/og.jpg'; try { if (og({ ...o, out: path.join(OUT, rel) })) { ogCount++; return '/' + rel; } } catch (e) { console.log('og fail', rel, e.message); } return '/assets/og.jpg'; };

const SITE = 'https://everythingetfs.com';
// Pages are built as folder/index.html, so GitHub Pages serves them at the trailing-slash URL and 301s the no-slash form.
// cu() gives canonical, og:url, sitemap and JSON-LD URLs that trailing slash so they never point at a redirect.
const cu = u => (!u || u === '/' || u === '/404' || /[?#]/.test(u) || /\.[a-z0-9]+$/i.test(u) || u.endsWith('/')) ? u : u + '/';
const ldSlash = s => String(s).replace(/"https:\/\/everythingetfs\.com(\/[^"?#]*)"/g, (m, p) => '"' + SITE + cu(p) + '"');
const GA = process.env.GA_ID || '';
const OUT = 'dist';
const U = JSON.parse(fs.readFileSync('data/universe.json', 'utf8'));
// Daily Google Analytics totals for the advertise page (written each morning by an Apps Script into a public sheet)
const GA_DATA = { days: [], tot: {}, updated: null };
try {
  const csv = process.env.GA_SAMPLE ? fs.readFileSync(process.env.GA_SAMPLE, 'utf8') : await (await fetch('https://docs.google.com/spreadsheets/d/18pnCGTFusvsp5gZxIm7FBUXVMilJ19U-LPlXwMymcSw/gviz/tq?tqx=out:csv', { signal: AbortSignal.timeout(20000) })).text();
  for (const line of csv.trim().split('\n').slice(1)) {
    const c = line.split(',').map(x => x.replace(/^"|"$/g, ''));
    if (/^\d{4}-\d\d-\d\d$/.test(c[0])) { GA_DATA.days.push({ d: c[0], v: +c[1] || 0, s: +c[2] || 0, pv: +c[3] || 0, ev: +c[4] || 0, nu: +c[5] || 0 }); if (c[6]) GA_DATA.updated = c[6]; }
    if (/^(7d|30d|90d)$/.test(c[8] || '')) GA_DATA.tot[c[8]] = { v: +c[9] || 0, s: +c[10] || 0, pv: +c[11] || 0, ev: +c[12] || 0, nu: +c[13] || 0 };
  }
  console.log('analytics days', GA_DATA.days.length);
} catch (e) { console.log('analytics sheet not loaded:', e.message); }
const UPDATED = new Date(U.updated);
const BUILD_ID = Date.now().toString(36);   // new on every build, so style changes always reach returning visitors
const UPD = UPDATED.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' });
let GRADES = {};
try { GRADES = JSON.parse(fs.readFileSync('data/grades.json', 'utf8')); } catch (e) {}

/* ---------------- helpers ---------------- */
let simpleCls = '';
function newTo(h, links) { return `<div class="newto"><b>New to this?</b> ${h} ${links.map(([u, t]) => `<a href="${u}">${t}</a>`).join(' · ')}</div>`; }
const DISC = `<div class="dbar">Not financial advice. Data comes from public sources, may be delayed or inaccurate, and is for educational purposes only. Always check the issuer's website before investing.</div>`;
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
const ISSUERS = [['iShares', 'iShares'], ['Alpha Architect', 'Alpha Architect'], ['Vanguard', 'Vanguard'], ['Schwab', 'Schwab'], ['SPDR', 'State Street'], ['State Street', 'State Street'], ['Invesco', 'Invesco'], ['JPMorgan', 'JPMorgan'], ['J.P. Morgan', 'JPMorgan'], ['Global X', 'Global X'], ['VanEck', 'VanEck'], ['ProShares', 'ProShares'], ['Direxion', 'Direxion'], ['First Trust', 'First Trust'], ['FT ', 'First Trust'], ['FT Vest', 'First Trust'], ['WisdomTree', 'WisdomTree'], ['ARK', 'ARK Invest'], ['NEOS', 'NEOS'], ['Neos', 'NEOS'], ['Roundhill', 'Roundhill'], ['YieldMax', 'YieldMax'], ['Amplify', 'Amplify'], ['Defiance', 'Defiance'], ['GraniteShares', 'GraniteShares'], ['Simplify', 'Simplify'], ['Pacer', 'Pacer'], ['Franklin', 'Franklin Templeton'], ['Fidelity', 'Fidelity'], ['Dimensional', 'Dimensional'], ['Avantis', 'Avantis'], ['Goldman Sachs', 'Goldman Sachs'], ['Xtrackers', 'Xtrackers'], ['Capital Group', 'Capital Group'], ['T. Rowe Price', 'T. Rowe Price'], ['T. Rowe', 'T. Rowe Price'], ['Innovator', 'Innovator'], ['Leverage Shares', 'Leverage Shares'], ['Tradr', 'Tradr'], ['T-REX', 'REX Shares'], ['REX', 'REX Shares'], ['Northern Trust', 'Northern Trust'], ['FlexShares', 'Northern Trust'], ['PGIM', 'PGIM'], ['AllianzIM', 'Allianz'], ['Calamos', 'Calamos'], ['Harbor', 'Harbor'], ['MicroSectors', 'MicroSectors'], ['Nuveen', 'Nuveen'], ['KraneShares', 'KraneShares'], ['American Century', 'American Century'], ['Virtus', 'Virtus'], ['AB ', 'AllianceBernstein'], ['Columbia', 'Columbia'], ['VictoryShares', 'Victory Capital'], ['Hartford', 'Hartford'], ['BNY Mellon', 'BNY Mellon'], ['PIMCO', 'PIMCO'], ['TrueShares', 'TrueShares'], ['NYLI', 'New York Life'], ['ALPS', 'ALPS'], ['BondBloxx', 'BondBloxx'], ['Cambria', 'Cambria'], ['Janus', 'Janus Henderson'], ['John Hancock', 'John Hancock'], ['Aptus', 'Aptus'], ['Principal', 'Principal'], ['Corgi', 'Corgi'], ['Grayscale', 'Grayscale'], ['Bitwise', 'Bitwise'], ['Kurv', 'Kurv'], ['Tuttle', 'Tuttle Capital'], ['TappAlpha', 'TappAlpha'], ['Rex', 'REX Shares'], ['Strive', 'Strive'], ['Sprott', 'Sprott'], ['Range', 'Range'], ['Themes', 'Themes'], ['Matthews', 'Matthews'], ['Morgan Stanley', 'Morgan Stanley'], ['Eaton Vance', 'Eaton Vance'], ['Putnam', 'Putnam'], ['Thrivent', 'Thrivent'], ['Mairs', 'Mairs & Power'], ['Sterling', 'Sterling'], ['Distillate', 'Distillate'], ['Adaptive', 'Adaptive'], ['Vest', 'Vest'], ['Teucrium', 'Teucrium'], ['United States', 'USCF'], ['abrdn', 'abrdn'], ['Volatility Shares', 'Volatility Shares'], ['2x', 'Volatility Shares'], ['Intelligent', 'Intelligent'], ['Hashdex', 'Hashdex'], ['21Shares', '21Shares'], ['Canary', 'Canary'], ['Valkyrie', 'CoinShares'], ['CoinShares', 'CoinShares'], ['Franklin Templeton', 'Franklin Templeton'], ['Inspire', 'Inspire'], ['Global Beta', 'Global Beta'], ['Cboe', 'Cboe'], ['Alerian', 'Alerian'], ['Kingsbarn', 'Kingsbarn'], ['Rayliant', 'Rayliant'], ['Subversive', 'Subversive'], ['Unusual Whales', 'Unusual Whales'], ['Bancreek', 'Bancreek'], ['Liquid Strategies', 'Liquid Strategies'], ['Overlay Shares', 'Liquid Strategies'], ['IncomeShares', 'IncomeShares'], ['VistaShares', 'VistaShares'], ['Quantify', 'Quantify Funds'], ['Tema', 'Tema'], ['Aware', 'Aware'], ['Militia', 'Militia'], ['ProFunds', 'ProShares'], ['Ultra', 'ProShares']];
const ISS_COLOR = { Vanguard: '#96151D', iShares: '#111111', Schwab: '#00A0DF', 'State Street': '#003C71', Invesco: '#13284B', JPMorgan: '#5F4B3B', 'Global X': '#0B2545', VanEck: '#00467F', ProShares: '#00539B', Direxion: '#D7282F', 'First Trust': '#003A70', WisdomTree: '#0072CE', 'ARK Invest': '#1A1A1A', NEOS: '#1E3A8A', Roundhill: '#0F0F0F', YieldMax: '#5B21B6', Amplify: '#F26B21', Defiance: '#111827', GraniteShares: '#4B5563', Simplify: '#0EA5E9', Pacer: '#00818A', 'Franklin Templeton': '#1D4F91', Fidelity: '#368727', Dimensional: '#2B2B2B', Avantis: '#2F5D8C', 'Goldman Sachs': '#6E9BC8', Xtrackers: '#0018A8', 'Capital Group': '#003F6B', 'T. Rowe Price': '#0B3D2E', Innovator: '#1F4E79', 'Leverage Shares': '#E11D48', Tradr: '#7C3AED', 'REX Shares': '#B91C1C' };
const icol = i => ISS_COLOR[i] || '#13804A';
const ISS_DOMAIN = { 'F/m Investments': 'fminvest.com', 'U.S. Global Investors': 'usfunds.com', 'Horizon Kinetics': 'horizonkinetics.com', 'First Eagle': 'firsteagle.com', 'Main Management': 'mainmgtetfs.com', 'Bahl & Gaynor': 'bahl-gaynor.com', 'Neuberger Berman': 'nb.com', 'SP Funds': 'sp-funds.com', 'Federated Hermes': 'federatedhermes.com', 'Angel Oak': 'angeloakcapital.com', 'Brown Advisory': 'brownadvisory.com', 'Davis Advisors': 'davisetfs.com', 'Motley Fool': 'foolfunds.com', 'ROBO Global': 'roboglobal.com', 'Cohen & Steers': 'cohenandsteers.com', 'Return Stacked': 'returnstacked.com', 'Timothy Plan': 'timothyplan.com', 'Hotchkis & Wiley': 'hwcm.com', 'Russell Investments': 'russellinvestments.com', 'Twin Oak': 'twinoaketfs.com', 'Day Hagan': 'dayhagan.com', 'Strategy Shares': 'strategysharesetfs.com', 'Applied Finance': 'appliedfinance.com', 'Infrastructure Capital': 'infracapfunds.com', 'Man Group': 'man.com', 'Texas Capital': 'texascapitalbank.com', 'William Blair': 'williamblair.com', 'Ocean Park': 'oceanparkam.com', 'Miller Value Partners': 'millervalue.com', 'Truth Social': 'truthsocialfunds.com', Wedbush: 'wedbush.com', 'Cyber Hornet': 'cyberhornetetfs.com', 'Baillie Gifford': 'bailliegifford.com', 'Guinness Atkinson': 'gafunds.com', 'Empowered Funds': 'etfarchitect.com', 'Alpha Architect': 'alphaarchitect.com', GMO: 'gmo.com', SEI: 'seic.com', TCW: 'tcw.com', Allspring: 'allspringglobal.com', MFS: 'mfs.com', ActivePassive: 'activepassive.com', Fundstrat: 'fundstrat.com', Lazard: 'lazardassetmanagement.com', DoubleLine: 'doubleline.com', Touchstone: 'touchstoneinvestments.com', Rockefeller: 'rockco.com', Tortoise: 'tortoiseecofin.com', Calvert: 'calvert.com', Thornburg: 'thornburg.com', ETC: 'etcetfs.com', Alger: 'alger.com', Nomura: 'nomura.com', Vident: 'videntam.com', HCM: 'howardcm.com', Oakmark: 'oakmark.com', AdvisorShares: 'advisorshares.com', Natixis: 'im.natixis.com', OneAscent: 'oneascent.com', Congress: 'congressasset.com', SGI: 'sgiam.com', AAM: 'advisorsasset.com', '3EDGE': '3edgeam.com', Baron: 'baroncapitalgroup.com', Monarch: 'monarchfunds.com', Zacks: 'zacks.com', Gotham: 'gothametfs.com', Strategas: 'strategas.com', Counterpoint: 'counterpointfunds.com', Parametric: 'parametricportfolio.com', SoFi: 'sofi.com', FPA: 'fpa.com', UBS: 'ubs.com', Polen: 'polencapital.com', Eventide: 'eventideinvestments.com', Brookstone: 'brookstonecm.com', Astoria: 'astoriaadvisors.com', Voya: 'voya.com', Guggenheim: 'guggenheimpartners.com', Westwood: 'westwoodgroup.com', Toews: 'toewscorp.com', Abacus: 'abacuslife.com', Nicholas: 'nicholasx.com', FIS: 'faithinvestorservices.com', FundX: 'fundx.com', MarketDesk: 'marketdeskresearch.com', Hedgeye: 'hedgeye.com', Frontier: 'frontierfunds.com', THOR: 'thorfunds.com', Rareview: 'rareviewcapital.com', Dana: 'danafunds.com', NestYield: 'nestyield.com', RJ: 'raymondjames.com', Madison: 'madisonfunds.com', Argent: 'argentetfs.com', Praxis: 'praxisinvest.com', Unlimited: 'unlimitedetfs.com', Obra: 'obrafunds.com', Mast: 'mastcapital.com', Gabelli: 'gabelli.com', Pictet: 'am.pictet', Aristotle: 'aristotlecap.com', WBI: 'wbiinvestments.com', Indexperts: 'indexperts.com', SMART: 'smartetfs.com', ETRACS: 'ubs.com', LifeX: 'lifexfunds.com', Tidal: 'tidalfinancialgroup.com', XFUNDS: 'xfunds.com', Amana: 'saturna.com', xETFs: 'xetfs.com', Yorkville: 'yorkvilleadvisors.com', GuideStone: 'guidestone.org', North: 'northsquareinvest.com', MAX: 'maxetns.com', Empowered: 'etfarchitect.com', iShares: 'ishares.com', Vanguard: 'vanguard.com', Schwab: 'schwab.com', 'State Street': 'www.ssga.com', Invesco: 'invesco.com', JPMorgan: 'jpmorgan.com', 'Global X': 'globalxetfs.com', VanEck: 'vaneck.com', ProShares: 'proshares.com', Direxion: 'direxion.com', 'First Trust': 'ftportfolios.com', WisdomTree: 'wisdomtree.com', 'ARK Invest': 'ark-funds.com', NEOS: 'neosfunds.com', Roundhill: 'roundhillinvestments.com', YieldMax: 'yieldmaxetfs.com', Amplify: 'amplifyetfs.com', Defiance: 'defianceetfs.com', GraniteShares: 'graniteshares.com', Simplify: 'simplify.us', Pacer: 'paceretfs.com', 'Franklin Templeton': 'franklintempletonglobal.com', Fidelity: 'fidelity.com', Dimensional: 'dimensional.com', Avantis: 'avantisinvestors.com', 'Goldman Sachs': 'gsam.com', Xtrackers: 'dws.com', 'Capital Group': 'capitalgroup.com', 'T. Rowe Price': 'troweprice.com', Innovator: 'innovatoretfs.com', 'Leverage Shares': 'leverageshares.com', Tradr: 'tradretfs.com', 'REX Shares': 'rexshares.com', 'Northern Trust': 'flexshares.com', PGIM: 'pgim.com', Allianz: 'allianzim.com', Calamos: 'calamos.com', Harbor: 'harborcapital.com', MicroSectors: 'microsectors.com', Nuveen: 'www.nuveen.com', KraneShares: 'kraneshares.com', 'American Century': 'americancentury.com', Virtus: 'virtus.com', AllianceBernstein: 'alliancebernstein.com', Columbia: 'columbiathreadneedleus.com', 'Victory Capital': 'vcm.com', Hartford: 'hartfordfunds.com', PIMCO: 'pimco.com', TrueShares: 'true-shares.com', 'New York Life': 'newyorklifeinvestments.com', ALPS: 'alpsfunds.com', BondBloxx: 'bondbloxxetf.com', Cambria: 'cambriafunds.com', 'Janus Henderson': 'janushenderson.com', 'John Hancock': 'jhinvestments.com', Aptus: 'aptuscapitaladvisors.com', Principal: 'principalam.com', Grayscale: 'grayscale.com', Bitwise: 'bitwiseinvestments.com', Kurv: 'kurvinvest.com', 'Tuttle Capital': 'tuttlecap.com', TappAlpha: 'tappalpha.com', Strive: 'strive.com', Sprott: 'sprott.com', Themes: 'themesetfs.com', Matthews: 'matthewsasia.com', 'Morgan Stanley': 'morganstanley.com', 'Eaton Vance': 'eatonvance.com', Putnam: 'putnam.com', Thrivent: 'thrivent.com', Distillate: 'distillatecapital.com', Teucrium: 'teucrium.com', USCF: 'uscfinvestments.com', abrdn: 'abrdn.com', 'Volatility Shares': 'volatilityshares.com', Hashdex: 'hashdex.com', '21Shares': '21shares.com', Canary: 'canary.capital', CoinShares: 'coinshares.com', Inspire: 'inspireinvesting.com', Cboe: 'cboe.com', Alerian: 'vettafi.com', 'Unusual Whales': 'unusualwhales.com', VistaShares: 'vistashares.com', Tema: 'temaetfs.com', 'Liquid Strategies': 'lsfunds.com', Range: 'rangeetfs.com', 'Global Beta': 'globalbetaetf.com', Corgi: 'corgietfs.com', Adaptive: 'adaptiveetfs.com', Vest: 'vestfin.com', IncomeShares: 'incomeshares.com', Subversive: 'subversiveetfs.com', Intelligent: 'intelligentalpha.com', 'Mairs & Power': 'mairsandpower.com', Rayliant: 'rayliant.com', Kingsbarn: 'kingsbarn.com', Bancreek: 'bancreek.com', 'Quantify Funds': 'quantifyfunds.com', Aware: 'awareetfs.com', Militia: 'militiacapital.com', Sterling: 'sterlingcapital.com' };
const issLogo = (n, sz = 30) => ISS_DOMAIN[n] ? `<span class="isl"><img src="https://www.google.com/s2/favicons?domain=${ISS_DOMAIN[n]}&sz=128" alt="${esc(n)} logo" width="${sz}" height="${sz}" loading="lazy"></span>` : `<span class="isl" style="background:${icol(n)};color:#fff;font-weight:800">${esc(n[0])}</span>`;
function issStats(a) {
  const aum = a.reduce((m, e) => m + (e.aum || 0), 0); const fees = a.map(e => e.er).filter(x => x != null).sort((x, y) => x - y);
  const rated = a.filter(e => e.g).sort((x, y) => y.sc - x.sc); const big = [...a].sort((x, y) => (y.aum || 0) - (x.aum || 0))[0];
  return { aum, fee: fees.length ? fees[Math.floor(fees.length / 2)] : null, best: rated[0], big, nA: rated.filter(e => e.g[0] === 'A').length, payers: a.filter(e => e.y).length };
}

const ISS_FIX = { DFA: 'Dimensional', Jpmorgan: 'JPMorgan', J: 'JPMorgan', Proshares: 'ProShares', Ishares: 'iShares', Wisdomtree: 'WisdomTree', Vaneck: 'VanEck', Graniteshares: 'GraniteShares', Yieldmax: 'YieldMax', Bondbloxx: 'BondBloxx', Microsectors: 'MicroSectors', '21shares': '21Shares', Allianzim: 'Allianz', Bny: 'BNY Mellon', JHancock: 'John Hancock', 'F/m': 'F/m Investments', 'F/M': 'F/m Investments', Victoryshares: 'Victory Capital', Vegashares: 'VegaShares', 'U.S.': 'U.S. Global Investors', Horizon: 'Horizon Kinetics', First: 'First Eagle', Main: 'Main Management', Bahl: 'Bahl & Gaynor', Neuberger: 'Neuberger Berman', SP: 'SP Funds', Federated: 'Federated Hermes', Angel: 'Angel Oak', Brown: 'Brown Advisory', Davis: 'Davis Advisors', Motley: 'Motley Fool', Robo: 'ROBO Global', Cohen: 'Cohen & Steers', Return: 'Return Stacked', Timothy: 'Timothy Plan', Hotchkis: 'Hotchkis & Wiley', Russell: 'Russell Investments', Twin: 'Twin Oak', Day: 'Day Hagan', Strategy: 'Strategy Shares', Applied: 'Applied Finance', Infrastructure: 'Infrastructure Capital', Man: 'Man Group', Texas: 'Texas Capital', William: 'William Blair', Ocean: 'Ocean Park', Miller: 'Miller Value Partners', Truth: 'Truth Social', Dan: 'Wedbush', Cyber: 'Cyber Hornet', Baillie: 'Baillie Gifford', Liberty: 'Liberty One', Guinness: 'Guinness Atkinson', 'T-Rex': 'REX Shares', EA: 'Empowered Funds', Natixis: 'Natixis', Gabelli: 'Gabelli', Ark: 'ARK Invest' };
function issuer(name) {
  for (const [k, v] of ISSUERS) if (name.startsWith(k)) return v;
  const w = name.replace(/^The /, '').split(' ')[0].replace(/[,®]/g, '');
  return ISS_FIX[w] || w;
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
const SECTOR_FIRST = /aerospace|defense|energy|health ?care|biotech|pharma|\bbank|financial|utilit|insurance|homebuild|transport|retail|medical/i;
const TECH_WORDS = /technolog|semiconductor|software|\bai\b|artificial intelligence|cyber|cloud|internet/i;
function category(name0) {
  const name = name0.replace(/\bGlobal X\b/gi, '').replace(/\bWorld Gold Trust\b/gi, 'Gold');
  if (/\bmlp|midstream|pipeline/i.test(name)) return 'sector';
  for (const [id, , re] of CATS) {
    if (id === 'tech-ai' && SECTOR_FIRST.test(name) && !TECH_WORDS.test(name)) return 'sector';
    if (re.test(name)) return id;
  }
  return 'thematic';
}
const CAT_NAME = Object.fromEntries([...CATS.map(c => [c[0], c[1]]), ['thematic', 'Thematic & Other']]);
const freq = n => n >= 40 ? 'Weekly' : n >= 10 ? 'Monthly' : n >= 3 ? 'Quarterly' : n === 2 ? 'Semi-annually' : n === 1 ? 'Annually' : null;
const POP = ['VOO', 'SPY', 'QQQ', 'SCHD', 'VTI', 'JEPI', 'JEPQ', 'IBIT', 'SMH', 'VIG', 'IVV', 'QQQM', 'VYM', 'DGRO', 'SCHG', 'VUG', 'GLD', 'TLT', 'IWM', 'VXUS', 'BND', 'AGG', 'SPYI', 'QQQI', 'GPIX', 'DIVO', 'ARKK', 'XLE', 'XLK', 'VNQ', 'SGOV', 'BIL', 'JEPQ', 'MSTY', 'ULTY', 'SOXL', 'TQQQ', 'VGT', 'SCHX', 'HDV', 'NOBL', 'SPLG', 'VEA', 'VWO', 'COWZ', 'DIA', 'XLF', 'XLV', 'ETHA', 'FBTC'];

/* ---------------- enrich ---------------- */
const ALL = U.etfs.filter(e => e.price).map(e => {
  const name = (e.ln && e.ln.length > 6 ? e.ln : e.name).replace(/\s+/g, ' ').trim();
  // regular yield: strip one-time special / capital gain distributions from the trailing 12 months
  let ttmReg = e.ttm, spec = 0;
  { const now = Date.now() / 1000; const last = (e.dv || []).filter(d => d[0] > now - 365 * 86400);
    if (last.length >= 3 && last.length < 40 && !/option|covered call|income|yield|premium|buywrite|buy-write|2x|3x|bitcoin|ether/i.test(e.ln || e.name || '')) { const sv = last.map(d => d[1]).sort((a, b) => a - b); const med = sv[Math.floor(sv.length / 2)]; for (const d of last) if (d[1] > med * 2.5) spec += d[1] - med; if (spec > 0) ttmReg = Math.max(0, (e.ttm || 0) - spec); } }
  let y = e.price && ttmReg ? ttmReg / e.price * 100 : null; let ylab = 'Dividend yield (TTM)', yttm = y, dr = null;
  // monthly and weekly payers: use the current distribution rate (recent payout x payments per year / price), like issuers quote it
  { const now = Date.now() / 1000; const dv = (e.dv || []).slice().sort((a, b) => a[0] - b[0]); const rec = dv.filter(d => d[0] > now - 91 * 86400);
    if (e.price && (e.npay || 0) >= 10 && rec.length >= 2 && dv.length && dv[dv.length - 1][0] > now - 45 * 86400) {
      const per = rec.length >= 9 ? 52 : rec.length >= 5 ? 26 : 12; const lastN = dv.slice(-(per === 52 ? 4 : per === 26 ? 2 : 3));
      dr = lastN.reduce((a, d) => a + d[1], 0) / lastN.length * per / e.price * 100;
      if (dr > 0 && dr < 400) { y = dr; ylab = 'Distribution rate'; } } }
  const yAll = e.price && e.ttm ? e.ttm / e.price * 100 : null;
  const young = e.ft && (Date.now() / 1000 - e.ft) < 330 * 86400;
  const gr = GRADES[e.s];
  return { ...e, name, i: issuer(name), c: category(name), y: y && y < 400 ? y : null, ylab, yttm, yAll: yAll && yAll < 400 ? yAll : null, spec: spec > 0 ? spec : 0, ttmReg, f: freq(e.npay || 0), young, tg: gr || null, g: null, pop: POP.includes(e.s) ? 50 - POP.indexOf(e.s) * .5 : 0 };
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
const BY_ = BY;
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
/* ---------------- Value Gauge (computed every build from daily data) ---------------- */
const CAT_PE = {}; for (const [c, a] of Object.entries(byCat)) { const v = a.map(e => e.hold?.pe).filter(x => x > 0 && x < 200).sort((x, y) => x - y); if (v.length >= 5) CAT_PE[c] = v[Math.floor(v.length / 2)]; }
{
  const und = {};
  for (const t of ['QQQ', 'SPY', 'IWM', 'VOO', 'VXUS', 'AGG', 'VNQ', 'DBC', 'IBIT']) if (BY_[t]) { BY_[t].vg = valuation(BY_[t], { catPE: CAT_PE }); }
  for (const e of ALL) { if (e.vg !== undefined) continue; const u = underlyingOf(e, BY_, BENCH, BENCH_DEFAULT); e.vg = e.c === 'leveraged' ? null : valuation(e, { catPE: CAT_PE, und: u ? BY_[u] : null }); }
}
const VALUED = ALL.filter(e => e.vg);
console.log('valued', VALUED.length);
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
function head({ title, desc, canon, extra = '', ld = '', img = '/assets/og.jpg' }) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${cu(canon)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="EverythingETFs"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${cu(canon)}"><meta property="og:image" content="${SITE}${img}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#E9F7EF">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css?v=${BUILD_ID}">
${GA ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA}');</script>` : ''}
${ld ? `<script type="application/ld+json">${ldSlash(ld)}</script>` : ''}${extra}</head><body>`;
}
const LEVELS = [
  ['beginner', 'Beginner', 'New to ETFs', 'Start with the basics, in plain English.', [
    ['/guides/what-is-an-etf', 'What is an ETF?', '5-minute explainer, no jargon'],
    ['/guides/how-to-buy-your-first-etf', 'Buy your first ETF', 'Step by step, start to finish'],
    ['/tools/dividend-income-calculator', 'What will my ETF pay me?', 'Income calculator for any fund'],
    ['/ask', 'Ask any question', 'Type it, get a plain answer'],
    ['/best', 'Best ETFs by theme', 'Ranked lists with my take'],
    ['/guides', 'All beginner guides', 'Short reads, in order']]],
  ['intermediate', 'Intermediate', 'Building my portfolio', 'Compare funds, check value and plan income.', [
    ['/top-rated', 'Top-rated ETFs', 'Our A+ to F grades, ranked'],
    ['/compare', 'Compare ETFs', 'Up to four funds side by side'],
    ['/value', 'ETF Value Tool', 'Cheap, fair or expensive today?'],
    ['/tools/dividend-income-calculator', 'Dividend income calculator', 'What your shares pay you'],
    ['/tools/dividend-tax-calculator', 'Dividend tax calculator', 'What you keep after taxes'],
    ['/blog', 'Live rankings and blog', 'Updated every trading day']]],
  ['expert', 'Expert', 'Digging into the data', 'Screen, backtest and track new launches.', [
    ['/advanced-screener', 'Advanced Screener', '50+ filters across every ETF'],
    ['/tools/etf-backtester', 'ETF Backtester', 'Test any mix of funds'],
    ['/tools/etf-overlap-checker', 'Overlap checker', 'See shared holdings'],
    ['/upcoming-etfs', 'Upcoming ETFs', 'New SEC filings, not trading yet'],
    ['/delisted-etfs', 'Delisted ETFs', 'Every fund that shut down lately'],
    ['/this-week', 'This week in ETFs', 'Grade changes, raises, cuts'],
    ['/methodology', 'Grading methodology', 'How every grade is built']]],
];
function levelLinks(cls) {
  return `<div class="lvl ${cls}" data-lvl><div class="lvt" role="tablist">${LEVELS.map(([k, t], i) => `<button role="tab" data-l="${k}" aria-selected="${i === 0}">${t}</button>`).join('')}</div>${LEVELS.map(([k, t, sub, d, links], i) => `<div class="lvp" data-p="${k}"${i ? ' hidden' : ''}><p class="lvd"><b>${sub}.</b> ${d}</p><div class="lvg">${links.map(([h, tt, dd]) => `<a href="${h}"><b>${tt}</b><small>${dd}</small><span>→</span></a>`).join('')}</div></div>`).join('')}</div>`;
}
const SI = {
  home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><rect x="9" y="13" width="2" height="5" rx="1" fill="#20B26B" stroke="none"/><rect x="12" y="11" width="2" height="7" rx="1" fill="#20B26B" stroke="none"/><rect x="15" y="14.5" width="2" height="3.5" rx="1" fill="#7FDDA6" stroke="none"/>',
  grade: '<path d="M12 3 19 6v5.5c0 4.2-3 7.6-7 9.5-4-1.9-7-5.3-7-9.5V6z"/><path d="M9 15l3-7 3 7M10.2 12.5h3.6" stroke-width="1.7"/><circle cx="17.5" cy="5.5" r="2.6" fill="#20B26B" stroke="none"/>',
  screen: '<rect x="3" y="4.5" width="18" height="3.4" rx="1.7" fill="#20B26B" stroke="none"/><rect x="3" y="10.3" width="13" height="3.4" rx="1.7"/><rect x="3" y="16.1" width="8" height="3.4" rx="1.7"/><path d="M18 13.5v6M15.5 17h5" stroke="#20B26B"/>',
  value: '<path d="M3.5 17a8.5 8.5 0 0 1 17 0"/><path d="M3.5 17a8.5 8.5 0 0 1 4-7.2" stroke="#20B26B" stroke-width="2.6"/><path d="M12 17l4.2-5.2"/><circle cx="12" cy="17" r="1.7" fill="currentColor"/>',
  compare: '<rect x="3.5" y="9" width="5" height="11" rx="1.5"/><rect x="15.5" y="5" width="5" height="15" rx="1.5" fill="#20B26B" stroke="#20B26B"/><path d="M10.5 9h3M10.5 9l1.5-1.5M13.5 15h-3M13.5 15l-1.5 1.5" stroke-width="1.6"/>',
  up: '<path d="M12 3c3 2 4.5 5.5 4.5 9l-2 3h-5l-2-3C7.5 8.5 9 5 12 3z"/><circle cx="12" cy="9.5" r="1.6" fill="#20B26B" stroke="none"/><path d="M9.5 18.5 8 21M14.5 18.5 16 21M12 18v3" stroke="#20B26B"/>',
  del: '<circle cx="12" cy="12" r="8.5"/><path d="M6 18 18 6" stroke="#D9381E" stroke-width="2.2"/><path d="M9 10.5h6M9 13.5h4" stroke-width="1.5"/>',
  week: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="M10 13h4l-2.5 5" stroke="#20B26B" stroke-width="2"/>',
  best: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 6h3a3 3 0 0 1-3 4.5M7 6H4a3 3 0 0 0 3 4.5M12 14v3M8.5 20.5h7M9.5 17.5h5"/><path d="M12 5.8l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z" fill="#20B26B" stroke="none"/>',
  cats: '<rect x="3.5" y="3.5" width="7" height="7" rx="2.2" fill="#20B26B" stroke="#20B26B"/><rect x="13.5" y="3.5" width="7" height="7" rx="2.2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2.2"/><circle cx="17" cy="17" r="3.6"/>',
  rank: '<rect x="9" y="7" width="6" height="13.5" rx="1.2" fill="#20B26B" stroke="#20B26B"/><rect x="3" y="11.5" width="6" height="9" rx="1.2"/><rect x="15" y="14" width="6" height="6.5" rx="1.2"/><path d="M12 2.8v2.2" stroke="#20B26B"/>',
  issuer: '<path d="M3 20.5h18M5 20.5V9l7-5 7 5v11.5"/><path d="M9 20.5v-6h6v6"/><path d="M12 4V1.8l3 1-3 1" fill="#20B26B" stroke="#20B26B" stroke-width="1.4"/>',
  learn: '<path d="M12 6.5C9.5 4.8 6.5 4.5 3.5 5v13c3-.5 6-.2 8.5 1.5 2.5-1.7 5.5-2 8.5-1.5V5c-3-.5-6-.2-8.5 1.5z"/><path d="M12 6.5V19.5"/><path d="M15.5 5.2v5l1.5-1 1.5 1V5" fill="#20B26B" stroke="#20B26B" stroke-width="1.3"/>',
  net: '<circle cx="12" cy="12" r="3" fill="#20B26B" stroke="none"/><circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="18" r="2"/><path d="M6.6 7.3 9.8 10M17.4 7.3 14.2 10M6.6 16.7 9.8 14M17.4 16.7 14.2 14"/>',
  tools: '<rect x="4.5" y="3" width="15" height="18" rx="3"/><rect x="7.5" y="6" width="9" height="4" rx="1" fill="#20B26B" stroke="none"/><circle cx="9" cy="14" r=".9" fill="currentColor"/><circle cx="12" cy="14" r=".9" fill="currentColor"/><circle cx="15" cy="14" r=".9" fill="currentColor"/><circle cx="9" cy="17.5" r=".9" fill="currentColor"/><circle cx="12" cy="17.5" r=".9" fill="currentColor"/><rect x="14.1" y="16.6" width="1.8" height="1.8" rx=".5" fill="#20B26B" stroke="none"/>',
  blog: '<rect x="4" y="3.5" width="16" height="17" rx="3"/><rect x="7" y="6.5" width="5" height="4.5" rx="1" fill="#20B26B" stroke="none"/><path d="M14.5 7.5H17M14.5 10.5H17M7 14h10M7 17h6"/>',
  book: '<path d="M4 18.5 8 6l4 12.5M5.5 14h5"/><path d="M14.5 11.5a3 3 0 1 1 0 6M17.5 10.5v8" stroke="#20B26B" stroke-width="2"/>',
  ask: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.5V17h0A2.5 2.5 0 0 1 4 14.5z"/><circle cx="8.5" cy="10.5" r="1.1" fill="#20B26B" stroke="none"/><circle cx="12" cy="10.5" r="1.1" fill="#20B26B" stroke="none"/><circle cx="15.5" cy="10.5" r="1.1" fill="#20B26B" stroke="none"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
};
const sic = k => `<i class="sic"><svg width="18" height="18"><use href="/assets/ic.svg#${k}"/></svg></i>`;
const LOGO = '<svg class="lgm" viewBox="20 20 60 54" width="26" height="24" aria-hidden="true"><rect x="22" y="58" width="56" height="14" rx="7" fill="#13804A"/><rect x="22" y="40" width="44" height="14" rx="7" fill="#20B26B"/><rect x="22" y="22" width="56" height="14" rx="7" fill="#20B26B"/><rect x="22" y="22" width="14" height="50" rx="7" fill="currentColor"/></svg>';
let SIDE = null;
function sideTree() {
  if (SIDE) return SIDE;
  const themes = JSON.parse(fs.readFileSync('content/themes.json', 'utf8')).slice(0, 9);
  let lists = []; try { lists = LISTS.map(L => [`/blog/${L.slug}`, L.title.replace(/,? Ranked$/, '').replace(/^The /, '')]); } catch (e) {}
  const NAVSUB = globalThis.NAVSUB = {};
  const G = (k, t, hub, links, all) => { NAVSUB[k] = [links, all || null]; return `<details class="sg" data-sg="${k}"><summary class="si"><a class="sgl" href="${hub}">${sic(k)}<span>${t}</span></a><em aria-label="Show more"></em></summary><div class="ss"></div></details>`; };
  const A = (k, h, t, badge) => `<a class="si" href="${h}">${sic(k)}<span>${t}</span>${badge ? `<b class="sbg">${badge}</b>` : ''}</a>`;
  const nThemes = JSON.parse(fs.readFileSync('content/themes.json', 'utf8')).length;
  const UPK = [['dividend', 'Dividend'], ['option-income', 'Option income'], ['tech-and-themes', 'Tech and themes'], ['crypto', 'Crypto'], ['leveraged-and-inverse', 'Leveraged and inverse'], ['bonds-and-credit', 'Bonds and credit'], ['buffer-and-defined-outcome', 'Buffer'], ['international', 'International']];
  SIDE = `<nav class="sbn" aria-label="Site">${A('home', '/', 'Home')}
<a class="sbad sbtop" href="/advertise">Advertise</a>
<div class="sh3">Research</div>
${G('grade', 'Top-rated ETFs', '/top-rated', [['/top-rated/dividend', 'Top dividend ETFs'], ['/top-rated/option-income', 'Top covered call ETFs'], ['/top-rated/growth', 'Top growth ETFs'], ['/top-rated/core', 'Top core index ETFs'], ['/top-rated/bonds', 'Top bond ETFs'], ['/top-rated/tech-ai', 'Top tech and AI ETFs'], ['/top-rated/international', 'Top international ETFs'], ['/top-rated/grade/a', 'Every A-rated ETF'], ['/methodology', 'How grades work']], ['/top-rated', 'Every category'])}
${G('screen', 'Screeners', '/advanced-screener', [['/advanced-screener', 'Advanced Screener'], ['/etfs', 'ETF Directory (all ' + N.toLocaleString() + ')'], ['/new-etfs', 'New ETFs'], ['/watchlist', 'My watchlist']])}
${A('value', '/value', 'ETF Value Tool')}
${A('compare', '/compare', 'Compare ETFs')}
${G('up', 'Upcoming ETFs', '/upcoming-etfs', UPK.map(([k, t]) => ['/upcoming-etfs/type/' + k, t]), ['/upcoming-etfs', 'Every filing'])}
${A('del', '/delisted-etfs', 'Delisted ETFs', 'New')}
${A('week', '/this-week', 'This week in ETFs')}
<div class="sh3">Browse</div>
${G('best', 'Best ETF lists', '/best', themes.map(t => ['/best/' + t.slug, t.name]), ['/best', 'All ' + nThemes + ' lists'])}
${G('cats', 'Categories', '/categories', CAT_ORDER.slice(0, 12).map(c => ['/category/' + c, CAT_NAME[c]]), ['/categories', 'All categories'])}
${G('rank', 'Rankings', '/rankings', lists, ['/rankings', 'All rankings'])}
${A('blog', '/blog', 'Blog')}
${A('issuer', '/issuers', 'Issuers')}
<div class="sh3">Learn</div>
${G('learn', 'Guides', '/guides', [['start-here', 'Start here'], ['dividends-101', 'Dividends 101'], ['taxes', 'Taxes'], ['accounts', 'Accounts'], ['etf-types', 'ETF types'], ['income-strategies', 'Income strategies'], ['building-wealth', 'Building wealth'], ['reading-the-numbers', 'Reading the numbers']].map(([k, t]) => ['/guides/topic/' + k, t]), ['/guides', 'All guides'])}
${G('tools', 'Free tools', '/tools', [['/tools/dividend-income-calculator', 'Dividend income calculator'], ['/tools/drip-calculator', 'DRIP calculator'], ['/tools/dividend-tax-calculator', 'Dividend tax calculator'], ['/tools/etf-backtester', 'ETF backtester'], ['/tools/etf-overlap-checker', 'Overlap checker'], ['/tools/retirement-income-calculator', 'Retirement income calculator']], ['/tools', 'All tools'])}
${A('book', '/glossary', 'Glossary')}
${A('ask', '/ask', 'Ask a question')}
<div class="sh3">More tools</div>
${A('net', '/network', 'Our ETF sites', '13')}
</nav>`;
  return SIDE;
}
function nav() {
  const tree = sideTree();
  return `<nav class="top"><a class="logo" href="/">${LOGO}<span>everything<b>etfs</b></span></a></nav>
<aside class="sbar"><a class="logo" href="/">${LOGO}<span>everything<b>etfs</b></span></a>${tree}<div class="sbf"><a class="sbpro" href="${PRO_URL}" target="_blank" rel="noopener"><b>TopDividendETFs<em>PRO</em></b><span>Income ETF screener →</span></a></div></aside>
<header class="tbar"><button class="mbtn" aria-label="Open menu" aria-expanded="false"><i></i><i></i><i></i></button><a class="logo tlogo" href="/">${LOGO}<span>everything<b>etfs</b></span></a><div class="tsrch">${SVG_S}<input data-search placeholder="Search any ETF, or ask a question…" aria-label="Search ETFs"></div><a class="tpro" href="${PRO_URL}?utm_source=everythingetfs&utm_medium=topbar&utm_campaign=go_pro" target="_blank" rel="noopener" data-pro="topbar" aria-label="Go PRO: TopDividendETFsPRO"><span class="tl">Go PRO! 🏆</span><span class="ts">PRO 🏆</span></a><a class="wlb" href="/watchlist" aria-label="My watchlist"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg><em data-wlc></em></a><a class="k tall" href="/etfs">All ETFs</a></header>
<div class="mnav" aria-hidden="true"><div class="mnp"><div class="mnh"><a class="logo" href="/">${LOGO}<span>everything<b>etfs</b></span></a><button class="mclose" aria-label="Close menu">✕</button></div><div class="msrch">${SVG_S}<input data-search placeholder="Search ETFs or ask a question…" aria-label="Search ETFs"></div><div data-sbclone></div></div></div>`;
}
function blobs(set) {
  const S = { a: [[260, 160, 'right:-50px;top:110px'], [170, 105, 'right:120px;top:160px']], b: [[300, 180, 'right:-60px;top:140px'], [200, 120, 'right:90px;top:200px'], [280, 170, 'left:-80px;top:420px'], [170, 110, 'left:120px;top:470px']], f: [[300, 180, 'left:-60px;bottom:-40px'], [260, 160, 'right:-40px;bottom:-30px']] };
  return (S[set] || []).map(b => `<div class="blob" style="width:${b[0]}px;height:${b[1]}px;${b[2]}"></div>`).join('');
}
function foot() {
  const topCats = CAT_ORDER.slice(0, 6).map(c => `<a href="/category/${c}">${CAT_NAME[c]}</a>`).join('');
  const topIss = ISS_LIST.slice(0, 6).map(([n]) => `<a href="/issuer/${issSlug[n]}">${esc(n)}</a>`).join('');
  return `<footer class="foot">${blobs('f')}<div class="w"><div class="sub2"><div><b>Get 7 free ETF picks</b><p>Our favorite ETFs for growth and income, straight to your inbox.</p></div><form data-ml="footer"><input type="email" placeholder="Your email" aria-label="Email"><button>Send my picks</button></form></div>
<div class="fcol"><div><a class="logo" href="/"><svg class="lgm" viewBox="20 20 60 54" width="26" height="24" aria-hidden="true"><rect x="22" y="58" width="56" height="14" rx="7" fill="#13804A"/><rect x="22" y="40" width="44" height="14" rx="7" fill="#20B26B"/><rect x="22" y="22" width="56" height="14" rx="7" fill="#20B26B"/><rect x="22" y="22" width="14" height="50" rx="7" fill="currentColor"/></svg><span>everything<b>etfs</b></span></a><p>The encyclopedia for every U.S.-listed exchange-traded fund. ${N.toLocaleString()} ETFs, updated daily.</p></div>
<div><h5>Explore</h5><a href="/etfs">ETF Directory</a><a href="/categories">Categories</a><a href="/issuers">Issuers</a><a href="/new-etfs">New ETFs</a><a href="/delisted-etfs">Delisted ETFs</a><a href="/compare">Compare ETFs</a><a href="/value">ETF Value Tool</a><a href="/advanced-screener">Advanced Screener</a><a href="/upcoming-etfs">Upcoming ETFs</a><a href="/this-week">This week in ETFs</a><a href="/best">Best ETFs by theme</a><a href="/tools">Free tools</a><a href="/network">Our ETF sites</a><a href="https://everystocktool.com/" target="_blank" rel="noopener">EveryStockTool</a><a href="/glossary">Glossary</a><a href="/ask">Ask a question</a></div>
<div><h5>Categories</h5>${topCats}</div><div><h5>Issuers</h5>${topIss}</div>
<div><h5>Company</h5><a href="/top-rated">Top-rated ETFs</a><a href="/methodology">Grading methodology</a><a href="/guides">Guides</a><a href="/about">About</a><a href="/advertise">Advertise</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></div></div>
<div class="legal">© ${new Date().getFullYear()} EverythingETFs.com · Data updated ${UPD}. Prices and dividends are from public market data and may be delayed or inaccurate. Yields shown are trailing 12-month distributions divided by price. For educational purposes only. Nothing here is financial advice or a recommendation to buy or sell any security.</div></div></footer>
<script src="/assets/nav.js?v=${UPDATED.getTime()}" defer></script><script src="/assets/globe.js?v=${UPDATED.getTime()}" defer></script><script src="/assets/app.js?v=${UPDATED.getTime()}" defer></script><script src="/assets/tools.js?v=${UPDATED.getTime()}" defer></script></body></html>`;
}
function heroArtSvg(k) {
  const g = '#20B26B', m = '#7FDDA6', y = '#FFD54A', w = '#fff';
  const A = {
    options: `<path d="M14 62C34 62 44 22 60 22S86 62 106 62" fill="none" stroke="${m}" stroke-width="4" stroke-linecap="round"/><path d="M14 70h92" stroke="${w}" stroke-opacity=".25" stroke-width="2"/><rect x="50" y="8" width="20" height="14" rx="4" fill="${y}"/><text x="60" y="19" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="10" fill="#0F1A14">$</text><circle cx="34" cy="48" r="5" fill="${g}"/><circle cx="86" cy="48" r="5" fill="${g}"/><text x="14" y="18" font-family="sans-serif" font-weight="800" font-size="11" fill="${m}">CALL</text>`,
    crypto: `<circle cx="60" cy="42" r="30" fill="${y}"/><circle cx="60" cy="42" r="24" fill="none" stroke="#0F1A14" stroke-opacity=".25" stroke-width="2"/><text x="60" y="53" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="32" fill="#0F1A14">₿</text><g stroke="${m}" stroke-width="2.5"><path d="M12 20h14M12 20v-8M108 64H94M108 64v8M16 66l10-8M104 18 94 26"/></g><circle cx="12" cy="20" r="3.5" fill="${g}"/><circle cx="108" cy="64" r="3.5" fill="${g}"/>`,
    buffer: `<path d="M60 8 96 20v22c0 18-15 30-36 36-21-6-36-18-36-36V20z" fill="${g}" opacity=".9"/><path d="M60 16 88 25v17c0 14-11 23-28 28z" fill="${m}" opacity=".55"/><path d="M40 46h40" stroke="${y}" stroke-width="3" stroke-dasharray="5 4"/><path d="M46 60l10-12 8 6 12-16" fill="none" stroke="${w}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
    lev: `<path d="M12 70 40 52 58 60 104 14" fill="none" stroke="${g}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M88 12h18v18" fill="none" stroke="${g}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 62 40 56 58 58 104 44" fill="none" stroke="${m}" stroke-width="2.5" stroke-dasharray="5 5"/><rect x="14" y="10" width="40" height="24" rx="8" fill="${y}"/><text x="34" y="28" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="17" fill="#0F1A14">3x</text>`,
    bonds: `<rect x="22" y="12" width="76" height="60" rx="8" fill="${w}" opacity=".96"/><rect x="22" y="12" width="76" height="14" rx="8" fill="${g}"/><path d="M32 38h56M32 48h40M32 58h30" stroke="#BFE8CF" stroke-width="4" stroke-linecap="round"/><circle cx="84" cy="56" r="11" fill="${y}"/><text x="84" y="61" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="12" fill="#0F1A14">%</text>`,
    dividend: `<ellipse cx="38" cy="66" rx="22" ry="7" fill="#B8860B"/><rect x="16" y="50" width="44" height="16" fill="#E8B931"/><ellipse cx="38" cy="50" rx="22" ry="7" fill="${y}"/><rect x="16" y="36" width="44" height="14" fill="#E8B931"/><ellipse cx="38" cy="36" rx="22" ry="7" fill="${y}"/><path d="M70 66V40M84 66V28M98 66V14" stroke="${g}" stroke-width="9" stroke-linecap="round"/><path d="M66 72h38" stroke="${w}" stroke-opacity=".3" stroke-width="2"/>`,
    intl: `<circle cx="60" cy="42" r="32" fill="none" stroke="${m}" stroke-width="3"/><ellipse cx="60" cy="42" rx="13" ry="32" fill="none" stroke="${m}" stroke-width="2.5"/><path d="M28 42h64M33 26h54M33 58h54" stroke="${m}" stroke-width="2.5"/><circle cx="44" cy="30" r="5" fill="${y}"/><circle cx="78" cy="52" r="5" fill="${g}"/><circle cx="66" cy="22" r="4" fill="${g}"/><path d="M44 30Q62 30 78 52" fill="none" stroke="${y}" stroke-width="2" stroke-dasharray="3 3"/>`,
    tech: `<rect x="34" y="16" width="52" height="52" rx="10" fill="${g}"/><rect x="46" y="28" width="28" height="28" rx="5" fill="#0E1D16"/><text x="60" y="47" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="13" fill="${y}">AI</text><g stroke="${m}" stroke-width="3" stroke-linecap="round"><path d="M44 16V6M60 16V6M76 16V6M44 78V68M60 78V68M76 78V68M34 28H22M34 42H22M34 56H22M98 28H86M98 42H86M98 56H86"/></g>`,
    learn: `<path d="M60 20C48 12 30 10 14 14v52c16-4 34-2 46 6 12-8 30-10 46-6V14c-16-4-34-2-46 6z" fill="${w}" opacity=".96"/><path d="M60 20v52" stroke="#BFE8CF" stroke-width="3"/><path d="M24 30h24M24 40h24M24 50h18M72 30h24M72 40h24M72 50h18" stroke="#BFE8CF" stroke-width="3.5" stroke-linecap="round"/><path d="M82 8v24l7-5 7 5V8z" fill="${g}"/>`,
    grade: `<path d="M60 6 94 18v22c0 18-14 30-34 38-20-8-34-20-34-38V18z" fill="${g}"/><text x="60" y="54" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="34" fill="${w}">A+</text><path d="M98 10l2.6 5.4 6 .9-4.3 4.2 1 6-5.3-2.8-5.3 2.8 1-6-4.3-4.2 6-.9z" fill="${y}"/>`,
    rank: `<rect x="44" y="20" width="32" height="54" rx="5" fill="${g}"/><rect x="10" y="40" width="32" height="34" rx="5" fill="${m}" opacity=".7"/><rect x="78" y="50" width="32" height="24" rx="5" fill="${m}" opacity=".45"/><text x="60" y="44" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="20" fill="${w}">1</text><text x="26" y="62" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="15" fill="#0E1D16">2</text><text x="94" y="68" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="13" fill="#0E1D16">3</text><path d="M60 2l2.4 5 5.5.8-4 3.9 1 5.5-4.9-2.6-4.9 2.6 1-5.5-4-3.9 5.5-.8z" fill="${y}"/>`,
    blog: `<rect x="20" y="10" width="80" height="64" rx="9" fill="${w}" opacity=".96"/><rect x="30" y="20" width="28" height="22" rx="4" fill="${g}"/><path d="M66 22h24M66 31h24M66 40h16M30 52h60M30 62h44" stroke="#BFE8CF" stroke-width="4" stroke-linecap="round"/><path d="M34 37l6-7 5 4 8-9" fill="none" stroke="${w}" stroke-width="2.4" stroke-linecap="round"/><circle cx="96" cy="14" r="9" fill="${y}"/>`,
    best: `<path d="M38 12h44v20a22 22 0 0 1-44 0z" fill="${y}"/><path d="M82 18h12a12 12 0 0 1-12 16M38 18H26a12 12 0 0 0 12 16" fill="none" stroke="${y}" stroke-width="4"/><rect x="55" y="52" width="10" height="12" fill="#E8B931"/><rect x="42" y="64" width="36" height="9" rx="3" fill="${g}"/><path d="M60 18l3 6.2 6.8 1-4.9 4.8 1.2 6.8-6.1-3.2-6.1 3.2 1.2-6.8-4.9-4.8 6.8-1z" fill="#0F1A14" opacity=".8"/>`,
    cats: `<rect x="16" y="10" width="40" height="28" rx="8" fill="${g}"/><rect x="64" y="10" width="40" height="28" rx="8" fill="${m}" opacity=".6"/><rect x="16" y="46" width="40" height="28" rx="8" fill="${m}" opacity=".4"/><rect x="64" y="46" width="40" height="28" rx="8" fill="${y}"/><path d="M28 30l6-8 6 5 6-9" fill="none" stroke="${w}" stroke-width="2.6" stroke-linecap="round"/><text x="84" y="65" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="14" fill="#0F1A14">$</text>`,
    issuer: `<path d="M12 72h96" stroke="${w}" stroke-opacity=".3" stroke-width="2"/><path d="M18 34 60 10l42 24z" fill="${g}"/><g fill="${m}"><rect x="24" y="38" width="10" height="28" rx="2"/><rect x="44" y="38" width="10" height="28" rx="2"/><rect x="66" y="38" width="10" height="28" rx="2"/><rect x="86" y="38" width="10" height="28" rx="2"/></g><rect x="16" y="66" width="88" height="6" rx="2" fill="${g}"/><circle cx="60" cy="24" r="5" fill="${y}"/>`,
    week: `<rect x="16" y="14" width="88" height="60" rx="10" fill="${w}" opacity=".96"/><rect x="16" y="14" width="88" height="16" rx="10" fill="${g}"/><path d="M36 8v12M84 8v12" stroke="${m}" stroke-width="4" stroke-linecap="round"/><g fill="#BFE8CF"><rect x="26" y="38" width="12" height="10" rx="2"/><rect x="43" y="38" width="12" height="10" rx="2"/><rect x="60" y="38" width="12" height="10" rx="2"/><rect x="26" y="54" width="12" height="10" rx="2"/><rect x="43" y="54" width="12" height="10" rx="2"/></g><rect x="77" y="38" width="12" height="10" rx="2" fill="${y}"/><path d="M62 62l6-6 5 4 10-10" fill="none" stroke="${g}" stroke-width="3" stroke-linecap="round"/>`,
    tools: `<rect x="30" y="6" width="60" height="72" rx="10" fill="${w}" opacity=".96"/><rect x="38" y="14" width="44" height="18" rx="4" fill="#0E1D16"/><text x="78" y="28" text-anchor="end" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="12" fill="${m}">$1,055</text><g fill="#BFE8CF"><rect x="38" y="38" width="11" height="9" rx="2"/><rect x="54" y="38" width="11" height="9" rx="2"/><rect x="70" y="38" width="12" height="9" rx="2"/><rect x="38" y="52" width="11" height="9" rx="2"/><rect x="54" y="52" width="11" height="9" rx="2"/><rect x="38" y="66" width="27" height="7" rx="2"/></g><rect x="70" y="52" width="12" height="21" rx="2" fill="${g}"/>`,
    book: `<rect x="18" y="12" width="84" height="60" rx="9" fill="${w}" opacity=".96"/><text x="34" y="52" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="34" fill="${g}">A</text><text x="62" y="52" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="24" fill="#0E1D16">z</text><path d="M30 62h60" stroke="#BFE8CF" stroke-width="4" stroke-linecap="round"/><circle cx="96" cy="16" r="9" fill="${y}"/>`,
    delisted: `<rect x="14" y="10" width="92" height="64" rx="10" fill="${w}" opacity=".96"/><path d="M24 58 40 44 52 50 66 32 78 40" fill="none" stroke="#BFE8CF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M78 40 96 62" fill="none" stroke="#D9381E" stroke-width="4" stroke-linecap="round"/><g transform="rotate(-12 60 40)"><rect x="22" y="27" width="76" height="24" rx="5" fill="none" stroke="#D9381E" stroke-width="3.5"/><text x="60" y="45" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="15" letter-spacing="1.5" fill="#D9381E">DELISTED</text></g>`,
    other: `<circle cx="60" cy="42" r="30" fill="none" stroke="${m}" stroke-width="3" stroke-dasharray="6 5"/><path d="M60 22v20l14 10" fill="none" stroke="${g}" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="42" r="6" fill="${y}"/>`,
  };
  const body = A[k]; if (!body) return TG(k);
  return `<svg viewBox="0 0 120 84" aria-hidden="true">${body}</svg>`;
}
const SEC_ART = { 'start-here': 'learn', 'dividends-101': 'dividend', taxes: 'divtax', accounts: 'retire', 'etf-types': 'cats', 'income-strategies': 'options', 'building-wealth': 'growth', 'reading-the-numbers': 'backtest', 'costs-and-fees': 'fee' };
const CAT_ART = { dividend: 'dividend', 'option-income': 'options', crypto: 'crypto', buffer: 'buffer', leveraged: 'lev', bonds: 'bonds', international: 'intl', 'tech-ai': 'tech', growth: 'growth', core: 'rank', sector: 'cats', value: 'value', 'real-estate': 'issuer', commodities: 'dividend' };
const UPK_ART = { 'option-income': 'options', crypto: 'crypto', 'buffer-and-defined-outcome': 'buffer', 'leveraged-and-inverse': 'lev', 'bonds-and-credit': 'bonds', dividend: 'dividend', international: 'intl', 'tech-and-themes': 'tech', 'other-stock-strategies': 'other' };
function heroKey(c, o) {
  if (o.art) return o.art; if (!c) return null; let m;
  if (c === '/guides' || c === '/about') return 'learn';
  if ((m = c.match(/^\/guides\/topic\/(.+)/))) return SEC_ART[m[1]] || 'learn';
  if (c.startsWith('/guides/')) return 'learn';
  if ((m = c.match(/^\/upcoming-etfs\/type\/(.+)/))) return UPK_ART[m[1]] || 'upcoming';
  if (c.startsWith('/upcoming-etfs')) return 'upcoming';
  if (c.startsWith('/delisted-etfs')) return 'delisted';
  if (c === '/compare' || c.startsWith('/vs/')) return 'compare';
  if (c === '/value') return 'value'; if (c.startsWith('/value/')) return null;
  if (c.startsWith('/top-rated') || c === '/methodology') return 'grade';
  if (c === '/this-week') return 'week';
  if ((m = c.match(/^\/category\/(.+)/))) return CAT_ART[m[1]] || 'cats';
  if (c === '/categories') return 'cats';
  if (c.startsWith('/issuer')) return 'issuer';
  if (c === '/rankings') return 'rank'; if (c === '/blog') return 'blog';
  if (c.startsWith('/blog/')) return o.live ? 'rank' : 'blog';
  if (c.startsWith('/best')) return 'best';
  if (c === '/advanced-screener' || c === '/etfs' || c === '/new-etfs') return 'screener';
  if (c === '/watchlist') return 'watch'; if (c === '/tools') return 'tools';
  if (c.startsWith('/glossary')) return 'book'; if (c === '/ask') return 'ask';
  if (c === '/advertise') return 'rank';
  if (c.startsWith('/network')) return 'tools';
  return null;
}
const page = (o, body) => {
  const k = heroKey(o.canon, o);
  if (k && body.includes('<div class="hero rank">')) body = body.replace('<div class="hero rank">', '<div class="hero rank hasart">').replace('<div class="w ph">', `<div class="w ph"><div class="hart">${heroArtSvg(k)}</div>`);
  return head(o) + body + foot();
};
function gcls(g) { return !g ? '' : g[0] === 'A' ? '' : g[0].toLowerCase(); }
function rowHTML(e, i) {
  return `<tr><td><div class="tk"><span class="lg" style="--ic:${icol(e.i)}">${e.s}</span><div><b><a href="/etf/${e.s.toLowerCase()}">${e.s}</a></b><small>${esc(e.name)}</small></div></div></td><td class="hm" style="text-align:left;color:#56625B;font-size:13px">${esc(e.i)}</td><td>${money(e.price)}</td><td class="hm ${cls(e.chg)}">${pct(e.chg, 2)}</td><td class="${cls(e.r1)}">${pct(e.r1)}</td><td>${e.y ? e.y.toFixed(2) + '%' : '—'}</td><td class="hm" style="width:110px">${spark(e.w ? e.w.slice(-52) : null, 110, 30, (e.r1 || 0) >= 0 ? '#13804A' : '#D9381E')}</td></tr>`;
}
const TH = '<thead><tr><th>ETF</th><th class="hm" style="text-align:left">Issuer</th><th>Price</th><th class="hm">Today</th><th>1-Year</th><th>Yield</th><th class="hm">Trend</th></tr></thead>';
function tile(e) {
  return `<a class="tile" href="/etf/${e.s.toLowerCase()}"><div class="th"><b>${e.s}</b><span class="${cls(e.r1)}">${pct(e.r1)}</span></div><small>${esc(e.name)}</small><div class="px">${money(e.price)}</div>${spark(e.w ? e.w.slice(-52) : null, 200, 50, '#0F1A14')}<div class="tf2"><span>${e.y ? 'Yield ' + e.y.toFixed(2) + '%' : 'No dividend'}</span><span>1Y</span></div></a>`;
}
function li(e, val) { return `<a href="/etf/${e.s.toLowerCase()}"><span class="lg" style="--ic:${icol(e.i)}">${e.s}</span><div><b>${e.s}</b><small>${esc(e.name)}</small></div><em class="${val[1]}">${val[0]}</em></a>`; }

const bigMoney = v => v >= 1e12 ? '$' + (v / 1e12).toFixed(2) + 'T' : v >= 1e9 ? '$' + (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? '$' + (v / 1e6).toFixed(1) + 'M' : '$' + Math.round(v / 1e3) + 'K';


/* ---------------- house ads: TopDividendETFsPRO (until a sponsor books the site) ---------------- */
const PRO_URL = 'https://topdividendetfspro.com/';
const proAd = (kind, extraStyle = '') => kind === 'h'
  ? `<a class="pro pro-h" href="${PRO_URL}" target="_blank" rel="noopener" style="${extraStyle}"><span class="pl">From our network</span><div class="pt"><b>TopDividendETFs<em>PRO</em></b><p>Live yields, price decay, grades and total returns for every major income ETF, in one screener.</p></div><span class="pc">Try PRO →</span></a>`
  : `<a class="pro pro-s" href="${PRO_URL}" target="_blank" rel="noopener"><span class="pl">From our network</span><b>TopDividendETFs<em>PRO</em></b><p>The income ETF screener built for dividend investors: live yields, price decay, ratings and total returns.</p><ul><li>Filter by yield, decay and rating</li><li>Weekly and monthly payers</li><li>Lifetime access available</li></ul><span class="pc">See PRO →</span></a>`;

const nlInline = (head = 'Get 7 free ETF picks', sub = 'Our favorite ETFs for growth and income, plus one short email when something big changes. Free, unsubscribe anytime.') => `<div class="nlin"><div><b>${head}</b><p>${sub}</p></div><form data-ml="inline"><input type="email" placeholder="you@email.com" aria-label="Email"><button>Send me the picks</button></form></div>`;
const midInsert = (html, block) => { const parts = html.split('<h2'); if (parts.length < 3) return html + block; parts[2] = block.replace(/^/, '') + '<h2' + parts[2]; return parts[0] + '<h2' + parts[1] + parts.slice(2).join('<h2').replace(/^<h2/, ''); };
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


/* ---------------- live ranking posts (dynamic lists, rebuilt with every data refresh) ---------------- */
const fmK = v => '$' + Math.round(v).toLocaleString('en-US');
const noLev = e => e.c !== 'leveraged' && !/2x|3x|1\.5x|1\.25x|-1x|inverse|ultrapro|ultrashort|bull|bear/i.test(e.name);
const big = e => (e.aum || 0) >= 1e8;
const tkCell = e => `<td style="text-align:left"><a href="/etf/${e.s.toLowerCase()}" class="tkc"><b>$${e.s}</b><small>${esc(e.name)}</small></a></td>`;
const grCell = e => `<td>${e.g ? `<span class="hgr ${gcl(e.g)}" style="margin:0;height:28px;min-width:38px;font-size:14px">${e.g}</span>` : '<span style="color:#8A948E">NR</span>'}</td>`;
const STOCKC = ['core', 'growth', 'value', 'dividend', 'tech-ai', 'sector', 'small-mid'];
const YTD_C = {}; const ytdOf = e => { if (!e) return null; if (!(e.s in YTD_C)) { const p = periodReturns(e).find(q => q.k === 'YTD'); YTD_C[e.s] = p ? p.tr : null; } return YTD_C[e.s]; };
const calmYr = e => { const w = e.w || []; for (let i = Math.max(1, w.length - 50); i < w.length; i++) { const r = w[i] / w[i - 1] - 1; if (r > 0.5 || r < -0.4) return false; } return true; };
const oneStock = e => /Option Income Strategy|WeeklyPay|YieldBOOST|Growth (&|&amp;|and) Income|Single Stock|Bitcoin|Ether|Zcash|Solana|XRP|Crypto/i.test(e.name) || e.c === 'crypto';
let QP = null; const QQQ_POOL = () => QP || (QP = ALL.filter(e => e.s !== 'QQQ' && noLev(e) && !oneStock(e) && big(e) && ytdOf(e) != null && calmYr(e)));

// "No NAV decay since inception": share price today at or above the first close we have for the fund (monthly history since launch
// for funds over $200M, else the weekly series when the fund is young enough that it covers launch day). Needs 1+ year of trading.
const NOW_S = UPDATED.getTime() / 1000;
const navSince = e => {
  if (!e.price) return null;
  if (e.mx && e.mx.y >= 1 && e.mx.pcum != null) return { pc: e.mx.pcum, yrs: e.mx.y };
  const w = e.w || [], wt = e.wts || [];
  if (e.ft && wt.length && w.length && e.ft >= wt[0] - 14 * 86400) { const yrs = (NOW_S - e.ft) / 31557600; if (yrs >= 1 && w[0] > 0) return { pc: (e.price / w[0] - 1) * 100, yrs }; }
  return null;
};
// a steady payer: 4+ payouts in the last year and no single payout over 40% of the year's total (screens out one-off specials)
const steadyPayer = e => { const d = (e.dv || []).filter(x => x[0] > NOW_S - 366 * 86400); if (d.length < 4) return false; const t = d.reduce((a, x) => a + x[1], 0); return t > 0 && Math.max(...d.map(x => x[1])) / t <= 0.4; };
let ND = null; const NODECAY_POOL = () => ND || (ND = ALL.filter(e => e.y >= 3 && e.y < 100 && noLev(e) && e.c !== 'crypto' && big(e) && steadyPayer(e) && navSince(e) && calmYr(e)));
const LISTS = [
  { slug: 'best-performing-etfs-of-all-time', tag: 'Live ranking', title: 'The Best Performing ETFs of All Time, Ranked',
    desc: 'Every U.S. ETF with 10+ years of history, ranked by yearly total return since launch, dividends reinvested. Updated every day.',
    pick: () => ALL.filter(e => e.mx && e.mx.y >= 10 && noLev(e) && e.c !== 'crypto' && big(e)).sort((a, b) => b.mx.ann - a.mx.ann).slice(0, 300),
    cols: ['Total return / yr since launch', '$10K at launch is now', 'Years'], row: e => [`<b class="up">${e.mx.ann.toFixed(1)}%</b>`, fmK(10000 * (1 + e.mx.cum / 100)), e.mx.y.toFixed(0)],
    intro: n => `<p class="lead">These are the ${n} best-performing ETFs in America over their whole lives, ranked by how much they returned per year from launch day until today, with every dividend reinvested. Only funds with at least 10 years of history made the cut, so no lucky one-year wonders.</p><p>I love this kind of list because it cuts through the noise. Anyone can look smart over 12 months. Ten-plus years of compounding is where you find out what actually works.</p>`,
    how: 'Funds with at least 10 years of price history and $100 million or more in assets. Leveraged, inverse and crypto funds are excluded. Total return includes reinvested distributions and is measured from each fund’s first monthly close in our data.' },
  { slug: 'best-performing-dividend-etfs-of-all-time', tag: 'Live ranking', title: 'The Best Performing Dividend ETFs of All Time',
    desc: 'Dividend ETFs with 10+ years of history, ranked by total return since launch with dividends reinvested. See what $10,000 became.',
    pick: () => ALL.filter(e => e.mx && e.mx.y >= 10 && noLev(e) && (e.c === 'dividend' || (e.y >= 2 && ['value', 'core', 'international', 'sector'].includes(e.c) && /dividend|income|yield/i.test(e.name))) && big(e)).sort((a, b) => b.mx.ann - a.mx.ann).slice(0, 300),
    cols: ['Total return / yr since launch', '$10K at launch is now', 'Yield today', 'Years'], row: e => [`<b class="up">${e.mx.ann.toFixed(1)}%</b>`, fmK(10000 * (1 + e.mx.cum / 100)), e.y ? e.y.toFixed(2) + '%' : '—', e.mx.y.toFixed(0)],
    intro: n => `<p class="lead">If you want income <i>and</i> growth, this is the list. These ${n} dividend ETFs have the best yearly total returns since launch, dividends reinvested, out of every dividend fund with 10+ years of history.</p><p>Notice something: the winners usually aren't the highest yielders. The funds that compound best tend to own companies that keep raising their payouts, not the ones paying out everything today. That's been true in my own portfolio too.</p>`,
    how: 'Dividend-focused ETFs with at least 10 years of history and $100 million or more in assets, ranked by annualized total return since launch with distributions reinvested.' },
  { slug: 'best-performing-growth-etfs-of-all-time', tag: 'Live ranking', title: 'The Best Performing Growth ETFs of All Time',
    desc: 'Growth, tech and AI ETFs with 10+ years of history, ranked by total return per year since launch. What $10,000 turned into.',
    pick: () => ALL.filter(e => e.mx && e.mx.y >= 10 && noLev(e) && ['growth', 'tech-ai'].includes(e.c) && big(e)).sort((a, b) => b.mx.ann - a.mx.ann).slice(0, 300),
    cols: ['Total return / yr since launch', '$10K at launch is now', 'Fee', 'Years'], row: e => [`<b class="up">${e.mx.ann.toFixed(1)}%</b>`, fmK(10000 * (1 + e.mx.cum / 100)), e.er != null ? (+e.er).toFixed(2) + '%' : '—', e.mx.y.toFixed(0)],
    intro: n => `<p class="lead">These are the ${n} growth, tech and AI ETFs that have compounded the fastest over their entire history, with at least a decade of track record each.</p><p>Growth funds are where the biggest long-term numbers live, and also the biggest drops along the way. Before you buy one, open its page and check the "Risk and downside protection" part of its grade. It tells you how hard it fell when the market did.</p>`,
    how: 'Growth and technology ETFs with at least 10 years of history and $100 million or more in assets, ranked by annualized total return since launch.' },
  { slug: 'etfs-beating-qqq-this-year', tag: 'Live ranking', date0: '2026-12-11', title: '25 ETFs That Beat $QQQ This Year (Most People Own None of Them)',
    desc: 'The 25 ETFs with the biggest year-to-date total return lead over QQQ right now. A live list: funds that fall behind QQQ drop off automatically.',
    pick: () => { const q = ytdOf(ALL.find(e => e.s === 'QQQ')); return q == null ? [] : QQQ_POOL().filter(e => ytdOf(e) - q >= 0.5).sort((a, b) => ytdOf(b) - ytdOf(a)).slice(0, 25); },
    cols: ['Return this year', 'Beating QQQ by', 'Fee'], row: e => { const q = ytdOf(ALL.find(x => x.s === 'QQQ')); return [`<b class="up">+${ytdOf(e).toFixed(1)}%</b>`, `<b class="up">+${(ytdOf(e) - q).toFixed(1)} pts</b>`, e.er != null ? (+e.er).toFixed(2) + '%' : '—']; },
    intro: n => '', how: 'Every U.S. ETF with $100 million or more in assets that has traded since the start of the year, ranked by year-to-date total return with distributions reinvested. Leveraged, inverse, single-stock and crypto funds are excluded, and so is any fund with a one-week price move of more than 50% this year, since that usually points to a split or a data glitch. A fund has to be ahead of QQQ by at least half a point to appear, and the list shows the top 25.',
    custom: (a, L) => {
      const Q = ALL.find(e => e.s === 'QQQ'), q = ytdOf(Q), V = ALL.find(e => e.s === 'VOO'), v = V ? ytdOf(V) : null;
      const pool = QQQ_POOL(), win = pool.filter(e => ytdOf(e) - q >= 0.5).sort((x, y) => ytdOf(y) - ytdOf(x));
      const yr = new Date(Q.wt[1] * 1000).getUTCFullYear();
      const sg = x => (x >= 0 ? '+' : '') + x.toFixed(1) + '%';
      const small = a.filter(e => (e.aum || 0) < 5e9).length, qa = Q.aum || 0, sumA = a.reduce((t, e) => t + (e.aum || 0), 0);
      const cats = {}; a.forEach(e => { (cats[e.c] = cats[e.c] || []).push(e); });
      const catRows = Object.entries(cats).sort((x, y) => y[1].length - x[1].length);
      const proBox = (h, p, cta, pl) => `<a class="qpro" href="${PRO_URL}?utm_source=everythingetfs&utm_medium=${pl}&utm_campaign=beating_qqq" target="_blank" rel="noopener" data-pro="${pl}"><span class="pl">From our network</span><b>${h}</b><p>${p}</p><span class="pc">${cta} →</span></a>`;
      const rowHtml = (e, i) => `<tr><td style="text-align:left;color:#8A948E">${i + 1}</td>${tkCell(e)}${L.row(e).map(x => `<td>${x}</td>`).join('')}${grCell(e)}</tr>`;
      const head = `<thead><tr><th style="text-align:left">#</th><th style="text-align:left">ETF</th>${L.cols.map(c => `<th>${c}</th>`).join('')}<th>Grade</th></tr></thead>`;
      const qRow = `<tr class="qrow"><td style="text-align:left"></td><td style="text-align:left"><a href="/etf/qqq" class="tkc"><b>$QQQ</b><small>The bar every fund above cleared</small></a></td><td><b>${sg(q)}</b></td><td>0.0 pts</td><td>${Q.er != null ? (+Q.er).toFixed(2) + '%' : '—'}</td>${grCell(Q)}</tr>`;
      const miss = win.slice(25, 31);
      const top3 = a.slice(0, 3).map((e, i) => `<a class="t3" href="/etf/${e.s.toLowerCase()}"><span>#${i + 1}</span><b>$${e.s}</b><small>${esc(e.name)}</small><em>+${ytdOf(e).toFixed(1)}% this year</em></a>`).join('');
      const vsL = e => `/compare?t=${e.s},QQQ`;
      return `<style>.qst{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:20px 0}.qst div{background:#F3F8F5;border:1px solid var(--line);border-radius:16px;padding:14px}.qst b{display:block;font-size:26px;letter-spacing:-.02em;color:#0F1A14}.qst span{font-size:12.5px;color:#56625B}
.qpro{display:block;text-decoration:none;background:linear-gradient(135deg,#0F1A14,#12423A);color:#fff;border-radius:20px;padding:20px 22px;margin:26px 0;border:1px solid #1f5a45}.qpro .pl{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#7FDDA6;font-weight:800}.qpro b{display:block;font-size:21px;margin:6px 0 4px;color:#fff}.qpro p{color:#C9D8D0;font-size:14.5px;margin:0 0 12px}.qpro .pc{display:inline-block;background:#F5C84B;color:#0F1A14;font-weight:800;border-radius:12px;padding:9px 16px;font-size:14px}
tr.qrow td{background:#FFF7DB;font-weight:700;border-top:2px solid #F5C84B;border-bottom:2px solid #F5C84B}.qcat{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin:16px 0}.qcat a{display:block;text-decoration:none;border:1px solid var(--line);border-radius:14px;padding:12px 14px;background:#fff}.qcat b{display:block;color:#0F1A14}.qcat span{font-size:13px;color:#56625B}
.qlk{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:16px 0}.qlk a{display:block;text-decoration:none;background:#F3F8F5;border-radius:14px;padding:13px 15px;font-weight:700;color:#13804A}.qlk a small{display:block;font-weight:400;color:#56625B;font-size:12.5px;margin-top:2px}
@media(max-width:700px){.qst{grid-template-columns:repeat(2,minmax(0,1fr))}}</style>
<div class="live"><i></i>Live list · updated ${UPD}</div>
<p class="lead"><a href="/etf/qqq">$QQQ</a> is ${q >= 0 ? 'up' : 'down'} <b>${Math.abs(q).toFixed(1)}%</b> in ${yr} with dividends reinvested. Out of ${pool.length.toLocaleString()} U.S. ETFs with $100 million or more in assets, <b>${win.length.toLocaleString()}</b> are doing better. These are the top 25, ranked by total return so far this year.</p>
<p>Almost everybody owns the Nasdaq-100 in one form or another. Almost nobody owns the funds on this page. ${small} of the 25 have under $5 billion in assets, and all 25 put together hold ${sumA < qa ? `about ${Math.round(sumA / qa * 100)}% of the money sitting in $QQQ` : 'a fraction of what the big index funds hold'}. That's the gap I find interesting: the best returns of the year are sitting in funds most investors have never looked up.</p>
<div class="qst"><div><b>${sg(q)}</b><span>$QQQ total return, ${yr}</span></div>${v != null ? `<div><b>${sg(v)}</b><span>S&amp;P 500 ($VOO), ${yr}</span></div>` : ''}<div><b>+${ytdOf(a[0]).toFixed(1)}%</b><span>#1 on this list ($${a[0].s})</span></div><div><b>${win.length.toLocaleString()}</b><span>ETFs ahead of $QQQ right now</span></div></div>
<div class="t3w">${top3}</div>
${proBox('Chasing returns is easy. Keeping them is the hard part.', 'TopDividendETFsPRO shows live yields, price decay, ratings and total returns for 130+ income ETFs in one screener, so you can see which funds actually hold their value.', 'Open the PRO screener', 'top')}
<h2>The 25 ETFs beating $QQQ in ${yr}</h2>
<p>Ranked by year-to-date total return. The yellow row is $QQQ itself, so you can see exactly how far ahead each fund is. Click any ticker for its full page.</p>
<div class="tbw"><table class="t lt">${head}<tbody>${a.slice(0, 10).map(rowHtml).join('')}</tbody><tbody>${a.slice(10).map((e, i) => rowHtml(e, i + 10)).join('')}${qRow}</tbody></table></div>
<p style="font-size:13.5px;color:#56625B">This list rebuilds itself every trading day. When a fund slips behind $QQQ it drops off, and the next one in line takes its place. Right now ${win.length > 25 ? `${(win.length - 25).toLocaleString()} more funds are ahead of $QQQ but outside the top 25` : 'every fund ahead of $QQQ is shown'}.</p>
${nlInline('Get the next list before anyone else', 'New rankings and our 7 favorite ETFs for growth and income, straight to your inbox. Free.')}
<h2>What's actually working this year</h2>
<p>Here's how the 25 break down by type. When one category shows up over and over, that tells you where the market's money has been going, and it's also a warning. A list dominated by one theme can reverse fast.</p>
<div class="qcat">${catRows.map(([c, arr]) => `<a href="/category/${c}"><b>${CAT_NAME[c]}: ${arr.length}</b><span>${arr.slice(0, 4).map(e => '$' + e.s).join(', ')}${arr.length > 4 ? ' and more' : ''}</span></a>`).join('')}</div>
<p>Want to see how the top three stack up against the Nasdaq-100 directly? ${a.slice(0, 3).map(e => `<a href="${vsL(e)}">$${e.s} vs $QQQ</a>`).join(', ')}.</p>
<h2>Before you buy the top of a one-year list</h2>
<p>I've been investing for 11 years, and I've watched this exact movie many times. A fund has a monster year, money piles in, and the next year it gives a chunk of it back. One good year tells you what worked. It doesn't tell you what will.</p>
<ul><li><b>Check more than one year.</b> Open the fund's page and look at 3 and 5 year returns. Our <a href="/blog/etfs-that-beat-the-sp-500">list of ETFs that beat the S&amp;P 500 over 5 years</a> is a much higher bar.</li>
<li><b>Look at how hard it falls.</b> Every fund page has a risk and downside section in its <a href="/methodology">EverythingETFs Grade</a>. Funds that win big usually lose big too.</li>
<li><b>Know what's inside.</b> A lot of this year's winners are concentrated in one sector or theme. That's a bet, not a diversified core holding.</li>
<li><b>Mind the fee.</b> $QQQ costs ${Q.er != null ? (+Q.er).toFixed(2) + '%' : 'very little'} a year. Some funds here cost several times that. Use the <a href="/tools">fee and overlap tools</a> before you swap.</li></ul>
${proBox('Want income from your winners, not just a number on a screen?', 'PRO ranks weekly and monthly income ETFs by total return and price decay, with advanced filters and ratings. From $12.95 a month or lifetime access.', 'See what PRO tracks', 'mid')}
${miss.length ? `<h2>Just missed the cut</h2><p>These are next in line. If something in the top 25 falls behind, one of these moves up.</p><div class="tbw"><table class="t lt">${head}<tbody>${miss.map((e, i) => rowHtml(e, i + 25)).join('')}</tbody></table></div>` : ''}
<h2>Keep digging</h2>
<div class="qlk"><a href="/advanced-screener">Advanced screener<small>Sort every ETF by YTD, 1, 3 and 5 year returns</small></a><a href="/blog/best-performing-etfs-of-all-time">Best performing ETFs of all time<small>10+ years of compounding, ranked</small></a><a href="/blog/etfs-that-beat-the-sp-500">ETFs that beat the S&amp;P 500<small>The 5-year scoreboard</small></a><a href="/blog/best-performing-growth-etfs-of-all-time">Best growth ETFs of all time<small>Where the big long-term numbers live</small></a><a href="/compare">Compare tool<small>Line up any funds side by side</small></a><a href="/top-rated">Top-rated ETFs<small>The best grade in every category</small></a><a href="/rankings">All live rankings<small>${LISTS.length} lists, updated daily</small></a><a href="/network">Our ETF sites<small>13 more free tools and rankings</small></a></div>
<h2>How we built this list</h2><p>${L.how} Data refreshes every trading day, so this page always shows the current ranking and the count in the title stays at 25 as long as at least 25 funds are ahead.</p>
${proBox('One screener for every income ETF that matters', 'Live yields, price decay, ratings and total returns for 130+ income ETFs. Built by the same team as this site.', 'Try TopDividendETFsPRO', 'end')}
<div class="next"><b>Go deeper:</b> see the <a href="/top-rated">top-rated ETFs in every category</a>, or check whether a fund is cheap or expensive right now with the <a href="/value">value tool</a>.</div>
<p style="color:#8A948E;font-size:13px">Past performance does not guarantee future results. Year-to-date returns can change quickly. Rankings are generated from public market data and our own calculations, for education only. Not financial advice.</p>`;
    } },
  { slug: 'top-24-highest-yield-etfs-no-nav-decay', tag: 'Live ranking', date0: '2026-12-13', title: 'Top 24 Highest Yield ETFs With NO NAV Decay Since Inception',
    desc: 'The 24 highest-yielding ETFs whose share price is still at or above where it started on day one. A live list: any fund that slips below its launch price drops off automatically.',
    pick: () => NODECAY_POOL().filter(e => navSince(e).pc >= 0).sort((a, b) => b.y - a.y).slice(0, 24),
    cols: ['Yield', 'Price vs. launch', 'Years', 'Pays'], row: e => { const n = navSince(e); return [`<b class="up">${e.y.toFixed(2)}%</b>`, `<b class="up">${pct(n.pc)}</b>`, n.yrs.toFixed(1), e.f || '—']; },
    intro: n => '', how: 'Every U.S. ETF with $100 million or more in assets, at least one year of trading, a yield of 3% or more and a steady payout record (4 or more payouts in the last 12 months, with no single payout making up more than 40% of the year, so one-time special distributions don’t inflate the yield). A fund qualifies only if its share price today is at or above its first closing price. Leveraged, inverse and crypto funds are excluded, and so is any fund with a one-week price move of more than +50% or −40% in the last year (usually a data glitch). Yield is the current distribution rate for weekly and monthly payers and the trailing 12-month yield for everything else.',
    custom: (a, L) => {
      const pool = NODECAY_POOL(), held = pool.filter(e => navSince(e).pc >= 0).sort((x, y) => y.y - x.y), lost = pool.length - held.length;
      const hy = pool.filter(e => e.y >= 8), hyHeld = hy.filter(e => navSince(e).pc >= 0).length;
      const avgY = a.reduce((t, e) => t + e.y, 0) / a.length, avgYrs = a.reduce((t, e) => t + navSince(e).yrs, 0) / a.length;
      const proBox = (h, p, cta, pl) => `<a class="qpro" href="${PRO_URL}?utm_source=everythingetfs&utm_medium=${pl}&utm_campaign=no_nav_decay" target="_blank" rel="noopener" data-pro="${pl}"><span class="pl">From our network</span><b>${h}</b><p>${p}</p><span class="pc">${cta} →</span></a>`;
      const rowHtml = (e, i) => `<tr><td style="text-align:left;color:#8A948E">${i + 1}</td>${tkCell(e)}${L.row(e).map(x => `<td>${x}</td>`).join('')}${grCell(e)}</tr>`;
      const head = `<thead><tr><th style="text-align:left">#</th><th style="text-align:left">ETF</th>${L.cols.map(c => `<th>${c}</th>`).join('')}<th>Grade</th></tr></thead>`;
      const miss = held.slice(24, 30);
      const near = pool.filter(e => { const pc = navSince(e).pc; return pc < 0 && pc > -5; }).sort((x, y) => y.y - x.y).slice(0, 6);
      const top3 = a.slice(0, 3).map((e, i) => `<a class="t3" href="/etf/${e.s.toLowerCase()}"><span>#${i + 1}</span><b>$${e.s}</b><small>${esc(e.name)}</small><em>${e.y.toFixed(1)}% yield · price ${pct(navSince(e).pc)}</em></a>`).join('');
      const freq = {}; a.forEach(e => { freq[e.f || 'Other'] = (freq[e.f || 'Other'] || 0) + 1; });
      const cats = {}; a.forEach(e => { (cats[e.c] = cats[e.c] || []).push(e); });
      const catRows = Object.entries(cats).sort((x, y) => y[1].length - x[1].length);
      return `<style>.qst{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:20px 0}.qst div{background:#F3F8F5;border:1px solid var(--line);border-radius:16px;padding:14px}.qst b{display:block;font-size:26px;letter-spacing:-.02em;color:#0F1A14}.qst span{font-size:12.5px;color:#56625B}
.qpro{display:block;text-decoration:none;background:linear-gradient(135deg,#0F1A14,#12423A);color:#fff;border-radius:20px;padding:20px 22px;margin:26px 0;border:1px solid #1f5a45}.qpro .pl{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#7FDDA6;font-weight:800}.qpro b{display:block;font-size:21px;margin:6px 0 4px;color:#fff}.qpro p{color:#C9D8D0;font-size:14.5px;margin:0 0 12px}.qpro .pc{display:inline-block;background:#F5C84B;color:#0F1A14;font-weight:800;border-radius:12px;padding:9px 16px;font-size:14px}
.qcat{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin:16px 0}.qcat a{display:block;text-decoration:none;border:1px solid var(--line);border-radius:14px;padding:12px 14px;background:#fff}.qcat b{display:block;color:#0F1A14}.qcat span{font-size:13px;color:#56625B}
.qlk{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:16px 0}.qlk a{display:block;text-decoration:none;background:#F3F8F5;border-radius:14px;padding:13px 15px;font-weight:700;color:#13804A}.qlk a small{display:block;font-weight:400;color:#56625B;font-size:12.5px;margin-top:2px}
.ndx{background:#FFF7DB;border:1px solid #F5C84B;border-radius:16px;padding:16px 18px;margin:20px 0}.ndx b{color:#0F1A14}
@media(max-width:700px){.qst{grid-template-columns:repeat(2,minmax(0,1fr))}}</style>
<div class="live"><i></i>Live list · updated ${UPD}</div>
<p class="lead">High yield is easy to find. High yield that doesn't eat your money is not. Out of <b>${pool.length.toLocaleString()}</b> steady-paying U.S. ETFs yielding 3% or more, <b>${lost.toLocaleString()}</b> trade below the price they started at. These are the <b>${a.length}</b> highest-yielding funds whose share price is still at or above where it was on day one.</p>
<p>That's what "no NAV decay" means here: if you bought on launch day, you've collected every payout <i>and</i> your shares are worth at least what you paid. The list checks itself every trading day. The moment a fund's price slips below its launch price, it drops off and the next one moves up.</p>
<div class="qst"><div><b>${avgY.toFixed(1)}%</b><span>Average yield of the ${a.length}</span></div><div><b>${a[0].y.toFixed(1)}%</b><span>Highest yield on the list ($${a[0].s})</span></div><div><b>${avgYrs.toFixed(1)} yrs</b><span>Average track record</span></div><div><b>${hy.length ? Math.round(hyHeld / hy.length * 100) + '%' : '—'}</b><span>Of 8%+ yielders that kept their launch price</span></div></div>
<div class="t3w">${top3}</div>
${proBox('Price decay is the #1 trap in income investing.', 'TopDividendETFsPRO flags price decay, live yields, ratings and total returns for 130+ income ETFs in one screener, so you can spot the funds that hold their value.', 'Open the PRO screener', 'top')}
<h2>The ${a.length} highest yield ETFs with no NAV decay</h2>
<p>Ranked by yield. "Price vs. launch" is how far the share price is above its first closing price, not counting payouts. Click any ticker for its full page, payout history and grade.</p>
<div class="tbw"><table class="t lt">${head}<tbody>${a.slice(0, 12).map(rowHtml).join('')}</tbody><tbody>${a.slice(12).map((e, i) => rowHtml(e, i + 12)).join('')}</tbody></table></div>
<p style="font-size:13.5px;color:#56625B">This list rebuilds itself every trading day. ${held.length > a.length ? `${(held.length - a.length).toLocaleString()} more funds also have no NAV decay but a lower yield.` : ''} Pay schedules on this list: ${Object.entries(freq).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(', ')}.</p>
${nlInline('Get the next list before anyone else', 'New rankings and our 7 favorite ETFs for growth and income, straight to your inbox. Free.')}
<h2>Why NAV decay matters more than yield</h2>
<p>When a fund pays out more than it actually earns, the difference comes out of the share price. You still get your monthly check, but the thing producing the check keeps shrinking. A 15% yield on a fund that loses 20% of its price a year leaves you behind, and every future payout gets smaller because it's paid on a smaller base.</p>
<div class="ndx"><b>Quick example:</b> $10,000 in a fund that yields 12% but loses 15% of its price a year pays you about $1,200 in year one. By year three your shares are worth about $6,100, and the same 12% yield now pays roughly $730. A fund on this list that holds its price keeps paying on the full $10,000.</div>
<p>I've been investing in dividend funds for 11 years, and this is the mistake I see most often: people pick by the yield number on the screen and never check what happened to the price. This list does that check for you.</p>
<h2>What kinds of funds make the cut</h2>
<p>Here's how the ${a.length} break down. Most high yielders that hold their price use options in a more conservative way, or own assets that grow on their own.</p>
<div class="qcat">${catRows.map(([c, arr]) => `<a href="/category/${c}"><b>${CAT_NAME[c]}: ${arr.length}</b><span>${arr.slice(0, 4).map(e => '$' + e.s).join(', ')}${arr.length > 4 ? ' and more' : ''}</span></a>`).join('')}</div>
${proBox('Want to screen every income ETF this way?', 'PRO shows price decay, yield, total return and ratings side by side for 130+ income ETFs, with advanced filters and a new Payout Stability Score. From $12.95 a month or lifetime access.', 'See what PRO tracks', 'mid')}
${miss.length ? `<h2>Next in line</h2><p>These also have no NAV decay, just a slightly lower yield. If something in the top ${a.length} slips below its launch price, one of these moves up.</p><div class="tbw"><table class="t lt">${head}<tbody>${miss.map((e, i) => rowHtml(e, i + 24)).join('')}</tbody></table></div>` : ''}
${near.length ? `<h2>On the edge</h2><p>High yielders sitting just under their launch price right now (within 5%). A good few weeks and they're back on the list; a bad few and they fall further.</p><div class="tbw"><table class="t lt"><thead><tr><th style="text-align:left">ETF</th><th>Yield</th><th>Price vs. launch</th><th>Years</th></tr></thead><tbody>${near.map(e => `<tr>${tkCell(e)}<td><b>${e.y.toFixed(2)}%</b></td><td><b class="dn">${pct(navSince(e).pc)}</b></td><td>${navSince(e).yrs.toFixed(1)}</td></tr>`).join('')}</tbody></table></div>` : ''}
<h2>Keep digging</h2>
<div class="qlk"><a href="/blog/high-yield-etfs-that-kept-their-value">High-yield ETFs that kept their value<small>6%+ yields with a flat or rising price over 3+ years</small></a><a href="/blog/best-covered-call-etfs-by-total-return">Best covered call ETFs by total return<small>Ranked by what investors actually earned</small></a><a href="/blog/best-monthly-dividend-etfs">Best monthly dividend ETFs<small>Monthly payers ranked by our grade</small></a><a href="/advanced-screener">Advanced screener<small>Filter every ETF by yield, returns and more</small></a></div>
<h2>How we built this list</h2><p>${L.how} Data refreshes every trading day, so this page always shows the current ranking and the count in the title stays at 24 as long as at least 24 funds qualify.</p>
${proBox('One screener for every income ETF that matters', 'Live yields, price decay, ratings and total returns for 130+ income ETFs. Built by the same team as this site.', 'Try TopDividendETFsPRO', 'end')}
<div class="next"><b>Go deeper:</b> see the <a href="/top-rated">top-rated ETFs in every category</a>, or check whether a fund is cheap or expensive right now with the <a href="/value">value tool</a>.</div>
<p style="color:#8A948E;font-size:13px">Past performance does not guarantee future results. A fund's price can fall below its launch price at any time, and distributions can be cut or include return of capital. Rankings are generated from public market data and our own calculations, for education only. Not financial advice.</p>`;
    } },
  { slug: 'etfs-that-beat-the-sp-500', tag: 'Live ranking', title: 'Only a Handful of ETFs Beat the S&P 500 Over 5 Years. Here They Are.',
    desc: 'Every U.S. ETF that beat the S&P 500 (VOO) on total return over the last 5 years, ranked by how much it won by each year.',
    pick: () => ALL.filter(e => e.eg && e.eg.win >= 4.75 && e.eg.ex > 0 && STOCKC.includes(e.c) && e.eg.bench === 'VOO' && noLev(e) && big(e)).sort((a, b) => b.eg.ex - a.eg.ex).slice(0, 300),
    cols: ['Beat VOO by (per yr)', 'Total return / yr', 'Category'], row: e => [`<b class="up">+${e.eg.ex.toFixed(1)} pts</b>`, e.eg.tr.toFixed(1) + '%', CAT_NAME[e.c]],
    intro: n => { const all = ALL.filter(x => x.eg && x.eg.win >= 4.75 && STOCKC.includes(x.c) && x.eg.bench === 'VOO' && noLev(x) && big(x)); const won = all.filter(x => x.eg.ex > 0).length; return `<p class="lead">Out of ${all.length.toLocaleString()} U.S. stock ETFs with five years of history and $100 million+ in assets, only <b>${won}</b> beat the S&amp;P 500 on total return over the last five years. That's ${Math.round(won / all.length * 100)}%. Here are the top ${n}, ranked by how much they won by each year.</p><p>This is why I always tell beginners to start with a cheap S&amp;P 500 fund. Beating it is genuinely hard, even for professionals. The funds below pulled it off, and it's worth understanding how.</p>`; },
    how: 'U.S. stock ETFs (dividend, growth, value, core, sector, tech and small/mid cap; benchmark VOO) with at least 4.75 years of history and $100 million+ in assets. We compare annualized 5-year total return, dividends reinvested, with VOO over the exact same weeks.' },
  { slug: 'high-yield-etfs-that-kept-their-value', tag: 'Live ranking', title: 'High-Yield ETFs That Pay 6%+ and Did NOT Lose Value',
    desc: 'ETFs yielding 6% or more whose share price is flat or up over 3+ years. The rare high yielders without price decay.',
    pick: () => ALL.filter(e => e.y >= 6 && e.y < 60 && e.eg && e.eg.win >= 2.75 && e.eg.pr >= 0 && noLev(e) && big(e)).sort((a, b) => b.y - a.y).slice(0, 300),
    cols: ['Yield (TTM)', 'Price change / yr', 'Total return / yr', 'Pays'], row: e => [`<b class="up">${e.y.toFixed(2)}%</b>`, pct(e.eg.pr), e.eg.tr.toFixed(1) + '%', e.f || '—'],
    intro: n => `<p class="lead">Most funds paying 6% or more slowly shrink. The checks come in while the share price bleeds out. These ${n} are the exceptions: big yields <i>and</i> a share price that has held up or grown over at least three years.</p><p>Price decay is the number one trap I see new income investors fall into. I learned it the expensive way. This list exists so you don't have to.</p>`,
    how: 'ETFs with a trailing 12-month yield of 6% or more, at least 2.75 years of history, $100 million+ in assets and a share price that is flat or higher (annualized) over the measured window.' },
  { slug: 'best-covered-call-etfs-by-total-return', tag: 'Live ranking', title: 'The Best Covered Call ETFs, Ranked by What They Actually Returned',
    desc: 'Covered call and option income ETFs ranked by total return with distributions reinvested, not by yield. The real scoreboard.',
    pick: () => ALL.filter(e => e.c === 'option-income' && e.eg && e.eg.win >= 1.9 && noLev(e) && big(e)).sort((a, b) => b.eg.tr - a.eg.tr).slice(0, 300),
    cols: ['Total return / yr', 'Yield (TTM)', 'Price change / yr', 'Years measured'], row: e => [`<b class="${e.eg.tr >= 0 ? 'up' : 'dn'}">${e.eg.tr.toFixed(1)}%</b>`, e.y ? e.y.toFixed(1) + '%' : '—', pct(e.eg.pr), e.eg.win.toFixed(1)],
    intro: n => `<p class="lead">Covered call ETFs are usually ranked by yield. That's the wrong scoreboard. These ${n} are ranked by total return, payouts reinvested, which is what actually ended up in investors' accounts.</p><p>A fund paying 30% that lost 25% of its price didn't really pay you 30%. When you sort by total return, the leaderboard looks very different.</p>`,
    how: 'Covered call and option income ETFs with at least about 2 years of history and $100 million+ in assets, ranked by annualized total return with distributions reinvested.' },
  { slug: 'what-10000-in-these-etfs-became', tag: 'Live ranking', title: 'What $10,000 Invested at Launch in These ETFs Is Worth Today',
    desc: 'The ETFs that turned $10,000 into the most money since launch, with 15+ years of history. Dividends reinvested, updated daily.',
    pick: () => ALL.filter(e => e.mx && e.mx.y >= 15 && noLev(e) && e.c !== 'crypto' && big(e)).sort((a, b) => b.mx.cum - a.mx.cum).slice(0, 300),
    cols: ['$10K at launch is now', 'Launched', 'Total return / yr'], row: e => [`<b class="up">${fmK(10000 * (1 + e.mx.cum / 100))}</b>`, new Date(e.mx.s * 1000).getUTCFullYear(), e.mx.ann.toFixed(1) + '%'],
    intro: n => `<p class="lead">Ten thousand dollars. One purchase. Then nothing but time and reinvested dividends. These are the ${n} ETFs that turned $10,000 at launch into the most money, among funds with at least 15 years of history.</p><p>This is the most powerful idea in investing, and the most boring: buy something good and let it sit. Every number below is what patience looks like.</p>`,
    how: 'ETFs with at least 15 years of history and $100 million+ in assets, ranked by cumulative total return since launch with distributions reinvested. Leveraged, inverse and crypto funds are excluded.' },
  { slug: 'best-dividend-growth-etfs', tag: 'Live ranking', title: 'The ETFs Raising Their Dividends the Fastest',
    desc: 'ETFs ranked by how fast their payouts grew each year over the last 5 years, with no payout cuts. Your future paycheck, ranked.',
    pick: () => ALL.filter(e => e.eg && e.eg.dg != null && e.eg.cuts === 0 && e.eg.win >= 4.75 && e.y >= 1.5 && (e.npay || 0) >= 4 && (e.c === 'dividend' || /dividend/i.test(e.name)) && !/income|premium|option|buywrite|covered|bond|high yield|credit/i.test(e.name) && e.eg.dg < 30 && noLev(e) && big(e)).sort((a, b) => b.eg.dg - a.eg.dg).slice(0, 300),
    cols: ['Payout growth / yr', 'Yield (TTM)', 'Total return / yr'], row: e => [`<b class="up">+${e.eg.dg.toFixed(1)}%</b>`, e.y.toFixed(2) + '%', e.eg.tr.toFixed(1) + '%'],
    intro: n => `<p class="lead">A 2% yield that grows 12% a year pays more than a 5% yield in about a decade. These ${n} ETFs grew their payouts the fastest over recent years, with zero cuts along the way.</p><p>Dividend growth is the part of income investing that changed my life the most. Your yield on what you originally paid keeps climbing every year without you adding a dollar.</p>`,
    how: 'Dividend stock ETFs with 5 years of history, at least quarterly payouts, a yield of at least 1.5%, $100 million+ in assets and no year-over-year payout drop of 20% or more, ranked by compound annual growth of full calendar-year payouts.' },
  { slug: 'best-monthly-dividend-etfs', tag: 'Live ranking', title: 'The Best Monthly Dividend ETFs, Ranked by Our Grade',
    desc: 'ETFs that pay every month with a 4%+ yield, ranked by the EverythingETFs Grade: returns, income quality, risk, cost and more.',
    pick: () => ALL.filter(e => e.f === 'Monthly' && e.y >= 4 && e.y < 60 && e.g && noLev(e) && big(e)).sort((a, b) => b.sc - a.sc).slice(0, 300),
    cols: ['Score', 'Yield (TTM)', 'Category'], row: e => [`<b>${e.sc.toFixed(0)}</b>`, e.y.toFixed(2) + '%', CAT_NAME[e.c]],
    intro: n => `<p class="lead">Getting paid every month is one of the best feelings in investing. Your income finally lines up with your bills. These are the ${n} best monthly payers yielding 4% or more, ranked not by yield but by our full grade.</p><p>The grade weighs total return, price decay, payout growth, risk, fees, taxes and liquidity, so a fund can't top this list on a flashy yield alone.</p>`,
    how: 'ETFs paying monthly with a trailing yield of 4% or more and $100 million+ in assets, ranked by EverythingETFs Grade score.' },
];
for (const L of LISTS) {
  const a = L.pick();
  L.count = a.length; L.arr = a;
  L.top = a[0];
  L.PER = 30; L.pages = Math.max(1, Math.ceil(a.length / L.PER));
  L.tableFor = (pg) => `<div class="tbw"><table class="t lt"><thead><tr><th style="text-align:left">#</th><th style="text-align:left">ETF</th>${L.cols.map(c => `<th>${c}</th>`).join('')}<th>Grade</th></tr></thead><tbody>${a.slice((pg - 1) * L.PER, pg * L.PER).map((e, i0) => { const i = (pg - 1) * L.PER + i0; return `<tr><td style="text-align:left;color:#8A948E">${i + 1}</td>${tkCell(e)}${L.row(e).map(v => `<td>${v}</td>`).join('')}${grCell(e)}</tr>`; }).join('')}</tbody></table></div>`;
  L.pager = (pg) => L.pages < 2 ? '' : `<nav class="pgr" aria-label="Ranking pages">${pg > 1 ? `<a href="/blog/${L.slug}${pg > 2 ? '/page/' + (pg - 1) : ''}">← Previous</a>` : '<span></span>'}<div>${Array.from({ length: L.pages }, (_, k) => k + 1).map(k => k === pg ? `<b>${k}</b>` : `<a href="/blog/${L.slug}${k > 1 ? '/page/' + k : ''}">${k}</a>`).join('')}</div>${pg < L.pages ? `<a href="/blog/${L.slug}/page/${pg + 1}">Next: #${pg * L.PER + 1} to #${Math.min(a.length, (pg + 1) * L.PER)} →</a>` : '<span></span>'}</nav>`;
  const top3 = a.slice(0, 3).map((e, i) => `<a class="t3" href="/etf/${e.s.toLowerCase()}"><span>#${i + 1}</span><b>$${e.s}</b><small>${esc(e.name)}</small><em>${L.row(e)[0].replace(/<[^>]+>/g, '')}</em></a>`).join('');
  L.html = `<div class="live"><i></i>Live list · updated ${UPD}</div>${L.intro(a.length)}<div class="t3w">${top3}</div>${nlInline('Get the next list before anyone else', 'New rankings and our 7 favorite ETFs for growth and income, straight to your inbox. Free.')}<h2>The full ranking${L.pages > 1 ? `: #1 to #${L.PER} of ${a.length}` : ''}</h2>${L.tableFor(1)}${L.pager(1)}
<h2>How we built this list</h2><p>${L.how} Data refreshes every trading day, so this page always shows the current ranking. Click any fund to see its full page, dividend history and <a href="/methodology">EverythingETFs Grade</a>.</p>
<div class="next"><b>Go deeper:</b> see the <a href="/top-rated">top-rated ETFs in every category</a>, or line up your favorites in the <a href="/compare">compare tool</a>.</div>
<p style="color:#8A948E;font-size:13px">Past performance does not guarantee future results. Rankings are generated from public market data and our own calculations, for education only. Not financial advice.</p>`;
  if (L.custom) L.html = a.length ? L.custom(a, L) : L.html;
  L.date = L.date0 || '2026-12-08'; L.img = `/assets/blog/${L.slug}.jpg`; L.live = true;
}

const DAILY = POSTS.slice();
POSTS = [...LISTS.map(L => ({ slug: L.slug, title: L.title, desc: L.desc, date: L.date, tag: L.tag, html: L.html, img: L.img, live: true })), ...POSTS];

/* ---------------- data files ---------------- */
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT + '/data', { recursive: true });
const MIN = ALL.map(e => ({ s: e.s, n: e.name, i: e.i, c: e.c, cn: CAT_NAME[e.c], p: e.price ? +e.price.toFixed(2) : null, chg: e.chg != null ? +e.chg.toFixed(2) : null, r1: e.r1 != null ? +e.r1.toFixed(1) : null, r3: e.r3 != null ? +e.r3.toFixed(1) : null, r5: e.r5 != null ? +e.r5.toFixed(1) : null, y: e.y ? +e.y.toFixed(2) : null, f: e.f, g: e.g, ft: e.ft, sc: e.sc ?? undefined, ic: ISS_COLOR[e.i] ? icol(e.i) : undefined, a: e.aum ? Math.round(e.aum / 1e5) / 10 : undefined, er: e.er ?? undefined, pop: e.pop || undefined, sp: e.w ? e.w.slice(-52).filter((_, i) => i % 2 === 0) : [] }));
fs.writeFileSync(OUT + '/data/etfs.json', JSON.stringify({ updated: U.updated, etfs: MIN }));
fs.writeFileSync(OUT + '/data/search.json', JSON.stringify(MIN.map(e => e.pop ? [e.s, e.n, e.pop] : [e.s, e.n])));
// small market snapshot used by the EveryStockTool.com header strip
fs.writeFileSync(OUT + '/data/tape.json', JSON.stringify({ updated: U.updated, q: ['SPY', 'QQQ', 'DIA', 'IWM', 'TLT', 'GLD', 'IBIT'].map(s => BY[s] && BY[s].price ? [s, BY[s].price, BY[s].chg || 0] : null).filter(Boolean) }));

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
const THEMES = JSON.parse(fs.readFileSync('content/themes.json', 'utf8'));
  var themePick = function (q) {
    if (q.tickers) return q.tickers.map(t => BY[t]).filter(Boolean).sort((a, b) => (b.sc || 0) - (a.sc || 0));
    const re = q.re ? new RegExp(q.re, 'i') : null, nre = q.noRe ? new RegExp(q.noRe, 'i') : null;
    return ALL.filter(e => noLev(e) && (e.aum || 0) >= 3e7 && (!q.cat || q.cat.includes(e.c) || (re && q.re && !q.cat)) && (!re || re.test(e.name)) && (!nre || !nre.test(e.name)) && (!q.noCats || !q.noCats.includes(e.c)) && (!q.minY || (e.y || 0) >= q.minY) && (!q.minPay || (e.npay || 0) >= q.minPay) && (!q.maxPay || (e.npay || 0) <= q.maxPay) && (q.maxEr == null || (e.er != null && e.er <= q.maxEr)))
      .sort((a, b) => (b.g ? b.sc : -1) - (a.g ? a.sc : -1) || (b.aum || 0) - (a.aum || 0)).slice(0, 25);
  }
  var THEME_PAGES = [];
  for (const th of THEMES) {
    const a = themePick(th.q); if (a.length < 3) continue;
    THEME_PAGES.push({ ...th, a });
  }
  
  const FS = Object.values((U.filings || {}).series || {}).filter(f => f.n && !/class [a-z]|investor class|institutional/i.test(f.n)).sort((x, y) => y.filed.localeCompare(x.filed));
  const fs30 = FS.filter(f => Date.now() - Date.parse(f.filed + 'T12:00:00Z') < 30 * 86400000).length;
  const scrN = ALL.filter(e => e.y >= 4 && e.g && /^A/.test(e.g) && e.eg && e.eg.pr >= 0 && noLev(e)).length;
  const topG = RATED.filter(e => e.aum > 5e9).slice(0, 3);
  const vf = ['SPY', 'QQQ', 'SCHD'].map(t => BY[t]).filter(e => e && e.vg);
  const gauge = e => { const sc = Math.max(2, Math.min(98, e.vg.score)); const ang = Math.PI * (1 - sc / 100); const x = 50 + 36 * Math.cos(ang), y = 46 - 36 * Math.sin(ang); return `<div class="pg"><svg viewBox="0 0 100 54"><path d="M14 46a36 36 0 0 1 72 0" fill="none" stroke="url(#vgg)" stroke-width="9" stroke-linecap="round"/><line x1="50" y1="46" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#0F1A14" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="46" r="4" fill="#0F1A14"/></svg><b>$${e.s}</b>${vgChip(e.vg)}</div>`; };
  const LBN = { 'best-performing-etfs-of-all-time': 'Best of all time', 'etfs-that-beat-the-sp-500': 'Beat the S&P 500', 'high-yield-etfs-that-kept-their-value': '6%+ yield, no decay', 'best-covered-call-etfs-by-total-return': 'Best covered call', 'best-dividend-growth-etfs': 'Fastest dividend growth', 'best-performing-dividend-etfs-of-all-time': 'Top dividend ETFs' };
  const LB = [...LISTS.filter(L => LBN[L.slug]).map(L => ({ id: L.slug, tab: LBN[L.slug], col: L.cols[0], rows: L.arr.slice(0, 5).map(e => [e, L.row(e)[0]]), href: '/blog/' + L.slug }))];
  const movers = ALL.filter(e => e.aum > 2e9 && e.chg != null && noLev(e)).sort((x, y) => y.chg - x.chg).slice(0, 5);
  LB.unshift({ id: 'movers', tab: "Today's top movers", col: 'Today', rows: movers.map(e => [e, `<b class="${cls(e.chg)}">${pct(e.chg, 2)}</b>`]), href: '/etfs?sort=chg' });
  write('index.html', page({ title: 'EverythingETFs: Every U.S. ETF in One Place', desc: `Research all ${N.toLocaleString()} U.S.-listed ETFs in one place. Prices, dividend yields, returns, payout schedules and side-by-side comparisons, updated daily.`, canon: '/', ld },
    `<div class="hero hh"><div class="hbg" aria-hidden="true">${blobs('b')}</div>${nav()}
<div class="hgrid"><div class="hc2"><div class="note"><i></i>${N.toLocaleString()} ETFs tracked · updated ${UPD}</div><h1 class="big">Every ETF on earth.<br>One place.</h1><p class="lede">Prices, yields, grades and fair value for every U.S.-listed ETF, explained in plain English. Free.</p>
<div class="bs"><input data-search placeholder="Search any ETF, or ask a question…" aria-label="Search ETFs, guides and tools, or ask a question"><button class="k" type="button">Search</button></div>
<div class="hpop"><span>Popular:</span>${['SCHD', 'VOO', 'QQQ', 'JEPQ', 'QQQI', 'IBIT'].filter(t => BY[t]).map(t => `<a href="/etf/${t.toLowerCase()}">$${t}</a>`).join('')}</div>
<div class="hnet"><span>Our other sites:</span><a href="https://topdividendetfs.com/" target="_blank" rel="noopener">TopDividendETFs</a><a href="https://weeklyetfs.com/" target="_blank" rel="noopener">WeeklyETFs</a><a href="https://monthlyetfs.com/" target="_blank" rel="noopener">MonthlyETFs</a><a href="https://growthetfs.com/" target="_blank" rel="noopener">GrowthETFs</a><a href="https://etftotalreturns.com/" target="_blank" rel="noopener">ETFTotalReturns</a><a href="https://topetfs.com/" target="_blank" rel="noopener">TopETFs</a><a href="https://dividendprojection.com/" target="_blank" rel="noopener">DividendProjection</a><a href="https://topdividendtools.com/" target="_blank" rel="noopener">TopDividendTools</a><a href="https://everystocktool.com/" target="_blank" rel="noopener">EveryStockTool</a><a class="all" href="/network">See all →</a></div></div>
<div class="gw"><canvas id="globe" aria-label="Spinning globe of ETF tickers. Drag to spin it, click a ticker to open that fund." data-tk="${GLOBE_TK}"></canvas><div class="ghint">Drag to spin · <span class="hv">click</span><span class="tp">tap</span> any ticker</div>${S ? `<a class="chip" href="/etf/schd" style="left:-40px;top:90px"><b>SCHD</b><span class="${cls(S.r1)}">${pct(S.r1)} past year</span></a>` : ''}${Q && Q.y ? `<a class="chip" href="/etf/qqqi" style="right:-30px;top:300px"><b>QQQI</b>${Q.y.toFixed(1)}% yield</a>` : ''}</div></div></div>
<div class="tape" aria-label="Today's moves in popular ETFs"><div class="tapei">${(() => { const t = POP.filter((x, i, a) => a.indexOf(x) === i).map(x => BY[x]).filter(e => e && e.price).slice(0, 28); const one = t.map(e => `<a href="/etf/${e.s.toLowerCase()}"><b>${e.s}</b><span>${money(e.price)}</span><em class="${cls(e.chg)}">${pct(e.chg, 2)}</em></a>`).join(''); return one + one; })()}</div></div>
<div class="w">
<div class="sec lvsec rv"><div class="sh"><h2>Start where you are</h2><p>Pick your level and we'll show you the right tools.</p></div>${levelLinks('lvh')}</div>
<div class="sec"><div class="sh"><h2>Four tools you won't find together anywhere else</h2><p>All free, all updated every trading day.</p></div><div class="pf2 rv">
<a class="pfc pfg" href="/top-rated"><div class="pft"><span class="lbadge">Grades</span><h3>Every ETF, graded A+ to F</h3><p>Returns, income, risk, cost and taxes in one letter. Re-graded weekly.</p></div><div class="pfv"><div class="pfw"><i></i><i></i><i></i><span>Top rated today</span></div>${topG.map(e => `<div class="pgr"><span class="hgr ${gcl(e.g)}">${e.g}</span><b>$${e.s}</b><i><u style="width:${e.sc.toFixed(0)}%"></u></i><em>${e.sc.toFixed(0)}</em></div>`).join('')}</div><span class="pfa">See top-rated ETFs →</span></a>
<a class="pfc pfv2" href="/value"><div class="pft"><span class="lbadge">Value Tool</span><h3>Is it cheap, fair or expensive?</h3><p>Today's price against each fund's own fair value line. ${VALUED.length.toLocaleString()} ETFs.</p></div><div class="pfv pgs"><div class="pfw"><i></i><i></i><i></i><span>Value gauge</span></div><svg width="0" height="0" style="position:absolute"><defs><linearGradient id="vgg"><stop offset="0" stop-color="#20B26B"/><stop offset=".5" stop-color="#E8B931"/><stop offset="1" stop-color="#D9381E"/></linearGradient></defs></svg>${vf.map(gauge).join('')}</div><span class="pfa">Check any ETF →</span></a>
<a class="pfc pfs" href="/advanced-screener"><div class="pft"><span class="lbadge">Screener</span><h3>Filter every ETF 50+ ways</h3><p>Total return, yield, price decay, grade, holdings and more.</p></div><div class="pfv"><div class="pfw"><i></i><i></i><i></i><span>Live screen</span></div><div class="pchips"><span>Yield 4%+</span><span>Grade A or better</span><span>No price decay</span></div><div class="pres"><b>${scrN}</b> ETFs match right now</div></div><span class="pfa">Start screening →</span></a>
<a class="pfc pfu" href="/upcoming-etfs"><div class="pft"><span class="lbadge">From SEC filings</span><h3>See new ETFs before they launch</h3><p>${fs30} new funds filed in the last 30 days, each linked to its filing.</p></div><div class="pfv"><div class="pfw"><i></i><i></i><i></i><span>Latest SEC filings</span></div>${FS.slice(0, 3).map(f => `<div class="pup"><i></i><span>${esc(f.n.replace(/\s+ETF$/, '').slice(0, 42))}</span><em>${new Date(f.filed + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}</em></div>`).join('')}</div><span class="pfa">See what's coming →</span></a>
</div></div>
<div class="sec"><div class="sh"><h2>ETF leaderboards</h2><p>Live rankings from real data, refreshed every trading day.</p></div><div class="lb card rv" data-tabs><div class="lbt" role="tablist">${LB.map((t, i) => `<button role="tab" data-t="${t.id}" aria-selected="${i === 0}">${esc(t.tab)}</button>`).join('')}</div>${LB.map((t, i) => `<div class="lbp" data-p="${t.id}"${i ? ' hidden' : ''}><div class="lbh"><span>#</span><span>ETF</span><span>${t.col}</span><span>Grade</span></div>${t.rows.map(([e, v], j) => `<a class="lbr" href="/etf/${e.s.toLowerCase()}"><span class="lbn">${j + 1}</span><span class="lbe"><b>$${e.s}</b><small>${esc(e.name)}</small></span><span class="lbv">${v}</span><span>${e.g ? `<span class="hgr ${gcl(e.g)}" style="margin:0;height:28px;min-width:38px;font-size:13px">${e.g}</span>` : '<span style="color:#c4ccc7">—</span>'}</span></a>`).join('')}<a class="lbm" href="${t.href}">See the full ranking →</a></div>`).join('')}</div></div>
<div class="sec h2c"><div><div class="sh" style="text-align:left"><h2>Top-rated this week</h2><p>Highest graded funds with $1B+ in assets.</p></div><div class="trg trg2">${RATED.filter(e => e.aum > 1e9).slice(0, 6).map(e => `<a href="/etf/${e.s.toLowerCase()}"><span class="hgr ${gcl(e.g)}" style="margin:0">${e.g}</span><div><b>${e.s}</b><small>${esc(e.name)}</small></div><em>${e.sc.toFixed(0)}</em></a>`).join('')}</div><p style="margin-top:14px"><a class="b2" href="/top-rated">All top-rated ETFs →</a></p></div>
${DAILY.length ? `<div><div class="sh" style="text-align:left"><h2>ETF of the day</h2><p>One fund a day, explained like a friend would.</p></div><a class="card blead" href="/blog/${DAILY[0].slug}"><span class="gt">${pDate(DAILY[0].date)}</span><h2 style="font-size:24px">${esc(DAILY[0].title)}</h2><p>${esc(DAILY[0].desc)}</p><span class="b2" style="display:inline-block;margin-top:14px">Read today's post →</span></a><p style="margin-top:14px"><a class="b2" href="/blog">Every post →</a></p></div>` : ''}</div>
<div class="sec"><div class="sh"><h2>Explore by category</h2><p>From dividend payers to Bitcoin funds.</p></div><div class="cats">${CAT_ORDER.slice(0, 12).map(c => `<a class="cat" href="/category/${c}">${ci(c)}<b>${CAT_NAME[c]}</b><span>${(byCat[c] || []).length.toLocaleString()} ETFs</span></a>`).join('')}</div><p style="text-align:center;margin-top:18px"><a class="b2" href="/categories">All categories →</a> <a class="b2" href="/best">Best ETFs by theme →</a></p></div>
${proAd('h')}
<div class="bar" style="margin:40px 0 10px"><div><b>Run an ETF? Sponsor EverythingETFs</b><p>One exclusive partner across every page of the site.</p></div><a class="k" href="/advertise">See sponsorship</a></div>
</div>`));
}

/* ---------------- directory ---------------- */
function dirPage(rel, { title, desc, h1, lede, crumb, cat = '', iss = '', ssr = [] }) {
  const catOpts = `<option value="">All categories</option>` + CAT_ORDER.map(c => `<option value="${c}"${c === cat ? ' selected' : ''}>${CAT_NAME[c]}</option>`).join('');
  write(rel, page({ title, desc, canon: '/' + rel.replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '') },
    `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb">${crumb}</div><h1>${esc(h1)}</h1><p>${lede}</p>
<div class="bs" style="margin:22px 0 0"><input id="dq" placeholder="Filter by ticker, name or issuer" aria-label="Filter ETFs"><button class="k" type="button">Filter</button></div>
${cat || iss ? '' : `<div class="pills">${CAT_ORDER.slice(0, 10).map(c => `<a href="/category/${c}">${CAT_NAME[c]}<em>${(byCat[c] || []).length}</em></a>`).join('')}</div>`}</div></div>
<div class="w" style="margin-top:26px"><div class="lay"><div class="side">
${cat || iss ? '' : `<div class="fb"><h4>Category</h4><select id="fcat">${catOpts}</select></div>`}
<div class="fb"><h4>Pays dividends</h4>${['Weekly', 'Monthly', 'Quarterly', 'Annually'].map(f => `<label><input type="checkbox" data-f="${f}">${f}</label>`).join('')}</div>
<div class="fb"><h4>Minimum yield</h4><select id="fym"><option value="">Any</option><option>1</option><option>2</option><option>3</option><option>5</option><option>8</option><option>12</option></select></div>
<div class="fb"><h4>Graded ETFs</h4><label><input type="checkbox" id="fgr">Only show graded funds</label></div>
${proAd('s')}</div>
<div><div class="card" id="dir" data-cat="${cat}" data-iss="${esc(iss)}" style="padding:10px 18px"><div class="tbar"><b id="dcount">${ssr.length.toLocaleString()} ETFs</b><div class="seg"><button data-s="pop" class="on">Popular</button><button data-s="sc">Top rated</button><button data-s="y">Highest yield</button><button data-s="r1">Best 1-yr</button><button data-s="chg">Today</button><button data-s="ft">Newest</button><button data-s="s">A–Z</button></div></div>
<div class="tbw"><table class="t"><thead><tr><th>ETF</th><th class="hm" style="text-align:left">Category</th><th>Grade</th><th>Price</th><th class="hm">Today</th><th>1-Year</th><th>Yield</th><th class="hm">Trend</th></tr></thead><tbody id="dbody">${ssr.slice(0, 50).map(e => `<tr><td><div class="tk"><span class="lg" style="--ic:${icol(e.i)}">${e.s}</span><div><b><a href="/etf/${e.s.toLowerCase()}">${e.s}</a></b><small>${esc(e.name)}</small></div></div></td><td class="hm" style="text-align:left;color:#56625B;font-size:13px">${CAT_NAME[e.c]}</td><td>${e.g ? `<span class="gr ${gcls(e.g)}">${e.g}</span>` : '—'}</td><td>${money(e.price)}</td><td class="hm ${cls(e.chg)}">${pct(e.chg, 2)}</td><td class="${cls(e.r1)}">${pct(e.r1)}</td><td>${e.y ? e.y.toFixed(2) + '%' : '—'}</td><td class="hm" style="width:110px">${spark(e.w ? e.w.slice(-52) : null, 110, 30, (e.r1 || 0) >= 0 ? '#13804A' : '#D9381E')}</td></tr>`).join('')}</tbody></table></div>
<div class="pg" id="dpg"></div></div>
<noscript><p style="padding:20px">Full list: ${ssr.map(e => `<a href="/etf/${e.s.toLowerCase()}">${e.s}</a>`).join(', ')}</p></noscript>
${proAd('h', 'margin-top:22px')}</div></div></div>`));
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
  `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Categories</div><h1>ETF Categories</h1><p>Every U.S. ETF, sorted into ${CAT_ORDER.length} plain-English categories.</p></div></div>
<div class="w" style="margin-top:30px"><div class="cats">${CAT_ORDER.map(c => `<a class="cat" href="/category/${c}">${ci(c)}<b>${CAT_NAME[c]}</b><span>${(byCat[c] || []).length.toLocaleString()} ETFs</span><p style="font-size:13px;color:#56625B;margin-top:8px">${CAT_INFO[c]}</p></a>`).join('')}</div></div>`));

/* ---------------- issuers ---------------- */
for (const [n, a] of ISS_LIST) {
  dirPage(`issuer/${issSlug[n]}/index.html`, { title: `${n} ETFs: All ${a.length} Funds, Yields and Returns`, desc: `See all ${a.length} ${n} ETFs with prices, dividend yields, 1-year returns and payout schedules, updated daily.`, h1: `${n} ETFs`, lede: (() => { const st = issStats(a); return `<span style="display:flex;gap:14px;align-items:center;margin-bottom:10px">${issLogo(n)}<span>All ${a.length} ETFs from ${esc(n)}, with live prices, yields and returns.</span></span>${st.aum ? `Together they hold about <b>${bigMoney(st.aum)}</b>.` : ''}${st.big ? ` The biggest is <a href="/etf/${st.big.s.toLowerCase()}"><b>$${st.big.s}</b></a>.` : ''}${st.best ? ` The highest-graded is <a href="/etf/${st.best.s.toLowerCase()}"><b>$${st.best.s}</b></a> (${st.best.g})${st.nA ? `, one of ${st.nA} A-rated funds here` : ''}.` : ''}${st.fee != null ? ` Median fee ${st.fee.toFixed(2)}%.` : ''}`; })(), crumb: `<a href="/">Home</a> › <a href="/issuers">Issuers</a> › ${esc(n)}`, iss: n, ssr: popSort(a) });
}
for (const [w, c] of Object.entries(ISS_FIX)) { const o = slug(w), nw = issSlug[c]; if (!o || !nw || o === nw || Object.values(issSlug).includes(o)) continue; write(`issuer/${o}/index.html`, `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(c)} ETFs | EverythingETFs</title><meta name="robots" content="noindex"><link rel="canonical" href="${SITE}/issuer/${nw}"><meta http-equiv="refresh" content="0; url=/issuer/${nw}"></head><body><a href="/issuer/${nw}">${esc(c)} ETFs</a></body></html>`); }
{
  const tot = ISS_LIST.map(([n, a]) => [n, a, issStats(a)]).sort((x, y) => y[2].aum - x[2].aum);
  write('issuers/index.html', page({ title: `ETF Issuers Directory: All ${ISS_LIST.length} Fund Families Ranked by Assets`, desc: `Every ETF issuer in one place: ${ISS_LIST.length} fund families ranked by total assets, with fund counts, median fees, top-rated funds and links to every ETF they run.`, canon: '/issuers' },
  `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Issuers</div><h1>The ETF Issuer Directory</h1><p>${ISS_LIST.length} fund families with three or more U.S.-listed ETFs, ranked by the total assets they manage in ETFs. Tap any issuer to see every fund they run.</p><div class="msrch vs big"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="issq" placeholder="Search issuers, e.g. Vanguard or NEOS" aria-label="Search issuers" autocomplete="off"></div></div></div>
<div class="w">${DISC}<p id="issn" class="fine" style="margin-top:16px;display:none"></p><div class="isg" id="issg" style="margin-top:22px">${tot.map(([n, a, st], i) => `<a data-q="${esc(n.toLowerCase())}" href="/issuer/${issSlug[n]}">${issLogo(n)}<div style="min-width:0"><b>${i + 1}. ${esc(n)}</b><small>${a.length} ETFs${st.aum ? ` · ${bigMoney(st.aum)}` : ''}${st.fee != null ? ` · median fee ${st.fee.toFixed(2)}%` : ''}</small>${st.best ? `<small style="display:block">Top rated: <b style="display:inline;font-size:12.5px">$${st.best.s}</b> (${st.best.g})</small>` : ''}</div></a>`).join('')}</div>
<p class="fine" style="margin-top:18px">Logos belong to their respective owners and are shown only to identify each fund family. Asset totals add up each issuer's U.S.-listed ETFs we track and may differ from the issuer's own figures.</p></div>
<script>(function(){var q=document.getElementById('issq'),n=document.getElementById('issn'),a=[].slice.call(document.querySelectorAll('#issg a'));q.addEventListener('input',function(){var v=q.value.toLowerCase().trim(),c=0;a.forEach(function(x){var ok=!v||x.dataset.q.indexOf(v)>-1;x.style.display=ok?'':'none';if(ok)c++});n.style.display=v?'':'none';n.textContent=c?c+(c===1?' issuer matches':' issuers match'):'No issuer matches that. Try a shorter name.'});q.addEventListener('keydown',function(e){if(e.key==='Enter'){var f=a.filter(function(x){return x.style.display!=='none'})[0];if(f&&q.value.trim())location.href=f.href}})})();</script>`));
}

/* ---------------- new etfs ---------------- */
{
  const a = ALL.filter(e => e.ft && e.ft > Date.now() / 1000 - 180 * 86400).sort((x, y) => y.ft - x.ft);
  write('new-etfs/index.html', page({ title: `New ETFs: Every Fund Launched in the Last 6 Months`, desc: `${a.length} new ETFs launched in the last six months, with launch dates, issuers and early performance.`, canon: '/new-etfs' },
    `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › New ETFs</div><h1>New ETF Launches</h1><p>${a.length} ETFs started trading in the last six months. Newest first.</p></div></div>
<div class="w" style="margin-top:26px"><div class="card"><div class="tbw"><table class="t"><thead><tr><th>ETF</th><th class="hm" style="text-align:left">Issuer</th><th>Launched</th><th>Price</th><th class="hm">Category</th></tr></thead><tbody>${a.map(e => `<tr><td><div class="tk"><span class="lg" style="--ic:${icol(e.i)}">${e.s}</span><div><b><a href="/etf/${e.s.toLowerCase()}">${e.s}</a></b><small>${esc(e.name)}</small></div></div></td><td class="hm" style="text-align:left">${esc(e.i)}</td><td>${new Date(e.ft * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}</td><td>${money(e.price)}</td><td class="hm" style="color:#56625B">${CAT_NAME[e.c]}</td></tr>`).join('')}</tbody></table></div></div></div>`));
}


/* ---------------- top rated ---------------- */
{
  const row = (e, i) => `<tr onclick="location.href='/etf/${e.s.toLowerCase()}'" style="cursor:pointer"><td style="color:#8A948E;width:44px;text-align:left">${i + 1}</td><td style="text-align:left"><div class="tk"><span class="lg" style="--ic:${icol(e.i)}">${e.s}</span><div><b><a href="/etf/${e.s.toLowerCase()}">${e.s}</a></b><small>${esc(e.name)}</small></div></div></td><td class="hm" style="text-align:left;color:#56625B;font-size:13px">${CAT_NAME[e.c]}</td><td><span class="hgr ${gcl(e.g)}" style="margin:0;height:30px;min-width:40px;font-size:15px">${e.g}</span></td><td>${e.sc.toFixed(0)}</td><td class="hm">${e.eg.tr != null ? pct(e.eg.tr) : '—'}</td><td>${e.y ? e.y.toFixed(2) + '%' : '—'}</td><td class="hm">${e.er != null ? (+e.er).toFixed(2) + '%' : '—'}</td></tr>`;
  const head = `<thead><tr><th style="text-align:left">#</th><th style="text-align:left">ETF</th><th class="hm" style="text-align:left">Category</th><th>Grade</th><th>Score</th><th class="hm">Total return / yr</th><th>Yield</th><th class="hm">Fee</th></tr></thead>`;
  const top = RATED.slice(0, 100);
  const dist = {}; RATED.forEach(e => { const k = e.g[0]; dist[k] = (dist[k] || 0) + 1; });
  const TRC = CAT_ORDER.filter(c => c !== 'leveraged' && RATED.some(e => e.c === c));
  const catSecs = `<div class="sec" style="margin-top:34px"><div class="sh" style="text-align:left"><h2>Top-rated by category</h2><p>Each category has its own page with every graded fund, ranked.</p></div><div class="trcg">${TRC.map(c => { const a = RATED.filter(e => e.c === c); return `<a class="trcc" href="/top-rated/${c}"><div class="trch"><i>${heroArtSvg(CAT_ART[c] || 'cats')}</i><div><b>${CAT_NAME[c]}</b><small>${a.length.toLocaleString()} graded funds</small></div></div>${a.slice(0, 3).map((e, i) => `<div class="trcr"><em>${i + 1}</em><span class="hgr ${gcl(e.g)}">${e.g}</span><strong>$${e.s}</strong><small>${e.sc.toFixed(0)}</small></div>`).join('')}<span class="rkgo">See all ${a.length.toLocaleString()} →</span></a>`; }).join('')}</div></div>`;
  globalThis.TRC_PAGES = [];
  for (const c of TRC) {
    const a = RATED.filter(e => e.c === c), PER = 100, pages = Math.max(1, Math.ceil(a.length / PER)), base = `/top-rated/${c}`;
    for (let pg = 1; pg <= pages; pg++) {
      const sl = a.slice((pg - 1) * PER, pg * PER); globalThis.TRC_PAGES.push(base + (pg > 1 ? '/page/' + pg : ''));
      const pager = pages < 2 ? '' : `<nav class="pgr">${pg > 1 ? `<a href="${base}${pg > 2 ? '/page/' + (pg - 1) : ''}">← Previous</a>` : '<span></span>'}<div>${Array.from({ length: pages }, (_, i) => i + 1).map(i => i === pg ? `<b>${i}</b>` : `<a href="${base}${i > 1 ? '/page/' + i : ''}">${i}</a>`).join('')}</div>${pg < pages ? `<a href="${base}/page/${pg + 1}">Next 100 →</a>` : '<span></span>'}</nav>`;
      write(`top-rated/${c}${pg > 1 ? '/page/' + pg : ''}/index.html`, page({ art: CAT_ART[c] || 'grade', title: `Top-Rated ${CAT_NAME[c]} ETFs: ${a.length.toLocaleString()} Funds Graded A+ to F${pg > 1 ? ` (Page ${pg})` : ''} | EverythingETFs`, desc: `The best ${CAT_NAME[c].toLowerCase()} ETFs ranked by EverythingETFs Grade. ${a.length.toLocaleString()} funds scored on returns, income, risk, cost and taxes. Top rated now: ${a.slice(0, 3).map(e => e.s).join(', ')}.`.slice(0, 158), canon: `${base}${pg > 1 ? '/page/' + pg : ''}` },
        `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/top-rated">Top Rated</a> › ${CAT_NAME[c]}</div><span class="lbadge">Graded ${GRADED_ON}</span><h1>Top-rated ${CAT_NAME[c]} ETFs</h1><p>${CAT_INFO[c]} All ${a.length.toLocaleString()} graded funds, best first.</p></div></div>
<div class="w" style="margin-top:26px"><div class="pills">${TRC.map(x => `<a href="/top-rated/${x}"${x === c ? ' style="background:#0F1A14;color:#fff"' : ''}>${CAT_NAME[x]}</a>`).join('')}</div>
<div class="card" style="margin-top:18px"><div class="sh2"><h2 style="font-size:22px">${CAT_NAME[c]} ETFs, #${(pg - 1) * PER + 1} to #${(pg - 1) * PER + sl.length}</h2><a href="/category/${c}">Browse all ${(byCat[c] || []).length.toLocaleString()} (graded or not) →</a></div><div class="tbw"><table class="t">${head}<tbody>${sl.map((e, i) => row(e, (pg - 1) * PER + i)).join('')}</tbody></table></div>${pager}</div></div>`));
    }
  }
  globalThis.GR_PAGES = {};
  const GW = { A: 'the strongest funds we grade: they beat or match their benchmark, pay reliably, and cost little', B: 'solid funds with one or two weak spots', C: 'average funds: nothing broken, nothing special', D: 'funds with real weaknesses, often high fees, lagging returns or shrinking payouts', F: 'the weakest funds we grade, usually from price decay, heavy losses or high cost' };
  for (const k of ['A', 'B', 'C', 'D', 'F']) {
    const a = RATED.filter(e => e.g[0] === k), PER = 100, pages = Math.max(1, Math.ceil(a.length / PER)); globalThis.GR_PAGES[k.toLowerCase()] = a.length ? pages : 0; if (!a.length) continue;
    const base = `/top-rated/grade/${k.toLowerCase()}`;
    const tabs = `<div class="gtabs">${['A', 'B', 'C', 'D', 'F'].map(x => `<a href="/top-rated/grade/${x.toLowerCase()}" class="${x === k ? 'on' : ''}"><span class="hgr ${gcl(x)}" style="margin:0">${x}</span><b>${(dist[x] || 0).toLocaleString()}</b></a>`).join('')}<a href="/top-rated" class="gall">All grades</a></div>`;
    for (let pg = 1; pg <= pages; pg++) {
      const sl = a.slice((pg - 1) * PER, pg * PER);
      const pager = pages < 2 ? '' : `<nav class="pgr">${pg > 1 ? `<a href="${base}${pg > 2 ? '/page/' + (pg - 1) : ''}">← Previous</a>` : '<span></span>'}<div>${Array.from({ length: pages }, (_, i) => i + 1).map(i => i === pg ? `<b>${i}</b>` : `<a href="${base}${i > 1 ? '/page/' + i : ''}">${i}</a>`).join('')}</div>${pg < pages ? `<a href="${base}/page/${pg + 1}">Next 100 →</a>` : '<span></span>'}</nav>`;
      write(`top-rated/grade/${k.toLowerCase()}${pg > 1 ? '/page/' + pg : ''}/index.html`, page({ title: `Every ${k}-Rated ETF: ${a.length.toLocaleString()} Funds${pg > 1 ? ` (Page ${pg})` : ''} | EverythingETFs`, desc: `All ${a.length.toLocaleString()} ETFs with an EverythingETFs Grade of ${k}${k === 'A' ? '+, A or A-' : k === 'F' ? '' : `+, ${k} or ${k}-`}, ranked by score. ${k}-rated funds are ${GW[k]}.`.slice(0, 158), canon: `${base}${pg > 1 ? '/page/' + pg : ''}` },
        `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/top-rated">Top Rated</a> › Grade ${k}</div><span class="lbadge">Graded ${GRADED_ON}</span><h1>Every ${k}-rated ETF</h1><p>${a.length.toLocaleString()} funds earn ${k === 'A' || k === 'F' ? 'an' : 'a'} ${k}. These are ${GW[k]}. <a href="/methodology" style="color:#9FE7BE;font-weight:700">How grades work →</a></p></div></div>
<div class="w" style="margin-top:26px">${tabs}<div class="card" style="margin-top:18px"><div class="sh2"><h2 style="font-size:22px">${k}-rated ETFs, #${(pg - 1) * PER + 1} to #${(pg - 1) * PER + sl.length}</h2><span style="color:#8A948E;font-size:13px">Ranked by score</span></div><div class="tbw"><table class="t">${head}<tbody>${sl.map((e, i) => row(e, (pg - 1) * PER + i)).join('')}</tbody></table></div>${pager}</div></div>`));
    }
  }
  write('top-rated/index.html', page({ title: `Top-Rated ETFs: Every ETF Graded A+ to F (${GRADED_ON})`, desc: `The highest-rated ETFs by EverythingETFs Grade, out of ${RATED.length.toLocaleString()} graded funds. Scored on returns vs. benchmark, income, downside risk, cost, tax efficiency, liquidity and size. Updated weekly.`, canon: '/top-rated' },
    `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Top Rated</div><h1>Top-Rated ETFs</h1><p>We grade ${RATED.length.toLocaleString()} U.S. ETFs from A+ to F every week. These are the best of them, overall and in every category. <a href="/methodology" style="color:#13804A;font-weight:700">See how grades work →</a></p></div></div>
<div class="w" style="margin-top:26px">
<div class="gdist">${['A', 'B', 'C', 'D', 'F'].map(k => `<a href="/top-rated/grade/${k.toLowerCase()}"><span class="hgr ${gcl(k)}" style="margin:0">${k}</span><b>${(dist[k] || 0).toLocaleString()}</b><small>see all →</small></a>`).join('')}<div><span class="hgr gnr" style="margin:0">NR</span><b>${(N - RATED.length).toLocaleString()}</b><small>not rated</small></div></div>
<div class="pills" style="margin-top:18px">${TRC.map(c => `<a href="/top-rated/${c}">${CAT_NAME[c]}</a>`).join('')}</div>
<div class="card" style="margin-top:22px"><div class="sh2"><h2 style="font-size:22px">The 25 highest-rated ETFs</h2><span style="color:#8A948E;font-size:13px">Graded ${GRADED_ON}</span></div><div class="tbw"><table class="t">${head}<tbody>${top.slice(0, 25).map(row).join('')}</tbody></table></div><p style="margin-top:12px"><a class="b2" href="/top-rated/grade/a">See every A-rated ETF →</a></p></div>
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

/* ---------------- watchlist (stored in the visitor's browser) ---------------- */
write('watchlist/index.html', page({ title: 'My ETF Watchlist | EverythingETFs', desc: 'Star any ETF to track its price, yield, returns and grade in one place. Saved privately in your browser.', canon: '/watchlist' },
  `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Watchlist</div><h1>My watchlist</h1><p>Tap the star on any ETF page to add it here. Your list is saved privately in this browser, no account needed.</p></div></div>
<div class="w" style="margin-top:30px"><div class="card" id="wl"><p style="padding:30px;text-align:center;color:#8A948E">Loading your watchlist…</p></div>
<div class="sec"><div class="sh"><h2>Not sure what to watch?</h2><p>Start with some of this week's highest-graded funds.</p></div><div class="trg">${RATED.filter(e => e.aum > 5e9).slice(0, 6).map(e => `<a href="/etf/${e.s.toLowerCase()}"><span class="hgr ${gcl(e.g)}" style="margin:0">${e.g}</span><div><b>${e.s}</b><small>${esc(e.name)}</small></div><em>${e.sc.toFixed(0)}</em></a>`).join('')}</div></div></div>`));

/* ---------------- compare ---------------- */
write('compare/index.html', page({ title: 'Compare ETFs Side by Side: Up to 10 Funds at Once (Free)', desc: 'Compare up to 10 ETFs side by side: total return, dividend yield, expense ratio, assets, payout frequency and our A+ to F grade. Free ETF comparison tool, updated daily.', canon: '/compare', ld: JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'ETF comparison tool', applicationCategory: 'FinanceApplication', operatingSystem: 'Any', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, url: SITE + '/compare' }) },
  `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Compare</div><span class="lbadge">Free tool · up to 10 ETFs</span><h1>Compare ETFs side by side</h1><p>Add up to 10 funds. See total return from the same starting day, plus yield, fees, size and grade, with the winner highlighted in every column.</p>
<div class="cmpbox"><div class="cmpchips" id="cmpchips"></div><div class="cmpin"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="cmpq" placeholder="Type a ticker or fund name, e.g. SCHD" autocomplete="off" aria-label="Add an ETF to compare"><button class="k" id="cmpadd">Add</button><div class="ac" id="cmpac"></div></div><div class="cmphint"><span id="cmpn">0</span> of 10 added · <button id="cmpclr" type="button">Clear all</button></div></div></div></div>
<div class="w" style="margin-top:26px"><div id="cmphl" class="cmphl"></div><div class="card" id="cmptr" style="margin-top:16px;display:none"></div><div class="card" style="margin-top:16px"><div class="sh2"><h2 style="font-size:20px">Side by side</h2><span style="color:#8A948E;font-size:13px">Best in each column highlighted</span></div><div class="tbw" id="cmp"></div></div>
<p class="fine" style="margin-top:14px">Total return includes reinvested dividends and is measured from the first week every selected fund was trading (up to 5 years). 1, 3 and 5-year columns are price returns. Yields are trailing 12-month distributions divided by price. Data refreshes every trading day. Not financial advice.</p></div>`));



/* ---------------- head-to-head pairs (/vs/a-vs-b) ---------------- */
const VS = new Map(); const VS_OF = {};
{
  const add = (a, b) => { if (!a || !b || a.s === b.s) return; const [x, y] = [a, b].sort((p, q) => p.s.localeCompare(q.s)); const k = `${x.s.toLowerCase()}-vs-${y.s.toLowerCase()}`; if (!VS.has(k)) { VS.set(k, [x, y]); (VS_OF[x.s] = VS_OF[x.s] || []).push(k); (VS_OF[y.s] = VS_OF[y.s] || []).push(k); } };
  const pool = ALL.filter(e => noLev(e) && (e.aum || 0) >= 5e8 && e.w && e.w.length > 60).sort((a, b) => (b.aum || 0) - (a.aum || 0)).slice(0, 700);
  for (const e of pool) {
    const peers = pool.filter(x => x.c === e.c && x.s !== e.s).sort((a, b) => Math.abs(Math.log((a.aum || 1) / (e.aum || 1))) + Math.abs((a.y || 0) - (e.y || 0)) * 0.3 + Math.abs((a.er || 0) - (e.er || 0)) * 2 - (Math.abs(Math.log((b.aum || 1) / (e.aum || 1))) + Math.abs((b.y || 0) - (e.y || 0)) * 0.3 + Math.abs((b.er || 0) - (e.er || 0)) * 2));
    peers.slice(0, 3).forEach(p => add(e, p));
  }
  [['SCHD', 'VIG'], ['SCHD', 'DGRO'], ['SCHD', 'VYM'], ['SCHD', 'JEPI'], ['VOO', 'SPY'], ['VOO', 'IVV'], ['VOO', 'VTI'], ['VOO', 'QQQ'], ['QQQ', 'QQQM'], ['QQQ', 'VGT'], ['JEPI', 'JEPQ'], ['JEPQ', 'QQQI'], ['SPYI', 'JEPI'], ['QQQI', 'GPIQ'], ['IBIT', 'FBTC'], ['VTI', 'VXUS'], ['BND', 'AGG'], ['SGOV', 'BIL'], ['VUG', 'SCHG'], ['SCHD', 'DIVO'], ['SPYI', 'XYLD'], ['QQQI', 'QYLD'], ['VYM', 'HDV'], ['NOBL', 'SCHD'], ['VNQ', 'SCHH'], ['SMH', 'SOXX'], ['GLD', 'IAU']].forEach(([a, b]) => add(BY[a], BY[b]));
}

/* ---------------- fund-page insight blocks ---------------- */
const SEC_NAME = { technology: 'Technology', financial_services: 'Financials', healthcare: 'Health care', consumer_cyclical: 'Consumer discretionary', consumer_defensive: 'Consumer staples', industrials: 'Industrials', communication_services: 'Communication', energy: 'Energy', utilities: 'Utilities', realestate: 'Real estate', basic_materials: 'Materials' };
const dshort = t => new Date(t * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const benchOf = e => { const b = BENCH[e.c] || BENCH_DEFAULT; return b !== e.s && BY[b] ? BY[b] : null; };
const PR_CACHE = {}; const prOf = e => PR_CACHE[e.s] || (PR_CACHE[e.s] = periodReturns(e));
function returnsCard(e) {
  const pr = prOf(e); if (!pr.length) return '';
  const b = benchOf(e); const bm = b ? Object.fromEntries(prOf(b).map(r => [r.k, r])) : {};
  const v = r => r.ann != null ? r.ann : r.tr;
  return `<div class="card" style="margin-top:22px" id="returns"><div class="sh2"><h3>Total return by time frame</h3><span style="color:#8A948E;font-size:12.5px">Dividends reinvested · as of ${UPD}</span></div><div class="tbw"><table class="t rtab"><thead><tr><th style="text-align:left">Period</th><th>Total return</th><th class="hm">Price only</th>${b ? `<th>${b.s}</th><th>vs. ${b.s}</th>` : ''}</tr></thead><tbody>${pr.map(r => { const bb = bm[r.k]; const d = bb ? v(r) - v(bb) : null; return `<tr><td style="text-align:left"><b>${r.k}</b>${r.ann != null ? '<small style="color:#8A948E"> /yr</small>' : ''}</td><td class="${cls(v(r))}"><b>${pct(v(r))}</b></td><td class="hm ${cls(r.annp ?? r.pr)}">${r.pr == null ? '—' : pct(r.annp ?? r.pr)}</td>${b ? `<td class="${cls(bb ? v(bb) : null)}">${bb ? pct(v(bb)) : '—'}</td><td class="${cls(d)}">${d == null ? '—' : (d >= 0 ? '+' : '') + d.toFixed(1) + ' pts'}</td>` : ''}</tr>`; }).join('')}</tbody></table></div><p class="fine">Total return assumes every distribution was reinvested on its pay date. Periods over one year are annualized.${b ? ` ${b.s} is the benchmark we use for ${CAT_NAME[e.c].toLowerCase()} funds.` : ''}</p></div>`;
}
function holdCard(e) {
  const h = e.hold; if (!h || !h.top || !h.top.length) return '';
  const top = h.top.filter(x => x[2] > 0); const sum = top.reduce((a, x) => a + x[2], 0);
  const mxw = Math.max(...top.map(x => x[2]));
  const sec = Object.entries(h.sec || {}).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const link = sym => { const t = (sym || '').toUpperCase(); return BY[t] ? `<a href="/etf/${t.toLowerCase()}">${t}</a>` : esc(t); };
  return `<div class="card" style="margin-top:22px" id="holdings"><div class="sh2"><h3>Top 10 holdings</h3><span style="color:#8A948E;font-size:12.5px">Updated ${dshort(h.t)}</span></div>
<div class="hold">${top.map(x => `<div><span class="hs">${link(x[0])}</span><span class="hn">${esc(x[1])}</span><span class="hb"><i style="width:${(x[2] / mxw * 100).toFixed(1)}%"></i></span><b>${x[2].toFixed(2)}%</b></div>`).join('')}</div>
<p class="fine">The top ${top.length} make up <b>${sum.toFixed(1)}%</b> of the fund${sum > 55 ? ', so it is fairly concentrated' : sum < 20 ? ', so it is broadly spread out' : ''}.${h.st != null ? ` Stocks ${h.st}%${h.bd ? `, bonds ${h.bd}%` : ''}.` : ''}${h.pe ? ` Holdings trade at about ${h.pe.toFixed(1)}x earnings${h.pb ? ` and ${h.pb.toFixed(1)}x book value` : ''}.` : ''}</p>
${sec.length ? `<h4 style="margin:18px 0 8px">Sector mix</h4><div class="secm">${sec.map(([k, v]) => `<div><span>${SEC_NAME[k] || k}</span><span class="hb"><i style="width:${Math.min(100, v).toFixed(1)}%"></i></span><b>${v.toFixed(1)}%</b></div>`).join('')}</div>` : ''}</div>`;
}
function quickBar(e, cn, sim) {
  const T = e.s, dh = divHistory(e, 400), mx = e.mx && e.mx.y >= 1 ? e.mx : null, it = [];
  const add = (href, lab, val, sub, c) => it.push(`<a href="${href}"><small>${lab}</small><b class="${c || ''}">${val}</b><span>${sub}</span></a>`);
  if (dh.length) add('#dividends', 'Dividend history', '$' + dh[0].a.toFixed(4).replace(/0{1,2}$/, ''), `${dh.length} payments on record`);
  if (e.y) add(dh.length ? '#div-years' : '#returns', e.ylab === 'Distribution rate' ? 'Distribution rate' : 'Dividend yield', e.y.toFixed(2) + '%', e.f ? 'Pays ' + e.f.toLowerCase() : 'By year');
  if (e.r1 != null) add('#returns', '1-year price return', pct(e.r1), 'Price only', cls(e.r1));
  if (e.tr1 != null) add('#returns', '1-year total return', pct(e.tr1), 'With dividends', cls(e.tr1));
  if (mx && mx.cum != null) add('#returns', 'Total return since launch', pct(mx.cum, mx.cum >= 100 ? 0 : 1), `${pct(mx.ann)} a year`, cls(mx.cum));
  if (mx && mx.pcum != null) add('#returns', 'Price since launch', pct(mx.pcum, Math.abs(mx.pcum) >= 100 ? 0 : 1), `Over ${mx.y.toFixed(1)} years`, cls(mx.pcum));
  if (e.g) add('#grade', 'Our grade', e.g, 'See why');
  if (e.vg) add('#value', 'Value check', e.vg.label.replace(/^Looks /, '').replace(/^./, c => c.toUpperCase()), `Score ${e.vg.score.toFixed(0)} of 100`);
  if (e.hold && e.hold.top && e.hold.top.length) add('#holdings', 'Holdings', 'Top ' + Math.min(10, e.hold.top.length), 'What it owns');
  add(`/compare?t=${T}${sim[0] ? ',' + sim[0].s : ''}`, 'Compare', 'vs. ' + (sim[0] ? sim[0].s : 'peers'), 'Side by side');
  return it.length > 2 ? `<nav class="qk" aria-label="Jump to ${T} data">${it.join('')}</nav>` : '';
}
function divCard(e) {
  const dh = divHistory(e, 400); if (!dh.length) return '';
  const tot = dh.reduce((a, d) => a + d.a, 0), first = dh[dh.length - 1];
  const row = d => `<tr><td style="text-align:left">${dshort(d.t)}</td><td><b>$${d.a.toFixed(4).replace(/0{1,2}$/, '')}</b></td><td class="${cls(d.ch)}">${d.ch == null ? '—' : pct(d.ch)}</td><td class="hm">${e.price && e.npay ? (d.a * e.npay / e.price * 100).toFixed(2) + '%' : '—'}</td></tr>`;
  const head = '<thead><tr><th style="text-align:left">Ex-date</th><th>Amount</th><th>Change</th><th class="hm">Yield at price</th></tr></thead>';
  const more = dh.slice(12);
  return `<div class="card" style="margin-top:22px" id="dividends"><div class="sh2"><h3>Dividend history</h3><span style="color:#8A948E;font-size:12.5px">${dh.length} payment${dh.length === 1 ? '' : 's'} since ${dshort(first.t)}</span></div><div class="dvsum"><div><small>Latest payment</small><b>$${dh[0].a.toFixed(4).replace(/0{1,2}$/, '')}</b></div><div><small>Paid in the last 12 months</small><b>${e.ttm ? money(e.ttm) : '—'}</b></div><div><small>Paid per share, all ${dh.length} on record</small><b>${money(tot)}</b></div></div><div class="tbw"><table class="t">${head}<tbody>${dh.slice(0, 12).map(row).join('')}</tbody>${more.length ? `<tbody class="dvmore" hidden>${more.map(row).join('')}</tbody>` : ''}</table></div>${more.length ? `<button type="button" class="b2 dvbtn" onclick="var m=this.parentNode.querySelector('.dvmore');m.hidden=!m.hidden;this.textContent=m.hidden?'Show all ${dh.length} payments':'Show fewer'">Show all ${dh.length} payments</button>` : ''}<p class="fine">“Yield at price” annualizes each payment at today's price and payout schedule. Distributions may include return of capital. Our records go back up to five years.</p></div>`;
}
function vgChip(vg) { const c = vg.score >= 56 ? 'vgd' : vg.score >= 45 ? 'vgf' : 'vge'; return `<span class="vgc ${c}">${vg.label}</span>`; }
function valueMini(e) {
  const v = e.vg; if (!v) return '';
  return `<div class="card vmini" style="margin-top:22px" id="value"><div class="sh2"><h3>Is ${e.s} fairly priced?</h3>${vgChip(v)}</div>
<div class="vgbar"><i style="left:${v.score.toFixed(1)}%"></i></div><div class="vgl"><span>Expensive</span><span>Fair</span><span>Discounted</span></div>
<div class="kp" style="margin-top:14px"><div><small>Value score</small><b>${v.score.toFixed(0)}/100</b></div><div><small>Fair value estimate</small><b>${money(v.fv)}</b></div><div><small>vs. price</small><b class="${cls(v.up)}">${pct(v.up)}</b></div><div><small>vs. trend line</small><b>${pct(v.dev)}</b></div></div>
<a class="k" href="/value/${e.s.toLowerCase()}" style="margin-top:16px;display:inline-flex">Open the full ${e.s} value analysis →</a></div>`;
}
const CAT_TAKE = {
  dividend: 'I like dividend funds that grow the payout every year without leaning on a sky-high yield. The yield is nice, but what I actually watch is whether the dividend is still rising and whether the price is keeping up.',
  'option-income': 'Covered call funds can pay a lot, but I always check total return, not just the yield. If the price keeps sliding while the checks roll in, you are just getting your own money back.',
  core: 'Broad index funds are the foundation of my portfolio. Cheap, simple and hard to beat over long stretches. The main thing I compare is the fee.',
  growth: 'Growth is where I want my long-term money compounding. I care about how it did against the S&P 500 over several years, not one hot year.',
  'tech-ai': 'Tech funds have driven a big chunk of market returns, but they can drop hard. I look at how deep the worst drawdown was and how concentrated the top holdings are before I get excited.',
  bonds: 'For bond funds I want stability first. A higher yield usually means more credit or rate risk, so I compare the yield with how much the price has moved around.',
  international: 'International funds add diversification, but they have lagged the U.S. for years. I check the fee and the long-term return against VXUS.',
  crypto: 'Crypto funds swing a lot. If I own any, it is a small slice, and I compare fees closely since many of these hold the same thing.',
  sector: 'Sector funds are a bet on one corner of the market. I look at whether the sector has earned its spot against the S&P 500 over time.',
  value: 'Value funds tend to shine in different markets than growth. I compare long-term total return and fees with a plain S&P 500 fund.',
  'small-mid': 'Small and mid-cap funds can add growth, but they have been bumpy. I look at the full five-year record and the worst drop.',
  'real-estate': 'REIT funds pay solid income, but they are sensitive to interest rates. I check the yield against the price trend.',
  commodities: 'Commodity funds can hedge inflation, but they do not compound like businesses. Taxes can be messy too, so I read the fund details.',
  buffer: 'Buffer funds trade some upside for downside protection. I compare total return with a plain index fund to see what that protection actually cost.',
  leveraged: 'Leveraged and inverse funds are trading tools built for short holding periods. I do not hold them long term.',
  thematic: 'Theme funds can be exciting, but many trail the S&P 500 over time. I want to see real long-term numbers before I trust the story.',
};
function insights(e) {
  const out = []; const b = benchOf(e); const pr = prOf(e); const g = k => pr.find(r => r.k === k);
  const r5 = g('5Y') || g('3Y');
  if (b && r5) { const bb = prOf(b).find(r => r.k === r5.k); if (bb && r5.ann != null && bb.ann != null) { const d = r5.ann - bb.ann; out.push(`Over ${r5.k === '5Y' ? 'five' : 'three'} years, ${e.s} returned ${r5.ann.toFixed(1)}% a year with dividends reinvested, ${Math.abs(d) < 0.3 ? `about the same as ${b.s}` : `${Math.abs(d).toFixed(1)} points a year ${d > 0 ? 'more' : 'less'} than ${b.s}`}.`); } }
  if (e.y && r5 && r5.annp != null && e.y >= 6) out.push(r5.annp < -1 ? `The share price has fallen ${Math.abs(r5.annp).toFixed(1)}% a year while paying a ${e.y.toFixed(1)}% yield, so part of the payout has come out of the price.` : `Even with a ${e.y.toFixed(1)}% yield, the share price has ${r5.annp >= 0 ? 'held up or grown' : 'stayed close to flat'} (${pct(r5.annp)} a year).`);
  const dh = divHistory(e, 8); if (dh.length >= 5) { const rises = dh.filter(d => d.ch > 0.5).length, cuts = dh.filter(d => d.ch < -5).length; if (e.npay <= 12 && e.npay >= 4) out.push(`In its last ${dh.length} payments, ${e.s} raised the payout ${rises} time${rises === 1 ? '' : 's'}${cuts ? ` and cut it ${cuts} time${cuts === 1 ? '' : 's'}` : ' and never cut it by more than 5%'}.`); }
  if (e.hold?.top?.length) { const sum = e.hold.top.reduce((a, x) => a + x[2], 0); const t1 = e.hold.top[0]; out.push(`Its biggest position is ${esc(t1[1])} at ${t1[2].toFixed(1)}%, and the top 10 add up to ${sum.toFixed(0)}% of the fund.`); }
  if (e.er != null && CAT_PE !== null) { const peers = (byCat[e.c] || []).map(x => x.er).filter(x => x != null).sort((a, b) => a - b); if (peers.length > 10) { const r = peers.filter(x => x < e.er).length / peers.length; out.push(`Its ${(+e.er).toFixed(2)}% fee is ${r < 0.25 ? 'among the cheapest' : r < 0.45 ? 'below average' : r > 0.75 ? 'on the expensive side' : r > 0.55 ? 'above average' : 'about average'} for ${CAT_NAME[e.c].toLowerCase()} ETFs (median ${peers[Math.floor(peers.length / 2)].toFixed(2)}%).`); } }
  if (e.vg) out.push(`Our Value Gauge reads <b>${e.vg.label.toLowerCase()}</b>: the price is ${Math.abs(e.vg.dev).toFixed(1)}% ${e.vg.dev >= 0 ? 'above' : 'below'} its long-run total return trend.`);
  return out;
}
function takeCard(e) {
  const pts = insights(e); if (!pts.length) return '';
  return `<div class="card take" style="margin-top:22px"><h3>What stands out about ${e.s}</h3><ul>${pts.map(p => `<li>${p}</li>`).join('')}</ul><div class="btake"><b>Benjie's take on ${CAT_NAME[e.c].toLowerCase()} ETFs</b><p>${CAT_TAKE[e.c] || CAT_TAKE.thematic}</p><small>My personal view on this type of fund, not advice about ${e.s} specifically.</small></div></div>`;
}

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
    [`What is ${T}'s dividend yield?`, e.y ? `${e.ylab === 'Distribution rate' ? `${T}'s current distribution rate is ${e.y.toFixed(2)}%, based on its most recent payouts and ${e.f ? e.f.toLowerCase() : 'regular'} schedule. ` : ''}${T} has a trailing 12-month dividend yield of ${(e.yttm || e.y).toFixed(2)}%, based on ${money(e.ttmReg)} in regular distributions per share and a price of ${money(e.price)}.${e.spec ? ` Including a one-time special distribution of ${money(e.spec)}, the 12-month yield is ${e.yAll.toFixed(2)}%.` : ''}` : `${T} has not paid a dividend in the last 12 months.`],
    [`How often does ${T} pay dividends?`, e.f ? `${T} paid ${e.npay} distribution${e.npay === 1 ? '' : 's'} in the last 12 months, which means it pays ${e.f.toLowerCase()}.` : `${T} has not paid a distribution in the last 12 months.`],
    [`How has ${T} performed?`, e.r1 != null ? `${T}'s share price changed ${pct(e.r1)} over the past year${e.r3 != null ? ` and ${pct(e.r3)} per year over three years` : ''}.` : `${T} launched recently and does not have a full year of performance yet.`],
    ...(e.er != null ? [[`What is ${T}'s expense ratio?`, `${T} has a net expense ratio of ${(+e.er).toFixed(2)}%, which works out to about $${(+e.er * 100).toFixed(0)} a year on a $10,000 investment.`]] : []),
    ...(e.hold?.top?.length ? [[`What are ${T}'s top holdings?`, `${T}'s largest holdings are ${e.hold.top.slice(0, 5).map(x => `${x[1]} (${x[2].toFixed(1)}%)`).join(', ')}. The top 10 make up ${e.hold.top.reduce((a, x) => a + x[2], 0).toFixed(1)}% of the fund.`]] : []),
    ...(e.vg ? [[`Is ${T} overvalued or undervalued right now?`, `Our Value Gauge scores ${T} ${e.vg.score.toFixed(0)} out of 100, which puts it in the "${e.vg.label.toLowerCase()}" zone. The price is ${Math.abs(e.vg.dev).toFixed(1)}% ${e.vg.dev >= 0 ? 'above' : 'below'} its long-run total return trend, and our blended fair value estimate is ${money(e.vg.fv)}. This is a data snapshot, not a buy or sell signal.`]] : []),
    [`Who issues ${T}?`, `${T} is offered by ${esc(e.i)}${issN > 1 ? `, which has ${issN} U.S.-listed ETFs` : ''}.`],
  ];
  const ld = JSON.stringify([{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })) },
  { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: cn, item: `${SITE}/category/${e.c}` }, { '@type': 'ListItem', position: 3, name: T, item: `${SITE}/etf/${tl}` }] },
  { '@context': 'https://schema.org', '@type': 'InvestmentFund', name: e.name, alternateName: T, identifier: T, url: `${SITE}/etf/${tl}`, category: cn, provider: { '@type': 'Organization', name: e.i }, ...(e.er != null ? { feesAndCommissionsSpecification: `Net expense ratio ${(+e.er).toFixed(2)}%` } : {}), ...(e.aum ? { amount: { '@type': 'MonetaryAmount', currency: 'USD', value: Math.round(e.aum) } } : {}), description: about.replace(/<[^>]+>/g, '').slice(0, 300) },
  { '@context': 'https://schema.org', '@type': 'WebPage', name: `${T} ETF overview`, url: `${SITE}/etf/${tl}`, dateModified: UPDATED.toISOString(), author: { '@type': 'Person', name: 'Benjie', url: SITE + '/about' }, publisher: { '@type': 'Organization', name: 'EverythingETFs', url: SITE } }]);
  const yTitle = e.y ? ` ${e.y.toFixed(2)}% Yield,` : '';
  const fimg = (e.aum || 0) >= 3e8 || e.pop ? ogImg(`og/etf/${tl}.jpg`, { kicker: cn, title: T, sub: e.name, grade: e.g, spark: e.w ? e.w.slice(-52) : null, stats: [[e.ylab === 'Distribution rate' ? 'Distribution rate' : 'Yield', e.y ? e.y.toFixed(2) + '%' : 'None'], ['1-year return', pct(e.tr1 ?? e.r1), (e.tr1 ?? e.r1 ?? 0) >= 0 ? '#13804A' : '#D9381E'], ['Expense ratio', e.er != null ? (+e.er).toFixed(2) + '%' : '—'], ['Assets', e.aum ? bigMoney(e.aum) : '—']] }) : '/assets/og.jpg';
  const html = page({ img: fimg, title: `${T} ETF:${yTitle} Holdings, Dividends & Returns | ${e.name.replace(/ ETF$/i, '')}`.slice(0, 120), desc: `${T} (${e.name}): price ${money(e.price)}, ${e.y ? `${e.y.toFixed(2)}% dividend yield, pays ${e.f ? e.f.toLowerCase() : 'periodically'}, ` : ''}${e.r1 != null ? `1-year return ${pct(e.r1)}` : 'recently launched'}. Charts, dividend history and similar ETFs.`, canon: `/etf/${tl}`, ld },
    `<div class="hero" style="padding-bottom:100px">${blobs('a')}${nav()}<div class="w"><div class="crumb"><a href="/">Home</a> › <a href="/category/${e.c}">${cn}</a> › ${T}</div>
<div class="fh"><div class="t"><div class="lgo" style="--ic:${icol(e.i)}">${T}</div><div><h1>${T}${e.g ? ` <a class="hgr ${gcl(e.g)}" href="#grade" title="EverythingETFs Grade">${e.g}</a>` : ''}</h1><div class="nm">${esc(e.name)}</div></div></div>
<div class="fpx"><b>${money(e.price)}</b><span class="${cls(e.chg)}">${pct(e.chg, 2)} today</span>${e.r1 != null ? ` · <span class="${cls(e.r1)}">${pct(e.r1)} 1Y</span>` : ''}<div class="fbtn"><button class="b2 star" data-star="${T}" aria-pressed="false"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg><span>Watch</span></button><a class="b2" href="/compare?t=${T}${sim[0] ? ',' + sim[0].s : ''}">Compare</a><a class="k" href="/category/${e.c}">More ${cn.toLowerCase()} ETFs</a></div></div></div>
<div class="pills"><a href="/category/${e.c}">${cn}</a>${issSlug[e.i] ? `<a href="/issuer/${issSlug[e.i]}">Issuer: ${esc(e.i)}</a>` : `<span>Issuer: ${esc(e.i)}</span>`}${e.f ? `<span>Pays ${e.f.toLowerCase()}</span>` : ''}<span>${e.exch}</span>${since ? `<span>Since ${since}</span>` : ''}</div></div></div>
<div class="w"><div class="fmain"><div>
${quickBar(e, cn, sim)}
<div class="card"><div class="ch"><div><h3>Price</h3><div id="fchg" style="font-size:13px;color:#56625B"></div></div><div class="tfs">${e.w && e.w.length > 52 ? '<button data-n="26">6M</button><button data-n="52" class="on">1Y</button><button data-n="156">3Y</button><button data-n="0">5Y</button>' : '<button data-n="0" class="on">Since launch</button>'}</div></div>
<div id="fchart" data-w='${JSON.stringify(e.w || [])}' data-t='${JSON.stringify(e.wt || [])}' style="margin-top:12px">${spark(e.w ? e.w.slice(-52) : null, 800, 280, '#13804A', 'rgba(32,178,107,.10)')}</div>
<div class="kp"><div><small>${e.ylab}</small><b>${e.y ? e.y.toFixed(2) + '%' : '—'}</b>${e.ylab === 'Distribution rate' && e.yttm ? `<small style="display:block;font-size:11px;color:#8A948E">${e.yttm.toFixed(2)}% over the last 12 months</small>` : ''}${e.spec ? `<small style="display:block;font-size:11px;color:#8A948E">Excludes $${e.spec.toFixed(2)} special payout (${e.yAll.toFixed(2)}% with it)</small>` : ''}</div><div><small>1-year price return</small><b class="${cls(e.r1)}">${pct(e.r1)}</b></div><div><small>3-year (per year)</small><b class="${cls(e.r3)}">${pct(e.r3)}</b></div><div><small>5-year (per year)</small><b class="${cls(e.r5)}">${pct(e.r5)}</b></div></div></div>
${DISC}
${newTo('Here is what the numbers on this page mean:', [['/guides/how-to-read-an-etf-page', 'How to read an ETF page'], ['/guides/total-return-vs-price-return', 'Total return'], ['/guides/dividend-yield-explained', 'Yield types'], ['/glossary', 'Glossary']])}
${returnsCard(e)}
<div style="margin-top:22px" id="grade">${gradeCard(e)}</div>
${valueMini(e)}
${holdCard(e)}
${takeCard(e)}
${dy.length ? `<div class="card" style="margin-top:22px" id="div-years"><h3>Dividends per share, by year</h3><div style="color:#56625B;font-size:13.5px">Total distributions paid each calendar year.${growing ? ' Payouts have grown every year shown.' : ''}</div><div class="bars">${dy.map(([y, v]) => `<div><b>$${v.toFixed(2)}</b><i style="height:${Math.max(4, v / mx * 100).toFixed(1)}%"></i><small>${y}</small></div>`).join('')}</div></div>` : ''}
${divCard(e)}
<div class="card" style="margin-top:22px"><h3>About ${T}</h3><div class="prose"><p>${about}</p></div></div>
${sim.length ? `<div class="card" style="margin-top:22px"><h3>Similar ${cn} ETFs</h3><div class="sim">${sim.map(x => `<a href="/etf/${x.s.toLowerCase()}"><b>${x.s}</b><small>${esc(x.name)}</small>${spark(x.w ? x.w.slice(-52) : null, 200, 36, (x.r1 || 0) >= 0 ? '#13804A' : '#D9381E')}<div style="display:flex;justify-content:space-between;font-size:12.5px;margin-top:6px"><span>${x.y ? 'Yield ' + x.y.toFixed(2) + '%' : 'No dividend'}</span><span class="${cls(x.r1)}">${pct(x.r1)}</span></div></a>`).join('')}</div></div>` : ''}
${(VS_OF[T] || []).length ? `<div class="card" style="margin-top:22px"><h3>Head-to-head comparisons</h3><div class="pills" style="margin-top:10px">${VS_OF[T].slice(0, 8).map(k => { const [x, y] = VS.get(k); return `<a href="/vs/${k}">$${x.s} vs $${y.s}</a>`; }).join('')}</div></div>` : ''}
<div class="card faq" style="margin-top:22px"><h3>${T} FAQ</h3>${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
</div><div style="display:grid;gap:22px;align-content:start">
<div class="card"><h3>Key facts</h3><div class="rows"><div><span>Price</span><b>${money(e.price)}</b></div>${e.aum ? `<div><span>Total assets</span><b>${bigMoney(e.aum)}</b></div>` : ''}${e.er != null ? `<div><span>Expense ratio</span><b>${(+e.er).toFixed(2)}%</b></div>` : ''}<div><span>Dividends (12 mo)</span><b>${e.ttm ? money(e.ttm) : '—'}</b></div>${e.tg ? `<div><span>TopDividendETFs income grade</span><b><a href="https://topdividendetfs.com/etfs/${tl}" style="color:#13804A">${e.tg}</a></b></div>` : ''}<div><span>Payments (12 mo)</span><b>${e.npay || 0}</b></div><div><span>Pays</span><b>${e.f || '—'}</b></div><div><span>Category</span><b>${cn}</b></div><div><span>Issuer</span><b>${esc(e.i)}</b></div><div><span>Exchange</span><b>${e.exch}</b></div>${since ? `<div><span>Trading since</span><b>${since}</b></div>` : ''}</div></div>
${proAd('s')}
<div class="nlc"><b>Get 7 free ETF picks</b><p>Our favorite ETFs for growth and income, plus updates when funds like ${T} change their payouts.</p><form data-ml="fund"><input type="email" placeholder="you@email.com" aria-label="Email"><button>Send</button></form></div>
<div class="card"><h3>Explore</h3><div class="rows"><div><a href="/category/${e.c}" style="color:#13804A;font-weight:700">All ${cn} ETFs →</a></div>${issSlug[e.i] ? `<div><a href="/issuer/${issSlug[e.i]}" style="color:#13804A;font-weight:700">All ${esc(e.i)} ETFs →</a></div>` : ''}<div><a href="/compare?t=${T}${sim.slice(0, 2).map(x => ',' + x.s).join('')}" style="color:#13804A;font-weight:700">Compare ${T} →</a></div></div></div>
</div></div></div>`);
  write(`etf/${tl}/index.html`, html);
  fundCount++;
}


/* ---------------- ETF Value tool (/value) ---------------- */
function vChart(e) {
  const v = e.vg; const f = v.fair; const n = f.length; const S = e._tm || null;
  const p = (e.w || []).slice(-n).map((x, i) => i === n - 1 && e.price ? e.price : x);
  if (p.length !== n) return '';
  const hi = f.map(x => x[1] * Math.exp(v.sd)), lo = f.map(x => x[1] * Math.exp(-v.sd));
  const all = [...p, ...hi, ...lo]; const mx = Math.max(...all) * 1.03, mn = Math.min(...all) * 0.97;
  const X = i => (i / (n - 1) * 800).toFixed(1), Yv = y => (300 - (y - mn) / (mx - mn) * 285).toFixed(1);
  const line = a => a.map((y, i) => `${i ? 'L' : 'M'}${X(i)},${Yv(y)}`).join('');
  const band = hi.map((y, i) => `${i ? 'L' : 'M'}${X(i)},${Yv(y)}`).join('') + lo.map((y, i) => `L${X(n - 1 - i)},${Yv(lo[n - 1 - i])}`).join('') + 'Z';
  const ticks = []; for (let k = 0; k < 5; k++) { const val = mn + (mx - mn) * (k + 0.5) / 5; ticks.push(`<text x="4" y="${(+Yv(val) - 4)}" class="vax">$${val >= 100 ? val.toFixed(0) : val.toFixed(2)}</text><line x1="0" x2="800" y1="${Yv(val)}" y2="${Yv(val)}" stroke="#EEF2EF"/>`); }
  const yrs = []; let ly = null; f.forEach(([t], i) => { const y = new Date(t * 1000).getUTCFullYear(); if (y !== ly) { if (ly !== null) yrs.push(`<text x="${X(i)}" y="316" class="vax" text-anchor="middle">${y}</text>`); ly = y; } });
  const data = { t: f.map(x => x[0]), p: p.map(x => +x.toFixed(2)), f: f.map(x => x[1]) };
  return `<div class="vch" data-vc='${JSON.stringify(data)}'><svg viewBox="0 0 800 322" preserveAspectRatio="none" role="img" aria-label="${e.s} price vs. fair value line">${ticks.join('')}<path d="${band}" fill="rgba(32,178,107,.12)"/><path d="${line(f.map(x => x[1]))}" fill="none" stroke="#13804A" stroke-width="2" stroke-dasharray="6 4"/><path d="${line(p)}" fill="none" stroke="#0F1A14" stroke-width="2" stroke-linejoin="round"/>${yrs.join('')}</svg><div class="vln"></div><div class="vtip"></div></div>
<div class="vleg"><span><i style="background:#0F1A14"></i>Price</span><span><i style="background:#13804A"></i>Fair value line (total return trend)</span><span><i style="background:rgba(32,178,107,.25)"></i>Normal range (±1 standard deviation)</span></div>`;
}
const vGauge = v => { const sc = Math.max(1, Math.min(99, v.score)), ang = Math.PI * (1 - sc / 100), kx = (120 + 96 * Math.cos(ang)).toFixed(1), ky = (128 - 96 * Math.sin(ang)).toFixed(1), z = v.score >= 56 ? 'vgd' : v.score >= 45 ? 'vgf' : 'vge'; return `<div class="vgauge vg2 ${z}" style="--o:${(100 - sc).toFixed(1)}"><div class="vg2w"><svg viewBox="0 0 240 142" aria-hidden="true"><defs><linearGradient id="vg2g" gradientUnits="userSpaceOnUse" x1="24" y1="0" x2="216" y2="0"><stop offset="0" stop-color="#FF6B57"/><stop offset=".5" stop-color="#F5C84B"/><stop offset="1" stop-color="#3DDC84"/></linearGradient><filter id="vg2f" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="6"/></filter></defs><g class="zn" fill="none" stroke-width="3" stroke-linecap="round"><path pathLength="100" d="M10 128 A110 110 0 0 1 230 128" stroke="#FF6B57" stroke-dasharray="43.5 100"/><path pathLength="100" d="M10 128 A110 110 0 0 1 230 128" stroke="#F5C84B" stroke-dasharray="8 100" stroke-dashoffset="-46"/><path pathLength="100" d="M10 128 A110 110 0 0 1 230 128" stroke="#3DDC84" stroke-dasharray="43.5 100" stroke-dashoffset="-56.5"/></g><g class="tk" stroke="rgba(255,255,255,.28)" stroke-width="1.5" stroke-linecap="round"><line x1="48.0" y1="128.0" x2="38.0" y2="128.0"/><line x1="44.9" y1="116.1" x2="39.0" y2="115.2"/><line x1="47.7" y1="104.5" x2="42.0" y2="102.7"/><line x1="52.3" y1="93.5" x2="46.9" y2="90.8"/><line x1="58.5" y1="83.3" x2="53.7" y2="79.8"/><line x1="69.1" y1="77.1" x2="62.0" y2="70.0"/><line x1="75.3" y1="66.5" x2="71.8" y2="61.7"/><line x1="85.5" y1="60.3" x2="82.8" y2="54.9"/><line x1="96.5" y1="55.7" x2="94.7" y2="50.0"/><line x1="108.1" y1="52.9" x2="107.2" y2="47.0"/><line x1="120.0" y1="56.0" x2="120.0" y2="46.0"/><line x1="131.9" y1="52.9" x2="132.8" y2="47.0"/><line x1="143.5" y1="55.7" x2="145.3" y2="50.0"/><line x1="154.5" y1="60.3" x2="157.2" y2="54.9"/><line x1="164.7" y1="66.5" x2="168.2" y2="61.7"/><line x1="170.9" y1="77.1" x2="178.0" y2="70.0"/><line x1="181.5" y1="83.3" x2="186.3" y2="79.8"/><line x1="187.7" y1="93.5" x2="193.1" y2="90.8"/><line x1="192.3" y1="104.5" x2="198.0" y2="102.7"/><line x1="195.1" y1="116.1" x2="201.0" y2="115.2"/><line x1="192.0" y1="128.0" x2="202.0" y2="128.0"/></g><path d="M24 128 A96 96 0 0 1 216 128" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="14" stroke-linecap="round"/><path class="pr gl" pathLength="100" d="M24 128 A96 96 0 0 1 216 128" fill="none" stroke="url(#vg2g)" stroke-width="14" stroke-linecap="round" filter="url(#vg2f)" opacity=".55"/><path class="pr" pathLength="100" d="M24 128 A96 96 0 0 1 216 128" fill="none" stroke="url(#vg2g)" stroke-width="14" stroke-linecap="round"/><circle class="halo" cx="${kx}" cy="${ky}" r="15"/><circle class="kn" cx="${kx}" cy="${ky}" r="8.5"/></svg><div class="vg2c"><b>${v.score.toFixed(0)}</b><span class="vg2l">${v.label}</span></div></div><div class="vg2s"><span>Expensive</span><span>Fair</span><span>Discounted</span></div><small>Value score, 0 to 100. Higher means cheaper against its own trend.</small></div>`; };
const VMETHOD = `<h2>How the Value Gauge works</h2><p>There is no single “right” price for an ETF, so we look at it from several angles and blend them into one 0 to 100 score. Higher means the fund looks cheaper than usual; lower means it looks pricey. Every input is recalculated after each trading day.</p>
<ul><li><b>Total return trend line (28%)</b>: we fit a growth line through five years of total return (dividends reinvested) and measure how far today sits from it, in standard deviations. This is our version of a fair value line: the price the fund “should” be at if it kept its long-run pace.</li><li><b>Yield vs. its own history (up to 18%)</b>: for income funds, a yield well above its usual level often means the price is depressed, as long as the payout holds.</li><li><b>Holdings P/E (up to 16%)</b>: what the stocks inside the fund cost per dollar of earnings, compared with the fund's category today and with our own readings over time. We save a P/E snapshot for every fund each week, so this history gets deeper every month.</li><li><b>Underlying market (8 to 16%)</b>: a covered call fund on the Nasdaq-100 can't really be “cheap” if the Nasdaq-100 itself is stretched, so we fold in the reading of the index fund it tracks.</li><li><b>200-day average (10%)</b>, <b>5-year price range (8%)</b>, <b>52-week range (6%)</b> and <b>14-week RSI momentum (5%)</b>.</li></ul>
<p>The <b>fair value estimate</b> averages the trend line price, the average-yield price (yearly payout divided by the fund's normal yield) and the 200-day average. Weights are rescaled when an input isn't available.</p>
<p><b>A low price is not automatically a bargain.</b> Funds that pay out more than they earn can drift lower for years, and a stretched market can stay stretched. Use this as one input, not a signal to buy or sell.</p>`;
{
  for (const e of VALUED) {
    const T = e.s, tl = T.toLowerCase(), v = e.vg, cn = CAT_NAME[e.c];
    const u = v.und ? BY[v.und] : null;
    const peers = VALUED.filter(x => x.c === e.c && x.s !== T && (x.aum || 0) > 2e8).sort((a, b) => (b.aum || 0) - (a.aum || 0)).slice(0, 8);
    const summary = `${T} scores ${v.score.toFixed(0)} out of 100 on our Value Gauge, which puts it in the “${v.label.toLowerCase()}” zone. At ${money(e.price)}, it trades ${Math.abs(v.dev).toFixed(1)}% ${v.dev >= 0 ? 'above' : 'below'} its total return trend line, which has grown about ${v.rate.toFixed(1)}% a year. Our blended fair value estimate is ${money(v.fv)}, ${Math.abs(v.up).toFixed(1)}% ${v.up >= 0 ? 'above' : 'below'} today's price.`;
    const faq = [[`Is ${T} undervalued right now?`, summary], [`What is ${T}'s fair value?`, `Our estimates for ${T}: ${v.est.map(([k, x]) => `${k.toLowerCase()} ${money(x)}`).join(', ')}. The blended fair value is ${money(v.fv)}, with a normal trading range of about ${money(v.lo)} to ${money(v.hi)}.`], [`Is this a buy or sell signal?`, `No. The Value Gauge compares today's price with ${T}'s own history and its market. It is educational, not financial advice, and data may be delayed or inaccurate.`]];
    const ld = JSON.stringify([{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: 'ETF Value Tool', item: SITE + '/value' }, { '@type': 'ListItem', position: 3, name: T, item: `${SITE}/value/${tl}` }] }]);
    const comps = v.comps.slice().sort((a, b) => b.weight - a.weight);
    const vimg = (e.aum || 0) >= 3e8 || e.pop ? ogImg(`og/value/${tl}.jpg`, { kicker: 'ETF Value Tool', title: T, sub: v.label, spark: e.w ? e.w.slice(-104) : null, stats: [['Value score', v.score.toFixed(0) + '/100', v.score >= 56 ? '#13804A' : v.score >= 45 ? '#7A5B00' : '#D9381E'], ['Price', money(e.price)], ['Fair value', money(v.fv)], ['vs. trend', pct(v.dev)]] }) : '/assets/og.jpg';
    write(`value/${tl}/index.html`, page({ img: vimg, title: `Is ${T} Undervalued? ${T} Fair Value & Valuation (${UPD.replace(/ \d+,/, '')})`, desc: `${T} fair value estimate ${money(v.fv)} vs. price ${money(e.price)}. Value score ${v.score.toFixed(0)}/100 (${v.label.toLowerCase()}), trend line, yield history, P/E and more. Updated daily.`, canon: `/value/${tl}`, ld },
`<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/value">ETF Value Tool</a> › ${T}</div>
<div class="vh2"><div class="vh2l"><span class="lbadge">ETF Value Tool · updated ${UPD}</span><h1>Is ${T} fairly priced?</h1><p class="vh2n">${esc(e.name)} · ${money(e.price)}</p>
<div class="vv2 ${v.score >= 56 ? 'vcheap' : v.score >= 45 ? 'vfair' : 'vrich'}"><small>The verdict</small><b>${v.label}</b><div class="vv2s"><i style="left:${Math.max(2, Math.min(98, v.score)).toFixed(1)}%"></i></div><div class="vv2l"><span>Expensive</span><span>Fair</span><span>Discounted</span></div></div>
<ul class="vbul">
<li><b>${Math.abs((e.price / v.fv - 1) * 100).toFixed(1)}% ${e.price >= v.fv ? 'above' : 'below'} fair value.</b> Price ${money(e.price)} vs. our blended fair value of ${money(v.fv)}.</li>
<li><b>${Math.abs(v.dev).toFixed(1)}% ${v.dev >= 0 ? 'above' : 'below'} its trend line.</b> ${T}'s total return has grown about ${v.rate.toFixed(1)}% a year; today it is ${v.dev >= 0 ? 'running ahead of' : 'lagging'} that pace.</li>
${v.yAvg && e.y ? `<li><b>Yield ${e.y > v.yAvg ? 'higher' : 'lower'} than usual:</b> ${e.y.toFixed(2)}% now vs. ${v.yAvg.toFixed(2)}% on average${e.y > v.yAvg ? ', which usually means a lower price' : ', which usually means a richer price'}.</li>` : ''}
${v.pe && CAT_PE[e.c] ? `<li><b>Holdings P/E ${v.pe.toFixed(1)}x</b> vs. ${CAT_PE[e.c].toFixed(1)}x for its category, ${v.pe > CAT_PE[e.c] ? 'pricier' : 'cheaper'} than peers.</li>` : ''}
${u && u.vg ? `<li><b>Market underneath (${u.s}): ${u.vg.label.toLowerCase()}.</b> Score ${u.vg.score.toFixed(0)}/100.</li>` : ''}
<li><b>Normal range: ${money(v.lo)} to ${money(v.hi)}.</b> ${e.price > v.hi ? 'Today is above the top of it.' : e.price < v.lo ? 'Today is below the bottom of it.' : 'Today is inside it.'}</li>
</ul></div>
<div class="vh2r"><div class="vcardg">${vGauge(v)}<div class="vgk"><div><small>Price</small><b>${money(e.price)}</b></div><div><small>Fair value</small><b>${money(v.fv)}</b></div><div><small>Upside</small><b class="${cls(v.up)}">${pct(v.up)}</b></div></div><div class="vwhy"><small>Biggest drivers</small>${comps.slice(0, 4).map(c => `<div><i class="${c.score >= 56 ? 'vc' : c.score >= 45 ? 'vf' : 'vr'}"></i><span>${c.label}</span><em>${c.score >= 56 ? 'cheap' : c.score >= 45 ? 'fair' : 'rich'}</em></div>`).join('')}</div></div></div></div>
<div class="msrch vs" style="margin-top:22px"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input data-search="value" placeholder="Check another ETF…" aria-label="Check another ETF"></div>
<div class="pills" style="margin-top:12px"><a href="/etf/${tl}">Full ${T} page</a><a href="/compare?t=${T}${peers.slice(0, 3).map(x => ',' + x.s).join('')}">Compare with peers</a></div></div></div>
<div class="w">${DISC}${newTo('The Value Gauge compares today’s price with the fund’s own history. Learn the basics:', [['/guides/total-return-vs-price-return', 'Total return'], ['/guides/nav-premium-discount', 'NAV'], ['/glossary/p-e-ratio', 'P/E ratio']])}
<div class="vkp"><div><small>Price</small><b>${money(e.price)}</b></div><div><small>Fair value estimate</small><b>${money(v.fv)}</b></div><div><small>Upside to fair value</small><b class="${cls(v.up)}">${pct(v.up)}</b></div><div><small>Normal range</small><b>${money(v.lo)} – ${money(v.hi)}</b></div></div>
<div class="card" style="margin-top:22px"><div class="sh2"><h3>Price vs. fair value line</h3><span style="color:#8A948E;font-size:12.5px">5 years, weekly</span></div>${vChart(e)}<p class="fine">The green dashed line is the price ${T} would trade at if its total return (with dividends reinvested) sat exactly on its long-run trend. When the black price line is below it, the fund is behind its usual pace; above it, ahead.</p></div>
<div class="vgrid"><div class="card"><h3>What goes into the score</h3><div class="vcomp">${comps.map(c => `<div><div><b>${c.label}</b><small>${c.detail}</small></div><span class="hb"><i style="width:${c.score.toFixed(0)}%;background:${c.score >= 56 ? '#13804A' : c.score >= 45 ? '#E8B931' : '#D9381E'}"></i></span><em>${c.score.toFixed(0)}</em></div>`).join('')}</div><p class="fine">Each row is scored 0 to 100, where higher means cheaper than usual. Bigger weights are listed first.</p></div>
<div class="card"><h3>Fair value estimates</h3><div class="rows">${v.est.map(([k, x]) => `<div><span>${k}</span><b>${money(x)} <small class="${cls(x / e.price - 1)}">${pct((x / e.price - 1) * 100)}</small></b></div>`).join('')}<div><span><b>Blended estimate</b></span><b>${money(v.fv)}</b></div></div>
<h4 style="margin:20px 0 8px">Key readings</h4><div class="rows"><div><span>Trend growth rate</span><b>${v.rate.toFixed(1)}% / yr</b></div><div><span>vs. trend line</span><b>${pct(v.dev)}</b></div>${v.ma ? `<div><span>200-day average</span><b>${money(v.ma)} (${pct(v.dma)})</b></div>` : ''}<div><span>52-week range</span><b>${money(v.lo52)} – ${money(v.hi52)}</b></div>${v.yAvg ? `<div><span>Yield now vs. usual</span><b>${e.y.toFixed(2)}% vs. ${v.yAvg.toFixed(2)}%</b></div>` : ''}${v.pe ? `<div><span>Holdings P/E</span><b>${v.pe.toFixed(1)}x${CAT_PE[e.c] ? ` (category ${CAT_PE[e.c].toFixed(1)}x)` : ''}</b></div>` : ''}${v.rsi != null ? `<div><span>14-week RSI</span><b>${v.rsi.toFixed(0)}</b></div>` : ''}</div></div></div>
${u && u.vg ? `<div class="card" style="margin-top:22px"><h3>What about the market underneath?</h3><div class="prose"><p>${T} ${e.c === 'option-income' ? 'sells options on' : 'mostly tracks the same market as'} <a href="/value/${u.s.toLowerCase()}"><b>${u.s}</b></a>. A fund can look cheap against its own past while the market under it is expensive, so check both. ${u.s} currently scores <b>${u.vg.score.toFixed(0)}</b> (${u.vg.label.toLowerCase()}), ${Math.abs(u.vg.dev).toFixed(1)}% ${u.vg.dev >= 0 ? 'above' : 'below'} its own trend line.${e.c === 'option-income' && v.score - u.vg.score > 12 ? ` ${T} looks cheaper than its underlying, which often happens when an income fund's price has slid from paying out more than the index gained. That can be a real discount or a sign of price decay, so look at the total return table on the <a href="/etf/${tl}#returns">${T} page</a>.` : ''}</p></div></div>` : ''}
<div class="card" style="margin-top:22px" id="vfc" data-f='${JSON.stringify({ p: e.price, fv: +v.fv.toFixed(2) })}'><h3>What-if forecast</h3><p style="color:#56625B;font-size:14px;margin:4px 0 16px">Pick a yearly growth rate and a time frame. Optionally assume the price drifts back to today's fair value estimate along the way. This is math on your assumptions, not a prediction.</p>
<div class="vfin"><label>Starting amount<input id="vfa" type="number" value="10000" min="100" step="100"></label><label>Growth rate <b id="vfgv"></b><input id="vfg" type="range" min="-10" max="25" step="0.5" value="${Math.max(-10, Math.min(10, v.rate)).toFixed(1)}"></label><label>Time frame <b id="vfyv"></b><input id="vfy" type="range" min="1" max="10" step="1" value="5"></label><label class="ck"><input id="vfr" type="checkbox" checked> Price returns to fair value</label></div>
<div class="pills" style="margin:10px 0 0"><button class="b2" data-g="${v.rate.toFixed(1)}" type="button">${T}'s trend (${v.rate.toFixed(1)}%)</button>${u && u.vg ? `<button class="b2" data-g="${u.vg.rate.toFixed(1)}" type="button">${u.s}'s trend (${u.vg.rate.toFixed(1)}%)</button>` : ''}<button class="b2" data-g="7" type="button">Conservative 7%</button></div>
<div class="kp" id="vfo" style="margin-top:16px"></div><svg viewBox="0 0 600 190" preserveAspectRatio="none" style="width:100%;height:160px;margin-top:10px"></svg></div>
${peers.length ? `<div class="card" style="margin-top:22px"><h3>How similar ${cn} ETFs look today</h3><div class="tbw"><table class="t"><thead><tr><th style="text-align:left">ETF</th><th>Value score</th><th>Reading</th><th class="hm">vs. trend</th><th class="hm">Fair value</th></tr></thead><tbody>${[e, ...peers].map(x => `<tr${x === e ? ' style="background:#F2FBF6"' : ''}>${tkCell(x).replace(`/etf/${x.s.toLowerCase()}`, `/value/${x.s.toLowerCase()}`)}<td><b>${x.vg.score.toFixed(0)}</b></td><td>${vgChip(x.vg)}</td><td class="hm">${pct(x.vg.dev)}</td><td class="hm">${money(x.vg.fv)}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
<div class="card prose" style="margin-top:22px"><h2>How the Value Gauge works</h2><p>We look at ${T} from several angles (its total return trend line, its yield against its own history, what its holdings cost, the market underneath it and a few price-range signals) and blend them into one 0 to 100 score. Higher means cheaper than usual. A low price is not automatically a bargain, so use this as one input, not a signal to buy or sell.</p><p><a class="b2" href="/value/how-it-works">Read the full method →</a></p></div>
<div class="card faq" style="margin-top:22px"><h3>${T} valuation FAQ</h3>${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div>`));
  }
  // Value data as JSON (same numbers as the /value pages). Read by the Value Tool inside the TopDividendETFsPRO terminal.
  try {
    const r2 = x => x == null || !isFinite(x) ? null : +x.toFixed(2);
    const vidx = {};
    for (const e of VALUED) {
      const v = e.vg, u = v.und ? BY[v.und] : null, n = v.fair.length;
      const pr = (e.w || []).slice(-n).map((x, i) => i === n - 1 && e.price ? e.price : x);
      vidx[e.s] = [r2(v.score), r2(e.price), r2(v.fv), r2(v.up), r2(v.dev)];
      write(`vd/${e.s.toLowerCase()}.json`, JSON.stringify({
        s: e.s, name: e.name, cat: CAT_NAME[e.c] || '', upd: UPD, price: r2(e.price), y: r2(e.y),
        v: { score: r2(v.score), label: v.label, fv: r2(v.fv), up: r2(v.up), dev: r2(v.dev), rate: r2(v.rate), lo: r2(v.lo), hi: r2(v.hi), ma: r2(v.ma), dma: r2(v.dma), lo52: r2(v.lo52), hi52: r2(v.hi52), yAvg: r2(v.yAvg), rsi: r2(v.rsi), pe: r2(v.pe), catPE: r2(CAT_PE[e.c]), sd: +v.sd.toFixed(4),
          comps: v.comps.slice().sort((a, b) => b.weight - a.weight).map(c => ({ label: c.label, score: r2(c.score), weight: c.weight, detail: c.detail })), est: v.est.map(([k, x]) => [k, r2(x)]),
          und: u && u.vg ? { s: u.s, score: r2(u.vg.score), label: u.vg.label, dev: r2(u.vg.dev), rate: r2(u.vg.rate) } : null, optInc: e.c === 'option-income' },
        ch: pr.length === n ? { t: v.fair.map(x => x[0]), p: pr.map(r2), f: v.fair.map(x => x[1]) } : null }));
    }
    write('vd/index.json', JSON.stringify({ upd: UPD, f: vidx }));
    console.log('value json', Object.keys(vidx).length);
  } catch (err) { console.log('value json failed:', err.message); }
  write('value/how-it-works/index.html', page({ art: 'value', title: 'How the ETF Value Gauge Works: Our Fair Value Method | EverythingETFs', desc: 'How EverythingETFs estimates fair value for every ETF: total return trend line, yield vs. history, holdings P/E, the underlying market and price-range signals, blended into one 0 to 100 score.', canon: '/value/how-it-works' },
`<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/value">ETF Value Tool</a> › How it works</div><span class="lbadge">Method</span><h1>How the Value Gauge works</h1><p>The signals behind every cheap, fair or expensive reading, and how much each one counts.</p></div></div>
<div class="w" style="margin-top:26px"><div class="card prose">${VMETHOD.replace('<h2>How the Value Gauge works</h2>', '')}</div><p style="margin-top:16px"><a class="k" href="/value" style="display:inline-flex">Check any ETF →</a></p></div>`));
  // hub
  const bigV = VALUED.filter(e => (e.aum || 0) >= 1e9 && noLev(e));
  const vrow = e => `<tr onclick="location.href='/value/${e.s.toLowerCase()}'" style="cursor:pointer">${tkCell(e).replace(`/etf/${e.s.toLowerCase()}`, `/value/${e.s.toLowerCase()}`)}<td><b>${e.vg.score.toFixed(0)}</b></td><td class="hm">${vgChip(e.vg)}</td><td>${money(e.price)}</td><td class="hm">${money(e.vg.fv)}</td><td class="${cls(e.vg.dev)}">${pct(e.vg.dev)}</td></tr>`;
  const vhead = '<thead><tr><th style="text-align:left">ETF</th><th>Score</th><th class="hm">Reading</th><th>Price</th><th class="hm">Fair value</th><th>vs. trend</th></tr></thead>';
  const tbl = (h, sub, a) => `<div class="card" style="margin-top:22px"><div class="sh2"><h2 style="font-size:22px">${h}</h2><span style="color:#8A948E;font-size:13px">${sub}</span></div><div class="tbw"><table class="t">${vhead}<tbody>${a.map(vrow).join('')}</tbody></table></div></div>`;
  const mk = ['SPY', 'QQQ', 'IWM', 'VXUS', 'AGG', 'VNQ', 'GLD', 'IBIT'].filter(t => BY[t] && BY[t].vg).map(t => BY[t]);
  const disc = bigV.slice().sort((a, b) => b.vg.score - a.vg.score);
  write('value/index.html', page({ img: ogImg('og/value.jpg', { kicker: 'Free tool', title: 'Is your ETF fairly priced?', sub: 'Fair value line, value score and forecast for every ETF', stats: mk.slice(0, 4).map(e => [e.s, e.vg.label]) }), title: 'ETF Value Tool: Is Your ETF Undervalued? Fair Value for Every ETF', desc: `Type any ETF and see if it looks cheap, fair or expensive today. Fair value line, value score, yield history, P/E and a what-if forecast for ${VALUED.length.toLocaleString()} ETFs, updated daily.`, canon: '/value' },
`<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › ETF Value Tool</div><span class="lbadge">Free tool · updated every trading day</span><h1>Is your ETF fairly priced?</h1><p>Type any ETF. You get a straight answer (cheap, fair or expensive), how far it sits from fair value, and the reasons why.</p>
<div class="msrch vs big"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input data-search="value" placeholder="Try QQQI, SCHD, VOO…" aria-label="Search an ETF to value" autofocus></div>
<div class="pills" style="margin-top:14px"><span style="background:none;border:0;color:#A8BCB0;padding-left:0">Popular:</span>${['QQQI', 'SCHD', 'VOO', 'JEPI', 'QQQ', 'SPYI', 'VIG', 'JEPQ'].filter(t => BY[t] && BY[t].vg).map(t => `<a href="/value/${t.toLowerCase()}">${t}</a>`).join('')}</div>
<div class="hst"><div><b>${VALUED.length.toLocaleString()}</b><span>ETFs valued daily</span></div><div><b>8</b><span>signals blended into one score</span></div><div><b>0 to 100</b><span>higher means cheaper</span></div></div></div></div>
<div class="w">${DISC}
<div class="sec" style="margin-top:26px"><div class="sh2"><h2>Market check</h2><span style="color:#8A948E;font-size:13px">Where the big index funds sit today</span></div><div class="mkv">${mk.map(e => `<a href="/value/${e.s.toLowerCase()}"><b>${e.s}</b><small>${esc(CAT_NAME[e.c])}</small><div class="vgbar sm"><i style="left:${e.vg.score.toFixed(1)}%"></i></div>${vgChip(e.vg)}<em>${pct(e.vg.dev)} vs. trend</em></a>`).join('')}</div></div>
${tbl('Big ETFs that look most discounted', 'Over $1B in assets', disc.slice(0, 20))}
${tbl('Income ETFs trading below their usual price', 'Yield over 4%, over $1B', disc.filter(e => e.y >= 4).slice(0, 15))}
${tbl('Big ETFs that look most stretched', 'Over $1B in assets', disc.slice(-15).reverse())}
<div class="card prose" style="margin-top:22px">${VMETHOD}</div></div>`));
}


/* ---------------- standalone "best of" theme pages (/best) ---------------- */
for (const th of THEME_PAGES) {
  const { a } = th; const top = a.slice(0, 3); const yr = UPDATED.getFullYear();
  const t5 = e => { const r = prOf(e).find(x => x.k === '5Y') || prOf(e).find(x => x.k === '3Y'); return r ? r.ann : null; };
  const t1 = e => { const r = prOf(e).find(x => x.k === '1Y'); return r ? r.tr : null; };
  const rel = THEME_PAGES.filter(x => x.slug !== th.slug).slice(0, 40).sort(() => 0).filter((x, i) => (i + th.slug.length) % 3 === 0).slice(0, 8);
  const faq = [[`What is the best ${th.name.replace(/ETFs?$/, 'ETF').trim()} right now?`, `By this week's EverythingETFs Grade, the top-rated pick is ${top[0].s} (${esc(top[0].name)})${top[0].g ? `, graded ${top[0].g}` : ''}, followed by ${top.slice(1).map(e => e.s).join(' and ')}. Rankings update every week as returns, yields and fees change.`], [`How do you rank ${th.name.toLowerCase()}?`, `We rank by the EverythingETFs Grade, which blends performance against a benchmark, income quality, downside risk, cost, tax efficiency, liquidity and size. Leveraged funds and funds under $30 million are left out.`], [`Is this financial advice?`, `No. These lists are educational and built from public data that may be delayed or inaccurate. Always check the issuer's website and your own situation before investing.`]];
  const ld = JSON.stringify([{ '@context': 'https://schema.org', '@type': 'ItemList', name: `Best ${th.name} (${yr})`, itemListElement: a.map((e, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/etf/${e.s.toLowerCase()}`, name: `${e.s}: ${e.name}` })) }, { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, x]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: x } })) }, { '@context': 'https://schema.org', '@type': 'Article', headline: `Best ${th.name} for ${yr}`, author: { '@type': 'Person', name: 'Benjie', url: SITE + '/about' }, dateModified: UPDATED.toISOString(), publisher: { '@type': 'Organization', name: 'EverythingETFs' } }]);
  const bimg = ogImg(`og/best/${th.slug}.jpg`, { kicker: 'Live list', title: `The best ${th.name} for ${yr}`, sub: `${a.length} funds ranked by grade, updated daily`, stats: top.map((e, i) => [`#${i + 1}`, '$' + e.s]) });
  write(`best/${th.slug}/index.html`, page({ img: bimg, title: `Best ${th.name} for ${yr}: ${a.length} Funds Ranked (Updated ${UPD.replace(/, \d+$/, '')})`, desc: `${th.intro} Ranked by grade with total returns, yields, fees and value readings, plus my personal take. Updated daily.`.slice(0, 300), canon: `/best/${th.slug}`, ld },
`<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/best">Best ETFs</a> › ${th.name}</div><span class="lbadge">Live list · updated ${UPD}</span><h1>The best ${th.name} for ${yr}</h1><p>${th.intro}</p></div></div>
<div class="w">${DISC}
<div class="card take" style="margin-top:22px"><div class="btake" style="margin:0"><b>My take</b><p>${th.take}</p><small>By Benjie · personal opinion, not financial advice</small></div></div>
<div class="tpk">${top.map((e, i) => `<a class="card" href="/etf/${e.s.toLowerCase()}"><span class="tpn">#${i + 1}</span><div style="display:flex;justify-content:space-between;align-items:center"><div><b style="font-size:22px">$${e.s}</b><small style="display:block;color:#56625B">${esc(e.name)}</small></div>${e.g ? `<span class="hgr ${gcl(e.g)}" style="margin:0">${e.g}</span>` : ''}</div><div class="kp" style="margin-top:14px"><div><small>5Y / yr</small><b class="${cls(t5(e))}">${pct(t5(e))}</b></div><div><small>Yield</small><b>${e.y ? e.y.toFixed(2) + '%' : '—'}</b></div><div><small>Fee</small><b>${e.er != null ? (+e.er).toFixed(2) + '%' : '—'}</b></div></div><p style="font-size:13.5px;color:#2B3730;margin-top:12px;line-height:1.5">${(insights(e)[0] || '').replace(/<[^>]+>/g, '')}</p></a>`).join('')}</div>
<div class="card" style="margin-top:22px"><div class="sh2"><h2 style="font-size:22px">All ${a.length}, ranked</h2><span style="color:#8A948E;font-size:13px">Total return includes dividends</span></div><div class="tbw"><table class="t" data-sort><thead><tr><th style="text-align:left">#</th><th style="text-align:left">ETF</th><th>Grade</th><th>1Y</th><th class="hm">5Y / yr</th><th>Yield</th><th class="hm">Fee</th><th class="hm">Assets</th><th class="hm">Value</th></tr></thead><tbody>${a.map((e, i) => `<tr><td style="text-align:left;color:#8A948E">${i + 1}</td>${tkCell(e)}${grCell(e)}<td class="${cls(t1(e))}">${pct(t1(e))}</td><td class="hm ${cls(t5(e))}">${pct(t5(e))}</td><td>${e.y ? e.y.toFixed(2) + '%' : '—'}</td><td class="hm">${e.er != null ? (+e.er).toFixed(2) + '%' : '—'}</td><td class="hm">${e.aum ? bigMoney(e.aum) : '—'}</td><td class="hm">${e.vg ? `<a href="/value/${e.s.toLowerCase()}">${vgChip(e.vg)}</a>` : '—'}</td></tr>`).join('')}</tbody></table></div></div>
<div class="card prose" style="margin-top:22px"><h2>What I'd watch</h2><p>${th.watch}</p><p>Want to check if any of these look cheap or pricey today? Run it through the <a href="/value">ETF Value Tool</a>, or line a few up in <a href="/compare?t=${top.map(e => e.s).join(',')}">Compare</a>.</p></div>
${nlInline()}
<div class="card faq" style="margin-top:22px"><h3>FAQ</h3>${faq.map(([q, x]) => `<details><summary>${q}</summary><p>${x}</p></details>`).join('')}</div>
<div class="sec"><div class="sh2"><h2>More lists</h2><a href="/best">All lists →</a></div><div class="pills">${THEME_PAGES.filter(x => x.slug !== th.slug).map(x => `<a href="/best/${x.slug}">${x.name}</a>`).join('')}</div></div></div>`));
}
write('best/index.html', page({ title: `Best ETFs by Theme: ${THEME_PAGES.length} Ranked Lists (${UPDATED.getFullYear()})`, desc: `Ranked lists of the best dividend, growth, high-yield, AI, robotics, space, semiconductor, bond and more ETFs, with my personal take on each. Updated daily.`, canon: '/best' },
`<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Best ETFs</div><h1>The best ETFs, by theme</h1><p>${THEME_PAGES.length} hand-picked themes, each ranked by our weekly grade and updated every trading day, with my honest take on what matters in each one.</p></div></div>
<div class="w">${DISC}<div class="bgrid">${THEME_PAGES.map(th => `<a href="/best/${th.slug}" class="card"><b>${th.name}</b><p>${th.intro}</p><div class="bmini">${th.a.slice(0, 3).map(e => `<span>$${e.s}${e.g ? ` <em class="${gcl(e.g)}">${e.g}</em>` : ''}</span>`).join('')}</div></a>`).join('')}</div></div>`));


/* ---------------- Advanced screener (/advanced-screener) ---------------- */
{
  const r1 = v => v == null || !isFinite(v) ? null : Math.round(v * 10) / 10;
  const r2 = v => v == null || !isFinite(v) ? null : Math.round(v * 100) / 100;
  const COLS = ['s', 'n', 'i', 'c', 'p', 'chg', 'y', 'np', 'er', 'aum', 'dv', 'spr', 'age', 'g', 'sc', 'pp', 'pi', 'pr', 'pc', 'pt', 'pl', 'ps', 'm1', 'm3', 'm6', 'ytd', 'y1', 'y3', 'y5', 'si', 'ex', 'p5', 'vol', 'mdd', 'dcap', 'ucap', 'wr', 'dg', 'cuts', 'corr', 'vs', 'vdev', 'vup', 'p52', 'dma', 'rsi', 'yvs', 'pe', 'pb', 't1', 't10', 'hold', 'sec', 'secp', 'stk', 'bnd', 'fh'];
  const rows = ALL.map(e => {
    const pr = prOf(e); const g = k => { const x = pr.find(q => q.k === k); return x ? (x.ann != null ? x.ann : x.tr) : null; };
    const g5 = pr.find(q => q.k === '5Y') || pr.find(q => q.k === '3Y');
    const eg = e.eg || {}; const P = eg.p || {}; const v = e.vg; const h = e.hold || {};
    const top = (h.top || []).filter(x => x[2] > 0); const sec = Object.entries(h.sec || {}).sort((a, b) => b[1] - a[1])[0];
    const hi = e.w && e.w.length ? Math.max(...e.w.slice(-52), e.price || 0) : null;
    return [e.s, e.name, e.i, e.c, r2(e.price), r2(e.chg), r2(e.y), e.npay || 0, e.er != null ? +e.er : null, e.aum ? Math.round(e.aum / 1e5) / 10 : null, e.adv && e.price ? Math.round(e.adv * e.price / 1e4) / 100 : null, eg.spr != null ? r2(eg.spr) : null, e.ft ? r1((Date.now() / 1000 - e.ft) / 31557600) : null,
      e.g, e.sc != null ? r1(e.sc) : null, P.perf ?? null, P.income ?? null, P.risk ?? null, P.cost ?? null, P.tax ?? null, P.liq ?? null, P.size ?? null,
      r1(g('1M')), r1(g('3M')), r1(g('6M')), r1(g('YTD')), r1(g('1Y')), r1(g('3Y')), r1(g('5Y')), e.mx ? r1(e.mx.ann) : null, eg.ex != null ? r1(eg.ex) : null, g5 && g5.annp != null ? r1(g5.annp) : null,
      eg.vol ?? null, eg.mdd ?? null, eg.dcap ?? null, eg.ucap ?? null, eg.wr ?? null, eg.dg ?? null, eg.cuts ?? null, eg.corr ?? null,
      v ? Math.round(v.score) : null, v ? r1(v.dev) : null, v ? r1(v.up) : null, v ? Math.round(v.pos52) : null, v && v.dma != null ? r1(v.dma) : null, v && v.rsi != null ? Math.round(v.rsi) : null, v && v.yAvg && e.y ? r2(e.y - v.yAvg) : null,
      h.pe || null, h.pb || null, top[0] ? top[0][2] : null, top.length ? r1(top.reduce((a, x) => a + x[2], 0)) : null, top.map(x => x[0]).join(' '), sec ? sec[0] : null, sec ? sec[1] : null, h.st ?? null, h.bd ?? null, hi && e.price ? r1((e.price / hi - 1) * 100) : null];
  });
  fs.mkdirSync(OUT + '/data', { recursive: true });
  // backtester price files and overlap holdings
  fs.mkdirSync(OUT + '/data/tr', { recursive: true }); let ntr = 0;
  for (const e of ALL) {
    if (!e.w || e.w.length < 20 || ((e.aum || 0) < 3e7 && !e.pop)) continue;
    const ts = e.wts || []; const w = e.w.map(x => +(+x).toPrecision(6)); if (e.price) { w.push(+e.price.toPrecision(6)); ts.push(Date.now() / 1000); }
    const d = []; for (const [t, a] of (e.dv || [])) { let i = ts.findIndex(x => x >= t); if (i > 0) d.push([i, +a.toPrecision(5)]); }
    fs.writeFileSync(`${OUT}/data/tr/${e.s}.json`, JSON.stringify({ w, d })); ntr++;
  }
  fs.writeFileSync(OUT + '/data/hold.json', JSON.stringify(Object.fromEntries(ALL.filter(e => e.hold?.top?.length).map(e => [e.s, e.hold.top.filter(x => x[0] && x[2] > 0).map(x => [x[0], x[1].slice(0, 32), x[2]])]))));
  console.log('backtest files', ntr);
  fs.writeFileSync(OUT + '/data/screener.json', JSON.stringify({ updated: UPD, cols: COLS, cats: CAT_NAME, rows }));
  const faq = [['What is the EverythingETFs advanced screener?', `A free tool that filters all ${N.toLocaleString()} U.S. ETFs by more than 50 data points: total returns over eight time frames, yield and payout history, fees, assets, trading costs, our A+ to F grade and its seven pillars, Value Gauge readings, risk stats like max drawdown and downside capture, and what the fund actually holds.`], ['How often is the screener data updated?', 'Prices, returns and value readings refresh every trading day. Grades refresh weekly and top holdings about weekly.'], ['Can I find ETFs that hold a specific stock?', 'Yes. Type a stock ticker in the “Holds” filter under the Holdings tab to see every ETF with that stock in its top 10.'], ['Is this financial advice?', 'No. The screener is an educational research tool. Data comes from public sources and may be delayed or inaccurate.']];
  write('advanced-screener/index.html', page({ img: ogImg('og/screener.jpg', { kicker: 'Free tool', title: 'Advanced ETF Screener', sub: `Filter ${N.toLocaleString()} ETFs by 50+ metrics`, stats: [['ETFs', N.toLocaleString()], ['Filters', '55+'], ['Updated', 'Daily']] }), title: `Advanced ETF Screener: Filter ${N.toLocaleString()} ETFs by 50+ Metrics (Free)`, desc: `The most detailed free ETF screener: filter every U.S. ETF by total return, yield, fees, grade, value score, drawdown, downside capture, holdings, sector and more. Save and share your screens.`, canon: '/advanced-screener', ld: JSON.stringify([{ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'EverythingETFs Advanced ETF Screener', applicationCategory: 'FinanceApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, url: SITE + '/advanced-screener' }, { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }]) },
`<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Advanced Screener</div><h1>Advanced ETF Screener</h1><p>Every U.S. ETF, more than 50 ways to filter. Returns, income, fees, grades, valuation, risk and holdings, refreshed every trading day.</p></div></div>
<div class="w scr" id="scr" data-src="/data/screener.json?v=${UPDATED.getTime()}">${DISC}${newTo('Start with a popular screen below, or learn the terms first:', [['/guides/total-return-vs-price-return', 'Total return'], ['/guides/nav-erosion-price-decay', 'Price decay'], ['/guides/max-drawdown-volatility', 'Risk numbers'], ['/glossary', 'Glossary']])}
<div class="scp"><span>Popular screens</span><div class="pills" id="presets"></div></div>
<div class="card scf"><div class="sctabs" id="ftabs"></div><div class="scgrid" id="fgrid"><p style="color:#8A948E">Loading ${N.toLocaleString()} ETFs…</p></div><div class="scact"><div id="chips"></div><div class="scbtn"><button class="b2" id="sreset" type="button">Reset</button><button class="b2" id="sshare" type="button">Copy link</button><button class="b2" id="scsv" type="button">Export CSV</button></div></div></div>
<div class="card" style="margin-top:18px;padding:10px 0 0"><div class="scbar"><b id="scount">…</b><div class="seg" id="views"></div></div><div class="tbw scw"><table class="t sct" id="stab"></table></div><div class="pg" id="spg"></div></div>
<div class="card prose" style="margin-top:22px"><h2>How to use the screener</h2><p>Pick a popular screen above or set your own filters. Every filter stacks, so “Yield over 4%” plus “Grade A- or better” plus “5-year price return above 0%” finds income funds that paid well <i>without</i> eating their share price. Switch the table view to see the columns that matter for what you're screening, and click any header to sort.</p><p>Your screen lives in the page address, so you can bookmark it or send it to a friend with <b>Copy link</b>.</p><h3>What the less obvious columns mean</h3><ul><li><b>5Y price /yr</b>: share price change per year, without dividends. Negative on a high-yield fund usually means price decay.</li><li><b>Excess return</b>: total return per year minus the fund's benchmark over the same dates.</li><li><b>Down capture</b>: in weeks the benchmark fell, how much this fund fell on average (70% = took 70% of the hit).</li><li><b>Value score</b>: our 0 to 100 <a href="/value">Value Gauge</a>; higher means cheaper than usual.</li><li><b>Yield vs. usual</b>: today's yield minus the fund's average yield, in percentage points.</li></ul></div>
<div class="card faq" style="margin-top:22px"><h3>Screener FAQ</h3>${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div>
<script src="/assets/screener.js?v=${UPDATED.getTime()}" defer></script>`));
}


/* ---------------- Delisted ETFs: closures tracker (/delisted-etfs) ---------------- */
{
  let DLJ = { funds: [] }; try { DLJ = JSON.parse(fs.readFileSync('content/delisted.json', 'utf8')); } catch (e) { console.log('no delisted data', e.message); }
  const dd = d => new Date(d + 'T12:00:00Z');
  const fD = d => dd(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const fDL = d => dd(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const NOW = UPDATED.getTime(), DAY = 86400000, WIN = 180;
  // Issuer: match the fund name against issuers we already cover, then a short list of multi-word names, then the first word.
  const KNOWN = ISS_LIST.map(([n]) => n).sort((a, b) => b.length - a.length);
  const MULTI = ['Leverage Shares', 'Tuttle Capital', 'Polen Capital', 'Goldman Sachs', 'State Street', 'Janus Henderson', 'Guinness Atkinson', 'Sophus Capital', 'Global X', 'Point Bridge', 'Regents Park', 'First Trust', 'Franklin Templeton', 'American Century', 'Alpha Architect', 'T. Rowe Price', 'Morgan Stanley', 'Neuberger Berman', 'Capital Group', 'REX Shares', 'Sound Equity', 'Stoneport Advisors', 'Columbia', 'BrandywineGLOBAL'];
  const FIXI = { Brandywineglobal: 'Franklin Templeton', BrandywineGLOBAL: 'Franklin Templeton', 'T-REX': 'T-REX (REX Shares)', REX: 'REX Shares', 'REX-Osprey': 'REX-Osprey', ETRACS: 'UBS ETRACS', DB: 'Deutsche Bank', Sound: 'Sound Income Strategies', 'Sound Equity': 'Sound Income Strategies', Calvert: 'Calvert (Morgan Stanley)', Putnam: 'Putnam (Franklin Templeton)', USCF: 'USCF', Themes: 'Themes ETFs', Teucrium: 'Teucrium', WEBs: 'WEBs', Franklin: 'Franklin Templeton', Guru: 'GuruFocus', Opportunistic: 'Opportunistic Trader', Residential: 'Armada ETF Advisors', Intelligent: 'Tidal', Laddered: 'Other issuers', Polen: 'Polen Capital' };
  const issOf = f => {
    const n = f.n.replace(/^(Tidal Trust I |BlackRock ETF Trust |Siren ETF Trust |WEBs ETF Trust |CoinShares ETF Trust |Principal Exchange-Traded Funds |Trust for Professional Managers |The )/i, '');
    const low = n.toLowerCase();
    const k = KNOWN.find(x => x.length > 2 && (low.startsWith(x.toLowerCase() + ' ') || low.startsWith(x.toLowerCase() + '-')));
    if (k) return k;
    const m = MULTI.find(x => low.startsWith(x.toLowerCase()));
    const g = m || n.split(/\s+/)[0];
    return FIXI[g] || g;
  };
  const KINDS = [
    ['etn', 'ETNs', /\bETNs?\b|exchange traded notes/i, 'Exchange-traded notes that were redeemed or matured.'],
    ['target-maturity', 'Target-maturity bond funds', /ibonds|my20\d\d|bulletshares|term (tips|muni|treasury|corporate)|20\d\d term/i, 'Bond funds built to end on a set date. Closing was always the plan.'],
    ['leveraged-and-inverse', 'Leveraged and inverse', /\b[1-4](\.\d+)?x\b|leveraged|inverse|\bshort\b|\bultra\b|daily target|capped accelerated/i, 'Funds that aim for a multiple (or the opposite) of a stock or index each day.'],
    ['option-income', 'Option income', /option income|covered call|yieldboost|yieldmax|income blast|growth & income|incomemax|0dte|daily income|collar|premium income|buywrite/i, 'Covered call and other option-selling income funds.'],
    ['crypto', 'Crypto', /bitcoin|ether\b|ethereum|doge|bnb|solana|\bsol\b|crypto|altcoin|blockchain|digital asset|bitbonds|staking/i, 'Funds tied to Bitcoin, Ether and other digital assets.'],
    ['bonds', 'Bonds and credit', /bond|treasur|fixed income|municipal|\bmuni\b|t-bill|tips|credit|high yield|ultra[- ]short|duration|aggregate|multisector/i, 'Bond, credit and cash-like funds.'],
    ['esg', 'ESG and values-based', /esg|sustainab|diversity|women|better future|flourish|america first|vice/i, 'ESG, sustainable and values-based funds.'],
  ];
  const kindOf = n => /ultra[- ]short|short[- ]duration|short[- ]term/i.test(n) ? 'bonds' : (KINDS.find(k => k[2].test(n)) || ['stocks-and-themes'])[0];
  const KNAME = Object.fromEntries(KINDS.map(k => [k[0], k[1]])); KNAME['stocks-and-themes'] = 'Stock and thematic';
  const KDESC = Object.fromEntries(KINDS.map(k => [k[0], k[3]])); KDESC['stocks-and-themes'] = 'Stock funds: themes, sectors, active strategies and everything else.';
  const KCOL = { 'leveraged-and-inverse': '#D9381E', 'option-income': '#B7791F', crypto: '#7C3AED', bonds: '#2563EB', esg: '#13804A', etn: '#56625B', 'target-maturity': '#0E7490', 'stocks-and-themes': '#0F1A14' };
  const lifeTxt = y => y == null ? '—' : y < 1 ? Math.max(1, Math.round(y * 12)) + ' mo' : y.toFixed(1) + ' yrs';
  const seen = new Set();
  const DL = (DLJ.funds || []).filter(f => f && f.t && f.n && /^\d{4}-\d\d-\d\d$/.test(f.d || '') && !seen.has(f.t) && seen.add(f.t)).map(f => {
    const iss = issOf(f), k = kindOf(f.n);
    const yrs = f.listed ? (dd(f.d) - dd(f.listed)) / (365.25 * DAY) : null;
    return { ...f, iss, k, yrs: yrs != null && yrs > 0 ? yrs : null, dl: fD(f.d), ago: Math.floor((NOW - dd(f.d)) / DAY), sl: f.t.toLowerCase() };
  }).filter(f => f.ago >= -1).sort((a, b) => b.d.localeCompare(a.d) || a.t.localeCompare(b.t));
  globalThis.DL_ALL = DL;
  const REC = DL.filter(f => f.ago <= WIN), OLD = DL.filter(f => f.ago > WIN), L30 = REC.filter(f => f.ago <= 30);
  if (DL.length) {
    const CHK = DLJ.checked ? fDL(DLJ.checked) : UPD;
    const issLink = n => issSlug[n] ? `<a href="/issuer/${issSlug[n]}">${esc(n)}</a>` : esc(n);
    const chip = k => `<span class="dlk" style="--kc:${KCOL[k]}">${KNAME[k]}</span>`;
    const row = f => `<tr><td><div class="tk"><span class="lg dlg">${f.t}</span><div><b><a href="/delisted-etfs/${f.sl}">${f.t}</a></b><small>${esc(f.n)}</small></div></div></td><td class="hm" style="text-align:left;color:#56625B;font-size:13px">${esc(f.iss)}</td><td class="hm">${chip(f.k)}</td><td>${f.dl}</td><td class="hm">${lifeTxt(f.yrs)}</td></tr>`;
    const THD = '<thead><tr><th style="text-align:left">ETF</th><th class="hm" style="text-align:left">Issuer</th><th class="hm">Type</th><th>Closed</th><th class="hm">Lived</th></tr></thead>';
    const byMonth = a => { const m = new Map(); for (const f of a) { const k = f.d.slice(0, 7); if (!m.has(k)) m.set(k, []); m.get(k).push(f); } return [...m]; };
    const monthName = k => dd(k + '-15').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    const tables = a => byMonth(a).map(([k, rows]) => `<div class="dlm"><h3>${monthName(k)}</h3><span>${rows.length} closed</span></div><div class="tbw"><table class="t dlt">${THD}<tbody>${rows.map(row).join('')}</tbody></table></div>`).join('');
    const count = (a, fn) => { const m = {}; for (const f of a) { const k = fn(f); m[k] = (m[k] || 0) + 1; } return Object.entries(m).sort((x, y) => y[1] - x[1]); };
    const bars = (rows, link) => { const mx = Math.max(...rows.map(r => r[1]), 1); return `<div class="ubars dlb">${rows.map(([k, v]) => `<div><span>${link ? link(k) : esc(k)}</span><i><b style="width:${(v / mx * 100).toFixed(1)}%"></b></i><em>${v}</em></div>`).join('')}</div>`; };
    const topIss = count(REC, f => f.iss), topKind = count(REC, f => f.k);
    const withLife = REC.filter(f => f.yrs != null);
    const shortest = [...withLife].sort((a, b) => a.yrs - b.yrs).slice(0, 6), longest = [...withLife].sort((a, b) => b.yrs - a.yrs).slice(0, 6);
    const under1 = withLife.filter(f => f.yrs < 1).length, medLife = withLife.length ? [...withLife].sort((a, b) => a.yrs - b.yrs)[Math.floor(withLife.length / 2)].yrs : null;
    const mini = f => `<a class="dlr" href="/delisted-etfs/${f.sl}"><span class="lg dlg">${f.t}</span><div><b>${f.t}</b><small>${esc(f.n)}</small></div><em>${lifeTxt(f.yrs)}</em></a>`;
    const months = byMonth(REC).map(([k, r]) => [dd(k + '-15').toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }), r.length]).reverse();
    const mmx = Math.max(...months.map(m => m[1]), 1);
    const monthChart = `<div class="dlc">${months.map(([m, v]) => `<div><em>${v}</em><i style="height:${Math.max(6, v / mmx * 100).toFixed(0)}%"></i><span>${m}</span></div>`).join('')}</div>`;
    const PER = 60, pages = Math.max(1, Math.ceil(REC.length / PER));
    const pager = pg => pages < 2 ? '' : `<nav class="dlpg" aria-label="Pages">${pg > 1 ? `<a href="/delisted-etfs${pg > 2 ? '/page/' + (pg - 1) : ''}">← Newer</a>` : '<span></span>'}<b>Page ${pg} of ${pages}</b>${pg < pages ? `<a href="/delisted-etfs/page/${pg + 1}">Older closures →</a>` : '<span></span>'}</nav>`;
    const kinds = topKind.map(([k]) => k);
    const pills = on => `<div class="pills dlp"><a href="/delisted-etfs"${on === 'all' ? ' class="on"' : ''}>All (${REC.length})</a>${topKind.map(([k, v]) => `<a href="/delisted-etfs/type/${k}"${on === k ? ' class="on"' : ''}>${KNAME[k]} (${v})</a>`).join('')}</div>`;
    fs.writeFileSync(OUT + '/data/delisted.json', JSON.stringify(DL.map(f => [f.t, f.n, f.iss, f.dl, KNAME[f.k], f.ago <= WIN ? 1 : 0])));
    const SEARCH = `<div class="dls"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="dlq" type="search" placeholder="Search a delisted ticker or fund name…" aria-label="Search delisted ETFs" autocomplete="off"></div><div id="dlres" hidden></div>
<script>(function(){var q=document.getElementById('dlq'),r=document.getElementById('dlres'),D=null;function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function go(){var v=q.value.trim().toLowerCase();if(!v){r.hidden=true;r.innerHTML='';return}var a=D.filter(function(f){return f[0].toLowerCase().indexOf(v)===0||(f[1]+' '+f[2]).toLowerCase().indexOf(v)>-1}).sort(function(x,y){return (y[0].toLowerCase()===v)-(x[0].toLowerCase()===v)}).slice(0,25);r.hidden=false;
r.innerHTML=a.length?a.map(function(f){return'<a class="dlr" href="/delisted-etfs/'+f[0].toLowerCase()+'"><span class="lg dlg">'+esc(f[0])+'</span><div><b>'+esc(f[0])+'</b><small>'+esc(f[1])+'</small></div><em>'+esc(f[3])+'</em></a>'}).join(''):'<p class="fine" style="margin:8px 2px">No delisted ETF matches that. If it still trades, try the search bar at the top of the page.</p>'}
q.addEventListener('input',function(){if(D)return go();fetch('/data/delisted.json').then(function(x){return x.json()}).then(function(d){D=d;go()})})})();</script>`;
    const FAQ = [
      ['What does it mean when an ETF is delisted?', 'The fund stops trading on its exchange. In most cases the fund company has decided to close it: the ETF sells what it owns and pays every remaining shareholder cash for their shares at the fund’s net asset value. You do not lose your money because a fund closes.'],
      ['What happens to my money if my ETF is delisted?', 'If you still hold shares after the last trading day, the fund liquidates and your broker credits you cash, usually within about a week. The amount is your share of what the fund was worth, not zero. You can also sell on the exchange any time before the last trading day.'],
      ['Why do ETFs get delisted?', 'Almost always because they stayed too small to pay for themselves. Funds that do not gather enough assets cost the issuer more to run than they bring in. Others close because the idea went out of favor, or they were built to end on a set date, like target-maturity bond funds.'],
      ['Do I owe taxes when an ETF closes?', 'In a regular taxable account, yes, a liquidation is treated like a sale. You have a gain or a loss based on what you paid. In an IRA or 401(k) there is no tax at that moment. This is general information, not tax advice.'],
      ['How often is this list updated?', `We check for new closures every week and add them here. The list shows every closure from the last ${WIN} days, newest first, and older ones move to the archive.`],
    ];
    const faqHTML = `<div class="card faq" style="margin-top:22px"><h3>Delisted ETFs FAQ</h3>${FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>`;
    const EXPL = `<h2>What actually happens when an ETF is delisted</h2><div class="uflow"><div><b>1</b><h4>The announcement</h4><p>The fund company says it will close the ETF, usually a few weeks ahead, and names the last day of trading.</p></div><div><b>2</b><h4>Last day of trading</h4><p>You can sell like normal until that day. After it, the ticker is gone from the exchange. That is the delisting.</p></div><div><b>3</b><h4>Liquidation</h4><p>The fund sells everything it owns and turns it into cash, minus any closing costs.</p></div><div><b>4</b><h4>You get paid</h4><p>Anyone still holding shares gets cash for them at the fund’s final value, typically within about a week.</p></div></div>`;
    const lead = `In the last ${WIN} days, <b>${REC.length} ETFs and ETNs</b> closed and stopped trading on U.S. exchanges${L30.length ? `, including <b>${L30.length} in the last 30 days</b>` : ''}. ${topIss[0] ? `${esc(topIss[0][0])} closed the most (${topIss[0][1]}).` : ''} ${under1 ? `${under1} of them did not make it to their first birthday.` : ''}`;
    const ld = JSON.stringify([{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { '@context': 'https://schema.org', '@type': 'ItemList', name: `ETFs delisted in the last ${WIN} days`, numberOfItems: REC.length, itemListElement: REC.slice(0, 60).map((f, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/delisted-etfs/${f.sl}`, name: `${f.t}: ${f.n}` })) }]);
    const SIDE3 = `<div class="ugrid3"><div class="card"><h3>Who closed the most</h3><p class="fine" style="margin:2px 0 10px">Issuers, last ${WIN} days</p>${bars(topIss.slice(0, 8), issLink)}</div><div class="card"><h3>What kind of funds</h3><p class="fine" style="margin:2px 0 10px">Last ${WIN} days</p>${bars(topKind.map(([k, v]) => [k, v]), k => `<a href="/delisted-etfs/type/${k}">${KNAME[k]}</a>`)}</div><div class="card"><h3>Closures by month</h3><p class="fine" style="margin:2px 0 10px">Funds that stopped trading</p>${monthChart}</div></div>`;
    const LIFE = withLife.length ? `<div class="ugrid3 dl2"><div class="card"><h3>Shortest-lived</h3><p class="fine" style="margin:2px 0 10px">Launch to last day, last ${WIN} days</p><div class="dlrs">${shortest.map(mini).join('')}</div></div><div class="card"><h3>Longest-running to close</h3><p class="fine" style="margin:2px 0 10px">Even old funds get shut down</p><div class="dlrs">${longest.map(mini).join('')}</div></div></div>` : '';
    const heroStats = `<div class="hst"><div><b>${REC.length}</b><span>closed in the last ${WIN} days</span></div><div><b>${L30.length}</b><span>closed in the last 30 days</span></div>${under1 ? `<div><b>${under1}</b><span>lasted under a year</span></div>` : ''}${medLife != null ? `<div><b>${lifeTxt(medLife)}</b><span>typical life of a closed fund</span></div>` : ''}</div>`;
    const listPage = pg => { const sl = REC.slice((pg - 1) * PER, pg * PER); return `<div class="card" id="all">${SEARCH}${pills('all')}<div id="dll">${tables(sl)}</div>${pager(pg)}</div>`; };
    write('delisted-etfs/index.html', page({ img: '/assets/delisted-card.jpg', ld, title: `Delisted ETFs: ${REC.length} Funds That Shut Down in the Last ${WIN} Days`, desc: `Every ETF delisted in the last ${WIN} days: ${REC.length} funds, with the ticker, closing date, issuer and how long each one lasted. Updated weekly.`, canon: '/delisted-etfs' },
`<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Delisted ETFs</div><span class="lbadge dlbd">Updated ${CHK}</span><h1>Delisted ETFs</h1><p>Every ETF that closed and stopped trading in the last ${WIN} days, newest first. Ticker, closing date, issuer and how long each fund lasted.</p>${heroStats}</div></div>
<div class="w">${DISC}<p class="dllead" style="margin-top:20px">${lead}</p>
<div class="sec" style="margin-top:22px">${listPage(1)}</div>
${SIDE3}${LIFE}
<div class="sec" style="margin-top:34px"><div class="sh" style="text-align:left">${EXPL}</div></div>
${faqHTML}
${OLD.length ? `<p style="margin-top:18px"><a class="k" href="/delisted-etfs/archive">Older closures: ${OLD.length} more funds delisted earlier →</a></p>` : ''}
${nlInline('Get new ETF launches and closures in your inbox', 'One short weekly email with the funds that launched and the ones that shut down. Free, unsubscribe anytime.')}
<p class="fine">Closing dates come from public ETF closure lists and issuer announcements, and are checked by hand before a fund is added. A fund that only changed its ticker is not listed. Spot something off? <a href="/ask" style="color:#13804A;font-weight:700">Tell us</a>.</p></div>`));
    for (let pg = 2; pg <= pages; pg++) { const sl = REC.slice((pg - 1) * PER, pg * PER);
      write(`delisted-etfs/page/${pg}/index.html`, page({ img: '/assets/delisted-card.jpg', title: `Delisted ETFs: Page ${pg} (${fD(sl[sl.length - 1].d)} to ${fD(sl[0].d)}) | EverythingETFs`, desc: `ETFs delisted between ${fD(sl[sl.length - 1].d)} and ${fD(sl[0].d)}, with tickers, closing dates and issuers. Page ${pg} of ${pages}.`, canon: `/delisted-etfs/page/${pg}` },
`<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/delisted-etfs">Delisted ETFs</a> › Page ${pg}</div><span class="lbadge dlbd">Updated ${CHK}</span><h1>Delisted ETFs: page ${pg}</h1><p>Funds that closed between ${fD(sl[sl.length - 1].d)} and ${fD(sl[0].d)}.</p></div></div>
<div class="w">${DISC}<div class="sec" style="margin-top:22px">${listPage(pg)}</div><p style="margin-top:14px"><a class="k" href="/delisted-etfs">← Back to the newest closures</a></p></div>`)); }
    for (const k of kinds) { const a = REC.filter(f => f.k === k); if (!a.length) continue;
      write(`delisted-etfs/type/${k}/index.html`, page({ img: '/assets/delisted-card.jpg', art: k === 'leveraged-and-inverse' ? 'lev' : k === 'option-income' ? 'options' : k === 'crypto' ? 'crypto' : (k === 'bonds' || k === 'target-maturity') ? 'bonds' : 'delisted', title: `Delisted ${KNAME[k]} ETFs: ${a.length} Closed in the Last ${WIN} Days`, desc: `${a.length} ${KNAME[k].toLowerCase()} funds delisted in the last ${WIN} days, with tickers, closing dates, issuers and how long each lasted.`, canon: `/delisted-etfs/type/${k}` },
`<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/delisted-etfs">Delisted ETFs</a> › ${KNAME[k]}</div><span class="lbadge dlbd">Updated ${CHK}</span><h1>Delisted ${KNAME[k].toLowerCase()} ${k === 'etn' ? '' : 'ETFs'}</h1><p>${a.length} closed in the last ${WIN} days. ${KDESC[k]}</p></div></div>
<div class="w">${DISC}<div class="sec" style="margin-top:22px"><div class="card">${pills(k)}${tables(a)}</div></div><p style="margin-top:14px"><a class="k" href="/delisted-etfs">← All delisted ETFs</a></p>${faqHTML}</div>`)); }
    if (OLD.length) write('delisted-etfs/archive/index.html', page({ img: '/assets/delisted-card.jpg', title: `Delisted ETFs Archive: ${OLD.length} Earlier Closures`, desc: `${OLD.length} ETFs delisted more than ${WIN} days ago, from ${fD(OLD[OLD.length - 1].d)} to ${fD(OLD[0].d)}, with tickers, closing dates and issuers.`, canon: '/delisted-etfs/archive' },
`<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/delisted-etfs">Delisted ETFs</a> › Archive</div><h1>Delisted ETFs archive</h1><p>${OLD.length} funds that closed more than ${WIN} days ago, from ${fD(OLD[OLD.length - 1].d)} to ${fD(OLD[0].d)}.</p></div></div>
<div class="w">${DISC}<div class="sec" style="margin-top:22px"><div class="card">${tables(OLD)}</div></div><p style="margin-top:14px"><a class="k" href="/delisted-etfs">← Closures from the last ${WIN} days</a></p></div>`));
    // one page per delisted fund
    const liveBy = {}; for (const e of ALL) (liveBy[e.i] = liveBy[e.i] || []).push(e);
    const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    for (const f of DL) {
      const same = DL.filter(x => x.t !== f.t && x.iss === f.iss && Math.abs(dd(x.d) - dd(f.d)) <= 10 * DAY).slice(0, 12);
      const live = (liveBy[f.iss] || []).slice().sort((a, b) => (b.aum || 0) - (a.aum || 0)).slice(0, 6);
      const reuse = ALL.find(e => e.s === f.t && norm(e.name).slice(0, 14) !== norm(f.n).slice(0, 14) && f.ago > 20);
      const what = f.k === 'target-maturity' ? `${esc(f.n)} was a target-maturity bond fund. It was built to end on a set date, so closing was always the plan: the bonds matured and shareholders were paid out in cash.`
        : f.k === 'etn' ? `${esc(f.n)} was an exchange-traded note (ETN), which is a debt note from a bank and not a fund that owns assets. It stopped trading and holders were paid the note’s value in cash.`
        : `${esc(f.n)} stopped trading and was closed by ${esc(f.iss)}. When an ETF closes, it sells what it owns and pays remaining shareholders cash for their shares at the fund’s final net asset value.`;
      const faq = [
        [`Is ${f.t} delisted?`, `Yes. ${f.n} (${f.t}) closed on ${fDL(f.d)} and no longer trades on a U.S. exchange.`],
        [`When was ${f.t} delisted?`, `The closure date for ${f.t} was ${fDL(f.d)}${f.lt && f.lt !== f.d ? `, and it last showed a trade on ${fDL(f.lt)}` : ''}.`],
        [`What happened to my ${f.t} shares?`, f.k === 'etn' ? `Holders of the note were paid its value in cash through their broker. Check your account activity around ${fDL(f.d)} for the payment.` : `If you still held ${f.t} after its last trading day, the fund liquidated and your broker credited you cash for your shares at the final net asset value. Check your account activity in the days after ${fDL(f.d)}.`],
        ...(f.yrs != null ? [[`How long did ${f.t} trade?`, `${f.t} was first listed on ${fDL(f.listed)} and closed on ${fDL(f.d)}, a run of about ${lifeTxt(f.yrs).replace(' mo', ' months').replace(' yrs', ' years')}.`]] : []),
        [`Do I owe taxes because ${f.t} closed?`, 'In a regular taxable account, a liquidation is treated like a sale, so you have a gain or loss based on what you paid. In an IRA or 401(k) there is no tax at that moment. This is general information, not tax advice.'],
      ];
      const fld = JSON.stringify([{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: 'Delisted ETFs', item: SITE + '/delisted-etfs' }, { '@type': 'ListItem', position: 3, name: f.t, item: `${SITE}/delisted-etfs/${f.sl}` }] }]);
      write(`delisted-etfs/${f.sl}/index.html`, page({ img: '/assets/delisted-card.jpg', ld: fld, title: `${f.t} Delisted: ${f.n} Closed ${f.dl}`.slice(0, 110), desc: `${f.n} (${f.t}) was delisted on ${fDL(f.d)} and no longer trades. See the closing date, issuer${f.yrs != null ? ', how long it lasted' : ''} and what happened to shareholders.`, canon: `/delisted-etfs/${f.sl}` },
`<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/delisted-etfs">Delisted ETFs</a> › ${f.t}</div><span class="lbadge dlbd dlst">Delisted ${f.dl}</span><h1>${f.t}: ${esc(f.n)}</h1><p>This fund has closed and no longer trades on a U.S. exchange.</p></div></div>
<div class="w">${DISC}
<div class="dlf" style="margin-top:22px"><div><small>Status</small><b style="color:#D9381E">Delisted</b></div><div><small>Closed</small><b>${f.dl}</b></div>${f.lt && f.lt !== f.d ? `<div><small>Last traded</small><b>${fD(f.lt)}</b></div>` : ''}<div><small>Issuer</small><b>${issLink(f.iss)}</b></div><div><small>Type</small><b><a href="/delisted-etfs/type/${f.k}">${KNAME[f.k]}</a></b></div>${f.listed ? `<div><small>First listed</small><b>${fD(f.listed)}</b></div>` : ''}${f.yrs != null ? `<div><small>Lived</small><b>${lifeTxt(f.yrs)}</b></div>` : ''}</div>
${reuse ? `<div class="card" style="margin-top:18px"><h3>Looking for the fund that trades as ${f.t} now?</h3><p style="color:#56625B">The ticker ${f.t} is now used by a different fund: <a href="/etf/${f.sl}" style="color:#13804A;font-weight:700">${esc(reuse.name)} →</a></p></div>` : ''}
<div class="card" style="margin-top:18px"><h3>What happened to ${f.t}</h3><p style="color:#3B4640;line-height:1.7">${what}</p><p style="color:#3B4640;line-height:1.7;margin-top:10px">${f.yrs != null ? `${f.t} was first listed on ${fDL(f.listed)} and closed on ${fDL(f.d)}, so it traded for about ${lifeTxt(f.yrs).replace(' mo', ' months').replace(' yrs', ' years')}. ` : ''}${f.k === 'target-maturity' || f.k === 'etn' ? '' : 'Most ETFs that close do so because they never grew large enough to cover their own costs.'}</p></div>
<div class="card" style="margin-top:18px"><h3>If you owned ${f.t}</h3><ul class="dlu"><li><b>Your money did not vanish.</b> Shares still held after the last trading day were paid out in cash at the final value.</li><li><b>Look for the cash in your account.</b> It usually shows up as a liquidation or cash-in-lieu entry within about a week of the closing date.</li><li><b>Taxes:</b> in a taxable account the payout counts as a sale, with a gain or a loss. In an IRA or 401(k) it does not trigger tax by itself.</li><li><b>Reinvesting?</b> Compare what is still trading in our <a href="/advanced-screener" style="color:#13804A;font-weight:700">screener</a> or <a href="/top-rated" style="color:#13804A;font-weight:700">top-rated ETFs</a>.</li></ul></div>
${live.length ? `<div class="card" style="margin-top:18px"><h3>${esc(f.iss)} ETFs that still trade</h3><div class="tbw"><table class="t">${TH}<tbody>${live.map(rowHTML).join('')}</tbody></table></div>${issSlug[f.iss] ? `<p style="margin-top:12px"><a class="k" href="/issuer/${issSlug[f.iss]}">All ${esc(f.iss)} ETFs →</a></p>` : ''}</div>` : ''}
${same.length ? `<div class="card" style="margin-top:18px"><h3>Closed around the same time by ${esc(f.iss)}</h3><div class="dlrs">${same.map(x => `<a class="dlr" href="/delisted-etfs/${x.sl}"><span class="lg dlg">${x.t}</span><div><b>${x.t}</b><small>${esc(x.n)}</small></div><em>${x.dl}</em></a>`).join('')}</div></div>` : ''}
<div class="card faq" style="margin-top:18px"><h3>${f.t} FAQ</h3>${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
<p class="fine">Closing date from public ETF closure lists (${(f.src || []).map(esc).join(', ') || 'public sources'}), checked ${CHK}. Always confirm details with the issuer or your broker.</p>
<p style="margin-top:14px"><a class="k" href="/delisted-etfs">← All delisted ETFs</a></p></div>`));
    }
    globalThis.DL_PAGES = ['/delisted-etfs', ...Array.from({ length: pages - 1 }, (_, i) => `/delisted-etfs/page/${i + 2}`), ...kinds.map(k => '/delisted-etfs/type/' + k), ...(OLD.length ? ['/delisted-etfs/archive'] : []), ...DL.map(f => '/delisted-etfs/' + f.sl)];
    console.log('delisted', DL.length, 'last', WIN, 'days', REC.length);
  }
}

/* ---------------- Upcoming ETFs: SEC filings tracker (/upcoming-etfs) ---------------- */
{
  const FIL = U.filings || { series: {}, s1: {} };
  const nowS = Date.now();
  const dd = d => new Date(d + 'T12:00:00Z');
  const fmtD = d => dd(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const addDays = (d, n) => new Date(dd(d).getTime() + n * 86400000).toISOString().slice(0, 10);
  const norm = n => n.toLowerCase().replace(/&amp;/g, '&').replace(/\b(etf|fund|the|shares|trust)\b/g, '').replace(/[^a-z0-9]/g, '');
  const byNorm = {}; ALL.forEach(e => { byNorm[norm(e.name)] = e; });
  const STK = [['Tesla', 'TSLA'], ['NVIDIA', 'NVDA'], ['Nvidia', 'NVDA'], ['Apple', 'AAPL'], ['Microsoft', 'MSFT'], ['Amazon', 'AMZN'], ['Meta', 'META'], ['Alphabet', 'GOOGL'], ['Google', 'GOOGL'], ['Netflix', 'NFLX'], ['AMD', 'AMD'], ['Advanced Micro', 'AMD'], ['Coinbase', 'COIN'], ['MicroStrategy', 'MSTR'], ['Palantir', 'PLTR'], ['Broadcom', 'AVGO'], ['Super Micro', 'SMCI'], ['Robinhood', 'HOOD'], ['Reddit', 'RDDT'], ['Rivian', 'RIVN'], ['Uber', 'UBER'], ['Oracle', 'ORCL'], ['Intel', 'INTC'], ['Micron', 'MU'], ['Arm Holdings', 'ARM'], ['Taiwan Semiconductor', 'TSM'], ['TSMC', 'TSM'], ['Berkshire', 'BRK.B'], ['Eli Lilly', 'LLY'], ['Novo Nordisk', 'NVO'], ['Walmart', 'WMT'], ['Costco', 'COST'], ['Disney', 'DIS'], ['Boeing', 'BA'], ['Rocket Lab', 'RKLB'], ['IonQ', 'IONQ'], ['Rigetti', 'RGTI'], ['D-Wave', 'QBTS'], ['Hims', 'HIMS'], ['SoFi', 'SOFI'], ['CoreWeave', 'CRWV'], ['Circle', 'CRCL'], ['Snowflake', 'SNOW'], ['Shopify', 'SHOP'], ['Salesforce', 'CRM'], ['Alibaba', 'BABA'], ['Nike', 'NKE'], ['JPMorgan Chase', 'JPM'], ['Oklo', 'OKLO'], ['Vistra', 'VST'], ['Constellation Energy', 'CEG'], ['GameStop', 'GME'], ['AST SpaceMobile', 'ASTS'], ['SpaceX', 'SpaceX'], ['OpenAI', 'OpenAI'], ['Anthropic', 'Anthropic'], ['Figma', 'FIG'], ['Applovin', 'APP'], ['AppLovin', 'APP'], ['Joby', 'JOBY'], ['Archer Aviation', 'ACHR'], ['Marathon', 'MARA'], ['Riot', 'RIOT'], ['Nebius', 'NBIS'], ['Tempus', 'TEM'], ['Sea Limited', 'SE'], ['Mercadolibre', 'MELI'], ['MercadoLibre', 'MELI'], ['Spotify', 'SPOT'], ['Cisco', 'CSCO'], ['Qualcomm', 'QCOM'], ['ServiceNow', 'NOW'], ['CrowdStrike', 'CRWD'], ['Unity', 'U']];
  const COIN = [['Bitcoin', 'Bitcoin'], ['Ether', 'Ethereum'], ['Solana', 'Solana'], ['XRP', 'XRP'], ['Doge', 'Dogecoin'], ['Litecoin', 'Litecoin'], ['Avalanche', 'Avalanche'], ['AVAX', 'Avalanche'], ['SUI', 'Sui'], ['HBAR', 'Hedera'], ['Hedera', 'Hedera'], ['Cardano', 'Cardano'], ['Polkadot', 'Polkadot'], ['Chainlink', 'Chainlink'], ['TRX', 'Tron'], ['Tron', 'Tron'], ['BNB', 'BNB'], ['Aptos', 'Aptos'], ['NEAR', 'Near'], ['Injective', 'Injective'], ['Bonk', 'Bonk'], ['PENGU', 'Pengu'], ['Trump', 'TRUMP coin']];
  const HSYM = new Set(); ALL.forEach(e => (e.hold?.top || []).forEach(x => { if (/^[A-Z]{1,5}$/.test(x[0])) HSYM.add(x[0]); }));
  ['ETF', 'AI', 'US', 'USA', 'NYSE', 'ESG', 'EM', 'II', 'III', 'IV', 'TM', 'S', 'P', 'X', 'NRAM', 'DAILY', 'LONG', 'SHORT', 'BULL', 'BEAR', 'FT', 'SPDR', 'MSCI', 'CLO', 'REIT', 'TR', 'ONE', 'ALL', 'NOW', 'ON', 'IT', 'A', 'CEO', 'CAT', 'KEY', 'GLD'].forEach(w => HSYM.delete(w));
  const under = n => { const tk = (n.match(/\b[A-Z]{2,5}\b/g) || []).find(w => HSYM.has(w)); if (tk) return tk; for (const [w, t] of STK) if (new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(n)) return t; return null; };
  const coin = n => { for (const [w, t] of COIN) if (new RegExp('\\b' + w + '\\b').test(n)) return t; return null; };
  const kindOf = n => /\b(2x|3x|1\.5x|1\.25x|-1x|-2x|inverse|bull|bear|ultra)\b/i.test(n) ? 'Leveraged & inverse' : /buffer|defined outcome|floor|barrier|accelerat|max(imum)? ?buffer|protect/i.test(n) ? 'Buffer & defined outcome' : /covered call|option|premium income|yieldmax|income strategy|powermaxx|buywrite|buy-write|autocallable|enhanced income|weekly pay|0dte|target income|yield ?max/i.test(n) ? 'Option income' : coin(n) ? 'Crypto' : /bond|treasury|municipal|muni\b|credit|income\b.*\bfixed|fixed income|clo\b|loan|duration|aggregate/i.test(n) ? 'Bonds & credit' : /dividend/i.test(n) ? 'Dividend' : /international|emerging|europe|japan|china|india|korea|ex-us|global|world/i.test(n) ? 'International' : /\bai\b|artificial intelligence|robot|quantum|semiconductor|space|nuclear|cyber|defense|drone|innovation|technolog/i.test(n) ? 'Tech & themes' : 'Other stock strategies';
  const KINDS = ['Option income', 'Leveraged & inverse', 'Crypto', 'Buffer & defined outcome', 'Tech & themes', 'Dividend', 'Bonds & credit', 'International', 'Other stock strategies'];
  const kslug = k => slug(k);
  const UP = Object.values(FIL.series).map(f0 => {
    const f = { ...f0, n: f0.n.replace(/\b([A-Z]{3,})TM\b/g, '$1').replace(/\s+/g, ' ').trim() };
    const n = f.n; const exp = addDays(f.filed, 75);
    const m = (f.tk && BY[f.tk] && (!BY[f.tk].ft || BY[f.tk].ft * 1000 > dd(f.filed).getTime() - 30 * 86400000)) ? BY[f.tk] : byNorm[norm(n)];
    const launched = m && (!m.ft || m.ft * 1000 > dd(f.filed).getTime() - 60 * 86400000) ? m : null;
    const days = Math.round((dd(exp).getTime() - nowS) / 86400000);
    const st = launched ? 'launched' : f.eff ? 'effective' : f.bxt ? 'delayed' : days > 30 ? 'filed' : days >= 0 ? 'soon' : days > -120 ? 'awaiting' : 'stalled';
    let iss = issuer(n.replace(/\(TM\)|TM\b|™/g, ' ').replace(/\s+/g, ' ').trim()).replace(/TM$/, ''); if (iss === iss.toUpperCase() && iss.length > 4) iss = iss[0] + iss.slice(1).toLowerCase(); if (/^tuttle$/i.test(iss)) iss = 'Tuttle Capital';
    const obj = f.obj && !/proxy|loaned|vote or consent|securities lending|meet its objective/i.test(f.obj) ? f.obj : null;
    return { ...f, obj, exp, days, st, launched, iss, kind: kindOf(n), und: under(n), coin: coin(n), sl: slug(n).slice(0, 80), idx: `https://www.sec.gov/Archives/edgar/data/${+f.cik}/${f.adsh.replace(/-/g, '')}/${f.adsh}-index.html` };
  }).filter(f => !/class [a-z]|investor class|institutional/i.test(f.n)).sort((a, b) => b.filed.localeCompare(a.filed));
  // de-dupe slugs
  { const seenS = {}; UP.forEach(f => { if (seenS[f.sl]) f.sl += '-' + f.id.toLowerCase(); seenS[f.sl] = 1; }); }
  const STL = { launched: ['Launched', 'stl'], effective: ['Effective, launching soon', 'ste'], soon: ['Due in 30 days', 'sts'], filed: ['Filed', 'stf'], delayed: ['Delayed', 'std'], awaiting: ['Past due date', 'sta'], stalled: ['Stalled', 'stx'] };
  const stChip = f => `<span class="stc ${STL[f.st][1]}">${STL[f.st][0]}</span>`;
  const when = f => f.st === 'launched' ? `Trading as <u>$${f.launched.s}</u>` : f.st === 'effective' ? `Effective ${fmtD(f.eff)}` : f.st === 'delayed' ? `Delay filed ${fmtD(f.bxt)}` : f.days >= 0 ? `Earliest launch ${fmtD(f.exp)} · ${f.days} day${f.days === 1 ? '' : 's'}` : `Earliest date passed ${fmtD(f.exp)}`;
  const card = f => `<a class="upc" href="/upcoming-etfs/${f.sl}" data-st="${f.st}" data-k="${kslug(f.kind)}" data-i="${esc(f.iss)}" data-f="${f.filed}" data-e="${f.exp}" data-n="${esc((f.n + ' ' + f.trust + ' ' + (f.und || '') + ' ' + (f.coin || '')).toLowerCase())}"><div class="uph">${stChip(f)}<span class="upk">${f.kind}</span></div><b>${esc(f.n)}</b><small>${esc(f.iss)} · filed ${fmtD(f.filed)}${f.tk ? ` · ticker ${esc(f.tk)}` : ''}</small><div class="upw">${when(f)}</div>${f.und || f.coin ? `<div class="upt">${f.und ? `Tracks ${f.und}` : `Crypto: ${f.coin}`}</div>` : ''}</a>`;
  const live = UP.filter(f => f.st !== 'stalled');
  const PIPE = UP.filter(f => !['stalled', 'launched'].includes(f.st) && (f.st !== 'awaiting' || nowS - dd(f.filed).getTime() < 150 * 86400000));
  const cnt = (a, fn) => { const m = {}; a.forEach(x => { const k = fn(x); if (k) m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((x, y) => y[1] - x[1]); };
  const last90 = UP.filter(f => nowS - dd(f.filed).getTime() < 90 * 86400000);
  const last30 = UP.filter(f => nowS - dd(f.filed).getTime() < 30 * 86400000);
  const soon = UP.filter(f => ['soon', 'effective'].includes(f.st)).sort((a, b) => (a.eff || a.exp).localeCompare(b.eff || b.exp));
  const launchedL = UP.filter(f => f.st === 'launched').sort((a, b) => (b.launched.ft || 0) - (a.launched.ft || 0));
  const topIss = cnt(last90, f => f.iss).slice(0, 12); const topK = cnt(last90, f => f.kind); const topU = cnt(UP.filter(f => f.days > -120), f => f.und).slice(0, 15); const topC = cnt(UP.filter(f => f.days > -120), f => f.coin).slice(0, 10);
  const S1 = Object.values(FIL.s1 || {}).sort((a, b) => b.last.localeCompare(a.last));
  const bars = (rows, mx = Math.max(...rows.map(r => r[1]), 1), link) => `<div class="ubars">${rows.map(([k, v]) => `<div><span>${link ? link(k) : esc(k)}</span><i><b style="width:${(v / mx * 100).toFixed(1)}%"></b></i><em>${v}</em></div>`).join('')}</div>`;
  // weekly timeline of the next 8 weeks
  const wk0 = new Date(); wk0.setUTCHours(12, 0, 0, 0); wk0.setUTCDate(wk0.getUTCDate() - ((wk0.getUTCDay() + 6) % 7));
  const weeks = Array.from({ length: 8 }, (_, i) => { const a = new Date(wk0.getTime() + i * 7 * 86400000); const b = new Date(a.getTime() + 6 * 86400000); const A = a.toISOString().slice(0, 10), B = b.toISOString().slice(0, 10); return { A, B, f: UP.filter(f => !['launched', 'stalled', 'delayed'].includes(f.st) && f.exp >= A && f.exp <= B) }; });
  const explain = `<h2>How a new ETF gets from filing to launch</h2><div class="uflow"><div><b>1</b><h4>Filing</h4><p>The fund company files a registration with the SEC, usually a 485(a) amendment adding a new fund to an existing trust. This is the first public sign a fund is coming.</p></div><div><b>2</b><h4>75-day review</h4><p>A 485(a) filing typically can go effective 75 days later. That's the “earliest launch” date we show. Funds often launch within days or weeks after it.</p></div><div><b>3</b><h4>Effective</h4><p>The issuer files a 485(b) when the prospectus is final. We mark the fund “effective” and it can list on an exchange.</p></div><div><b>4</b><h4>Launch</h4><p>Once the fund starts trading we link it to its full EverythingETFs page with live price, yield and grade.</p></div></div><p>Some filings get pushed back with a 485BXT (“delayed”) and some never launch at all. Crypto and commodity funds that hold physical assets use a different route (S-1 registration plus an exchange rule change), which we track separately below.</p>`;
  const faq = [['How do you know which ETFs are coming?', 'We read the SEC’s EDGAR filing index every day and pull every new fund series registered by ETF trusts. Each listing links straight to the original SEC filing.'], ['What does “earliest launch” mean?', 'Most new ETFs are registered with a 485(a) filing, which can become effective 75 days after it’s filed. The fund can start trading any time after that, and sometimes it is delayed or never launches.'], ['Is this financial advice?', 'No. Filings are not offers to sell. This is an educational tracker built from public SEC data, which may be delayed or incomplete. Always read the final prospectus.']];
  const filtUI = `<div class="ufil"><div class="msrch" style="margin:0;flex:1;min-width:220px"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="uq" placeholder="Search filings: issuer, theme, stock, coin…" aria-label="Search filings"></div><select id="ust"><option value="">Every status</option>${Object.entries(STL).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select><select id="uk"><option value="">Every type</option>${KINDS.map(k => `<option value="${kslug(k)}">${k}</option>`).join('')}</select><select id="ui"><option value="">Every issuer</option>${cnt(UP, f => f.iss).map(([k, v]) => `<option value="${esc(k)}">${esc(k)} (${v})</option>`).join('')}</select><select id="uso"><option value="f">Newest filings</option><option value="e">Soonest launch</option></select></div><div class="upm" id="ucount"></div>`;
  const UPL = { PER: 50 };
  UPL.pages = Math.max(1, Math.ceil(UP.length / UPL.PER)); globalThis.UPL_PAGES = UPL.pages;
  UPL.row = f => `<a class="ufr" href="/upcoming-etfs/${f.sl}"><div class="ufn"><b>${esc(f.n)}</b><small>${esc(f.iss)} · ${esc(f.kind)}</small></div><span class="stc ${STL[f.st][1]}">${STL[f.st][0]}</span><div class="ufd"><small>${f.st === 'launched' ? 'Trading as' : f.eff ? 'Effective' : 'Earliest launch'}</small><b>${f.st === 'launched' ? '$' + f.launched.s : fmtD(f.eff || f.exp)}</b></div><em>→</em></a>`;
  UPL.list = pg => { const sl = UP.slice((pg - 1) * UPL.PER, pg * UPL.PER); const G = {}; sl.forEach(f => (G[f.filed] = G[f.filed] || []).push(f)); return `<div class="ulist">${Object.entries(G).map(([d, a]) => `<div class="ufg"><h4>Filed ${fmtD(d)} <span>${a.length} fund${a.length === 1 ? '' : 's'}</span></h4>${a.map(UPL.row).join('')}</div>`).join('')}</div>`; };
  UPL.pager = pg => UPL.pages < 2 ? '' : `<nav class="pgr" aria-label="Filing pages">${pg > 1 ? `<a href="/upcoming-etfs${pg > 2 ? '/page/' + (pg - 1) : ''}">← Newer filings</a>` : '<span></span>'}<div>${(() => { const ks = new Set([1, 2, 3, pg - 1, pg, pg + 1, UPL.pages - 1, UPL.pages].filter(k => k >= 1 && k <= UPL.pages)); const arr = [...ks].sort((x, y) => x - y); let out = '', last = 0; for (const k of arr) { if (k - last > 1) out += '<span class="pgx">…</span>'; out += k === pg ? `<b>${k}</b>` : `<a href="/upcoming-etfs${k > 1 ? '/page/' + k : ''}">${k}</a>`; last = k; } return out; })()}</div>${pg < UPL.pages ? `<a href="/upcoming-etfs/page/${pg + 1}">Older filings →</a>` : '<span></span>'}</nav>`;
  fs.mkdirSync('dist/data', { recursive: true });
  fs.writeFileSync('dist/data/upcoming-search.json', JSON.stringify(UP.map(f => [f.n, f.iss, f.kind, STL[f.st][0], STL[f.st][1], f.st === 'launched' ? 'Trading as' : f.eff ? 'Effective' : 'Earliest launch', f.st === 'launched' ? '$' + f.launched.s : fmtD(f.eff || f.exp), f.sl, fmtD(f.filed), [f.und, f.coin, f.tk, f.trust].filter(Boolean).join(' ')])));
  const USB = `<style>.usb{background:#fff;border:1px solid #E1E9E4;border-radius:20px;padding:16px 18px;margin-bottom:16px;box-shadow:0 10px 26px rgba(15,26,20,.05)}.usbi{display:flex;align-items:center;gap:10px;background:#F6FAF7;border:1.5px solid #DDE6E0;border-radius:14px;padding:0 14px;transition:border-color .15s,background .15s}.usbi:focus-within{border-color:#20B26B;background:#fff}.usbi svg{flex:none;color:#56625B}.usbi input{flex:1;min-width:0;border:0;background:transparent;font:inherit;font-size:16px;color:#0F1A14;height:50px;outline:0}.usbi button{border:0;background:#E6ECE8;color:#0F1A14;border-radius:50%;width:26px;height:26px;font-size:15px;cursor:pointer;flex:none;display:none;line-height:1}.usbc{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;align-items:center}.usbc small{color:#8A948E;font-size:12.5px;font-weight:700}.usbc button{border:1px solid #DDE6E0;background:#fff;border-radius:99px;padding:6px 13px;font:inherit;font-size:13px;font-weight:700;color:#0F1A14;cursor:pointer;transition:background .15s}.usbc button:hover{background:#E3F5EA;border-color:#BFE3CE}.usbn{margin:14px 2px 0;font-size:14px;color:#56625B;display:none}.usbn b{color:#0F1A14}.usbm{display:none;margin:14px auto 0;border:0;background:#0F1A14;color:#fff;border-radius:99px;padding:11px 20px;font:inherit;font-weight:700;cursor:pointer}</style>
<div class="usb"><div class="usbi"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="usq" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" placeholder="Search all ${UP.length.toLocaleString()} filings: issuer, theme, stock or coin" aria-label="Search upcoming ETF filings"><button id="usx" type="button" aria-label="Clear search">×</button></div>
<div class="usbc"><small>Try:</small>${['Dividend', 'Covered call', 'Bitcoin', 'Leveraged', ...topIss.slice(0, 4).map(x => x[0])].map(t => `<button type="button" data-q="${esc(t)}">${esc(t)}</button>`).join('')}</div><p class="usbn" id="usn"></p></div>`;
  const USJ = `<div id="usr" class="ulist" style="display:none"></div><div style="text-align:center"><button class="usbm" id="usm" type="button">Show more results</button></div>
<script>(function(){var q=document.getElementById('usq');if(!q)return;var x=document.getElementById('usx'),n=document.getElementById('usn'),r=document.getElementById('usr'),m=document.getElementById('usm'),w=document.getElementById('uslw'),D=null,L=null,shown=50,t;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function load(cb){if(D)return cb();if(L){L.push(cb);return}L=[cb];fetch('/data/upcoming-search.json').then(function(a){return a.json()}).then(function(d){D=d.map(function(f){return{f:f,h:(f[0]+' '+f[1]+' '+f[2]+' '+f[3]+' '+f[9]).toLowerCase()}});L.forEach(function(c){c()});L=null}).catch(function(){n.style.display='block';n.textContent='Search could not load. Please refresh and try again.'})}
function run(reset){var v=q.value.trim().toLowerCase();x.style.display=v?'block':'none';try{history.replaceState(null,'',v?'?q='+encodeURIComponent(q.value.trim()):location.pathname)}catch(e){}
if(!v){r.style.display='none';m.style.display='none';n.style.display='none';w.style.display='';return}
if(reset)shown=50;load(function(){var ts=v.split(/\\s+/),a=D.filter(function(o){return ts.every(function(k){return o.h.indexOf(k)>=0})});w.style.display='none';r.style.display='';n.style.display='block';
n.innerHTML=a.length?'<b>'+a.length.toLocaleString()+'</b> filing'+(a.length===1?' matches':'s match')+' <b>'+esc(q.value.trim())+'</b>, newest first':'No filings match <b>'+esc(q.value.trim())+'</b>. Try an issuer name, a stock ticker or a theme like dividend.';
r.innerHTML=a.length?'<div class="ufg">'+a.slice(0,shown).map(function(o){var f=o.f;return'<a class="ufr" href="/upcoming-etfs/'+f[7]+'"><div class="ufn"><b>'+esc(f[0])+'</b><small>'+esc(f[1])+' · '+esc(f[2])+' · filed '+f[8]+'</small></div><span class="stc '+f[4]+'">'+f[3]+'</span><div class="ufd"><small>'+f[5]+'</small><b>'+esc(f[6])+'</b></div><em>→</em></a>'}).join('')+'</div>':'';
m.style.display=a.length>shown?'inline-block':'none'})}
q.addEventListener('input',function(){clearTimeout(t);t=setTimeout(function(){run(true)},120)});q.addEventListener('focus',function(){load(function(){})});
x.addEventListener('click',function(){q.value='';run(true);q.focus()});m.addEventListener('click',function(){shown+=50;run(false)});
document.querySelectorAll('.usbc button').forEach(function(b){b.addEventListener('click',function(){q.value=b.getAttribute('data-q');run(true);q.scrollIntoView({block:'center',behavior:'smooth'})})});
var p=new URLSearchParams(location.search).get('q');if(p){q.value=p;run(true)}})();</script>`;
  write('upcoming-etfs/index.html', page({ img: '/assets/upcoming-card.jpg', title: `Upcoming ETFs: Every New ETF Filed With the SEC (${UPD.replace(/ \d+,/, '')})`, desc: `Track ${live.length.toLocaleString()} new ETFs filed with the SEC and not trading yet: expected launch dates, issuers, themes, single-stock and crypto filings, with links to every SEC filing. Updated daily.`, canon: '/upcoming-etfs', ld: JSON.stringify([{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }, { '@context': 'https://schema.org', '@type': 'Dataset', name: 'Upcoming ETF filings', description: 'New exchange-traded fund registrations filed with the SEC, with filing dates, earliest launch dates and status.', url: SITE + '/upcoming-etfs', license: SITE + '/terms', isAccessibleForFree: true, isBasedOn: 'https://www.sec.gov/edgar', dateModified: FIL.updated || UPDATED.toISOString(), creator: { '@type': 'Organization', name: 'EverythingETFs' } }]) },
`<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Upcoming ETFs</div><span class="lbadge">Updated daily from SEC EDGAR</span><h1>Upcoming ETFs: every new fund filed with the SEC</h1><p>The newest ETF filings first, with who filed, what kind of fund it is and the earliest date it could start trading. Every one links to the original SEC filing.</p>
<div class="hst"><div><b>${last30.length}</b><span>filed in the last 30 days</span></div><div><b>${soon.length}</b><span>could launch in 30 days</span></div><div><b>${launchedL.length}</b><span>filed and now trading</span></div><div><b>${UP.length.toLocaleString()}</b><span>filings tracked</span></div></div></div></div>
<div class="w">${DISC}
<div class="sec" style="margin-top:26px"><div class="sh" style="text-align:left"><h2>Browse by type</h2><p>What kinds of ETFs fund companies are filing for right now.</p></div><div class="utypes">${topK.filter(([k]) => KINDS.includes(k)).map(([k, v]) => `<a href="/upcoming-etfs/type/${kslug(k)}"><b>${esc(k)}</b><span>${v} filed in 90 days</span><i style="width:${Math.max(8, v / topK[0][1] * 100).toFixed(0)}%"></i></a>`).join('')}</div></div>
<div class="sec" style="margin-top:34px" id="all"><div class="sh" style="text-align:left"><h2>Newest filings</h2><p>Every new ETF filed, newest first. ${UPL.pages} pages, ${UPL.PER} funds per page. Search to look across all of them.</p></div>${USB}<div id="uslw">${UPL.list(1)}${UPL.pager(1)}</div>${USJ}</div>
${soon.length ? `<div class="card" style="margin-top:30px"><div class="sh2"><h2 style="font-size:22px">Could launch in the next 30 days</h2><span style="color:#8A948E;font-size:13px">Earliest launch dates</span></div><div class="ulist">${soon.slice(0, 15).map(UPL.row).join('')}</div></div>` : ''}
${launchedL.length ? `<div class="card" style="margin-top:22px"><div class="sh2"><h2 style="font-size:22px">Filed and now trading</h2><span style="color:#8A948E;font-size:13px">Funds we tracked from filing to launch</span></div><div class="tbw"><table class="t"><thead><tr><th style="text-align:left">ETF</th><th>Filed</th><th>Launched</th><th>Days to launch</th><th class="hm">Price</th><th class="hm">Since launch</th></tr></thead><tbody>${launchedL.slice(0, 40).map(f => { const e = f.launched; const ld = e.ft ? new Date(e.ft * 1000).toISOString().slice(0, 10) : null; const ch = e.w && e.w.length ? (e.price / e.w[0] - 1) * 100 : null; return `<tr>${tkCell(e)}<td>${fmtD(f.filed)}</td><td>${ld ? fmtD(ld) : '—'}</td><td>${ld ? Math.round((dd(ld) - dd(f.filed)) / 86400000) : '—'}</td><td class="hm">${money(e.price)}</td><td class="hm ${cls(ch)}">${pct(ch)}</td></tr>`; }).join('')}</tbody></table></div></div>` : ''}
<div class="ugrid3" style="margin-top:22px"><div class="card"><h3>Busiest issuers</h3><p class="fine" style="margin:2px 0 10px">Last 90 days</p>${bars(topIss)}</div><div class="card"><h3>Most-targeted stocks</h3><p class="fine" style="margin:2px 0 10px">Single-stock and option ETFs in the pipeline</p>${topU.length ? bars(topU, undefined, k => BY[k] ? `<a href="/etf/${k.toLowerCase()}">${k}</a>` : k) : '<p class="fine">None right now.</p>'}</div><div class="card"><h3>Crypto in the pipeline</h3><p class="fine" style="margin:2px 0 10px">Coins named in new filings</p>${topC.length ? bars(topC) : '<p class="fine">None right now.</p>'}</div></div>
${S1.length ? `<div class="card" style="margin-top:22px"><div class="sh2"><h2 style="font-size:22px">Crypto fund registrations (S-1)</h2><span style="color:#8A948E;font-size:13px">Spot crypto trusts going the S-1 route</span></div><div class="tbw"><table class="t"><thead><tr><th style="text-align:left">Trust</th><th>First filed</th><th>Latest filing</th><th>Filings</th><th>SEC</th></tr></thead><tbody>${S1.slice(0, 40).map(x => `<tr><td style="text-align:left"><b>${esc(x.n)}</b></td><td>${fmtD(x.first)}</td><td>${fmtD(x.last)}</td><td>${x.adshs.length}</td><td><a href="https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${x.cik}&type=S-1" target="_blank" rel="noopener nofollow">Filings ↗</a></td></tr>`).join('')}</tbody></table></div></div>` : ''}
<div class="card prose" style="margin-top:22px">${explain}</div>
${nlInline('Get new ETF filings in your inbox', 'One short weekly email with the most interesting new funds filed, plus what launched. Free, unsubscribe anytime.')}
<div class="card faq" style="margin-top:22px"><h3>FAQ</h3>${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div>`));
  for (let pg = 2; pg <= UPL.pages; pg++) {
    const sl = UP.slice((pg - 1) * UPL.PER, pg * UPL.PER);
    write(`upcoming-etfs/page/${pg}/index.html`, page({ title: `New ETF Filings: Page ${pg} (${fmtD(sl[sl.length - 1].filed)} to ${fmtD(sl[0].filed)}) | EverythingETFs`, desc: `New ETFs filed with the SEC between ${fmtD(sl[sl.length - 1].filed)} and ${fmtD(sl[0].filed)}, with issuers, fund types, earliest launch dates and links to every filing.`, canon: `/upcoming-etfs/page/${pg}` },
`<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/upcoming-etfs">Upcoming ETFs</a> › Page ${pg}</div><span class="lbadge">Page ${pg} of ${UPL.pages}</span><h1>New ETF filings: ${fmtD(sl[sl.length - 1].filed)} to ${fmtD(sl[0].filed)}</h1><p>Every new ETF filed with the SEC in this window, newest first, with a link to each filing.</p></div></div>
<div class="w"><div class="sec" style="margin-top:26px">${USB}<div id="uslw">${UPL.list(pg)}${UPL.pager(pg)}</div>${USJ}</div><div class="pills" style="margin-top:18px">${KINDS.filter(x => UP.filter(f => f.kind === x && f.st !== 'stalled').length >= 3).map(x => `<a href="/upcoming-etfs/type/${kslug(x)}">${x}</a>`).join('')}</div></div>`));
  }
  // type pages
  const KW = [];
  for (const k of KINDS) {
    const a = UP.filter(f => f.kind === k && f.st !== 'stalled'); if (a.length < 3) continue; KW.push(k);
    write(`upcoming-etfs/type/${kslug(k)}/index.html`, page({ title: `Upcoming ${k} ETFs: ${a.length} New Funds Filed With the SEC`, desc: `${a.length} new ${k.toLowerCase()} ETFs filed with the SEC and not trading yet, with earliest launch dates and links to each filing. Updated daily.`, canon: `/upcoming-etfs/type/${kslug(k)}` },
`<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/upcoming-etfs">Upcoming ETFs</a> › ${k}</div><h1>Upcoming ${k} ETFs</h1><p>${a.length} new ${k.toLowerCase()} funds in the SEC pipeline, newest filings first.</p></div></div>
<div class="w">${DISC}<div class="card" style="margin-top:22px" id="all">${filtUI}<div class="upg" id="upg">${a.map(card).join('')}</div><div class="pg" id="upp"></div></div><div class="pills" style="margin-top:18px">${KINDS.filter(x => x !== k && UP.filter(f => f.kind === x && f.st !== 'stalled').length >= 3).map(x => `<a href="/upcoming-etfs/type/${kslug(x)}">${x}</a>`).join('')}</div></div>
<script src="/assets/upcoming.js?v=${UPDATED.getTime()}" defer></script>`));
  }
  // one page per filing
  for (const f of UP) {
    const same = UP.filter(x => x.adsh === f.adsh && x.id !== f.id).slice(0, 10);
    const sibs = UP.filter(x => x.iss === f.iss && x.id !== f.id && x.adsh !== f.adsh).slice(0, 6);
    const catC = category(f.n); const peers = (byCat[catC] || []).filter(e => (e.aum || 0) > 1e8 && noLev(e)).sort((a, b) => (b.aum || 0) - (a.aum || 0)).slice(0, 5);
    const undE = f.und && BY[f.und] ? BY[f.und] : null;
    const steps = [['Filed', f.filed, true], ['Earliest launch', f.exp, nowS >= dd(f.exp).getTime()], ['Effective', f.eff, !!(f.eff || f.launched)], ['Trading', f.launched && f.launched.ft ? new Date(f.launched.ft * 1000).toISOString().slice(0, 10) : null, !!f.launched]];
    const summary = `${f.n} is a new ETF ${f.iss !== f.trust ? `from ${esc(f.iss)}, ` : ''}registered through ${esc(f.trust)} in a ${f.form} filing with the SEC on ${fmtD(f.filed)}. ${f.st === 'launched' ? `It has since started trading as $${f.launched.s}.` : f.eff ? `Its registration went effective on ${fmtD(f.eff)}, so it can begin trading soon.` : f.days >= 0 ? `Based on the standard 75-day review period, the earliest it could launch is ${fmtD(f.exp)}, ${f.days} days from now.` : `Its earliest launch date (${fmtD(f.exp)}) has passed without an effective filing yet, which usually means the launch was pushed back.`}`;
    const fq = [[`When will ${f.n} launch?`, summary.replace(/<[^>]+>/g, '')], [`Where can I read the ${f.n} filing?`, `The original filing is on the SEC's EDGAR site: ${f.idx}`]];
    write(`upcoming-etfs/${f.sl}/index.html`, page({ title: `${f.n}: Filing, Launch Date & Details`.slice(0, 110), desc: `${f.n} was filed with the SEC on ${fmtD(f.filed)}. ${f.st === 'launched' ? `Now trading as ${f.launched.s}.` : `Earliest launch ${fmtD(f.exp)}.`} Strategy, fees, status and a link to the filing.`, canon: `/upcoming-etfs/${f.sl}`, ld: JSON.stringify([{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: fq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: 'Upcoming ETFs', item: SITE + '/upcoming-etfs' }, { '@type': 'ListItem', position: 3, name: f.n, item: `${SITE}/upcoming-etfs/${f.sl}` }] }]) },
`<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/upcoming-etfs">Upcoming ETFs</a> › <a href="/upcoming-etfs/type/${kslug(f.kind)}">${f.kind}</a></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${stChip(f)}<span class="upk" style="background:rgba(255,255,255,.12);color:#fff">${f.kind}</span></div><h1>${esc(f.n)}</h1><p>${summary}</p>
<div class="pills" style="margin-top:16px"><a href="${f.idx}" target="_blank" rel="noopener nofollow">SEC filing ↗</a>${f.doc ? `<a href="${f.doc}" target="_blank" rel="noopener nofollow">Read the prospectus ↗</a>` : ''}${f.launched ? `<a href="/etf/${f.launched.s.toLowerCase()}">$${f.launched.s} live page →</a>` : ''}</div></div></div>
<div class="w">${DISC}
<div class="card" style="margin-top:22px"><h3>Where it is in the process</h3><div class="utl">${steps.map(([l, d, done]) => `<div class="${done ? 'on' : ''}"><i></i><b>${l}</b><small>${d ? fmtD(d) : '—'}</small></div>`).join('')}</div>${f.st === 'delayed' ? `<p class="fine">A delay notice (485BXT) was filed on ${fmtD(f.bxt)}, which pushes back the effective date.</p>` : ''}</div>
<div class="vgrid"><div class="card"><h3>What we know</h3><div class="rows"><div><span>Fund name</span><b>${esc(f.n)}</b></div><div><span>Brand</span><b>${esc(f.iss)}</b></div><div><span>Registered by</span><b>${esc(f.trust)}</b></div><div><span>Filing type</span><b>${f.form}</b></div><div><span>Filed</span><b>${fmtD(f.filed)}</b></div><div><span>Earliest launch</span><b>${fmtD(f.exp)}</b></div>${f.tk ? `<div><span>Planned ticker</span><b>${esc(f.tk)}</b></div>` : ''}${f.fee ? `<div><span>Expected fee</span><b>${f.fee.toFixed(2)}%</b></div>` : ''}${f.ex ? `<div><span>Exchange</span><b>${esc(f.ex)}</b></div>` : ''}${f.und ? `<div><span>Underlying stock</span><b>${undE ? `<a href="/etf/${f.und.toLowerCase()}">${f.und}</a>` : f.und}</b></div>` : ''}${f.coin ? `<div><span>Crypto</span><b>${f.coin}</b></div>` : ''}<div><span>SEC series ID</span><b>${f.id}</b></div></div></div>
<div class="card"><h3>Strategy</h3>${f.obj ? `<blockquote class="uobj">${esc(f.obj)}</blockquote><p class="fine">From the fund's SEC filing. Details can change before launch.</p>` : `<p style="color:#56625B;line-height:1.6">${f.multi > 1 ? `This filing registers ${f.multi} new funds at once, so we don't pull a single strategy line for each one.` : 'We could not pull a strategy summary from this filing automatically.'} The full details are in the <a href="${f.doc || f.idx}" target="_blank" rel="noopener nofollow">prospectus on the SEC site</a>.</p>`}
${peers.length ? `<h4 style="margin:18px 0 8px">Existing ${CAT_NAME[catC]} ETFs it would compete with</h4><div class="rows">${peers.map(e => `<div><span><a href="/etf/${e.s.toLowerCase()}"><b>$${e.s}</b></a> ${esc(e.name).slice(0, 40)}</span><b>${e.aum ? bigMoney(e.aum) : ''}</b></div>`).join('')}</div>` : ''}</div></div>
${same.length ? `<div class="card" style="margin-top:22px"><h3>Filed in the same document</h3><div class="upg sm">${same.map(card).join('')}</div></div>` : ''}
${sibs.length ? `<div class="card" style="margin-top:22px"><h3>More upcoming ${esc(f.iss)} ETFs</h3><div class="upg sm">${sibs.map(card).join('')}</div></div>` : ''}
<p class="fine" style="margin-top:18px">A registration statement is not an offer to sell. Funds can change names, fees and strategies before launch, launch late or never launch. Source: SEC EDGAR.</p>
<p style="margin-top:14px"><a class="k" href="/upcoming-etfs">← All upcoming ETFs</a></p></div>`));
  }
  globalThis.UP_PAGES = UP.map(f => '/upcoming-etfs/' + f.sl).concat(KW.map(k => '/upcoming-etfs/type/' + kslug(k)));
  globalThis.UP_SOON = soon; globalThis.UP_ALL = UP;
}


/* ---------------- This week in ETFs (/this-week): what changed ---------------- */
{
  // daily snapshot of grades and value scores, kept 30 days (data/ is cached between builds)
  let H = []; try { H = JSON.parse(fs.readFileSync('data/hist.json', 'utf8')); } catch (e) {}
  const today = new Date().toISOString().slice(0, 10);
  H = H.filter(h => h.d !== today); H.push({ d: today, g: Object.fromEntries(ALL.filter(e => e.g).map(e => [e.s, e.g])), v: Object.fromEntries(ALL.filter(e => e.vg).map(e => [e.s, Math.round(e.vg.score)])) });
  H = H.slice(-30); fs.mkdirSync('data', { recursive: true }); fs.writeFileSync('data/hist.json', JSON.stringify(H));
  const base = H.find(h => (Date.parse(today) - Date.parse(h.d)) / 86400000 >= 6) || null;
  const GR = CUTS.map(c => c[1]); const gi = g => GR.indexOf(g);
  const big = e => (e.aum || 0) >= 1e8 && noLev(e);
  const ch = base ? ALL.filter(e => e.g && base.g[e.s] && base.g[e.s] !== e.g && big(e)).map(e => ({ e, from: base.g[e.s], up: gi(e.g) < gi(base.g[e.s]) })) : [];
  const ups = ch.filter(x => x.up).sort((a, b) => (b.e.aum || 0) - (a.e.aum || 0)).slice(0, 15), downs = ch.filter(x => !x.up).sort((a, b) => (b.e.aum || 0) - (a.e.aum || 0)).slice(0, 15);
  const newDisc = base ? ALL.filter(e => e.vg && e.vg.score >= 66 && base.v[e.s] != null && base.v[e.s] < 66 && big(e)).sort((a, b) => (b.aum || 0) - (a.aum || 0)).slice(0, 12) : [];
  const nowS = Date.now() / 1000;
  const wk = e => e.w && e.w.length > 2 && e.price ? (e.price / e.w[e.w.length - 2] - 1) * 100 : null;
  const movers = ALL.filter(e => (e.aum || 0) >= 1e9 && noLev(e) && wk(e) != null).sort((a, b) => wk(b) - wk(a));
  const gain = movers.slice(0, 10), lose = movers.slice(-10).reverse();
  const divCh = ALL.filter(e => big(e) && (e.npay || 0) >= 4 && (e.npay || 0) <= 12 && !/option|covered call|income|yield|premium|buywrite|bitcoin|ether/i.test(e.name)).map(e => { const dv = (e.dv || []).slice().sort((a, b) => a[0] - b[0]); if (dv.length < 2) return null; const [p, l] = dv.slice(-2); if (l[0] < nowS - 10 * 86400) return null; return { e, l, p, c: (l[1] / p[1] - 1) * 100 }; }).filter(x => x && Math.abs(x.c) >= 5).sort((a, b) => Math.abs(b.c) - Math.abs(a.c));
  const raises = divCh.filter(x => x.c > 0).slice(0, 12), cuts = divCh.filter(x => x.c < 0).slice(0, 12);
  const launches = ALL.filter(e => e.ft && e.ft > nowS - 8 * 86400).sort((a, b) => b.ft - a.ft);
  const filings = (globalThis.UP_ALL || []).filter(f => Date.now() - Date.parse(f.filed + 'T12:00:00Z') < 8 * 86400000);
  const row = (e, extra) => `<tr>${tkCell(e)}${grCell(e)}${extra}</tr>`;
  const sec = (h, sub, head, body, empty) => `<div class="card" style="margin-top:22px"><div class="sh2"><h2 style="font-size:22px">${h}</h2><span style="color:#8A948E;font-size:13px">${sub}</span></div>${body ? `<div class="tbw"><table class="t"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>` : `<p class="fine">${empty}</p>`}</div>`;
  const wkLabel = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' });
  write('this-week/index.html', page({ title: `This Week in ETFs: Grade Changes, Dividend Raises, New Launches (${wkLabel})`, desc: `What changed in the ETF world this week: grade upgrades and downgrades, funds that turned discounted, dividend raises and cuts, the biggest movers, new launches and new SEC filings. Updated daily.`, canon: '/this-week' },
`<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › This Week</div><span class="lbadge">Updated ${UPD}</span><h1>This week in ETFs</h1><p>Everything that changed over the last seven days, in one place: grade changes, funds that just turned cheap, dividend raises and cuts, the biggest movers, brand-new launches and new SEC filings.</p>
<div class="ustat"><div><b>${ups.length + downs.length}</b><small>Grade changes</small></div><div><b>${raises.length}</b><small>Dividend raises</small></div><div><b>${launches.length}</b><small>New launches</small></div><div><b>${filings.length}</b><small>New SEC filings</small></div></div></div></div>
<div class="w">${DISC}
${sec('Grade upgrades', 'Funds over $100M', '<th style="text-align:left">ETF</th><th>Now</th><th>Was</th><th>Score</th>', ups.map(x => row(x.e, `<td>${x.from}</td><td>${x.e.sc.toFixed(0)}</td>`)).join(''), base ? 'No upgrades among larger funds this week.' : 'Our grade history starts today, so week-over-week grade changes show up here from next week.')}
${sec('Grade downgrades', 'Funds over $100M', '<th style="text-align:left">ETF</th><th>Now</th><th>Was</th><th>Score</th>', downs.map(x => row(x.e, `<td>${x.from}</td><td>${x.e.sc.toFixed(0)}</td>`)).join(''), base ? 'No downgrades among larger funds this week.' : 'Downgrades show up here from next week.')}
${sec('Just turned discounted', 'Value score moved to 66+', '<th style="text-align:left">ETF</th><th>Grade</th><th>Value score</th><th>Was</th><th>vs. trend</th>', newDisc.map(e => row(e, `<td><a href="/value/${e.s.toLowerCase()}"><b>${e.vg.score.toFixed(0)}</b></a></td><td>${base.v[e.s]}</td><td>${pct(e.vg.dev)}</td>`)).join(''), base ? 'No larger funds crossed into “discounted” this week.' : 'Shows up from next week, once we have a week of value readings.')}
${sec('Dividend raises', 'Latest payment vs. the one before, last 10 days', '<th style="text-align:left">ETF</th><th>Grade</th><th>New</th><th>Before</th><th>Change</th>', raises.map(x => row(x.e, `<td>$${x.l[1].toFixed(4).replace(/0+$/, '')}</td><td>$${x.p[1].toFixed(4).replace(/0+$/, '')}</td><td class="up">${pct(x.c)}</td>`)).join(''), 'No raises of 5% or more among larger regular payers in the last 10 days.')}
${sec('Dividend cuts', 'Latest payment vs. the one before, last 10 days', '<th style="text-align:left">ETF</th><th>Grade</th><th>New</th><th>Before</th><th>Change</th>', cuts.map(x => row(x.e, `<td>$${x.l[1].toFixed(4).replace(/0+$/, '')}</td><td>$${x.p[1].toFixed(4).replace(/0+$/, '')}</td><td class="dn">${pct(x.c)}</td>`)).join(''), 'No cuts of 5% or more among larger regular payers in the last 10 days.')}
<div class="vgrid">${sec('Biggest gainers', 'Over $1B, last week', '<th style="text-align:left">ETF</th><th>Grade</th><th>Week</th>', gain.map(e => row(e, `<td class="up">${pct(wk(e))}</td>`)).join(''), '')}${sec('Biggest decliners', 'Over $1B, last week', '<th style="text-align:left">ETF</th><th>Grade</th><th>Week</th>', lose.map(e => row(e, `<td class="${cls(wk(e))}">${pct(wk(e))}</td>`)).join(''), '')}</div>
${sec('New launches', 'Started trading in the last 8 days', '<th style="text-align:left">ETF</th><th>Grade</th><th>Launched</th><th>Price</th>', launches.map(e => row(e, `<td>${new Date(e.ft * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}</td><td>${money(e.price)}</td>`)).join(''), 'No new launches in our data this week. See <a href="/new-etfs">all recent launches</a>.')}
<div class="card" style="margin-top:22px"><div class="sh2"><h2 style="font-size:22px">New SEC filings</h2><a href="/upcoming-etfs">All upcoming ETFs →</a></div>${filings.length ? `<div class="pills">${filings.slice(0, 40).map(f => `<a href="/upcoming-etfs/${f.sl}">${esc(f.n)}</a>`).join('')}</div>${filings.length > 40 ? `<p class="fine">+${filings.length - 40} more on the <a href="/upcoming-etfs">upcoming ETFs</a> page.</p>` : ''}` : '<p class="fine">No new filings in the last 8 days yet.</p>'}</div>
${nlInline('Get this every week', 'The week in ETFs, in one short email: grade changes, dividend raises and cuts, and what launched. Free, unsubscribe anytime.')}</div>`));
}


/* ---------------- head-to-head pages ---------------- */
{
  const vsChart = (a, b) => {
    const sa = trSeries(a), sb = trSeries(b); if (!sa || !sb) return '';
    const t0 = Math.max(sa[0][0], sb[0][0]); const A = sa.filter(p => p[0] >= t0), B = sb.filter(p => p[0] >= t0); if (A.length < 10 || B.length < 10) return '';
    const na = A.map(p => 10000 * p[1] / A[0][1]), nb = B.map(p => 10000 * p[1] / B[0][1]);
    const mx = Math.max(...na, ...nb) * 1.03, mn = Math.min(...na, ...nb) * 0.97;
    const path = (v, n) => v.map((y, i) => `${i ? 'L' : 'M'}${(i / (n - 1) * 800).toFixed(1)},${(260 - (y - mn) / (mx - mn) * 250).toFixed(1)}`).join('');
    const yrs = ((A[A.length - 1][0] - t0) / 31557600).toFixed(1);
    return { svg: `<svg viewBox="0 0 800 262" preserveAspectRatio="none" style="width:100%;height:260px"><path d="${path(na, na.length)}" fill="none" stroke="#13804A" stroke-width="2.5"/><path d="${path(nb, nb.length)}" fill="none" stroke="#0F1A14" stroke-width="2.5" stroke-dasharray="6 4"/></svg>`, ea: na[na.length - 1], eb: nb[nb.length - 1], yrs };
  };
  let n = 0;
  for (const [k, [a, b]] of VS) {
    const pa = Object.fromEntries(prOf(a).map(r => [r.k, r])), pb = Object.fromEntries(prOf(b).map(r => [r.k, r]));
    const v = (p, kk) => p[kk] ? (p[kk].ann != null ? p[kk].ann : p[kk].tr) : null;
    const ea = a.eg || {}, eb = b.eg || {};
    const ch = vsChart(a, b);
    const rows = [
      ['Grade', a.g || 'NR', b.g || 'NR', a.sc != null && b.sc != null ? (a.sc > b.sc ? 0 : 1) : null],
      [a.ylab === 'Distribution rate' || b.ylab === 'Distribution rate' ? 'Yield / distribution rate' : 'Dividend yield', a.y ? a.y.toFixed(2) + '%' : '—', b.y ? b.y.toFixed(2) + '%' : '—', (a.y || 0) === (b.y || 0) ? null : (a.y || 0) > (b.y || 0) ? 0 : 1],
      ['Expense ratio', a.er != null ? (+a.er).toFixed(2) + '%' : '—', b.er != null ? (+b.er).toFixed(2) + '%' : '—', a.er != null && b.er != null && a.er !== b.er ? (a.er < b.er ? 0 : 1) : null],
      ['Total assets', a.aum ? bigMoney(a.aum) : '—', b.aum ? bigMoney(b.aum) : '—', null],
      ...['1Y', '3Y', '5Y'].map(kk => [`${kk} total return${kk === '1Y' ? '' : ' / yr'}`, pct(v(pa, kk)), pct(v(pb, kk)), v(pa, kk) != null && v(pb, kk) != null ? (v(pa, kk) > v(pb, kk) ? 0 : 1) : null]),
      ['Worst drop', ea.mdd != null ? ea.mdd.toFixed(1) + '%' : '—', eb.mdd != null ? eb.mdd.toFixed(1) + '%' : '—', ea.mdd != null && eb.mdd != null ? (ea.mdd > eb.mdd ? 0 : 1) : null],
      ['Volatility', ea.vol != null ? ea.vol.toFixed(1) + '%' : '—', eb.vol != null ? eb.vol.toFixed(1) + '%' : '—', ea.vol != null && eb.vol != null ? (ea.vol < eb.vol ? 0 : 1) : null],
      ['Dividend growth / yr', ea.dg != null ? pct(ea.dg) : '—', eb.dg != null ? pct(eb.dg) : '—', ea.dg != null && eb.dg != null && (a.y || 0) > 0.5 && (b.y || 0) > 0.5 ? (ea.dg > eb.dg ? 0 : 1) : null],
      ['Pays', a.f || '—', b.f || '—', null],
      ['Value score', a.vg ? `${a.vg.score.toFixed(0)} (${a.vg.label.toLowerCase()})` : '—', b.vg ? `${b.vg.score.toFixed(0)} (${b.vg.label.toLowerCase()})` : '—', a.vg && b.vg ? (a.vg.score > b.vg.score ? 0 : 1) : null],
    ];
    const wins = [0, 0]; rows.forEach(r => { if (r[3] != null) wins[r[3]]++; });
    const lead = wins[0] === wins[1] ? null : wins[0] > wins[1] ? a : b;
    const ha = (a.hold?.top || []), hb = (b.hold?.top || []); const mb = Object.fromEntries(hb.map(x => [x[0], x[2]]));
    const common = ha.filter(x => mb[x[0]] != null).map(x => [x[0], x[1], x[2], mb[x[0]]]); const ov = common.reduce((m, x) => m + Math.min(x[2], x[3]), 0);
    const r5a = v(pa, '5Y') ?? v(pa, '3Y'), r5b = v(pb, '5Y') ?? v(pb, '3Y'); const per = pa['5Y'] && pb['5Y'] ? 'five' : 'three';
    const para = [
      r5a != null && r5b != null ? `Over the last ${per} years, $${a.s} returned ${r5a.toFixed(1)}% a year with dividends reinvested, versus ${r5b.toFixed(1)}% for $${b.s}. ${Math.abs(r5a - r5b) < 0.5 ? 'That is close to a tie.' : `That is a ${Math.abs(r5a - r5b).toFixed(1)}-point gap every year, which compounds into a real difference over time.`}` : '',
      a.y && b.y ? `For income, $${(a.y > b.y ? a : b).s} pays more today (${Math.max(a.y, b.y).toFixed(2)}% vs. ${Math.min(a.y, b.y).toFixed(2)}%)${ea.dg != null && eb.dg != null && (ea.dg > eb.dg) !== (a.y > b.y) ? `, while $${(ea.dg > eb.dg ? a : b).s} has grown its payout faster (${Math.max(ea.dg, eb.dg).toFixed(1)}% a year)` : ''}.` : '',
      a.er != null && b.er != null && a.er !== b.er ? `On cost, $${(a.er < b.er ? a : b).s} is cheaper: ${(Math.abs(a.er - b.er) * 100).toFixed(0)} dollars a year less on every $10,000 invested.` : '',
      ha.length && hb.length ? (common.length ? `They share ${common.length} of their top 10 holdings (${common.slice(0, 4).map(x => x[0]).join(', ')}), an overlap of about ${ov.toFixed(0)}% by weight, so ${ov > 25 ? 'owning both adds less diversification than it looks' : 'they behave fairly differently'}.` : `None of their top 10 holdings overlap, so they can work together in the same portfolio.`) : '',
    ].filter(Boolean);
    const title = `${a.s} vs ${b.s}: Which ${CAT_NAME[a.c] === CAT_NAME[b.c] ? CAT_NAME[a.c].replace(/ &.*$/, '') + ' ' : ''}ETF Is Better? (${UPDATED.getFullYear()})`;
    const faq = [[`Is ${a.s} or ${b.s} better?`, lead ? `On our side-by-side scorecard, ${lead.s} comes out ahead in ${Math.max(...wins)} of ${wins[0] + wins[1]} categories (returns, income, cost, risk, grade and value). The better choice depends on whether you care more about growth, income or cost.` : `They split our scorecard evenly, so the better choice depends on whether you care more about growth, income or cost.`], [`What is the difference between ${a.s} and ${b.s}?`, para.join(' ').replace(/\$/g, '') || `${a.s} is ${esc(a.name)} and ${b.s} is ${esc(b.name)}.`], [`Can I own both ${a.s} and ${b.s}?`, common.length ? `Yes, but they overlap: about ${ov.toFixed(0)}% of their top-10 weight is in the same stocks.` : `Yes. Their top 10 holdings don't overlap, so together they add diversification.`]];
    const ld = JSON.stringify([{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, x]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: x } })) }, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: 'Compare', item: SITE + '/compare' }, { '@type': 'ListItem', position: 3, name: `${a.s} vs ${b.s}`, item: `${SITE}/vs/${k}` }] }]);
    const img = ((a.aum || 0) + (b.aum || 0)) >= 2e9 ? ogImg(`og/vs/${k}.jpg`, { kicker: 'Head to head', title: `${a.s} vs ${b.s}`, sub: lead ? `${lead.s} wins ${Math.max(...wins)} of ${wins[0] + wins[1]} categories` : 'Dead even on our scorecard', stats: [[`${a.s} yield`, a.y ? a.y.toFixed(2) + '%' : '—'], [`${b.s} yield`, b.y ? b.y.toFixed(2) + '%' : '—'], [`${a.s} 5Y /yr`, pct(r5a)], [`${b.s} 5Y /yr`, pct(r5b)]] }) : '/assets/og.jpg';
    write(`vs/${k}/index.html`, page({ img, title, desc: `${a.s} vs ${b.s} compared: total returns, yield, fees, risk, holdings overlap, grades and value scores side by side. ${lead ? `${lead.s} wins ${Math.max(...wins)} of ${wins[0] + wins[1]} categories.` : ''} Updated daily.`, canon: `/vs/${k}`, ld },
`<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/compare">Compare</a> › ${a.s} vs ${b.s}</div><h1>${a.s} vs ${b.s}</h1><p>${esc(a.name)} against ${esc(b.name)}, side by side on returns, income, cost, risk, holdings and value.</p>
<div class="vsh"><a href="/etf/${a.s.toLowerCase()}"><b>$${a.s}</b><span>${wins[0]} wins</span></a><em>vs</em><a href="/etf/${b.s.toLowerCase()}"><b>$${b.s}</b><span>${wins[1]} wins</span></a></div></div></div>
<div class="w">${DISC}
<div class="card" style="margin-top:22px"><h3>The scorecard</h3><div class="tbw"><table class="t vst"><thead><tr><th style="text-align:left"></th><th>$${a.s}</th><th>$${b.s}</th></tr></thead><tbody>${rows.map(r => `<tr><td style="text-align:left">${r[0]}</td><td class="${r[3] === 0 ? 'win' : ''}">${r[1]}</td><td class="${r[3] === 1 ? 'win' : ''}">${r[2]}</td></tr>`).join('')}</tbody></table></div><p class="fine">Green marks the better number in each row. Returns include reinvested dividends. Data as of ${UPD}.</p></div>
${ch ? `<div class="card" style="margin-top:22px"><div class="sh2"><h3>$10,000 invested in each</h3><span style="color:#8A948E;font-size:12.5px">Last ${ch.yrs} years, dividends reinvested</span></div>${ch.svg}<div class="vleg"><span><i style="background:#13804A"></i>$${a.s}: ${fmK(ch.ea)}</span><span><i style="background:#0F1A14"></i>$${b.s}: ${fmK(ch.eb)}</span></div></div>` : ''}
<div class="card prose" style="margin-top:22px"><h2>What actually separates them</h2>${para.map(x => `<p>${x}</p>`).join('')}${lead ? `<p><b>Bottom line:</b> $${lead.s} takes ${Math.max(...wins)} of the ${wins[0] + wins[1]} categories we score. If you mostly care about ${rows[1][3] === (lead === a ? 0 : 1) ? 'income' : 'long-term growth'}, it has the edge; if you care more about ${rows[1][3] === (lead === a ? 0 : 1) ? 'long-term growth' : 'income'}, look closely at $${(lead === a ? b : a).s}.</p>` : ''}<div class="btake"><b>Benjie's take</b><p>${CAT_TAKE[a.c] || CAT_TAKE.thematic}</p><small>My personal view on this type of fund, not advice about either fund.</small></div></div>
${common.length ? `<div class="card" style="margin-top:22px"><h3>Holdings they share</h3><div class="tbw"><table class="t"><thead><tr><th style="text-align:left">Stock</th><th>$${a.s} weight</th><th>$${b.s} weight</th></tr></thead><tbody>${common.map(x => `<tr><td style="text-align:left"><b>${esc(x[0])}</b> <small style="color:#8A948E">${esc(x[1])}</small></td><td>${x[2].toFixed(2)}%</td><td>${x[3].toFixed(2)}%</td></tr>`).join('')}</tbody></table></div></div>` : ''}
<div class="pills" style="margin-top:22px"><a href="/etf/${a.s.toLowerCase()}">$${a.s} full page</a><a href="/etf/${b.s.toLowerCase()}">$${b.s} full page</a>${a.vg ? `<a href="/value/${a.s.toLowerCase()}">Is $${a.s} fairly priced?</a>` : ''}${b.vg ? `<a href="/value/${b.s.toLowerCase()}">Is $${b.s} fairly priced?</a>` : ''}<a href="/compare?t=${a.s},${b.s}">Add more to compare</a></div>
<div class="card faq" style="margin-top:22px"><h3>FAQ</h3>${faq.map(([q, x]) => `<details><summary>${q}</summary><p>${x}</p></details>`).join('')}</div>
<div class="sec"><div class="sh2"><h2>Related comparisons</h2></div><div class="pills">${[...new Set([...(VS_OF[a.s] || []), ...(VS_OF[b.s] || [])])].filter(x => x !== k).slice(0, 12).map(x => { const [p, q] = VS.get(x); return `<a href="/vs/${x}">$${p.s} vs $${q.s}</a>`; }).join('')}</div></div></div>`));
    n++;
  }
  console.log('vs pages', n);
}

/* ---------------- static pages ---------------- */
function simple(rel, title, desc, h1, lede, body) {
  write(rel, page({ title, desc, canon: '/' + rel.replace(/\/?index\.html$/, '') }, `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><h1>${h1}</h1><p>${lede}</p></div></div><div class="w" style="margin-top:30px"><div class="card prose" style="max-width:860px;margin:0 auto">${body}</div></div>`));
}
simpleCls = 'learn';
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
<h2>Cookies, analytics and ad measurement</h2>
<p>We use cookies and similar technologies for three things: remembering features you use on this site (like your watchlist, which stays in your own browser), measuring how the site is used (Google Analytics), and measuring how well our own ads on other platforms work. If we advertise EverythingETFs on platforms such as Google, Meta (Facebook and Instagram) or X, those platforms may place a pixel or tag on this site so we can see whether someone who clicked an ad later visited a page or signed up for our emails. These partners may use cookies and device information under their own privacy policies, and may use it to show you ads on their platforms.</p>
<p>We do not run third-party display ad networks on this site, and we do not sell your personal information.</p>
<h2>Your choices</h2>
<ul><li>Block or delete cookies in your browser settings, or browse in a private window.</li><li>Opt out of Google Analytics with <a href="https://tools.google.com/dlpage/gaoptout" rel="nofollow">Google's browser add-on</a>.</li><li>Manage ad personalization at <a href="https://adssettings.google.com" rel="nofollow">Google Ad Settings</a>, in your Meta and X account ad settings, or through the industry opt-out at <a href="https://optout.aboutads.info" rel="nofollow">optout.aboutads.info</a>.</li><li>Your browser's Global Privacy Control or Do Not Track signal is respected where required by law.</li><li>Unsubscribe from our emails at any time using the link in any email.</li></ul>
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
const ADV_CSS = `<style>
.tbar .tsrch{visibility:hidden;pointer-events:none}
.avh{overflow:hidden!important;padding-bottom:86px}
.avh .avgrid{position:absolute;inset:0;background-image:linear-gradient(rgba(127,221,166,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(127,221,166,.07) 1px,transparent 1px);background-size:44px 44px;mask-image:radial-gradient(ellipse 80% 70% at 60% 30%,#000 20%,transparent 75%);-webkit-mask-image:radial-gradient(ellipse 80% 70% at 60% 30%,#000 20%,transparent 75%);animation:avdrift 26s linear infinite;pointer-events:none}
.avh .avglow{position:absolute;width:520px;height:520px;border-radius:50%;right:-80px;top:-120px;background:radial-gradient(circle,rgba(32,178,107,.5),transparent 65%);filter:blur(10px);animation:avpulse 7s ease-in-out infinite;pointer-events:none}
.avh .avglow.b{left:-180px;right:auto;top:auto;bottom:-260px;background:radial-gradient(circle,rgba(255,213,74,.16),transparent 65%);animation-delay:-3s}
@keyframes avdrift{to{background-position:44px 44px}}
@keyframes avpulse{0%,100%{opacity:.65;transform:scale(1)}50%{opacity:1;transform:scale(1.12)}}
.avhw{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:44px;align-items:center;padding-top:26px}
.avpill{display:inline-flex;align-items:center;gap:9px;margin-top:16px;background:rgba(127,221,166,.12);border:1px solid rgba(127,221,166,.3);color:#BFF0D3;font-size:13px;font-weight:700;border-radius:99px;padding:7px 14px}
.avpill i{width:8px;height:8px;border-radius:50%;background:#4AE38F;box-shadow:0 0 0 0 rgba(74,227,143,.7);animation:avping 1.8s infinite}
@keyframes avping{70%{box-shadow:0 0 0 10px rgba(74,227,143,0)}100%{box-shadow:0 0 0 0 rgba(74,227,143,0)}}
.avh h1{font-size:clamp(38px,5vw,66px);line-height:1.02;letter-spacing:-.045em;font-weight:800;margin-top:18px;color:#fff}
.avh h1 em{font-style:normal;background:linear-gradient(100deg,#7FDDA6,#FFD54A 55%,#7FDDA6);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:avshine 6s linear infinite}
@keyframes avshine{to{background-position:-200% 0}}
.avh .avsub{color:#C9D6CE;font-size:18px;line-height:1.55;margin-top:18px;max-width:520px}
.avcta{display:flex;gap:12px;flex-wrap:wrap;margin-top:26px}
.avb{display:inline-flex;align-items:center;gap:10px;background:#FFD54A;color:#0F1A14!important;font-weight:800;border-radius:99px;padding:14px 24px;font-size:16px;box-shadow:0 10px 30px rgba(255,213,74,.3);transition:transform .15s,box-shadow .2s}
.avb:hover{transform:translateY(-2px);box-shadow:0 16px 38px rgba(255,213,74,.42)}
.avb svg{transition:transform .2s}.avb:hover svg{transform:translateX(4px)}
.avb2{display:inline-flex;align-items:center;gap:8px;color:#fff!important;font-weight:700;border-radius:99px;padding:14px 22px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.06);transition:background .2s}
.avb2:hover{background:rgba(255,255,255,.14)}
.avmini{display:flex;gap:26px;flex-wrap:wrap;margin-top:30px;color:#9FB3A7;font-size:13.5px}
.avmini b{display:block;color:#fff;font-size:24px;letter-spacing:-.03em}
.avhl>*{opacity:0;animation:avup .7s cubic-bezier(.2,.7,.2,1) forwards}
.avhl>*:nth-child(2){animation-delay:.08s}.avhl>*:nth-child(3){animation-delay:.16s}.avhl>*:nth-child(4){animation-delay:.24s}.avhl>*:nth-child(5){animation-delay:.32s}.avhl>*:nth-child(6){animation-delay:.4s}
@keyframes avup{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
.avhr{position:relative;opacity:0;animation:avin .9s .25s cubic-bezier(.2,.7,.2,1) forwards}
@keyframes avin{from{opacity:0;transform:translateY(26px) scale(.97)}to{opacity:1;transform:none}}
.avwin{background:#fff;border-radius:20px;padding:12px;box-shadow:0 40px 90px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.12);transform:perspective(1400px) rotateY(-7deg) rotateX(3deg);animation:avfloat 8s ease-in-out infinite}
@keyframes avfloat{0%,100%{transform:perspective(1400px) rotateY(-7deg) rotateX(3deg) translateY(0)}50%{transform:perspective(1400px) rotateY(-5deg) rotateX(2deg) translateY(-10px)}}
.avbar{display:flex;align-items:center;gap:6px;margin-bottom:10px}.avbar i{width:9px;height:9px;border-radius:50%;background:#E3E9E5}.avbar span{flex:1;margin-left:8px;background:#F1F5F2;border-radius:99px;font-size:11px;color:#8A948E;padding:5px 12px}
.avslot{position:relative;overflow:hidden;border-radius:12px;background:linear-gradient(120deg,#FFE48A,#FFD54A);color:#3D2F00;font-weight:800;font-size:12.5px;display:grid;place-items:center;text-align:center;padding:13px 10px;animation:avslot 6s infinite}
.avslot::after{content:'';position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.75) 50%,transparent 70%);transform:translateX(-120%);animation:avsweep 6s infinite}
.avslot.s2,.avslot.s2::after{animation-delay:2s}.avslot.s3,.avslot.s3::after{animation-delay:4s}
@keyframes avslot{0%,100%{box-shadow:0 0 0 0 rgba(255,213,74,0)}8%{box-shadow:0 0 0 5px rgba(255,213,74,.55),0 10px 26px rgba(255,190,20,.45)}30%{box-shadow:0 0 0 0 rgba(255,213,74,0)}}
@keyframes avsweep{0%{transform:translateX(-120%)}22%,100%{transform:translateX(120%)}}
.avslot small{display:block;font-weight:600;font-size:10.5px;opacity:.7;margin-top:1px}
.avbody{display:grid;grid-template-columns:minmax(0,1fr) 34%;gap:10px;margin:10px 0}
.avfund{background:#F6FAF7;border-radius:12px;padding:12px}
.avfund .tk{display:flex;align-items:center;gap:8px}.avfund .tk b{background:#0F1A14;color:#fff;border-radius:8px;font-size:11px;padding:4px 7px}.avfund .tk span{height:8px;border-radius:9px;background:#DDE5E0;flex:1;max-width:120px}.avfund .tk em{margin-left:auto;font-style:normal;background:#13804A;color:#fff;border-radius:50%;width:24px;height:24px;display:grid;place-items:center;font-size:11px;font-weight:800}
.avfund svg{width:100%;height:92px;display:block;margin-top:8px}
.avfund svg .ln{stroke-dasharray:520;stroke-dashoffset:520;animation:avdraw 2.4s .7s ease-out forwards}
.avfund svg .ar{opacity:0;animation:avfade 1.2s 2.2s forwards}
@keyframes avdraw{to{stroke-dashoffset:0}}@keyframes avfade{to{opacity:1}}
.avfund .rows span{display:block;height:7px;border-radius:9px;background:#E6ECE8;margin-top:7px}.avfund .rows span:nth-child(2){width:72%}.avfund .rows span:nth-child(3){width:86%}
.avslot.side{height:100%;align-content:center}
.avchip{position:absolute;background:#0F1A14;color:#fff;border:1px solid rgba(127,221,166,.35);border-radius:14px;padding:10px 14px;font-size:12.5px;font-weight:700;box-shadow:0 18px 40px rgba(0,0,0,.45);display:flex;align-items:center;gap:9px;animation:avbob 5s ease-in-out infinite;z-index:3}
.avchip b{color:#7FDDA6;font-size:18px;letter-spacing:-.02em}
.avchip.c1{left:-30px;top:-20px}.avchip.c2{right:-14px;bottom:-18px;animation-delay:-2.5s}
@keyframes avbob{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
.avstats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));background:#fff;border-radius:24px;box-shadow:0 24px 60px rgba(15,26,20,.14);margin-top:-52px;position:relative;z-index:6;overflow:hidden}
.avstats>div{padding:24px 26px;border-left:1px solid #E8EEEA}.avstats>div:first-child{border-left:0}
.avstats b{display:block;font-size:38px;letter-spacing:-.04em;line-height:1}.avstats span{display:block;color:#56625B;font-size:13.5px;margin-top:8px;line-height:1.4}
.w.avx{z-index:6}.avx section{margin-top:84px}
.avey{display:inline-block;color:#13804A;font-weight:800;font-size:12.5px;letter-spacing:.09em;text-transform:uppercase}
.avx h2.avt{font-size:clamp(30px,3.6vw,46px);letter-spacing:-.04em;line-height:1.06;font-weight:800;margin-top:10px;max-width:760px}
.avx p.avl{color:#56625B;font-size:17px;line-height:1.6;margin-top:14px;max-width:660px}
.avvs{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;margin-top:34px}
.avvs>div{border-radius:26px;padding:28px;background:#fff;box-shadow:0 14px 34px rgba(15,26,20,.06)}
.avvs>div.us{background:linear-gradient(155deg,#0C1712,#12301F);color:#fff;box-shadow:0 26px 60px rgba(15,60,35,.35);position:relative;overflow:hidden}
.avvs h3{font-size:21px;letter-spacing:-.02em}.avvs p{color:#56625B;font-size:14.5px;margin-top:8px;line-height:1.55}.avvs .us p{color:#B9CCBF}
.avpv{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:22px}
.avpg{border-radius:13px;background:#F4F7F5;border:1px solid #E1E8E3;padding:9px 8px 10px}
.avpg small{display:block;font-size:10px;font-weight:800;color:#8A948E;text-transform:uppercase;letter-spacing:.05em;margin-bottom:7px;white-space:nowrap}
.avpg .ad{height:30px;border-radius:8px;background:#E3E9E5;position:relative;overflow:hidden}
.avpg .ad b{position:absolute;inset:0;display:grid;place-items:center;font-size:11px;font-weight:800;border-radius:8px;opacity:1}
.avpg .ad b.them{background:#9AA7A0;color:#fff}.avpg .ad b.me{background:linear-gradient(120deg,#FFE48A,#FFD54A);color:#3D2F00}
.avpg u{display:block;height:5px;border-radius:3px;background:#DDE5E0;margin-top:7px;text-decoration:none}.avpg u+u{width:62%}
.us .avpg{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.12)}.us .avpg small{color:#9FB3A7}.us .avpg .ad{background:rgba(255,255,255,.1)}.us .avpg u{background:rgba(255,255,255,.14)}
.avpg:nth-child(1) .ad b{animation:avs1 9s infinite both}.avpg:nth-child(2) .ad b{animation:avs2 9s infinite both}.avpg:nth-child(3) .ad b{animation:avs3 9s infinite both}.avpg:nth-child(4) .ad b{animation:avs4 9s infinite both}
@keyframes avs1{0%,6%{opacity:0;transform:scale(.7)}10%{opacity:1;transform:scale(1.08)}13%,90%{opacity:1;transform:none}96%,100%{opacity:0;transform:scale(.7)}}
@keyframes avs2{0%,17%{opacity:0;transform:scale(.7)}21%{opacity:1;transform:scale(1.08)}24%,90%{opacity:1;transform:none}96%,100%{opacity:0;transform:scale(.7)}}
@keyframes avs3{0%,28%{opacity:0;transform:scale(.7)}32%{opacity:1;transform:scale(1.08)}35%,90%{opacity:1;transform:none}96%,100%{opacity:0;transform:scale(.7)}}
@keyframes avs4{0%,39%{opacity:0;transform:scale(.7)}43%{opacity:1;transform:scale(1.08)}46%,90%{opacity:1;transform:none}96%,100%{opacity:0;transform:scale(.7)}}
.avtally{margin-top:16px;border-radius:14px;padding:13px 16px;background:#F1F5F2;font-size:14.5px;font-weight:700;color:#3d4a42;display:flex;align-items:center;justify-content:space-between;gap:12px;animation:avs5 9s infinite both}
.avtally b{font-size:20px;letter-spacing:-.02em;color:#0F1A14;white-space:nowrap}.us .avtally{background:rgba(255,213,74,.14);color:#F3E7B8}.us .avtally b{color:#FFD54A}
@keyframes avs5{0%,50%{opacity:.25}56%,90%{opacity:1}96%,100%{opacity:.25}}
.avkey{display:flex;gap:16px;flex-wrap:wrap;margin-top:12px;font-size:12.5px;font-weight:700;color:#6B766F}.us .avkey{color:#B9CCBF}.avkey span{display:inline-flex;align-items:center;gap:6px}.avkey i{width:12px;height:12px;border-radius:4px;background:#9AA7A0}.avkey i.me{background:#FFD54A}
.avflow{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:30px;counter-reset:f}
.avflow div{border-radius:16px;background:#fff;box-shadow:0 8px 22px rgba(15,26,20,.05);padding:14px 16px 14px 54px;position:relative;font-size:14px;color:#56625B;line-height:1.45}
.avflow div b{display:block;color:#0F1A14;font-size:15px}.avflow div::before{counter-increment:f;content:counter(f);position:absolute;left:14px;top:14px;width:28px;height:28px;border-radius:50%;background:#0F1A14;color:#7FDDA6;font-weight:800;font-size:13px;display:grid;place-items:center}
.avhead2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:34px;align-items:center}
.avfit{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.avfit div{border-radius:18px;background:#fff;box-shadow:0 8px 22px rgba(15,26,20,.06);padding:16px 12px;text-align:center;font-size:13px;font-weight:700;color:#0F1A14;line-height:1.3}
.avfit div span{width:44px;height:44px;border-radius:14px;background:#E3F5EA;color:#13804A;display:grid;place-items:center;margin:0 auto 10px;animation:avbob 4.5s ease-in-out infinite}
.avfit div:nth-child(2) span{animation-delay:-.7s}.avfit div:nth-child(3) span{animation-delay:-1.4s}.avfit div:nth-child(4) span{animation-delay:-2.1s}.avfit div:nth-child(5) span{animation-delay:-2.8s}.avfit div:nth-child(6) span{animation-delay:-3.5s}
.avfit small{display:block;font-weight:600;color:#6B766F;font-size:11.5px;margin-top:3px}
.avfitl{font-size:12.5px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:#6B766F;margin-bottom:12px}
@media(max-width:900px){.avhead2{grid-template-columns:minmax(0,1fr);gap:22px}.avflow{grid-template-columns:minmax(0,1fr)}}
@media(max-width:700px){.avpv{gap:6px}.avpg{padding:7px 5px 8px}.avpg small{font-size:9px;letter-spacing:0}.avfit{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.avtally{font-size:13.5px}.avtally b{font-size:18px}}
.avmeter{display:flex;align-items:center;gap:12px;margin-top:16px;font-size:13px;font-weight:700}.avmeter div{flex:1;height:10px;border-radius:9px;background:#E6ECE8;overflow:hidden}.avmeter div i{display:block;height:100%;border-radius:9px;background:#B8C4BC;width:0;transition:width 1.4s cubic-bezier(.2,.7,.2,1) .2s}
.us .avmeter div{background:rgba(255,255,255,.14)}.us .avmeter div i{background:linear-gradient(90deg,#20B26B,#7FDDA6)}
.in .avmeter div i{width:var(--v)}
.avpl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin-top:34px}
.avpl>div{background:#fff;border-radius:24px;padding:18px;box-shadow:0 14px 34px rgba(15,26,20,.06);transition:transform .25s,box-shadow .25s}
.avpl>div:hover{transform:translateY(-5px);box-shadow:0 26px 54px rgba(15,26,20,.12)}
.avpm{background:#F6FAF7;border-radius:16px;padding:12px;display:grid;gap:7px;height:170px;grid-template-rows:auto 1fr auto}
.avpm span{border-radius:8px;background:#E3EAE6;min-height:20px}.avpm .mid{display:grid;grid-template-columns:1fr 32%;gap:7px}.avpm .mid span{min-height:0}
.avpm .on{background:linear-gradient(120deg,#FFE48A,#FFD54A);box-shadow:0 0 0 3px rgba(255,213,74,.35);display:grid;place-items:center;font-size:11px;font-weight:800;color:#3D2F00}
.avpl h3{font-size:18px;margin-top:16px;letter-spacing:-.02em}.avpl p{color:#56625B;font-size:14.5px;margin-top:6px;line-height:1.55}
.avpl .num{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#E3F5EA;color:#13804A;font-size:12px;font-weight:800;margin-right:8px;vertical-align:2px}
.avtr{background:linear-gradient(160deg,#0B1510,#10261B 60%,#0E1913);border-radius:32px;padding:38px;color:#fff;position:relative;overflow:hidden;margin-top:34px}
.avtr::before{content:'';position:absolute;width:480px;height:480px;right:-140px;top:-200px;border-radius:50%;background:radial-gradient(circle,rgba(32,178,107,.35),transparent 65%);pointer-events:none}
.avlive{display:inline-flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;color:#BFF0D3}.avlive i{width:8px;height:8px;border-radius:50%;background:#4AE38F;animation:avping 1.8s infinite}
.avtr h3{font-size:26px;letter-spacing:-.03em;margin-top:10px;position:relative}.avtr>p{color:#A8BCB0;font-size:14.5px;margin-top:6px;position:relative}
.avk{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:24px;position:relative}
.avk>div{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:18px;padding:18px 20px;backdrop-filter:blur(6px)}
.avk small{display:block;color:#A8BCB0;font-size:12.5px}.avk b{font-size:36px;letter-spacing:-.03em;color:#7FDDA6;line-height:1.15}
.avch{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:20px;padding:20px;margin-top:12px;position:relative}
.avch .hd{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:13px;color:#A8BCB0}.avch .hd b{color:#fff;font-size:16px}
.avch .avlg{display:flex;gap:16px}.avch .avlg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;background:#3ECF8A}.avch .avlg span+span i{border-radius:50%;background:#fff}
.avch svg{width:100%;height:240px;display:block;margin-top:12px}
.avch svg rect{transform-box:fill-box;transform-origin:bottom;transform:scaleY(0);transition:transform .9s cubic-bezier(.2,.7,.2,1)}
.in .avch svg rect{transform:none}
.avplot{position:relative;cursor:crosshair;touch-action:pan-y}.avplot rect.hv{fill:#FFD54A}.avgl{position:absolute;top:12px;bottom:0;width:1px;background:rgba(255,255,255,.35);pointer-events:none;display:none}.avtip{position:absolute;top:14px;z-index:3;pointer-events:none;display:none;background:#fff;color:#0F1A14;border-radius:14px;padding:11px 14px;font-size:13px;line-height:1.5;box-shadow:0 16px 40px rgba(0,0,0,.4);white-space:nowrap}.avtip b{display:block;font-size:13.5px;margin-bottom:4px}.avtip>span{display:flex;justify-content:space-between;align-items:center;gap:18px;color:#56625B}.avtip>span em{font-style:normal;font-weight:800;color:#0F1A14}.avtip>span i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:7px;background:#20B26B}.avtip>span.v i{border-radius:50%;background:#0F1A14}.avtip>span.s i{background:#B8C4BC}.avtip>span.e i{background:#FFD54A}.avhint{font-size:12px;color:#8FA398}.avch .ax{display:flex;justify-content:space-between;font-size:12px;color:#8FA398;margin-top:6px}
.avcost{background:#fff;border-radius:24px;padding:24px;box-shadow:0 14px 34px rgba(15,26,20,.06);margin-top:16px}
.avcost h3{font-size:20px;letter-spacing:-.02em}.avcost>p{color:#56625B;font-size:14px;margin-top:4px}
.avsrc{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:16px}
.avsrc div{background:#F6FAF7;border-radius:16px;padding:14px 16px;font-size:13px;color:#56625B;line-height:1.5}.avsrc b{display:block;color:#0F1A14;font-size:22px;letter-spacing:-.02em}.avsrc em{font-style:normal;font-weight:700;color:#13804A;display:block;margin-bottom:2px}
.avwhy{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;margin-top:34px}
.avwhy>div{background:#fff;border-radius:24px;padding:26px;box-shadow:0 14px 34px rgba(15,26,20,.06);display:flex;gap:16px;transition:transform .25s}
.avwhy>div:hover{transform:translateY(-4px)}
.avwhy .ic{flex:none;width:48px;height:48px;border-radius:14px;background:linear-gradient(140deg,#E3F5EA,#C9EDD8);display:grid;place-items:center;color:#13804A}
.avwhy h3{font-size:18px;letter-spacing:-.02em}.avwhy p{color:#56625B;font-size:14.5px;margin-top:6px;line-height:1.55}
.avpr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:22px;margin-top:34px;align-items:stretch}
.avcard{position:relative;border-radius:30px;padding:2px;background:conic-gradient(from var(--a,0deg),#20B26B,#FFD54A,#20B26B,#0F1A14,#20B26B);animation:avspin 6s linear infinite}
@property --a{syntax:'<angle>';initial-value:0deg;inherits:false}
@keyframes avspin{to{--a:360deg}}
.avcard>div{background:#0F1A14;border-radius:28px;padding:34px;color:#fff;height:100%}
.avcard .avey{color:#7FDDA6}
.avcard .price{display:flex;align-items:baseline;gap:8px;margin-top:10px}.avcard .price b{font-size:72px;letter-spacing:-.05em;line-height:1}.avcard .price span{color:#A8BCB0;font-size:17px}
.avcard p{color:#C9D6CE;font-size:15px;margin-top:10px;line-height:1.55}
.avcard ul.inc{list-style:none;margin:20px 0 26px;padding:0;display:grid;gap:11px}
.avcard ul.inc li{display:flex;gap:11px;font-size:15px;line-height:1.45;align-items:flex-start}
.avcard ul.inc li::before{content:'';flex:none;width:20px;height:20px;border-radius:50%;margin-top:1px;background:#20B26B url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M5.5 10.5l3 3 6-7' fill='none' stroke='%23fff' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/20px}
.avcard small{display:block;color:#8FA398;font-size:13px;margin-top:14px}
.avsteps{background:#fff;border-radius:30px;padding:34px;box-shadow:0 14px 34px rgba(15,26,20,.06)}
.avsteps h3{font-size:24px;letter-spacing:-.03em}
.avsteps ol.st{list-style:none;margin:22px 0 0;padding:0;display:grid;gap:0}
.avsteps ol.st li{position:relative;padding:0 0 26px 58px}.avsteps ol.st li:last-child{padding-bottom:0}
.avsteps ol.st li::before{content:attr(data-n);position:absolute;left:0;top:0;width:40px;height:40px;border-radius:50%;background:#0F1A14;color:#7FDDA6;font-weight:800;display:grid;place-items:center}
.avsteps ol.st li::after{content:'';position:absolute;left:19px;top:44px;bottom:4px;width:2px;background:linear-gradient(#20B26B,#E3F5EA)}.avsteps ol.st li:last-child::after{display:none}
.avsteps ol.st b{display:block;font-size:17px}.avsteps ol.st span{display:block;color:#56625B;font-size:14.5px;margin-top:4px;line-height:1.55}
.avsteps .more{margin-top:24px;background:#F6FAF7;border-radius:16px;padding:16px 18px;font-size:14.5px;color:#56625B;line-height:1.55}.avsteps .more b{color:#0F1A14}
.avfaq{display:grid;gap:10px;margin-top:30px;max-width:860px}
.avfaq details{background:#fff;border-radius:18px;box-shadow:0 8px 22px rgba(15,26,20,.05);padding:0 22px}
.avfaq summary{cursor:pointer;font-weight:700;font-size:16.5px;padding:18px 30px 18px 0;list-style:none;position:relative}.avfaq summary::-webkit-details-marker{display:none}
.avfaq summary::after{content:'+';position:absolute;right:0;top:50%;transform:translateY(-50%);font-size:24px;font-weight:500;color:#13804A;transition:transform .2s}
.avfaq details[open] summary::after{transform:translateY(-50%) rotate(45deg)}
.avfaq details p{color:#56625B;font-size:15px;line-height:1.6;padding:0 0 18px}
.avend{margin-top:84px;border-radius:34px;padding:56px 34px;text-align:center;color:#fff;background:radial-gradient(700px 300px at 50% 0%,rgba(32,178,107,.5),transparent 70%),#0E1913;position:relative;overflow:hidden}
.avend h2{font-size:clamp(30px,4vw,50px);letter-spacing:-.04em;line-height:1.05;font-weight:800}.avend p{color:#C9D6CE;font-size:17px;margin:14px auto 26px;max-width:560px;line-height:1.55}
.avend small{display:block;color:#9FB3A7;margin-top:16px;font-size:14px}.avend small a{color:#7FDDA6}
.avx [data-rv]{opacity:0;transform:translateY(22px);transition:opacity .7s ease,transform .7s cubic-bezier(.2,.7,.2,1)}.avx [data-rv].in{opacity:1;transform:none}
.avx.nomo [data-rv]{opacity:1;transform:none}
@media(max-width:1100px){.avhw{grid-template-columns:minmax(0,1fr)}.avhr{max-width:560px}.avchip.c1{left:-8px}.avchip.c2{right:-6px}}
@media(max-width:900px){.avstats{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.avstats>div:nth-child(3){border-left:0}.avstats>div:nth-child(n+3){border-top:1px solid #E8EEEA}.avvs,.avpl,.avwhy,.avpr,.avsrc{grid-template-columns:minmax(0,1fr)}.avk{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.avx section{margin-top:60px}}
@media(max-width:700px){.avh{padding-bottom:70px}.avwin{transform:none;animation:none}.avchip.c1{left:6px;top:-16px}.avchip.c2{right:6px}.avtr{padding:22px;border-radius:24px}.avstats b{font-size:30px}.avstats>div{padding:18px}.avk b{font-size:28px}.avch svg{height:190px}.avcard>div,.avsteps{padding:24px}.avcard .price b{font-size:58px}.avend{padding:40px 20px}.avmini{gap:18px}.avcost{padding:18px}}
@media(prefers-reduced-motion:reduce){.avh *,.avx *{animation:none!important}.avhl>*,.avhr{opacity:1}.avx [data-rv]{opacity:1;transform:none}.avfund svg .ln{stroke-dashoffset:0}.avfund svg .ar{opacity:1}.avch svg rect{transform:none}.avmeter div i{width:var(--v)}}
</style>`;
const ADV_JS = `<script>(function(){var p=document.querySelector('.avplot');if(!p)return;var D=JSON.parse(p.getAttribute('data-d')),SL=+p.getAttribute('data-sl'),OFF=+p.getAttribute('data-off'),R=p.querySelectorAll('svg rect'),T=p.querySelector('.avtip'),G=p.querySelector('.avgl'),cur=-1;function f(n){return Math.round(n).toLocaleString()}function hide(){if(cur>=0&&R[cur])R[cur].classList.remove('hv');cur=-1;T.style.display='none';G.style.display='none'}function show(e){var b=p.getBoundingClientRect(),x=e.clientX-b.left,i=Math.floor(x/b.width*SL)-OFF;if(i<0||i>=D.length){hide();return}if(i!==cur){if(cur>=0&&R[cur])R[cur].classList.remove('hv');cur=i;if(R[i])R[i].classList.add('hv');var d=D[i];T.innerHTML='<b>'+d[0]+'</b><span><span><i></i>Page views</span><em>'+f(d[3])+'</em></span><span class="v"><span><i></i>Visitors</span><em>'+f(d[1])+'</em></span><span class=\"s\"><span><i></i>Visits</span><em>'+f(d[2])+'</em></span><span class="e"><span><i></i>Events</span><em>'+f(d[4])+'</em></span>'}var cx=(i+OFF+.5)/SL*b.width;G.style.display='block';G.style.left=cx+'px';T.style.display='block';var tw=T.offsetWidth,l=cx+14;if(l+tw>b.width)l=cx-14-tw;if(l<0)l=0;T.style.left=l+'px'}p.addEventListener('pointermove',show);p.addEventListener('pointerdown',show);p.addEventListener('pointerleave',function(e){if(e.pointerType!=='touch')hide()});document.addEventListener('pointerdown',function(e){if(!p.contains(e.target))hide()})})();(function(){var r=document.querySelector('.avx');if(!r)return;if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches){r.classList.add('nomo');return}
function cu(b){var raw=b.getAttribute('data-cu'),end=parseFloat(raw),dec=(raw.split('.')[1]||'').length,pre=b.getAttribute('data-pre')||'',suf=b.getAttribute('data-suf')||'',t0=performance.now();(function s(t){var k=Math.min(1,(t-t0)/1100),v=end*(1-Math.pow(1-k,3));b.textContent=pre+(dec?v.toFixed(dec):Math.round(v).toLocaleString())+suf;if(k<1)requestAnimationFrame(s)})(t0)}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;e.target.classList.add('in');io.unobserve(e.target);e.target.querySelectorAll('[data-cu]').forEach(cu)})},{rootMargin:'0px 0px -8% 0px'});
document.querySelectorAll('.avx [data-rv]').forEach(function(el,i){el.style.transitionDelay=(el.getAttribute('data-d')||0)+'ms';io.observe(el)})})();</script>`;
{
  const MAIL = 'mailto:business@topdividendetfs.com?subject=EverythingETFs%20sponsorship';
  const ARW = '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h12M11 5l5 5-5 5"/></svg>';
  const IC = {
    intent: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>',
    all: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
    net: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M12 7.5v4M12 11.5l-5.5 4.5M12 11.5l5.5 4.5"/></svg>',
    clean: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7.5 3v5.5c0 4.6-3.1 8-7.5 9.5-4.4-1.5-7.5-4.9-7.5-9.5V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>'
  };
  const traffic = (() => {
    const D = GA_DATA.days.slice(-90), T = GA_DATA.tot, n = v => Math.round(v).toLocaleString(), usd = v => '$' + Math.round(v).toLocaleString();
    const CPC = [['ETF keywords', 2.83, 'Average price paid per click on ETF-related search keywords, from an academic study of 1,778 U.S. ETFs.'], ['All-industry average', 5.26, 'Average Google Ads search cost per click across all industries in 2025 (WordStream / LocaliQ benchmarks).'], ['Finance keywords', 6.43, 'Median Google Ads cost per click for finance keywords in 2025 (Backlinko analysis).']];
    const src = `<div class="avsrc">${CPC.map(c => `<div><b>$${c[1].toFixed(2)}</b><em>${c[0]}</em>${c[2]}</div>`).join('')}</div>`;
    const head = `<div class="avhead2"><div><span class="avey">The audience</span><h2 class="avt">Real traffic numbers, straight from Google Analytics</h2><p class="avl">No estimates and no screenshots. These numbers come from our Google Analytics every morning, so you always see exactly what you're buying.</p></div><div><div class="avfitl">A fit for anyone reaching ETF investors</div><div class="avfit"><div data-rv data-d="0"><span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18M6 20V10M11 20V5M16 20v-8M21 20v-4"/></svg></span>ETF issuers<small>Funds and fund families</small></div><div data-rv data-d="70"><span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6.5a4 4 0 0 0-5 5L4 17v3h3l5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2-2z"/></svg></span>Investing tools<small>Screeners, apps and AI research</small></div><div data-rv data-d="140"><span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M7 15h4"/></svg></span>Brokerages<small>Where readers place the trade</small></div><div data-rv data-d="210"><span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v9l6.5 6"/></svg></span>Portfolio trackers<small>Dividend and income tracking</small></div><div data-rv data-d="280"><span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h5"/></svg></span>Research and newsletters<small>Picks, data and analysis</small></div><div data-rv data-d="350"><span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.5-5.5 7-5.5s6.2 1.9 7 5.5"/></svg></span>Financial advisors<small>Planning and wealth management</small></div></div></div></div>`;
    if (!D.length) return `${head}<div class="avtr" data-rv><span class="avlive"><i></i>Live traffic</span><h3>First numbers post within a day</h3><p>This section fills in automatically with daily visitors, page views and events.</p></div>`;
    const since = new Date(D[0].d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    const upd = GA_DATA.updated ? new Date(GA_DATA.updated).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' }) : UPD;
    const t30 = T['30d'] || D.slice(-30).reduce((a, x) => ({ v: a.v + x.v, s: a.s + x.s, pv: a.pv + x.pv, ev: a.ev + x.ev }), { v: 0, s: 0, pv: 0, ev: 0 });
    const W = 800, H = 240, mx = Math.max(...D.map(x => x.pv), 1), SL = Math.max(D.length, 14), OFF = SL - D.length, bw = W / SL, Y = v => H - 6 - v / mx * (H - 26);
    const bars = D.map((x, i) => `<rect x="${((i + OFF) * bw + bw * .16).toFixed(1)}" y="${Y(x.pv).toFixed(1)}" width="${(bw * .68).toFixed(1)}" height="${(H - 6 - Y(x.pv)).toFixed(1)}" rx="${Math.min(5, bw * .2).toFixed(1)}" fill="url(#avg)" style="transition-delay:${Math.min(i * 25, 900)}ms"></rect>`).join('');
    const pts = D.map((x, i) => [((i + OFF) * bw + bw / 2).toFixed(1), Y(x.v).toFixed(1)]);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join('');
    const dots = D.length <= 31 ? pts.map(p => `M${p[0]} ${p[1]}h0`).join('') : '';
    const fmtD = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    const rows = [[GA_DATA.days.length < 7 ? 'Since tracking began' : 'Last 7 days', T['7d']], ['Last 30 days', GA_DATA.days.length > 7 ? T['30d'] : null], ['Last 90 days', GA_DATA.days.length > 30 ? T['90d'] : null]].filter(r => r[1]);
    const ppv = t30.v ? (t30.pv / t30.v).toFixed(1) : '0';
    return `${head}
<div class="avtr" data-rv><span class="avlive"><i></i>Live · updated ${upd}</span><h3>${GA_DATA.days.length < 30 ? 'Traffic since tracking began on ' + since : 'The last 30 days'}</h3><p>EverythingETFs is a brand-new site, and this chart fills in day by day as it grows.</p>
<div class="avk"><div><small>Visitors</small><b data-cu="${Math.round(t30.v)}">${n(t30.v)}</b></div><div><small>Page views</small><b data-cu="${Math.round(t30.pv)}">${n(t30.pv)}</b></div><div><small>Events (clicks, searches, tool use)</small><b data-cu="${Math.round(t30.ev)}">${n(t30.ev)}</b></div><div><small>Pages per visitor</small><b data-cu="${ppv}">${ppv}</b></div></div>
<div class="avch"><div class="hd"><b>Daily traffic <span class="avhint">· hover or tap a day</span></b><div class="avlg"><span><i></i>Page views</span><span><i></i>Visitors</span></div></div><div class="avplot" data-sl="${SL}" data-off="${OFF}" data-d='${JSON.stringify(D.map(x => [new Date(x.d + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }), x.v, x.s, x.pv, x.ev]))}'><i class="avgl"></i><div class="avtip"></div><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Daily page views and visitors"><defs><linearGradient id="avg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FDDA6"/><stop offset="1" stop-color="#1E9E60"/></linearGradient></defs><line x1="0" x2="${W}" y1="${H - 6}" y2="${H - 6}" stroke="rgba(255,255,255,.16)" vector-effect="non-scaling-stroke"/><line x1="0" x2="${W}" y1="${Y(mx / 2)}" y2="${Y(mx / 2)}" stroke="rgba(255,255,255,.1)" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/><line x1="0" x2="${W}" y1="${Y(mx)}" y2="${Y(mx)}" stroke="rgba(255,255,255,.1)" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>${bars}<path d="${line}" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>${dots ? `<path d="${dots}" fill="none" stroke="#0E1913" stroke-width="13" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="${dots}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` : ''}</svg></div><div class="ax"><span>${OFF ? 'Peak day: ' + n(mx) + ' page views' : fmtD(D[0].d)}</span><span>${fmtD(D[D.length - 1].d)}</span></div></div></div>
<div class="avcost" data-rv><h3>What this traffic would cost to buy</h3><p>Visits multiplied by what advertisers typically pay per click on search ads.</p><div class="tbw" style="margin-top:10px"><table class="t"><thead><tr><th style="text-align:left">Period</th><th>Visitors</th><th>Visits</th><th>Page views</th><th>Events</th>${CPC.map(c => `<th>At $${c[1].toFixed(2)} a click</th>`).join('')}</tr></thead><tbody>${rows.map(([l, t]) => `<tr><td style="text-align:left"><b>${l}</b></td><td>${n(t.v)}</td><td>${n(t.s)}</td><td>${n(t.pv)}</td><td>${n(t.ev)}</td>${CPC.map(c => `<td><b>${usd(t.s * c[1])}</b></td>`).join('')}</tr>`).join('')}</tbody></table></div>${src}<p class="fine">ETF investors are expensive to reach because one new investor can be worth years of fund fees. The dollar figures show what the same number of visits would cost at each search ad price. They are a comparison, not a promise of results, and click prices vary by keyword.</p></div>`;
  })();
  const pm = on => `<div class="avpm"><span class="${on === 1 ? 'on' : ''}">${on === 1 ? 'Your banner' : ''}</span><div class="mid"><span></span><span class="${on === 2 ? 'on' : ''}">${on === 2 ? 'Your ad' : ''}</span></div><span class="${on === 3 ? 'on' : ''}">${on === 3 ? 'Your banner' : ''}</span></div>`;
  write('advertise/index.html', page({ title: 'Advertise on EverythingETFs: Be the Only Advertiser on the Site', desc: `One exclusive sponsor across every page of EverythingETFs: ${N.toLocaleString()} ETF pages, guides, lists and the daily blog. $999 a month.`, canon: '/advertise' },
    `${ADV_CSS}<div class="hero rank avh"><div class="avgrid"></div><div class="avglow"></div><div class="avglow b"></div>${nav()}<div class="w avhw"><div class="avhl">
<div class="crumb"><a href="/">Home</a> › Advertise</div>
<div><span class="avpill"><i></i>One sponsor slot. First come, first served.</span></div>
<h1>Own every ad on <em>EverythingETFs</em></h1>
<p class="avsub">One sponsor. Every display placement on every page. Investors see your fund at the exact moment they're deciding which ETF to buy.</p>
<div class="avcta"><a class="avb" href="${MAIL}">Book the spot ${ARW}</a><a class="avb2" href="#traffic">See live traffic</a></div>
<div class="avmini"><span><b>$999</b>per month, flat</span><span><b>100%</b>share of voice</span><span><b>${N.toLocaleString()}</b>ETF pages</span></div>
</div>
<div class="avhr" aria-hidden="true"><div class="avchip c1"><b>100%</b>of ad slots are yours</div><div class="avwin"><div class="avbar"><i></i><i></i><i></i><span>everythingetfs.com/etf/…</span></div>
<div class="avslot s1">Your ad here<small>Top banner, every page</small></div>
<div class="avbody"><div class="avfund"><div class="tk"><b>ETF</b><span></span><em>A</em></div><svg viewBox="0 0 300 92" preserveAspectRatio="none"><defs><linearGradient id="avhf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#20B26B" stop-opacity=".3"/><stop offset="1" stop-color="#20B26B" stop-opacity="0"/></linearGradient></defs><path class="ar" d="M0 78 L30 70 L60 74 L95 56 L125 60 L160 40 L190 46 L225 26 L260 30 L300 10 L300 92 L0 92Z" fill="url(#avhf)"/><path class="ln" d="M0 78 L30 70 L60 74 L95 56 L125 60 L160 40 L190 46 L225 26 L260 30 L300 10" fill="none" stroke="#13804A" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg><div class="rows"><span></span><span></span><span></span></div></div>
<div class="avslot side s2">Your ad here<small>Sidebar</small></div></div>
<div class="avslot s3">Your ad here<small>Bottom banner, every page</small></div></div>
<div class="avchip c2"><b>1</b>advertiser, sitewide</div></div>
</div></div>
<div class="w avx">
<div class="avstats" data-rv><div><b data-cu="${N}">${N.toLocaleString()}</b><span>ETF pages, one for every U.S.-listed fund</span></div><div><b data-cu="${RATED.length}">${RATED.length.toLocaleString()}</b><span>funds graded every week</span></div><div><b data-cu="${ISS_LIST.length}">${ISS_LIST.length}</b><span>fund families covered</span></div><div><b data-cu="1">1</b><span>advertiser at a time. No rotation.</span></div></div>

<section><span class="avey">Why exclusive matters</span><h2 class="avt">Most ad buys give you a slice. This one gives you the whole site.</h2><p class="avl">Follow one investor through four page views. On an ad network, your ad takes turns with competitors. Here, every view is yours.</p>
<div class="avflow" data-rv><div><b>An investor opens a page</b>They are comparing ETFs and close to buying.</div><div><b>The ad slots load</b>Top banner, sidebar and bottom banner.</div><div><b>Who do they see?</b>That depends on where you bought.</div></div>
<div class="avvs"><div data-rv><h3>A typical ad network</h3><p>Your ad shares each slot with other advertisers, so most views go to someone else.</p><div class="avpv"><div class="avpg"><small>View 1</small><div class="ad"><b class="them">Other</b></div><u></u><u></u></div><div class="avpg"><small>View 2</small><div class="ad"><b class="them">Other</b></div><u></u><u></u></div><div class="avpg"><small>View 3</small><div class="ad"><b class="me">You</b></div><u></u><u></u></div><div class="avpg"><small>View 4</small><div class="ad"><b class="them">Other</b></div><u></u><u></u></div></div><div class="avtally"><span>Your ad was seen</span><b>1 of 4 views</b></div><div class="avkey"><span><i class="me"></i>Your ad</span><span><i></i>A competitor</span><span>Example: four advertisers sharing a slot</span></div><div class="avmeter" style="--v:25%"><span>Share of voice</span><div><i></i></div><span>A fraction</span></div></div>
<div class="us" data-rv data-d="120"><h3>EverythingETFs</h3><p>One sponsor holds the top banner, sidebar and bottom banner on every page. Nobody else is in the rotation.</p><div class="avpv"><div class="avpg"><small>View 1</small><div class="ad"><b class="me">You</b></div><u></u><u></u></div><div class="avpg"><small>View 2</small><div class="ad"><b class="me">You</b></div><u></u><u></u></div><div class="avpg"><small>View 3</small><div class="ad"><b class="me">You</b></div><u></u><u></u></div><div class="avpg"><small>View 4</small><div class="ad"><b class="me">You</b></div><u></u><u></u></div></div><div class="avtally"><span>Your ad was seen</span><b>4 of 4 views</b></div><div class="avkey"><span><i class="me"></i>Your ad, on every page</span></div><div class="avmeter" style="--v:100%"><span>Share of voice</span><div><i></i></div><span>100%</span></div></div></div></section>

<section id="traffic" style="scroll-margin-top:90px">${traffic}</section>

<section><span class="avey">Placements</span><h2 class="avt">Three placements on every page</h2><p class="avl">Fund pages, the directory, categories, top-rated lists, rankings, guides and the daily blog. All included.</p>
<div class="avpl"><div data-rv>${pm(1)}<h3><span class="num">1</span>Top banner</h3><p>The first thing a reader sees, above the content on every page of the site.</p></div><div data-rv data-d="100">${pm(2)}<h3><span class="num">2</span>Sidebar</h3><p>Next to the price chart and grade on all ${N.toLocaleString()} ETF pages, and beside every guide and blog post.</p></div><div data-rv data-d="200">${pm(3)}<h3><span class="num">3</span>Bottom banner</h3><p>Catches readers who finished the page and are deciding what to do next.</p></div></div></section>

<section><span class="avey">Why sponsors like it</span><h2 class="avt">Built for the moment an investor picks a fund</h2>
<div class="avwhy"><div data-rv><span class="ic">${IC.intent}</span><div><h3>High intent</h3><p>People don't land on an ETF page by accident. They're comparing funds and getting ready to buy.</p></div></div>
<div data-rv data-d="100"><span class="ic">${IC.all}</span><div><h3>Every fund, every category</h3><p>Covered call, dividend, growth, bonds, crypto, international. Wherever your investors are looking, you're there.</p></div></div>
<div data-rv><span class="ic">${IC.net}</span><div><h3>Part of a bigger network</h3><p>Built by the team behind TopDividendETFs, WeeklyETFs, MonthlyETFs and the @DevotedDividend audience on X and YouTube. Many sponsors across our network have renewed several times.</p></div></div>
<div data-rv data-d="100"><span class="ic">${IC.clean}</span><div><h3>Clean and labeled</h3><p>Sponsored placements are clearly marked, and they never change a fund's grade or ranking. That keeps readers trusting the site, and your ad.</p></div></div></div></section>

<section><span class="avey">Pricing</span><h2 class="avt">One price. The whole site.</h2>
<div class="avpr"><div class="avcard" data-rv><div><span class="avey">Exclusive sitewide sponsorship</span><div class="price"><b>$999</b><span>/ month</span></div><p>You are the <b>only</b> display advertiser on the entire site. No rotation, no competitors next to your fund.</p><ul class="inc"><li>Top banner on every page</li><li>Bottom banner on every page</li><li>Sidebar on all ${N.toLocaleString()} ETF pages, every guide and every blog post</li><li>Clicks go straight to your fund page or landing page</li><li>Swap creative any time</li></ul><a class="avb" href="${MAIL}">Book the spot ${ARW}</a><small>Or email business@topdividendetfs.com</small></div></div>
<div class="avsteps" data-rv data-d="120"><h3>Live in three steps</h3><ol class="st"><li data-n="1"><b>Check availability</b><span>Email us. The slot is first come, first served.</span></li><li data-n="2"><b>Send your creative</b><span>Your banners and the link you want them to open.</span></li><li data-n="3"><b>Go live sitewide</b><span>We invoice you, and your ads appear across the whole site.</span></li></ol><div class="more"><b>Want more than display?</b> We also offer sponsored fund deep dives on the blog and promotion across our network. Ask us about bundles.</div></div></div></section>

<section><span class="avey">Questions</span><h2 class="avt">Good to know</h2>
<div class="avfaq" data-rv><details><summary>Is it really just one advertiser?</summary><p>Yes. One sponsor holds every display placement on the site at a time. Your fund never rotates with a competitor.</p></details><details><summary>Can we change our creative?</summary><p>Any time. Send new banners or a new link and we swap them in.</p></details><details><summary>Does sponsoring affect grades or rankings?</summary><p>No. Sponsored placements are clearly labeled, and they never change a fund's grade, ranking or coverage.</p></details><details><summary>Where do the traffic numbers come from?</summary><p>Straight from our Google Analytics. A script copies the daily totals every morning, and this page rebuilds with them.</p></details><details><summary>Do you offer anything beyond banners?</summary><p>Yes. Sponsored fund deep dives on the blog and promotion across our network of ETF sites and social accounts are available as bundles.</p></details></div></section>

<div class="avend" data-rv><h2>One slot. Yours if you're first.</h2><p>Put your fund in front of investors on every page of EverythingETFs.</p><a class="avb" href="${MAIL}">Book the spot ${ARW}</a><small>Or email <a href="${MAIL}">business@topdividendetfs.com</a></small></div>
</div>${ADV_JS}`));
}



/* ---------------- learning center: guides, tools, glossary, ask ---------------- */
const G_SECTIONS = [['Start here', 'New to ETFs? Start at the top and work down. No jargon, no finance degree needed.'], ['Dividends 101', 'How dividends work, from yield and ex-dates to reinvesting and the snowball.'], ['Taxes', 'How dividends, ROC, capital gains and option income are taxed, by year.'], ['Accounts', 'Roth, IRA, 401(k), HSA and taxable: where each ETF belongs.'], ['ETF types', 'Every kind of ETF explained: index, dividend, growth, bonds, REITs, crypto and more.'], ['Income strategies', 'Covered calls, preferreds, high-yield bonds and building monthly income.'], ['Building wealth', 'Turning a few ETFs into a plan: first $1,000, portfolios, retirement.'], ['Reading the numbers', 'Total return, price decay, spreads, NAV and risk, in plain English.'], ['Costs and fees', 'The visible and hidden costs that eat returns.'], ['Advanced', 'Powerful tools that need extra care.']];
const START_ORDER = ['what-is-an-etf', 'where-to-buy-etfs', 'how-to-buy-your-first-etf', 'etf-vs-individual-stocks', 'etf-vs-mutual-fund', 'how-to-choose-an-etf', 'how-to-read-an-etf-page'];
const SECI = n => { const i = G_SECTIONS.findIndex(s => s[0] === n); return i < 0 ? 99 : i; };
GUIDES.sort((x, y) => SECI(x.section) - SECI(y.section) || ((START_ORDER.indexOf(x.slug) + 1 || 99) - (START_ORDER.indexOf(y.slug) + 1 || 99)));
const fill = h => h.replace(/\{N\}/g, N.toLocaleString()).replace(/\{CAT:([a-z-]+)\}/g, (_, c) => (byCat[c] || []).length.toLocaleString());
const GLOSS = JSON.parse(fs.readFileSync('content/glossary.json', 'utf8'));
const TOOLS2 = [
  ['dividend-tax-calculator', 'divtax', 'Dividend tax calculator', 'Estimate federal tax on qualified and ordinary dividends for 2024, 2025 or 2026.', 'how-dividends-are-taxed'],
  ['etf-backtester', 'backtest', 'ETF backtester', 'What $10,000 in any ETF became over 1 to 5 years, dividends included, vs. any other fund.', 'total-return-vs-price-return'],
  ['etf-overlap-checker', 'overlap', 'ETF overlap checker', 'See which stocks your ETFs share and how much they overlap.', 'common-etf-mistakes'],
  ['dividend-freedom-calculator', 'freedom', 'Dividend freedom calculator', 'How many years until your dividends cover your monthly bills.', 'dividend-snowball'],
  ['drip-calculator', 'drip', 'DRIP calculator', 'Reinvesting dividends vs. taking the cash, side by side.', 'drip-dividend-reinvestment'],
  ['dividend-income-calculator', 'income', 'Dividend income calculator', 'Pick any ETF and see the paycheck it pays today and later.', 'dividend-income-calculator'],
  ['retirement-income-calculator', 'retire', 'Retirement income calculator', 'How big a portfolio you need, and whether you are on track.', 'retirement-income-with-etfs'],
  ['yield-on-cost-calculator', 'yoc', 'Yield on cost calculator', 'What your original purchase yields now and in the future.', 'yield-on-cost'],
  ['tax-drag-calculator', 'taxdrag', 'Tax drag calculator', 'What dividend taxes cost you in a taxable account vs. a Roth.', 'asset-location'],
  ['fee-calculator', 'fee', 'Fee calculator', 'What a fund’s expense ratio really costs over decades.', 'expense-ratios-explained'],
  ['compound-growth-calculator', 'growth', 'Compound growth calculator', 'What steady monthly investing can grow into.', 'invest-500-a-month'],
];
const TOOLS = [...TOOLS2.slice(0, 6).map(t => ['/tools/' + t[0], t[2], t[3]]), ['/advanced-screener', 'Advanced screener', '55+ filters across every ETF.'], ['/value', 'ETF value tool', 'Is an ETF cheap, fair or expensive today?'], ['/compare', 'Compare ETFs', 'Line up as many as 10 funds side by side.']];
const AUTHOR = { '@type': 'Person', name: 'Benjie', url: SITE + '/about' };
const gl = t => `/glossary/${t.s}`;
const termsFor = g => { const txt = g.html.replace(/<[^>]+>/g, ' ').toLowerCase(); return GLOSS.filter(x => x.g === g.slug || (x.t.length > 4 && txt.includes(x.t.toLowerCase().replace(/ \(.*\)$/, '')))).slice(0, 10); };
const newBox = (h, links) => `<div class="newto"><b>New to this?</b> ${h} ${links.map(([u, t]) => `<a href="${u}">${t}</a>`).join(' · ')}</div>`;
globalThis.NEWBOX = newBox;
GUIDES.forEach((g, i) => { g.i = i; });
for (const g of GUIDES) {
  const secA = GUIDES.filter(x => x.section === g.section); const pos = secA.indexOf(g);
  const next = secA[pos + 1] || GUIDES[(g.i + 1) % GUIDES.length]; const prev = secA[pos - 1];
  const sec = secA.filter(x => x.slug !== g.slug).slice(0, 8);
  const terms = termsFor(g);
  const faq = g.faq || [];
  const ld = [{ '@context': 'https://schema.org', '@type': 'Article', headline: g.title, description: g.desc, datePublished: g.date, dateModified: UPDATED.toISOString(), author: AUTHOR, publisher: { '@type': 'Organization', name: 'EverythingETFs', url: SITE } }, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: 'Guides', item: SITE + '/guides' }, { '@type': 'ListItem', position: 3, name: g.title, item: `${SITE}/guides/${g.slug}` }] }];
  if (faq.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  const html = fill(g.html).replace(/<div class="next">[\s\S]*?<\/div>\s*$/, '');
  write(`guides/${g.slug}/index.html`, page({ art: SEC_ART[slug(g.section || '')] || 'learn', title: g.title + ' | EverythingETFs', desc: g.desc, canon: `/guides/${g.slug}`, ld: JSON.stringify(ld) },
    `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/guides">Guides</a> › <a href="/guides/topic/${slug(g.section || 'guides')}">${esc(g.section || 'Guides')}</a></div><span class="lbadge">${esc(g.section || 'Guide')} · ${readMin(g.html)} min read</span><h1>${esc(g.title)}</h1><p>${esc(g.desc)}</p><div class="byl"><span class="av">B</span><span>By <a href="/about">Benjie</a> · ${readMin(g.html)} min read · Updated ${UPD}</span></div></div></div>
<div class="w" style="margin-top:30px" data-guide-mark="${g.slug}"><div class="lay lay2"><div><article class="card prose guide">${midInsert(html, nlInline())}
${faq.length ? `<h2>Quick answers</h2><div class="faq">${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>` : ''}
<div class="gnav">${prev ? `<a href="/guides/${prev.slug}"><small>← Previous</small><b>${esc(prev.title)}</b></a>` : '<span></span>'}<a href="/guides/${next.slug}" class="gn"><small>Next guide →</small><b>${esc(next.title)}</b></a></div></article>
${terms.length ? `<div class="card" style="margin-top:22px"><h3>Terms in this guide</h3><div class="gterms">${terms.map(x => `<a href="${gl(x)}"><b>${esc(x.t)}</b><small>${esc(x.d)}</small></a>`).join('')}</div></div>` : ''}</div>
<div class="side"><div class="card askmini"><b>Have a question?</b><form action="/ask"><input name="q" placeholder="Ask anything about ETFs…" aria-label="Ask a question"><button>Ask</button></form></div>
<div class="card"><h3>${esc(g.section || 'More guides')}</h3><div class="rows">${sec.map(x => `<div><a href="/guides/${x.slug}" data-gslug="${x.slug}" style="font-weight:600">${esc(x.title)}</a></div>`).join('') || `<div><a href="/guides">All guides →</a></div>`}</div></div>
<div class="card"><h3>Free tools</h3><div class="rows">${TOOLS.slice(0, 7).map(t => `<div><a href="${t[0]}" style="font-weight:600;color:#13804A">${t[1]} →</a></div>`).join('')}<div><a href="/tools" style="font-weight:700">All tools →</a></div></div></div>
<div class="nlc"><b>Get 7 free ETF picks</b><p>Our favorite ETFs for growth and income.</p><form data-ml="guide"><input type="email" placeholder="you@email.com" aria-label="Email"><button>Send</button></form></div>
${proAd('s')}</div></div></div>`));
}
// tools
function TG(k) { const S = {
  screener: '<rect x="14" y="14" width="92" height="12" rx="6" fill="#20B26B" opacity=".9"/><rect x="14" y="32" width="70" height="10" rx="5" fill="#7FDDA6"/><rect x="14" y="47" width="54" height="10" rx="5" fill="#7FDDA6" opacity=".7"/><rect x="14" y="62" width="36" height="10" rx="5" fill="#7FDDA6" opacity=".45"/><path d="M92 34h22l-8 10v12l-6 3V44z" fill="#FFD54A"/>',
  value: '<path d="M22 66a38 38 0 0 1 76 0" fill="none" stroke="url(#tgg)" stroke-width="11" stroke-linecap="round"/><line x1="60" y1="66" x2="80" y2="40" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="66" r="6" fill="#fff"/>',
  upcoming: '<rect x="18" y="16" width="84" height="58" rx="10" fill="none" stroke="#7FDDA6" stroke-width="3"/><path d="M18 30h84" stroke="#7FDDA6" stroke-width="3"/><g fill="#7FDDA6" opacity=".55"><rect x="28" y="38" width="10" height="8" rx="2"/><rect x="44" y="38" width="10" height="8" rx="2"/><rect x="60" y="38" width="10" height="8" rx="2"/><rect x="28" y="54" width="10" height="8" rx="2"/><rect x="60" y="54" width="10" height="8" rx="2"/></g><rect x="76" y="38" width="10" height="8" rx="2" fill="#FFD54A"/><rect x="44" y="54" width="10" height="8" rx="2" fill="#FFD54A"/><circle cx="96" cy="18" r="9" fill="#20B26B"/><path d="M92 18l3 3 5-6" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  compare: '<g><rect x="16" y="40" width="14" height="34" rx="4" fill="#7FDDA6"/><rect x="34" y="24" width="14" height="50" rx="4" fill="#20B26B"/><rect x="52" y="50" width="14" height="24" rx="4" fill="#7FDDA6" opacity=".6"/><rect x="70" y="14" width="14" height="60" rx="4" fill="#FFD54A"/><rect x="88" y="34" width="14" height="40" rx="4" fill="#7FDDA6" opacity=".8"/></g>',
  divtax: '<rect x="30" y="10" width="60" height="66" rx="8" fill="#fff" opacity=".95"/><path d="M40 26h40M40 36h28M40 46h34" stroke="#BFE8CF" stroke-width="4" stroke-linecap="round"/><text x="60" y="68" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="16" fill="#13804A">15%</text><circle cx="92" cy="20" r="11" fill="#FFD54A"/><text x="92" y="25" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="13" fill="#0F1A14">$</text>',
  backtest: '<path d="M14 66 34 54 50 58 68 36 84 40 106 16" fill="none" stroke="#20B26B" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 66 34 60 50 62 68 50 84 52 106 40" fill="none" stroke="#7FDDA6" stroke-width="3" stroke-dasharray="5 5" stroke-linecap="round"/><circle cx="106" cy="16" r="6" fill="#FFD54A"/><path d="M14 74h92" stroke="#ffffff" stroke-opacity=".25" stroke-width="2"/>',
  overlap: '<circle cx="46" cy="44" r="28" fill="#20B26B" opacity=".75"/><circle cx="74" cy="44" r="28" fill="#7FDDA6" opacity=".6"/><path d="M60 20a28 28 0 0 1 0 48 28 28 0 0 1 0-48z" fill="#FFD54A"/>',
  freedom: '<g fill="#7FDDA6"><rect x="16" y="58" width="10" height="16" rx="3"/><rect x="30" y="52" width="10" height="22" rx="3"/><rect x="44" y="44" width="10" height="30" rx="3"/><rect x="58" y="36" width="10" height="38" rx="3"/></g><g fill="#20B26B"><rect x="72" y="26" width="10" height="48" rx="3"/><rect x="86" y="16" width="10" height="58" rx="3"/></g><path d="M12 34h96" stroke="#FFD54A" stroke-width="3" stroke-dasharray="6 4"/>',
  drip: '<circle cx="32" cy="58" r="10" fill="#7FDDA6"/><circle cx="58" cy="50" r="16" fill="#20B26B"/><circle cx="90" cy="38" r="24" fill="#13804A" stroke="#7FDDA6" stroke-width="3"/><path d="M40 52q8-14 22-14M72 34q6-12 18-14" fill="none" stroke="#FFD54A" stroke-width="3" stroke-linecap="round"/>',
  income: '<g><ellipse cx="44" cy="66" rx="22" ry="7" fill="#13804A"/><rect x="22" y="44" width="44" height="22" fill="#20B26B"/><ellipse cx="44" cy="44" rx="22" ry="7" fill="#7FDDA6"/><ellipse cx="80" cy="66" rx="20" ry="6" fill="#B8860B"/><rect x="60" y="52" width="40" height="14" fill="#E8B931"/><ellipse cx="80" cy="52" rx="20" ry="6" fill="#FFD54A"/></g>',
  retire: '<path d="M8 74 40 34 56 52 76 24 112 74z" fill="#20B26B" opacity=".8"/><path d="M76 24 84 34 70 34z" fill="#fff"/><path d="M76 24V8l14 5-14 5" fill="#FFD54A"/>',
  yoc: '<path d="M16 66h88" stroke="#ffffff" stroke-opacity=".25" stroke-width="2"/><path d="M18 62C40 60 60 50 74 34S98 14 104 12" fill="none" stroke="#20B26B" stroke-width="4" stroke-linecap="round"/><text x="34" y="40" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="22" fill="#FFD54A">%</text>',
  taxdrag: '<rect x="22" y="22" width="30" height="52" rx="6" fill="#20B26B"/><rect x="66" y="36" width="30" height="38" rx="6" fill="#7FDDA6"/><path d="M66 22h30" stroke="#FFD54A" stroke-width="3" stroke-dasharray="4 4"/><path d="M81 24v8" stroke="#FFD54A" stroke-width="3" stroke-linecap="round"/>',
  fee: '<rect x="14" y="20" width="92" height="14" rx="7" fill="#20B26B"/><rect x="14" y="42" width="74" height="14" rx="7" fill="#7FDDA6"/><path d="M88 49h18" stroke="#FFD54A" stroke-width="3" stroke-dasharray="3 3"/><text x="98" y="74" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="12" fill="#FFD54A">-fees</text>',
  growth: '<path d="M14 72h94" stroke="#fff" stroke-opacity=".25" stroke-width="2"/><path d="M16 70C50 68 76 60 90 40S102 14 106 10" fill="none" stroke="#20B26B" stroke-width="5" stroke-linecap="round"/><circle cx="106" cy="10" r="5" fill="#FFD54A"/><path d="M16 70h40" stroke="#7FDDA6" stroke-width="3" stroke-dasharray="4 4"/>',
  watch: '<path d="M60 12l11 22 24 3.5-17.5 17 4 24L60 67l-21.5 11.5 4-24-17.5-17 24-3.5z" fill="#FFD54A"/>',
  ask: '<path d="M18 18h84a8 8 0 0 1 8 8v32a8 8 0 0 1-8 8H50l-18 12v-12H18a8 8 0 0 1-8-8V26a8 8 0 0 1 8-8z" fill="#20B26B"/><text x="60" y="50" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="24" fill="#fff">?</text>',
}; return `<svg viewBox="0 0 120 84" aria-hidden="true"><defs><linearGradient id="tgg"><stop offset="0" stop-color="#20B26B"/><stop offset=".55" stop-color="#E8B931"/><stop offset="1" stop-color="#D9381E"/></linearGradient></defs>${S[k] || S.growth}</svg>`; };
const TOOL_SEO = {
  'dividend-tax-calculator': ['Dividend Tax Calculator 2026: Qualified vs Ordinary Dividends', 'Free dividend tax calculator for 2024, 2025 and 2026. See the federal tax on qualified and ordinary ETF dividends by filing status and income, in plain English.', [['How are ETF dividends taxed?', 'Qualified dividends are taxed at 0%, 15% or 20% depending on your taxable income. Ordinary (non-qualified) dividends are taxed at your regular income tax rate. Most broad U.S. stock ETFs pay mostly qualified dividends, while bond, REIT and covered call ETFs often pay ordinary income.'], ['Do I pay tax on dividends in a Roth IRA?', 'No. Dividends paid inside a Roth IRA or traditional IRA are not taxed when they are paid. Roth withdrawals are tax free if you follow the rules; traditional IRA withdrawals are taxed as ordinary income.'], ['Is this calculator tax advice?', 'No. It is an educational estimate of federal tax only. State taxes, the net investment income tax and your full tax picture can change the result. Check with a tax professional.']]],
  'etf-backtester': ['ETF Backtester: What $10,000 Became, Dividends Included', 'Free ETF backtester. See what $10,000 in any ETF grew to over 1 to 5 years with dividends reinvested, and compare it against any other fund or the S&P 500.', [['Does the backtester include dividends?', 'Yes. Results assume every distribution was reinvested on its pay date, which is the fairest way to compare income and growth funds.'], ['How far back does it go?', 'Up to five years for most funds, or since launch for newer ETFs.'], ['Can past returns predict future returns?', 'No. A backtest shows what happened, not what will happen. Use it to understand how a fund behaved in good and bad markets.']]],
  'etf-overlap-checker': ['ETF Overlap Checker: See Which Stocks Your ETFs Share', 'Free ETF overlap checker. Enter two or more ETFs to see the stocks they share, how much they overlap by weight, and whether you are more diversified than you think.', [['What is ETF overlap?', 'Overlap is the share of one fund’s holdings that also appear in another fund. High overlap means owning both adds less diversification than it seems.'], ['How much overlap is too much?', 'There is no fixed rule, but if two funds share more than about half their weight, they tend to move together and one may be redundant.'], ['Where does the holdings data come from?', 'From each fund’s published top holdings, refreshed regularly.']]],
  'dividend-freedom-calculator': ['Dividend Freedom Calculator: When Will Dividends Pay Your Bills?', 'Free calculator that shows how many years until your dividend income covers your monthly expenses, based on your savings, yield and dividend growth.', [['What is dividend freedom?', 'The point where the dividends from your investments cover your living expenses, so you no longer need a paycheck to pay the bills.'], ['What yield should I assume?', 'Use the blended yield of what you actually plan to own. A higher yield gets you there faster but often grows more slowly.'], ['Does it include dividend growth?', 'Yes. You can set how fast your payouts grow each year and how much you add.']]],
  'drip-calculator': ['DRIP Calculator: Reinvesting Dividends vs Taking the Cash', 'Free DRIP calculator. See how reinvesting ETF dividends compares with taking the cash over 5 to 40 years, in shares, income and total value.', [['What is a DRIP?', 'A dividend reinvestment plan automatically uses each dividend to buy more shares of the same fund, so your share count and future payouts keep growing.'], ['Should I reinvest dividends?', 'If you do not need the income yet, reinvesting usually grows your future income faster. Many investors reinvest while working and switch to cash in retirement.'], ['Are reinvested dividends still taxed?', 'Yes, in a taxable account dividends are taxed in the year they are paid even if you reinvest them.']]],
  'dividend-income-calculator': ['Dividend Income Calculator: What Will My ETF Pay Me?', 'Free dividend income calculator. Pick any ETF and see what your shares pay you per month, quarter and year today, and what that income could grow to later.', [['How do I calculate dividend income?', 'Multiply your number of shares by the fund’s dividends per share over the last 12 months. The calculator does this with live data for every ETF.'], ['Why does my ETF pay a different amount each time?', 'Most ETFs pass through whatever their holdings paid that period, so payouts move up and down. The trailing 12-month total smooths that out.'], ['Is the yield guaranteed?', 'No. Distributions can rise or fall. Past payouts do not guarantee future income.']]],
  'retirement-income-calculator': ['Retirement Income Calculator: How Much Do You Need?', 'Free retirement income calculator. See how big a portfolio you need to cover your spending with ETF dividends and withdrawals, and whether you are on track.', [['How much do I need to retire?', 'A common starting point is 25 times your yearly spending, based on a 4% withdrawal rate. Your own number depends on spending, other income and how long you need the money to last.'], ['Can I live on dividends alone?', 'Yes, if your portfolio is large enough. A 3% to 4% yielding portfolio needs roughly 25 to 33 times your yearly spending.'], ['Does it account for inflation?', 'Yes. You can set an inflation rate so the goal reflects future dollars.']]],
  'yield-on-cost-calculator': ['Yield on Cost Calculator: Your Real Yield Over Time', 'Free yield on cost calculator. See what your original ETF purchase yields today and in the future as the dividend grows.', [['What is yield on cost?', 'Your current yearly dividend divided by what you originally paid per share. It rises over time when a fund keeps raising its payout.'], ['Why does yield on cost matter?', 'It shows how much income your original dollars earn now, which is the heart of dividend growth investing.'], ['Is a high yield on cost a reason to hold?', 'Not by itself. Judge any holding on its current yield, total return and outlook too.']]],
  'tax-drag-calculator': ['Tax Drag Calculator: Dividends in Taxable vs Roth Accounts', 'Free tax drag calculator. See what dividend taxes cost you over time in a taxable account compared with a Roth IRA, and why asset location matters.', [['What is tax drag?', 'The return you lose each year to taxes on dividends and distributions in a taxable account.'], ['Which ETFs have the most tax drag?', 'High yield bond, REIT and covered call funds that pay ordinary income usually have the most. Low-yield growth funds have the least.'], ['How do I reduce tax drag?', 'Hold high-income funds in IRAs or Roth accounts and lower-yield, tax-efficient funds in taxable accounts.']]],
  'fee-calculator': ['ETF Fee Calculator: What an Expense Ratio Really Costs', 'Free ETF fee calculator. See how much a fund’s expense ratio costs you in dollars over 10, 20 and 30 years compared with a cheaper fund.', [['What is an expense ratio?', 'The yearly fee a fund charges, as a percentage of your investment. It is taken out of the fund automatically.'], ['Is 0.5% a high expense ratio?', 'For a broad index fund, yes. Many core ETFs charge 0.03% to 0.10%. Specialty and active funds often charge more.'], ['Do fees really matter?', 'Over decades, small differences compound into thousands of dollars. The calculator shows the exact gap.']]],
  'compound-growth-calculator': ['Compound Growth Calculator: What Monthly Investing Becomes', 'Free compound growth calculator. See what investing a set amount every month can grow into over 10 to 40 years at different return rates.', [['What is compound growth?', 'Earning returns on your past returns, so your money grows faster the longer it stays invested.'], ['What return should I assume?', 'Many people use 6% to 8% a year for a stock-heavy portfolio. Lower numbers are more conservative.'], ['Does it include taxes and fees?', 'No. It is a simple estimate. Use the fee and tax drag calculators to see those effects.']]],
};
const TKEY = { divtax: 'divtax', backtest: 'backtest', overlap: 'overlap', freedom: 'freedom', drip: 'drip', income: 'income', retire: 'retire', yoc: 'yoc', taxdrag: 'taxdrag', fee: 'fee', growth: 'growth' };
for (const [sl, key, name, blurb, gslug] of TOOLS2) {
  const gd = GUIDES.find(g => g.slug === gslug);
  const [st, sd, sf] = TOOL_SEO[sl] || [name, blurb, []];
  const ld = [{ '@context': 'https://schema.org', '@type': 'WebApplication', name, description: sd, applicationCategory: 'FinanceApplication', operatingSystem: 'Any', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, url: `${SITE}/tools/${sl}`, publisher: { '@type': 'Organization', name: 'EverythingETFs', url: SITE } }, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: 'Tools', item: SITE + '/tools' }, { '@type': 'ListItem', position: 3, name, item: `${SITE}/tools/${sl}` }] }];
  if (sf.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: sf.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  write(`tools/${sl}/index.html`, page({ art: key, title: `${st} | EverythingETFs`, desc: sd, canon: `/tools/${sl}`, ld: JSON.stringify(ld) },
    `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/tools">Tools</a> › ${esc(name)}</div><span class="lbadge">Free tool · no signup</span><h1>${esc(name)}</h1><p>${esc(blurb)}</p></div></div>
<div class="w" style="margin-top:26px"><div class="lay lay2"><div><div class="card"><div class="tool" data-tool="${key}" style="border:0;padding:0;margin:0"></div></div>
${sf.length ? `<div class="card" style="margin-top:22px"><h2 style="font-size:22px">${esc(name)}: quick answers</h2><div class="faq">${sf.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></div>` : ''}
${gd ? `<div class="card" style="margin-top:22px"><h3>Learn the basics</h3><p style="color:#56625B">${esc(gd.desc)}</p><a class="k" href="/guides/${gd.slug}" style="display:inline-flex">Read: ${esc(gd.title)} →</a></div>` : ''}
<p class="fine">Calculators are educational estimates, not financial or tax advice. Data may be delayed or inaccurate.</p></div>
<div class="side"><div class="card"><h3>More free tools</h3><div class="tmini">${TOOLS2.filter(t => t[0] !== sl).map(t => `<a href="/tools/${t[0]}"><i>${TG(t[1])}</i><span>${t[2]}</span></a>`).join('')}</div></div>${proAd('s')}</div></div></div>`));
}
// the old quiz URL now points people to the tools hub
write('tools/which-etf-quiz/index.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Free ETF tools | EverythingETFs</title><meta name="robots" content="noindex"><link rel="canonical" href="${SITE}/tools"><meta http-equiv="refresh" content="0; url=/tools"></head><body><a href="/tools">Free ETF tools</a></body></html>`);
{
  const TGRP = [
    ['Research tools', 'Find, value and compare funds.', [['/advanced-screener', 'screener', 'Advanced Screener', 'Filter every ETF by 50+ metrics: total return, yield, price decay, grade and holdings.'], ['/value', 'value', 'ETF Value Tool', 'Is it cheap, fair or expensive? Today’s price against each fund’s own fair value line.'], ['/compare', 'compare', 'Compare ETFs', 'Line up as many as 10 funds side by side on returns, yield, fees and grade.'], ['/tools/etf-overlap-checker', 'overlap', 'ETF overlap checker', 'See which stocks your ETFs share and how much they overlap.'], ['/tools/etf-backtester', 'backtest', 'ETF backtester', 'What $10,000 became, dividends included, against any other fund.'], ['/upcoming-etfs', 'upcoming', 'Upcoming ETFs', 'Every new ETF filed with the SEC, before it starts trading.']]],
    ['Income calculators', 'See what your ETFs pay and how it grows.', [['/tools/dividend-income-calculator', 'income', 'Dividend income calculator', 'Pick any ETF and see the paycheck it pays today and later.'], ['/tools/drip-calculator', 'drip', 'DRIP calculator', 'Reinvesting dividends vs. taking the cash, side by side.'], ['/tools/yield-on-cost-calculator', 'yoc', 'Yield on cost calculator', 'What your original purchase yields now and in the future.'], ['/tools/dividend-freedom-calculator', 'freedom', 'Dividend freedom calculator', 'How many years until your dividends cover your monthly bills.']]],
    ['Taxes, fees and planning', 'Keep more of what you earn.', [['/tools/dividend-tax-calculator', 'divtax', 'Dividend tax calculator', 'Federal tax on qualified and ordinary dividends for 2024 to 2026.'], ['/tools/tax-drag-calculator', 'taxdrag', 'Tax drag calculator', 'What dividend taxes cost you in taxable vs. Roth accounts.'], ['/tools/fee-calculator', 'fee', 'Fee calculator', 'What an expense ratio really costs over decades.'], ['/tools/retirement-income-calculator', 'retire', 'Retirement income calculator', 'How big a portfolio you need, and whether you are on track.'], ['/tools/compound-growth-calculator', 'growth', 'Compound growth calculator', 'What steady monthly investing can grow into.']]],
    ['Your stuff', 'Save funds and get answers.', [['/watchlist', 'watch', 'My watchlist', 'Star funds and track them in one place, saved in your browser.'], ['/ask', 'ask', 'Ask a question', 'Type any ETF question and get the answer from our guides.']]],
  ];
  const all = TGRP.flatMap(g => g[2]);
  // The advertise page is a standalone media kit kept in scripts/advertise-page.html (same layout on every site in the network).
  if (fs.existsSync('scripts/advertise-page.html')) write('advertise/index.html', fs.readFileSync('scripts/advertise-page.html', 'utf8').split('G-EVERYTHINGGA').join(GA));
  write('tools/index.html', page({ title: 'Free ETF Tools and Calculators (2026) | EverythingETFs', desc: `${all.length} free ETF tools: advanced screener, fair value tool, overlap checker, backtester, dividend income, DRIP, dividend tax and retirement calculators. No signup.`, canon: '/tools', ld: JSON.stringify({ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Free ETF tools', itemListElement: all.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t[2], url: SITE + t[0] })) }) },
  `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Tools</div><span class="lbadge">${all.length} tools · all free</span><h1>Free ETF tools</h1><p>Screen, value, compare and plan with real fund data. No signup, no paywall.</p><div class="hst"><div><b>${N.toLocaleString()}</b><span>ETFs in every tool</span></div><div><b>Daily</b><span>data refresh</span></div><div><b>$0</b><span>always free</span></div></div></div></div>
<div class="w" style="margin-top:34px">${TGRP.map(([h, sub, items], gi) => `<div class="sec" style="margin-top:${gi ? 44 : 0}px"><div class="sh" style="text-align:left"><h2>${h}</h2><p>${sub}</p></div><div class="tg2">${items.map(([u, k, t, d]) => `<a class="tgc" href="${u}"><div class="tgv">${TG(k)}</div><div class="tgb"><b>${t}</b><p>${d}</p><span>Open →</span></div></a>`).join('')}</div></div>`).join('')}<div class="bar" style="margin:44px 0 10px"><div><b>Want more? 13 more free ETF sites from our network</b><p>Weekly and monthly payers, total returns, dividend calculators, space and robotics ETFs.</p></div><a class="k" href="/network">See our ETF sites</a></div></div>`));
}
// network directory: every other site in the Dividend Empire network
const NET_GROUPS = [['income', 'Income ETF lists'], ['research', 'Research and data'], ['calc', 'Calculators and tool finders'], ['themes', 'Theme ETF sites'], ['portfolio', 'Real portfolio']];
const NET = [
  { s: 'topdividendetfs', n: 'TopDividendETFs', d: 'topdividendetfs.com', g: 'income', c: '#1A3C34', tag: 'Dividend ETFs', one: 'The top 100 dividend ETFs, ranked and updated daily.', what: 'A hand-picked list of the best dividend ETFs with yield, price decay and a grade for every fund. Readers vote for their favorite fund each week.', pts: ['Top 100 dividend ETFs in one sortable table', 'Yield, price decay and grades, updated daily', 'Weekly community vote for the top fund'], who: 'Income investors who want one trusted shortlist instead of thousands of funds.' },
  { s: 'weeklyetfs', n: 'WeeklyETFs', d: 'weeklyetfs.com', g: 'income', c: '#001F3D', tag: 'Weekly payers', one: 'Every ETF that pays you every single week.', what: 'The full list of weekly dividend ETFs ranked by yield, with price decay and total return next to each one so you can see what the payout really costs.', pts: ['100+ weekly dividend ETFs ranked by yield', 'Price decay and total return for every fund', 'Free weekly dividend calculator'], who: 'Investors building a weekly paycheck from ETFs.' },
  { s: 'monthlyetfs', n: 'MonthlyETFs', d: 'monthlyetfs.com', g: 'income', c: '#30776C', tag: 'Monthly payers', one: 'The top monthly dividend ETFs in one place.', what: 'A curated list of ETFs that pay monthly, with dividend yield, fund size and price decay, plus filters to narrow the list fast.', pts: ['Curated monthly dividend ETF list', 'Yield, AUM and price decay columns', 'Filters for yield and price decay'], who: 'Anyone who wants income that lines up with monthly bills.' },
  { s: 'topdividendetfspro', n: 'TopDividendETFsPRO', d: 'topdividendetfspro.com', g: 'research', c: '#12423A', tag: 'Premium terminal', one: 'Every critical dividend ETF metric in one dashboard.', what: 'The premium version of TopDividendETFs: yields, tax treatment, expense ratios, total returns and price decay for the market\'s top dividend ETFs, ranked, sortable and refreshed every day.', pts: ['Advanced filtering across every metric', 'Tax treatment and expense ratios side by side', 'Total return and price decay, updated daily'], who: 'Serious dividend investors who are tired of digging through fund websites.' },
  { s: 'etftotalreturns', n: 'ETFTotalReturns', d: 'etftotalreturns.com', g: 'research', c: '#0B2B22', tag: 'Total return', one: 'What an ETF really made, with dividends included.', what: 'Total returns and annualized returns for top ETFs, with a scorecard for each fund and head-to-head matchup pages that settle which fund actually won.', pts: ['Total and annualized returns for top ETFs', 'A scorecard page for every fund', 'Head-to-head ETF matchups and a compare tool'], who: 'Investors who care about the full return, not only the yield.' },
  { s: 'topetfs', n: 'TopETFs', d: 'topetfs.com', g: 'research', c: '#0E1A2B', tag: 'News and research', one: 'ETF stories and income math in plain English.', what: 'An ETF research hub with daily stories on income, weekly-pay and growth ETFs, backed by live yields, total returns, a screener and interactive calculators.', pts: ['Daily plain-English ETF stories', 'Live yields and total returns', 'Screener, ETF 101 and calculators'], who: 'Readers who want the story behind the numbers.' },
  { s: 'growthetfs', n: 'GrowthETFs', d: 'growthetfs.com', g: 'research', c: '#16382C', tag: 'Growth ETFs', one: 'The best growth ETFs, hand-picked and compared.', what: 'A curated list of growth-focused ETFs with a swipe tool to sort through them quickly and a watchlist builder to save the ones you like.', pts: ['Curated list of top growth ETFs', 'Swipe tool to find funds you like', 'Watchlist builder and fund breakdowns'], who: 'Long-term investors focused on growing their balance.' },
  { s: 'dividendprojection', n: 'DividendProjection', d: 'dividendprojection.com', g: 'calc', c: '#101418', tag: 'Dividend calculator', one: 'See what your dividend income could look like in 20 years.', what: 'A dividend calculator that projects your monthly income for 150+ dividend ETFs using live yields, with reinvesting, taxes and income goals built in.', pts: ['Projections for 150+ dividend ETFs', 'Live yields, updated daily', 'Reinvesting, taxes and income goals'], who: 'Anyone asking how much they need to invest to live on dividends.' },
  { s: 'topdividendtools', n: 'TopDividendTools', d: 'topdividendtools.com', g: 'calc', c: '#14251D', tag: 'Tool directory', one: 'Find the right tool for your dividend portfolio.', what: 'A directory of dividend trackers, screeners, calculators and research platforms. Every listing is reviewed, and the community ranks them daily.', pts: ['Dividend trackers, screeners and calculators', 'Reviewed listings, ranked by the community', 'Free to browse and free to submit a tool'], who: 'Investors shopping for a tracker or research tool.' },
  { s: 'topspaceetfs', n: 'TopSpaceETFs', d: 'topspaceetfs.com', g: 'themes', c: '#120B2E', tag: 'Space ETFs', one: 'The best space and aerospace ETFs, ranked and explained.', what: 'Every space and aerospace ETF tracked in one place: live prices, returns, holdings, fees and fund providers, updated daily.', pts: ['Every space and aerospace ETF tracked', 'Prices, returns, holdings and fees', 'Rankings and plain-English explainers'], who: 'Investors who want exposure to the space economy.' },
  { s: 'robotetfs', n: 'RobotETFs', d: 'robotetfs.com', g: 'themes', c: '#1B2A22', tag: 'Robotics ETFs', one: 'Every robotics and automation ETF in one place.', what: 'All the U.S.-listed robotics, humanoid and physical AI ETFs side by side, with assets, fees, yields and live prices, plus long-form guides on what each fund holds.', pts: ['Every robotics and humanoid ETF compared', 'Assets, fees, yields and live prices daily', 'Deep-dive guides and fund comparisons'], who: 'Investors following robots, humanoids and automation.' },
  { s: 'photonicsetfs', n: 'PhotonicsETFs', d: 'photonicsetfs.com', g: 'themes', c: '#05070E', tag: 'Photonics ETFs', one: 'Every photonics ETF, ranked and explained.', what: 'Lasers, optics and fiber are the layer under the AI trade. This site tracks every dedicated photonics ETF with assets, expense ratios, launch dates and prices.', pts: ['Every dedicated photonics ETF', 'Assets, fees, launch dates and prices', 'Guides on lasers, optics and AI interconnect'], who: 'Investors looking past chips to the optics behind AI.' },
  { s: 'devoteddividend', n: 'DevotedDividend', d: 'devoteddividend.com', g: 'portfolio', c: '#0F2A1E', tag: 'Real portfolio', one: 'The real dividend portfolio of a full-time dividend investor.', what: 'Benjie, the founder of this network, shares his own dividend holdings and the income they pay, updated frequently and free to view.', pts: ['Real holdings, shown for free', 'Dividend income by year, month, week and day', 'Updated frequently'], who: 'Anyone who wants to see how a real income portfolio is built.' }
];
{
  const EXT = '<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5h7v7M15 5 6 14"/></svg>';
  const CSS = `<style>
.nwf{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 24px}
.nwf a{padding:9px 16px;border-radius:99px;background:#fff;border:1px solid #E1E9E4;font-weight:700;font-size:14px;color:#0F1A14;transition:background .15s,color .15s}
.nwf a:hover{background:#E3F5EA}.nwf a.on{background:#0F1A14;color:#fff;border-color:#0F1A14}
.nwg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}
.nwc{background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 14px 34px rgba(15,26,20,.07);display:flex;flex-direction:column;transition:transform .22s,box-shadow .22s}
.nwc:hover{transform:translateY(-5px);box-shadow:0 28px 56px rgba(15,26,20,.14)}
.nwi{display:block;position:relative;padding:16px 16px 0;background:var(--c);overflow:hidden}
.nwi img{display:block;width:100%;height:auto;aspect-ratio:16/10;object-fit:cover;object-position:top;border-radius:12px 12px 0 0;box-shadow:0 -6px 30px rgba(0,0,0,.35);transition:transform .35s}
.nwc:hover .nwi img{transform:translateY(-4px) scale(1.02)}
.nwi span{position:absolute;left:14px;top:14px;background:rgba(255,255,255,.94);color:#0F1A14;font-size:11.5px;font-weight:800;border-radius:99px;padding:5px 11px;z-index:2;box-shadow:0 4px 12px rgba(0,0,0,.2)}
.nwb{padding:18px 20px 20px;display:flex;flex-direction:column;flex:1}
.nwb h3{font-size:20px;letter-spacing:-.02em}.nwb h3 small{display:block;font-size:12.5px;color:#13804A;font-weight:700;letter-spacing:0;margin-top:2px}
.nwb p{color:#56625B;font-size:14.5px;line-height:1.55;margin-top:8px;flex:1}
.nwa{display:flex;gap:10px;align-items:center;margin-top:16px;flex-wrap:wrap}
.nwv{display:inline-flex;align-items:center;gap:7px;background:#0F1A14;color:#fff!important;font-weight:700;font-size:14px;border-radius:99px;padding:10px 16px;transition:background .15s}
.nwv:hover{background:#13804A}
.nwm{font-weight:700;font-size:14px;color:#13804A}
.nwd{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:26px;align-items:start}
.nwd .nwshot{border-radius:24px;padding:22px 22px 0;background:var(--c);overflow:hidden;box-shadow:0 24px 60px rgba(15,26,20,.18);display:block}
.nwd .nwshot img{display:block;width:100%;height:auto;border-radius:14px 14px 0 0;box-shadow:0 -8px 40px rgba(0,0,0,.4)}
.nwd .card h2{font-size:24px;letter-spacing:-.03em}.nwd .card p{color:#56625B;line-height:1.6;margin-top:10px}
.nwd ul.nwl{list-style:none;margin:16px 0 0;padding:0;display:grid;gap:10px}
.nwd ul.nwl li{display:flex;gap:10px;font-size:15px;line-height:1.45;margin:0;padding:0}
.nwd ul.nwl li::before{content:'';flex:none;width:20px;height:20px;border-radius:50%;margin-top:1px;background:#20B26B url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M5.5 10.5l3 3 6-7' fill='none' stroke='%23fff' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/20px}
.nwbig{display:inline-flex;align-items:center;gap:9px;background:#FFD54A;color:#0F1A14!important;font-weight:800;border-radius:99px;padding:14px 22px;font-size:16px;margin-top:20px;box-shadow:0 10px 26px rgba(255,213,74,.35);transition:transform .15s}
.nwbig:hover{transform:translateY(-2px)}
.nwwho{background:#F6FAF7;border-radius:16px;padding:14px 16px;margin-top:16px;font-size:14.5px;color:#56625B;line-height:1.55}.nwwho b{color:#0F1A14}
@media(max-width:1100px){.nwg{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:900px){.nwd{grid-template-columns:minmax(0,1fr)}}
@media(max-width:640px){.nwg{grid-template-columns:minmax(0,1fr)}}
</style>`;
  const card = x => `<div class="nwc"><a class="nwi" style="--c:${x.c}" href="https://${x.d}/" target="_blank" rel="noopener" aria-label="Visit ${x.n}"><span>${x.tag}</span><img src="/assets/network/${x.s}.jpg" alt="${x.n} homepage" width="720" height="450" loading="lazy"></a><div class="nwb"><h3><a href="https://${x.d}/" target="_blank" rel="noopener">${x.n}</a><small>${x.d}</small></h3><p>${x.one}</p><div class="nwa"><a class="nwv" href="https://${x.d}/" target="_blank" rel="noopener">Visit site ${EXT}</a><a class="nwm" href="/network/${x.s}">What's inside →</a></div></div></div>`;
  const filt = on => `<div class="nwf"><a href="/network"${on === 'all' ? ' class="on"' : ''}>All ${NET.length} sites</a>${NET_GROUPS.map(([k, t]) => `<a href="/network/type/${k}"${on === k ? ' class="on"' : ''}>${t}</a>`).join('')}</div>`;
  const hero = (crumb, badge, h1, p) => `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb">${crumb}</div><span class="lbadge">${badge}</span><h1>${h1}</h1><p>${p}</p></div></div>`;
  const ld = list => JSON.stringify({ '@context': 'https://schema.org', '@type': 'ItemList', name: 'ETF and dividend sites in our network', itemListElement: list.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.n, url: 'https://' + x.d + '/' })) });
  write('network/index.html', page({ title: `More Free ETF Tools: ${NET.length} Sites From the EverythingETFs Network`, desc: `${NET.length} free ETF and dividend sites from the team behind EverythingETFs: weekly and monthly payers, total returns, dividend calculators, space, robotics and photonics ETFs.`, canon: '/network', ld: ld(NET) },
    `${CSS}${hero('<a href="/">Home</a> › More tools', `${NET.length} sites · one network`, 'More ETF tools from our network', 'EverythingETFs covers every fund. These sister sites each go deep on one thing, from weekly payers to dividend calculators. All built by the same team.')}
<div class="w" style="margin-top:30px">${filt('all')}<div class="nwg">${NET.map(card).join('')}</div></div>`));
  for (const [k, t] of NET_GROUPS) {
    const list = NET.filter(x => x.g === k);
    write(`network/type/${k}/index.html`, page({ title: `${t}: ${list.length} ${list.length === 1 ? 'Site' : 'Sites'} From the EverythingETFs Network`, desc: `${t} from the team behind EverythingETFs: ${list.map(x => x.n).join(', ')}.`, canon: `/network/type/${k}`, ld: ld(list) },
      `${CSS}${hero(`<a href="/">Home</a> › <a href="/network">More tools</a> › ${t}`, `${list.length} ${list.length === 1 ? 'site' : 'sites'}`, t, `${list.map(x => x.n).join(', ')}. Built by the same team as EverythingETFs.`)}
<div class="w" style="margin-top:30px">${filt(k)}<div class="nwg">${list.map(card).join('')}</div></div>`));
  }
  NET.forEach((x, i) => {
    const more = [...NET.filter(y => y.g === x.g && y !== x), ...NET.filter(y => y.g !== x.g)].slice(0, 3);
    write(`network/${x.s}/index.html`, page({ title: `${x.n}: ${x.one.replace(/\.$/, '')} | EverythingETFs Network`, desc: `${x.what}`.slice(0, 158), canon: `/network/${x.s}` },
      `${CSS}${hero(`<a href="/">Home</a> › <a href="/network">More tools</a> › ${x.n}`, x.tag, x.n, x.one)}
<div class="w" style="margin-top:30px"><div class="nwd"><a class="nwshot" style="--c:${x.c}" href="https://${x.d}/" target="_blank" rel="noopener"><img src="/assets/network/${x.s}.jpg" alt="${x.n} homepage" width="720" height="450"></a>
<div class="card"><h2>What it does</h2><p>${x.what}</p><ul class="nwl">${x.pts.map(p => `<li>${p}</li>`).join('')}</ul><div class="nwwho"><b>Best for:</b> ${x.who}</div><a class="nwbig" href="https://${x.d}/" target="_blank" rel="noopener">Visit ${x.d} ${EXT}</a></div></div>
<div class="sh" style="text-align:left;margin-top:54px"><h2 style="font-size:28px">More from the network</h2></div><div class="nwg">${more.map(card).join('')}</div>
<p style="margin-top:22px"><a href="/network" style="font-weight:700;color:#13804A">See all ${NET.length} sites →</a></p></div>`));
  });
  globalThis.NET_PAGES = ['/network', ...NET_GROUPS.map(g => '/network/type/' + g[0]), ...NET.map(x => '/network/' + x.s)];
}
// glossary
{
  const letters = [...new Set(GLOSS.map(x => x.t.replace(/^[0-9(]+/, '')[0].toUpperCase()))].sort();
  for (const x of GLOSS) {
    const gd = x.g ? GUIDES.find(g => g.slug === x.g) : null;
    const rel = GLOSS.filter(y => y !== x && (y.g && y.g === x.g)).slice(0, 6);
    write(`glossary/${x.s}/index.html`, page({ title: `What Is ${x.t}? ETF Glossary | EverythingETFs`, desc: x.d.slice(0, 155), canon: `/glossary/${x.s}`, ld: JSON.stringify({ '@context': 'https://schema.org', '@type': 'DefinedTerm', name: x.t, description: x.d, inDefinedTermSet: SITE + '/glossary' }) },
      `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/glossary">Glossary</a> › ${esc(x.t)}</div><h1>${esc(x.t)}</h1><p class="gdef">${esc(x.d)}</p></div></div>
<div class="w" style="margin-top:26px">${gd ? `<div class="card"><h3>Learn more</h3><p style="color:#56625B">${esc(gd.desc)}</p><a class="k" href="/guides/${gd.slug}" style="display:inline-flex">Read: ${esc(gd.title)} →</a></div>` : ''}
${rel.length ? `<div class="card" style="margin-top:22px"><h3>Related terms</h3><div class="gterms">${rel.map(y => `<a href="${gl(y)}"><b>${esc(y.t)}</b><small>${esc(y.d)}</small></a>`).join('')}</div></div>` : ''}
<p style="margin-top:22px"><a href="/glossary">← All ${GLOSS.length} terms</a> · <a href="/ask">Ask a question</a></p></div>`));
  }
  write('glossary/index.html', page({ title: `ETF Glossary: ${GLOSS.length} Investing Terms in Plain English | EverythingETFs`, desc: `Plain-English definitions of ${GLOSS.length} ETF and dividend terms, from expense ratio and NAV to return of capital and wash sales.`, canon: '/glossary', ld: JSON.stringify({ '@context': 'https://schema.org', '@type': 'DefinedTermSet', name: 'EverythingETFs Glossary', hasDefinedTerm: GLOSS.map(x => ({ '@type': 'DefinedTerm', name: x.t, description: x.d, url: SITE + gl(x) })) }) },
    `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Glossary</div><h1>ETF glossary</h1><p>${GLOSS.length} investing terms in plain English. Tap any term for more.</p><div class="msrch vs" style="margin-top:18px"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="glq" placeholder="Filter terms…" aria-label="Filter glossary"></div></div></div>
<div class="w" style="margin-top:26px"><div class="pills" style="position:sticky;top:8px;z-index:3">${letters.map(l => `<a href="#g-${l}">${l}</a>`).join('')}</div>
${letters.map(l => `<div class="card glet" id="g-${l}" style="margin-top:18px"><h2 style="font-size:24px">${l}</h2><div class="gterms">${GLOSS.filter(x => x.t.replace(/^[0-9(]+/, '')[0].toUpperCase() === l).map(x => `<a href="${gl(x)}" data-gt="${esc(x.t.toLowerCase() + ' ' + x.d.toLowerCase())}"><b>${esc(x.t)}</b><small>${esc(x.d)}</small></a>`).join('')}</div></div>`).join('')}</div>
<script>document.getElementById('glq').addEventListener('input',function(){var q=this.value.toLowerCase();document.querySelectorAll('[data-gt]').forEach(function(a){a.style.display=!q||a.dataset.gt.indexOf(q)>-1?'':'none'});document.querySelectorAll('.glet').forEach(function(c){c.style.display=[].some.call(c.querySelectorAll('[data-gt]'),function(a){return a.style.display!=='none'})?'':'none'})});</script>`));
}
// ask
{
  const ASKS = ['How are dividends taxed in 2026?', 'What is return of capital?', 'Is SCHD a good ETF?', 'How much do I need to retire on dividends?', 'What is a covered call ETF?', 'Roth IRA contribution limit', 'What is price decay?', 'How do I buy my first ETF?', 'Best monthly dividend ETFs', 'What is an expense ratio?', 'VOO vs SPY', 'Wash sale rule'];
  write('ask/index.html', page({ title: 'Ask Any ETF Question | EverythingETFs', desc: 'Type any question about ETFs, dividends, taxes or retirement accounts and get a plain-English answer from our guides, glossary and tools.', canon: '/ask' },
    `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Ask</div><h1>Ask any ETF question</h1><p>Type it the way you'd say it. We'll pull the best answer from ${GUIDES.length} guides, ${GLOSS.length} glossary terms, our tools and every fund page.</p>
<div id="askbox"><div class="msrch vs big"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="askq" placeholder="e.g. how are covered call ETFs taxed?" aria-label="Ask a question" autofocus></div>
<div class="pills" style="margin-top:14px">${ASKS.map(q => `<button type="button" data-ask="${esc(q)}">${esc(q)}</button>`).join('')}</div></div></div></div>
<div class="w" style="margin-top:26px"><div id="askres"></div><p class="fine" style="margin-top:18px">Answers are educational, not financial or tax advice.</p></div>`));
}
// guide topic pages
for (const [name, blurb] of G_SECTIONS) {
  const a = GUIDES.filter(g => g.section === name); if (!a.length) continue; const sl = slug(name);
  const others = G_SECTIONS.filter(([n]) => n !== name && GUIDES.some(g => g.section === n));
  write(`guides/topic/${sl}/index.html`, page({ title: `${name}: ${a.length} Free ETF Guides in Plain English | EverythingETFs`, desc: `${blurb} ${a.length} free guides: ${a.slice(0, 3).map(g => g.title.split(':')[0]).join(', ')} and more.`.slice(0, 158), canon: `/guides/topic/${sl}`, ld: JSON.stringify([{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${name} guides`, url: `${SITE}/guides/topic/${sl}`, hasPart: a.map(g => ({ '@type': 'Article', headline: g.title, url: `${SITE}/guides/${g.slug}` })) }, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: 'Guides', item: SITE + '/guides' }, { '@type': 'ListItem', position: 3, name, item: `${SITE}/guides/topic/${sl}` }] }]) },
    `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/guides">Guides</a> › ${name}</div><span class="lbadge">${a.length} guides · ${a.reduce((t, g) => t + readMin(g.html), 0)} min total</span><h1>${name}</h1><p>${blurb}</p></div></div>
<div class="w" style="margin-top:30px"><div class="lay lay2"><div><ol class="gtl">${a.map((g, i) => `<li><a href="/guides/${g.slug}" data-gslug="${g.slug}"><i>${i + 1}</i><div><b>${esc(g.title)}</b><p>${esc(g.desc)}</p><small>${readMin(g.html)} min read</small></div><em>→</em></a></li>`).join('')}</ol></div>
<div class="side"><div class="card askmini"><b>Have a question?</b><form action="/ask"><input name="q" placeholder="Ask anything about ETFs…" aria-label="Ask a question"><button>Ask</button></form></div>
<div class="card"><h3>More topics</h3><div class="tmini">${others.map(([n]) => `<a href="/guides/topic/${slug(n)}"><i>${heroArtSvg(SEC_ART[slug(n)] || 'learn')}</i><span>${n}</span></a>`).join('')}</div></div>${proAd('s')}</div></div></div>`));
}
// guides hub
{
  const total = GUIDES.length;
  const card = g => `<a class="card gcardl" href="/guides/${g.slug}" data-gslug="${g.slug}" data-gq="${esc((g.title + ' ' + g.desc + ' ' + (g.section || '')).toLowerCase())}"><span class="gt">${esc(g.tag || g.section)}</span><b>${esc(g.title)}</b><p>${esc(g.desc)}</p><small>${readMin(g.html)} min read</small></a>`;
  const startList = START_ORDER.map(s => GUIDES.find(g => g.slug === s)).filter(Boolean);
  write('guides/index.html', page({ title: `ETF Guides for Beginners: ${total} Free Plain-English Guides | EverythingETFs`, desc: `${total} free, plain-English ETF guides: what an ETF is, how dividends and taxes work (2024 to 2026), Roth IRAs, every ETF type, plus ${TOOLS2.length} calculators and a ${GLOSS.length}-term glossary.`, canon: '/guides' },
    `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Guides</div><h1>Learn ETFs, start to finish</h1><p>${total} plain-English guides, ${TOOLS2.length} free calculators and a ${GLOSS.length}-term glossary. No finance degree needed. I didn't have one either.</p>
<div class="msrch vs big"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="gq" placeholder="Search guides, or ask a question…" aria-label="Search guides"></div>
<div class="pills" style="margin-top:14px">${G_SECTIONS.filter(([n]) => GUIDES.some(g => g.section === n)).map(([n]) => `<a href="/guides/topic/${slug(n)}">${n}</a>`).join('')}<a href="/tools">Tools</a><a href="/glossary">Glossary</a><a href="/ask">Ask a question</a></div></div></div>
<div class="w" style="margin-top:30px">
<div class="card path"><div class="sh2"><h2 style="font-size:24px">Start here: your first ETF in ${startList.length} steps</h2><span class="gprog" data-gprog="${startList.length}"></span></div><ol class="pathl">${startList.map((g, i) => `<li><a href="/guides/${g.slug}" data-gslug="${g.slug}"><i>${i + 1}</i><div><b>${esc(g.title)}</b><small>${esc(g.desc)}</small></div></a></li>`).join('')}</ol></div>
<div class="sec" style="margin-top:40px"><div class="sh2"><h2 style="font-size:26px">Free calculators and tools</h2><a href="/tools">All tools →</a></div><div class="tlg">${TOOLS2.slice(0, 8).map(t => `<a href="/tools/${t[0]}"><b>${t[2]}</b><p>${t[3]}</p><span>Open →</span></a>`).join('')}</div></div>
<div id="gnores" class="card" style="display:none;margin-top:30px"><p>No guide matches that yet. <a id="gaskl" href="/ask">Ask it as a question →</a></p></div>
<div class="sec" style="margin-top:46px"><div class="sh" style="text-align:left"><h2>Browse guides by topic</h2><p>Each topic has its own page, with every guide in reading order.</p></div><div class="gtop">${G_SECTIONS.map(([name, blurb]) => { const a = GUIDES.filter(g => g.section === name); return a.length ? `<a class="gtc" href="/guides/topic/${slug(name)}"><i>${heroArtSvg(SEC_ART[slug(name)] || 'learn')}</i><div><b>${name}</b><p>${blurb}</p><span>${a.length} guides →</span></div></a>` : ''; }).join('')}</div></div>
<div class="sec gsec" id="gall" style="margin-top:46px;display:none"><div class="sh2"><h2 style="font-size:26px">Matching guides</h2></div><div class="three" style="margin-top:16px">${GUIDES.map(card).join('')}</div></div>
<div class="card" style="margin-top:46px"><div class="sh2"><h2 style="font-size:24px">Glossary: ${GLOSS.length} terms</h2><a href="/glossary">See them all →</a></div><div class="pills">${GLOSS.filter(x => x.g).slice(0, 40).map(x => `<a href="${gl(x)}">${esc(x.t)}</a>`).join('')}</div></div></div>
<script>(function(){var q=document.getElementById('gq');q.addEventListener('input',function(){var v=q.value.toLowerCase().trim(),n=0;document.querySelectorAll('[data-gq]').forEach(function(a){var ok=!v||v.split(/\\s+/).every(function(w){return a.dataset.gq.indexOf(w)>-1});a.style.display=ok?'':'none';if(ok)n++});document.getElementById('gall').style.display=v&&n?'':'none';document.getElementById('gnores').style.display=v&&!n?'':'none';document.getElementById('gaskl').href='/ask?q='+encodeURIComponent(q.value)});q.addEventListener('keydown',function(e){if(e.key==='Enter'){location.href='/ask?q='+encodeURIComponent(q.value)}})})();</script>`));
}
// site-wide search index (predictive search + /ask)
{
  const idx = [];
  for (const g of GUIDES) { idx.push({ y: 'Guide', t: g.title, u: '/guides/' + g.slug, d: g.desc, a: (g.html.match(/<p class="lead">([\s\S]*?)<\/p>/) || [])[1]?.replace(/<[^>]+>/g, '') || g.desc, k: (g.section || '') + ' ' + (g.tag || ''), w: 1.2 }); for (const [q, a] of (g.faq || [])) idx.push({ y: 'Answer', t: q, u: '/guides/' + g.slug, d: a, a, w: 1.3 }); }
  for (const x of GLOSS) idx.push({ y: 'Term', t: x.t, u: gl(x), d: x.d, a: x.d, w: 1.1 });
  for (const t of TOOLS2) idx.push({ y: 'Tool', t: t[2], u: '/tools/' + t[0], d: t[3], a: t[3], k: 'calculator tool', w: 1.15 });
  [['Advanced ETF screener', '/advanced-screener', 'Filter every ETF by 55+ metrics.'], ['ETF value tool', '/value', 'Is an ETF cheap, fair or expensive today?'], ['Upcoming ETFs', '/upcoming-etfs', 'Every new ETF filed with the SEC.'], ['Delisted ETFs', '/delisted-etfs', 'Every ETF that closed and stopped trading in the last 180 days.'], ['This week in ETFs', '/this-week', 'Grade changes, dividend raises and cuts, new launches.'], ['Top-rated ETFs', '/top-rated', 'Every ETF graded A+ to F.'], ['ETF issuers directory', '/issuers', 'Every fund family and its funds.'], ['Compare ETFs', '/compare', 'Up to four funds side by side.'], ['How we grade ETFs', '/methodology', 'The EverythingETFs Grade methodology.']].forEach(([t, u, d]) => idx.push({ y: 'Page', t, u, d, a: d, w: 1 }));
  for (const f of (globalThis.DL_ALL || [])) idx.push({ y: 'Delisted', s: f.t, t: `${f.t}: ${f.n} (delisted)`, u: '/delisted-etfs/' + f.t.toLowerCase(), d: `Closed ${f.dl}. No longer trades.`, a: `${f.n} (${f.t}) closed on ${f.dl} and no longer trades on a U.S. exchange.`, k: 'delisted closed liquidated ' + f.iss, w: 0.8 });
  for (const th of THEME_PAGES) idx.push({ y: 'List', t: `Best ${th.name}`, u: '/best/' + th.slug, d: th.intro, a: th.intro, k: th.name, w: 1.1 });
  for (const p of POSTS) idx.push({ y: 'Blog', t: p.title, u: '/blog/' + p.slug, d: p.desc || '', a: p.desc || '', w: 0.9 });
  for (const e of ALL.filter(e => (e.aum || 0) >= 2e8 || e.pop).sort((a, b) => (b.aum || 0) - (a.aum || 0)).slice(0, 900)) idx.push({ y: 'ETF', s: e.s, t: `${e.s}: ${e.name}`, u: '/etf/' + e.s.toLowerCase(), d: `${CAT_NAME[e.c]}. ${e.y ? `Yield ${e.y.toFixed(2)}%. ` : ''}${e.g ? `Grade ${e.g}. ` : ''}${e.er != null ? `Fee ${(+e.er).toFixed(2)}%.` : ''}`, a: `${esc(e.name)} is ${/^[AEIOU]/.test(CAT_NAME[e.c]) ? 'an' : 'a'} ${CAT_NAME[e.c].toLowerCase()} ETF${e.y ? ` yielding ${e.y.toFixed(2)}%` : ''}${e.g ? `, graded ${e.g} by EverythingETFs` : ''}.`, w: 1 });
  for (const [k, [a, b]] of VS) if ((a.aum || 0) + (b.aum || 0) > 2e10) idx.push({ y: 'Compare', t: `${a.s} vs ${b.s}`, u: '/vs/' + k, d: `${a.name} vs ${b.name}`, a: `Side-by-side scorecard of ${a.s} and ${b.s}.`, w: 1 });
  fs.writeFileSync(OUT + '/data/site-index.json', JSON.stringify(idx));
  console.log('site index', idx.length);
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
  write(`blog/${p.slug}/index.html`, page({ live: p.live, title: p.title + ' | EverythingETFs', desc: p.desc, canon: `/blog/${p.slug}`, img: p.img || '/assets/og.jpg', ld: JSON.stringify({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.desc, datePublished: p.date, author: AUTHOR, publisher: { '@type': 'Organization', name: 'EverythingETFs', url: SITE } }) },
    `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › ${p.live ? '<a href="/rankings">Rankings</a>' : '<a href="/blog">Blog</a>'}${p.ticker ? ` › <a href="/etf/${p.ticker.toLowerCase()}">${p.ticker}</a>` : ''}</div><span class="gt">${esc(p.tag || 'ETF of the Day')}</span><h1>${esc(p.title)}</h1><p>${esc(p.desc)}</p><div class="byl"><span class="av">B</span><span>By <a href="/about">Benjie</a> · ${p.live ? 'Updated ' + UPD : pDate(p.date)} · ${p.live ? 'live data' : readMin(p.html) + ' min read'}</span></div></div></div>
<div class="w" style="margin-top:30px"><div class="lay lay2"><article class="card prose guide">${p.live ? fill(p.html) : midInsert(fill(p.html), nlInline())}</article>
<div class="side">${p.ticker ? snap(p.ticker) : ''}<div class="nlc"><b>Get 7 free ETF picks</b><p>One email, our favorite ETFs for growth and income.</p><form data-ml="blog"><input type="email" placeholder="you@email.com" aria-label="Email"><button>Send</button></form></div>
${more.length ? `<div class="card"><h3>More from the blog</h3><div class="rows">${more.map(x => `<div><a href="/blog/${x.slug}" style="font-weight:600">${esc(x.title)}</a></div>`).join('')}</div></div>` : ''}
${proAd('s')}</div></div></div>`));
}
for (const L of LISTS) {
  for (let pg = 2; pg <= L.pages; pg++) {
    const from = (pg - 1) * L.PER + 1, to = Math.min(L.count, pg * L.PER);
    write(`blog/${L.slug}/page/${pg}/index.html`, page({ live: true, title: `${L.title}: #${from} to #${to} (Page ${pg}) | EverythingETFs`, desc: `${L.desc} Page ${pg}: funds ranked #${from} to #${to} of ${L.count}.`, canon: `/blog/${L.slug}/page/${pg}`, img: L.img },
      `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › <a href="/rankings">Rankings</a> › <a href="/blog/${L.slug}">${esc(L.title)}</a> › Page ${pg}</div><span class="lbadge">Live list · updated ${UPD}</span><h1>${esc(L.title)}</h1><p>Page ${pg} of ${L.pages}: funds ranked #${from} to #${to} out of ${L.count}. Start with the <a href="/blog/${L.slug}" style="color:#9FE7BE">top 30 and how we built the list</a>.</p></div></div>
<div class="w" style="margin-top:30px"><div class="lay lay2"><article class="card prose guide"><h2>#${from} to #${to}</h2>${L.tableFor(pg)}${L.pager(pg)}<h2>How we built this list</h2><p>${L.how}</p><p style="color:#8A948E;font-size:13px">Past performance does not guarantee future results. For education only. Not financial advice.</p></article>
<div class="side"><div class="card"><h3>More live rankings</h3><div class="rows">${LISTS.filter(x => x !== L).map(x => `<div><a href="/blog/${x.slug}" style="font-weight:600">${esc(x.title)}</a></div>`).join('')}</div></div>${proAd('s')}</div></div></div>`));
  }
}
const rkCards = `<div class="rkg">${LISTS.map(L => `<a class="rkc" href="/blog/${L.slug}"><span class="rkl"><i></i>Live list · ${L.count} funds</span><b>${esc(L.title)}</b>${L.top ? `<div class="rk1"><em>#1</em><strong>$${L.top.s}</strong><small>${L.row(L.top)[0].replace(/<[^>]+>/g, '')}</small></div>` : ''}<span class="rkgo">See the ranking →</span></a>`).join('')}</div>`;
write('rankings/index.html', page({ title: `Live ETF Rankings: ${LISTS.length} Lists Updated Every Trading Day | EverythingETFs`, desc: 'Live ETF rankings built from real data: best performing ETFs of all time, funds that beat the S&P 500, high yield with no price decay, best covered call ETFs and more.', canon: '/rankings', ld: JSON.stringify({ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Live ETF rankings', itemListElement: LISTS.map((L, i) => ({ '@type': 'ListItem', position: i + 1, name: L.title, url: `${SITE}/blog/${L.slug}` })) }) },
  `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Rankings</div><span class="lbadge">Live · updated ${UPD}</span><h1>Live ETF rankings</h1><p>${LISTS.length} rankings rebuilt from real data every trading day. Each one goes hundreds of funds deep, so you can see where any ETF lands.</p></div></div>
<div class="w" style="margin-top:30px">${rkCards}<div class="sec" style="margin-top:44px"><div class="sh" style="text-align:left"><h2>Hand-picked lists by theme</h2><p>Dividend, growth, AI, space and more, each ranked by our weekly grade.</p></div><div class="pills">${THEME_PAGES.map(th => `<a href="/best/${th.slug}">${th.name}</a>`).join('')}</div></div></div>`));
write('blog/index.html', page({ title: 'The EverythingETFs Blog: One ETF Broken Down Every Day', desc: 'One ETF broken down every day by a real investor: what it owns, what it pays, how it has held up and whether I would own it.', canon: '/blog' },
  `<div class="hero rank">${blobs('a')}${nav()}<div class="w ph"><div class="crumb"><a href="/">Home</a> › Blog</div><span class="lbadge">A new post every morning</span><h1>The EverythingETFs blog</h1><p>One ETF a day, broken down the way I'd explain it to a friend: what it owns, what it pays and what would make me pause.</p></div></div>
<div class="w" style="margin-top:30px">
${DAILY.length ? `<a class="card blead" href="/blog/${DAILY[0].slug}"><span class="gt">${esc(DAILY[0].tag || 'ETF of the Day')} · ${pDate(DAILY[0].date)}</span><h2>${esc(DAILY[0].title)}</h2><p>${esc(DAILY[0].desc)}</p><span class="b2" style="display:inline-block;margin-top:14px">Read it →</span></a>
<div class="three" style="margin-top:22px">${DAILY.slice(1).map(p => `<a class="card gcardl" href="/blog/${p.slug}"><span class="gt">${p.ticker ? '$' + p.ticker + ' · ' : ''}${pDate(p.date)}</span><h3>${esc(p.title)}</h3><p>${esc(p.desc)}</p></a>`).join('')}</div>` : ''}
<div class="bar" style="margin-top:40px"><div><b>Looking for the live rankings?</b><p>Best performing ETFs, funds that beat the S&amp;P 500 and more.</p></div><a class="k" href="/rankings">See all rankings</a></div></div>`));



write('assets/nav.js', 'window.EE_NAV=' + JSON.stringify(globalThis.NAVSUB || {}) + ';');
write('assets/ic.svg', `<svg xmlns="http://www.w3.org/2000/svg">${Object.entries(SI).map(([k, v]) => `<symbol id="${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${v}</symbol>`).join('')}</svg>`);
/* ---------------- 404, robots, sitemap, CNAME ---------------- */
write('404.html', page({ title: 'Page not found | EverythingETFs', desc: 'Page not found.', canon: '/404' }, `<div class="hero" style="padding-bottom:80px">${blobs('b')}${nav()}<div class="hc"><h1 class="big">Lost in the ETF universe</h1><p class="lede">That page doesn't exist. Try searching for a fund.</p><div class="bs"><input data-search placeholder="Search any ETF" aria-label="Search ETFs"><button class="k">Search</button></div></div></div>`));
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
write('CNAME', 'everythingetfs.com\n');
const today = new Date().toISOString().slice(0, 10);
const urls = ['/', ...(globalThis.NET_PAGES || []), '/etfs', '/this-week', ...[...VS.keys()].map(k => '/vs/' + k), '/advanced-screener', '/upcoming-etfs', ...(globalThis.UP_PAGES || []), ...(globalThis.DL_PAGES || []), '/best', ...THEME_PAGES.map(t => '/best/' + t.slug), '/value', '/value/how-it-works', ...VALUED.map(e => '/value/' + e.s.toLowerCase()), '/top-rated', '/methodology', '/categories', '/issuers', '/new-etfs', '/compare', '/guides', ...G_SECTIONS.filter(([n]) => GUIDES.some(g => g.section === n)).map(([n]) => '/guides/topic/' + slug(n)), '/blog', '/rankings', ...(globalThis.TRC_PAGES || []), ...['a', 'b', 'c', 'd', 'f'].flatMap(k => Array.from({ length: (globalThis.GR_PAGES || {})[k] || 0 }, (_, i) => `/top-rated/grade/${k}${i ? '/page/' + (i + 1) : ''}`)), '/watchlist', '/about', '/advertise', '/privacy', '/terms', ...POSTS.map(p => '/blog/' + p.slug), ...LISTS.flatMap(L => Array.from({ length: Math.max(0, L.pages - 1) }, (_, k) => `/blog/${L.slug}/page/${k + 2}`)), ...Array.from({ length: Math.max(0, (globalThis.UPL_PAGES || 1) - 1) }, (_, k) => `/upcoming-etfs/page/${k + 2}`), ...CAT_ORDER.map(c => '/category/' + c), ...ISS_LIST.map(([n]) => '/issuer/' + issSlug[n]), ...GUIDES.map(g => '/guides/' + g.slug), '/tools', ...TOOLS2.map(t => '/tools/' + t[0]), '/glossary', ...GLOSS.map(x => '/glossary/' + x.s), '/ask', ...ALL.map(e => '/etf/' + e.s.toLowerCase())];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${cu(u)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.mkdirSync(OUT + '/assets', { recursive: true });
fs.cpSync('assets', OUT + '/assets', { recursive: true });
console.log('share images', ogCount); console.log('built', fundCount, 'fund pages,', ISS_LIST.length, 'issuers,', N, 'etfs');
