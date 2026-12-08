from gx import add, save, NOTE, nxt
S='ETF types'
def t(slug, tag, title, desc, html, faq=()): add(slug, S, tag, title, desc, html, faq)

t('sp-500-etfs-explained','Core','S&P 500 ETFs Explained: VOO vs SPY vs IVV vs SPLG',
'What an S&P 500 ETF owns, why the big ones are nearly identical, and the small differences in fees, trading and structure.', f'''
<p class="lead">An S&amp;P 500 ETF owns the 500 largest U.S. companies in proportion to their size. Because they all track the same index, the big ones (<a href="/etf/voo">$VOO</a>, <a href="/etf/spy">$SPY</a>, <a href="/etf/ivv">$IVV</a>) deliver nearly the same returns. The differences are fees, trading costs and structure.</p>
<h2>What actually differs</h2>
<ul><li><b>Fee</b>: a few hundredths of a percent; it matters over decades.</li><li><b>Share price</b>: lower-priced versions are easier to buy if your broker lacks fractional shares.</li><li><b>Trading volume</b>: $SPY is the most traded ETF on earth, favored by traders and options users.</li><li><b>Structure</b>: $SPY is a unit investment trust and can't reinvest dividends between payouts or lend securities, a tiny drag versus the others.</li></ul>
<p>See them head to head: <a href="/vs/spy-vs-voo">$VOO vs $SPY</a>, <a href="/vs/ivv-vs-voo">$IVV vs $VOO</a>, and all of them ranked in <a href="/best/sp-500-etfs">the best S&amp;P 500 ETFs</a>.</p>
<p>The S&amp;P 500 is the benchmark our grades compare most stock funds against, because it's what you get by doing nothing fancy.</p>
{nxt('total-market-etfs','Total market ETFs')}''',
[('What is the best S&P 500 ETF?','VOO, IVV and SPLG are the lowest-cost choices for buy-and-hold investors; SPY is favored by traders. Returns are nearly identical.')])

t('total-market-etfs','Core','Total Stock Market ETFs: Own the Whole U.S. Market in One Fund',
'How total market ETFs differ from S&P 500 funds, why the returns are so similar, and when the extra small companies matter.', f'''
<p class="lead">A total stock market ETF like <a href="/etf/vti">$VTI</a> owns nearly every publicly traded U.S. company, thousands of stocks, from Apple down to tiny companies. Because big companies dominate by weight, it behaves very much like an S&amp;P 500 fund, with a small extra slice of mid and small caps.</p>
<p>Which is better? Over long periods the difference has been small. Total market gives slightly broader diversification; S&amp;P 500 funds are a touch more concentrated in the largest companies. Either is a great core holding. Compare: <a href="/vs/voo-vs-vti">$VOO vs $VTI</a>.</p>
{nxt('dividend-etfs-explained','Dividend ETFs explained')}''')

t('dividend-etfs-explained','Income','Dividend ETFs Explained: High Yield, Dividend Growth and Quality',
'The main styles of dividend ETFs, how they pick stocks, and how to choose between yield today and growth tomorrow.', f'''
<p class="lead">Dividend ETFs hold companies selected for their dividends. They come in a few styles, and the style matters more than the label: a "high dividend" fund behaves very differently from a "dividend growth" fund.</p>
<table class="t2"><thead><tr><th>Style</th><th>Picks</th><th>Typical yield</th><th>Examples</th></tr></thead><tbody>
<tr><td><b>Dividend growth</b></td><td>Long records of raising payouts</td><td>1.5% to 2%</td><td>$VIG, $DGRO</td></tr>
<tr><td><b>Quality + yield</b></td><td>Strong fundamentals and above-average yield</td><td>3% to 4%</td><td>$SCHD</td></tr>
<tr><td><b>High dividend</b></td><td>The highest yielders, sometimes screened</td><td>3% to 5%</td><td>$VYM, $HDV</td></tr>
<tr><td><b>Aristocrats</b></td><td>S&amp;P 500 companies with 25+ years of raises</td><td>2% to 2.5%</td><td>$NOBL</td></tr></tbody></table>
<p>See them ranked in <a href="/best/dividend-etfs">the best dividend ETFs</a> and dig into <a href="/guides/dividend-growth-investing">dividend growth investing</a>.</p>
{nxt('growth-etfs-explained','Growth ETFs explained')}''')

t('growth-etfs-explained','Growth','Growth ETFs Explained: What You Own and What to Watch',
'How growth ETFs pick stocks, why they lean so heavily on tech, and how to compare them on fees, concentration and long-term returns.', f'''
<p class="lead">Growth ETFs own companies whose sales and earnings are growing faster than the market. In practice that means heavy weights in technology and a handful of mega-cap names. They've been some of the best performers of the past decade, with bigger swings along the way.</p>
<h2>What to compare</h2>
<ul><li><b>Five-year total return vs. the S&amp;P 500</b>: plenty of growth funds charge more and still lag.</li><li><b>Top-10 concentration</b>: some funds are 50%+ in ten stocks.</li><li><b>Fee</b>: broad growth funds like <a href="/etf/vug">$VUG</a> and <a href="/etf/schg">$SCHG</a> cost a few hundredths of a percent.</li></ul>
<p>Ranked: <a href="/best/growth-etfs">the best growth ETFs</a> and <a href="/best/nasdaq-100-etfs">Nasdaq-100 ETFs</a>.</p>
{nxt('international-etfs-explained','International ETFs')}''')

t('international-etfs-explained','Global','International ETFs Explained: Developed vs. Emerging Markets',
'What international ETFs hold, the difference between developed and emerging markets, currency effects and how much to own.', f'''
<p class="lead">International ETFs hold companies outside the U.S. Developed-market funds focus on places like Europe, Japan and Canada; emerging-market funds on places like China, India, Taiwan and Brazil. All-in-one funds like <a href="/etf/vxus">$VXUS</a> hold both.</p>
<ul><li><b>Diversification</b>: international stocks don't always move with U.S. stocks.</li><li><b>Currency</b>: when the dollar weakens, foreign holdings are worth more in dollars (and vice versa).</li><li><b>Taxes</b>: foreign withholding on dividends, partly recoverable via the <a href="/guides/foreign-tax-credit-international-etfs">foreign tax credit</a>.</li></ul>
<p>How much to own is a personal call; many investors hold 0% to 40% of stocks internationally. Ranked: <a href="/best/international-etfs">the best international ETFs</a>.</p>
{nxt('reit-etfs-explained','REIT ETFs')}''')

t('reit-etfs-explained','Income','REIT ETFs Explained: Real Estate Income Without Being a Landlord',
'How REIT ETFs work, why they pay high dividends, why rates move them, and how their dividends are taxed.', f'''
<p class="lead">REITs (real estate investment trusts) own properties like apartments, warehouses, data centers and cell towers. They must pay out most of their taxable income, which is why REIT ETFs like <a href="/etf/vnq">$VNQ</a> have above-average yields.</p>
<ul><li><b>Interest rates matter</b>: higher rates raise borrowing costs and make bonds more competitive, so REITs often fall when rates rise.</li><li><b>Taxes</b>: dividends are mostly ordinary income, partly offset by the <a href="/guides/section-199a-reit-dividends">199A deduction</a>. Many hold REIT funds in an IRA.</li></ul>
<p>Ranked: <a href="/best/reit-etfs">the best REIT ETFs</a>.</p>
{nxt('sector-etfs-explained','Sector ETFs')}''')

t('sector-etfs-explained','Sectors','Sector ETFs Explained: Tech, Health Care, Energy and More',
'How sector ETFs slice the market into 11 sectors, why they are more volatile than broad funds, and how to use them without overdoing it.', f'''
<p class="lead">Sector ETFs hold companies from one part of the economy: technology, health care, financials, energy, utilities and so on. They let you tilt toward an area you believe in, but they're less diversified than a broad fund, so they swing more.</p>
<p>A useful habit: check a sector fund's top holdings. Tech funds can be 40%+ in a few companies. Also check whether the sector has actually beaten the S&amp;P 500 over five years; many haven't.</p>
<p>Explore: <a href="/best/healthcare-etfs">health care</a>, <a href="/best/energy-etfs">energy</a>, <a href="/best/financial-etfs">financials</a>, <a href="/best/utilities-etfs">utilities</a>, <a href="/best/semiconductor-etfs">semiconductors</a>.</p>
{nxt('thematic-etfs-explained','Thematic ETFs')}''')

t('thematic-etfs-explained','Themes','Thematic ETFs: AI, Robotics, Space and Other Big Ideas',
'How thematic ETFs work, why many lag the S&P 500 after the hype, and a checklist before you buy a theme.', f'''
<p class="lead">Thematic ETFs buy companies tied to a story: artificial intelligence, robotics, space, clean energy, cybersecurity, nuclear. Exciting themes attract money, and that's the risk: funds often launch near the peak of excitement.</p>
<h2>My checklist before buying a theme</h2>
<ol><li>Does it hold what the name says? Check the top 10.</li><li>How much does it overlap with $QQQ or $VOO you may already own?</li><li>What's the fee versus a broad fund?</li><li>Has it beaten the S&amp;P 500 over 3 to 5 years?</li><li>Size it like a side bet, not your core.</li></ol>
<p>Ranked themes: <a href="/best/ai-etfs">AI</a>, <a href="/best/robotics-etfs">robotics</a>, <a href="/best/space-etfs">space</a>, <a href="/best/cybersecurity-etfs">cybersecurity</a>, <a href="/best/nuclear-etfs">nuclear</a>. New theme funds show up first in <a href="/upcoming-etfs">upcoming ETFs</a>.</p>
{nxt('buffer-etfs-explained','Buffer ETFs')}''')

t('buffer-etfs-explained','Protection','Buffer ETFs (Defined Outcome) Explained: Protection Has a Price',
'How buffer ETFs limit losses with options, the cap on gains you give up, and why the start date matters.', f'''
<p class="lead">Buffer ETFs use options to absorb part of a market drop (say the first 10% or 15%) over a set period, usually a year. In exchange, your upside is capped. They're built for investors who want stock exposure with a cushion.</p>
<ul><li><b>Outcome period</b>: the buffer and cap apply from a specific start date. Buying mid-period gives you a different deal.</li><li><b>No dividends</b>: most track price only, so you give up the dividend yield too.</li><li><b>Fees</b>: usually 0.70% to 0.90%.</li></ul>
<p>Compare their total return with a plain index fund to see what the protection cost. Browse <a href="/category/buffer">buffer ETFs</a>.</p>
{nxt('bitcoin-etfs-explained','Bitcoin and crypto ETFs')}''')

t('bitcoin-etfs-explained','Crypto','Bitcoin and Crypto ETFs Explained: Spot vs. Futures',
'The difference between spot bitcoin ETFs and futures funds, why fees are the main difference between spot funds, and how to size crypto.', f'''
<p class="lead">Spot bitcoin ETFs like <a href="/etf/ibit">$IBIT</a> and <a href="/etf/fbtc">$FBTC</a> hold actual bitcoin with a custodian. Futures funds like <a href="/etf/bito">$BITO</a> hold bitcoin futures contracts, which can drift from bitcoin's price because of rolling costs.</p>
<ul><li>Spot funds holding the same coin should return nearly the same before fees, so compare fees: <a href="/vs/fbtc-vs-ibit">$IBIT vs $FBTC</a>.</li><li>Crypto is very volatile. Many investors keep it a small slice of their portfolio.</li><li>Income versions sell options on bitcoin funds for high yields with capped upside.</li></ul>
<p>Ranked: <a href="/best/bitcoin-etfs">the best bitcoin and crypto ETFs</a>.</p>
{nxt('gold-commodity-etfs','Gold and commodity ETFs')}''')

t('gold-commodity-etfs','Commodities','Gold and Commodity ETFs: Physical Metal vs. Futures',
'How physical gold ETFs and commodity futures funds work, the collectibles tax rate, and roll costs.', f'''
<p class="lead">Physical gold ETFs like <a href="/etf/gld">$GLD</a> and <a href="/etf/iau">$IAU</a> own gold bars in a vault. Broad commodity funds usually own futures contracts on oil, metals and crops.</p>
<ul><li><b>No income</b>: gold pays no dividend.</li><li><b>Taxes</b>: physical metal funds are taxed as collectibles (up to 28% on long-term gains). Some futures funds issue <a href="/guides/k1-etfs-mlp-commodity">K-1s</a>.</li><li><b>Roll costs</b>: futures funds can lag the spot price when they roll contracts.</li></ul>
<p>Ranked: <a href="/best/gold-etfs">the best gold and precious metals ETFs</a>.</p>
{nxt('t-bill-money-market-etfs','T-bill and money market ETFs')}''')

t('t-bill-money-market-etfs','Cash','T-Bill ETFs vs. Money Market Funds vs. Savings: Where to Park Cash',
'How T-bill ETFs like SGOV and BIL work, how their yields move with the Fed, and their state tax advantage.', f'''
<p class="lead">T-bill ETFs like <a href="/etf/sgov">$SGOV</a> and <a href="/etf/bil">$BIL</a> hold U.S. Treasury bills that mature within a few months. They pay monthly, their prices barely move, and their yields track short-term interest rates set by the Federal Reserve.</p>
<ul><li><b>State tax break</b>: Treasury interest is exempt from state income tax, a plus in high-tax states.</li><li><b>Yield changes</b>: when the Fed cuts rates, T-bill yields fall within weeks.</li><li><b>Not FDIC insured</b>, but backed by the U.S. government.</li></ul>
<p>Compare: <a href="/vs/bil-vs-sgov">$SGOV vs $BIL</a>, and see <a href="/guides/bond-etfs-explained">bond ETFs explained</a>.</p>
{nxt('single-stock-income-etfs','Single-stock income ETFs')}''')

t('single-stock-income-etfs','Income','Single-Stock Income ETFs: Huge Yields, Real Risks',
'How option income ETFs on one stock (like Tesla or NVIDIA) pay 30% to 100%+ yields, and why total return matters more than yield.', f'''
<p class="lead">Single-stock income ETFs sell options on one company, like Tesla, NVIDIA or MicroStrategy, to generate very high distributions, often 30% to 100%+ a year. The trade: you get little of the stock's upside, but most of its downside.</p>
<p>When the stock falls, the fund falls too. When the stock soars, the fund's gains are capped. Over time, many of these funds see their share prices decline even as they pay big checks. That's <a href="/guides/nav-erosion-price-decay">price decay</a>.</p>
<h2>If you own them</h2>
<ul><li>Judge them on total return, not yield. Compare to just owning the stock.</li><li>Keep position sizes small.</li><li>Expect payouts to swing week to week. That's normal for these funds.</li></ul>
<p>Read <a href="/guides/covered-call-etfs-explained">covered call ETFs explained</a> and check the <a href="/best/high-yield-etfs">safe high-yield list</a> for funds that held their value.</p>
{nxt('active-vs-passive-etfs','Active vs. passive ETFs')}''')

t('active-vs-passive-etfs','Basics','Active vs. Passive ETFs: Does a Manager Beat the Index?',
'The difference between index (passive) and actively managed ETFs, what the data says about beating the market, and how to judge an active fund.', f'''
<p class="lead">A passive ETF tracks an index by rule. An active ETF has managers picking holdings. Active ETFs have grown fast, but most actively managed funds have trailed their benchmark over long periods, largely because of fees.</p>
<h2>How to judge an active ETF</h2>
<ul><li>Its record against the right benchmark over 3 to 5+ years (our grade's performance pillar does exactly this).</li><li>How consistently it beats the benchmark, not just one great year.</li><li>Whether its fee is worth the difference.</li></ul>
{nxt('total-return-vs-price-return','Total return vs. price return')}''')
save()
