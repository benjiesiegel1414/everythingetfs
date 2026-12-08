from g2 import G, add

add('how-etf-taxes-work', 'Costs and taxes', 'Taxes', 'How ETF Taxes Work: Dividends, Capital Gains and IRAs',
'Qualified vs. ordinary dividends, capital gains, return of capital, and which ETFs fit best in an IRA. Explained simply.', '''
<p class="lead">ETFs can create taxes in two ways: the distributions they pay you each year, and the profit when you sell your shares. Inside an IRA or Roth IRA, neither is taxed while the money stays in the account. In a regular brokerage account, both can be.</p>
<p style="color:#8A948E;font-size:13px">This is general education, not tax advice. Rules change and everyone's situation is different, so check with a tax professional.</p>
<h2>1. Distributions</h2>
<table class="t2"><thead><tr><th>Type</th><th>Usually comes from</th><th>How it's usually taxed</th></tr></thead><tbody>
<tr><td><b>Qualified dividends</b></td><td>Most U.S. stock dividends held long enough</td><td>Lower long-term capital gains rates</td></tr>
<tr><td><b>Ordinary (non-qualified) dividends</b></td><td>Bond interest, REITs, most option income</td><td>Your regular income tax rate</td></tr>
<tr><td><b>Return of capital (ROC)</b></td><td>Some covered call and income funds</td><td>Not taxed when paid; it lowers your cost basis instead</td></tr>
<tr><td><b>Capital gains distributions</b></td><td>The fund selling holdings at a profit</td><td>Capital gains rates; rare for index ETFs</td></tr></tbody></table>
<p>Your broker sends a 1099 form early each year that breaks this down for you.</p>
<h2>2. Selling your shares</h2>
<p>If you sell for more than you paid, that profit is a capital gain. Held more than a year, it's a long-term gain with lower tax rates. Held a year or less, it's short-term and taxed like regular income.</p>
<h2>Why ETFs are usually tax-friendly</h2>
<p>Most ETFs rarely pay capital gains distributions. When big investors redeem shares, the fund can hand them stocks instead of selling, so gains don't build up inside the fund the way they can in a mutual fund.</p>
<h2>Where to hold which ETF</h2>
<div class="cards3"><div><b>Great in a taxable account</b><p>Broad stock index funds that pay mostly qualified dividends and rarely distribute gains.</p></div><div><b>Often better in an IRA or Roth</b><p>High-income funds: covered call ETFs, taxable bond funds and REIT funds, which mostly pay ordinary income.</p></div><div><b>Read the fine print</b><p>Commodity funds can issue K-1 forms, and physical gold funds can be taxed at collectibles rates.</p></div></div>
<p>Every fund on this site gets a <b>Tax efficiency</b> score inside its <a href="/methodology">EverythingETFs Grade</a>, so you can see at a glance which funds are taxed more gently.</p>
<div class="next"><b>Next step:</b> <a href="/guides/how-etf-dividends-work">How ETF dividends work</a></div>''')

add('bond-etfs-explained', 'Building wealth', 'Income', 'Bond ETFs Explained: Treasuries, T-Bills and Interest Rates',
'How bond ETFs work, why prices fall when rates rise, and the difference between T-bill, Treasury and corporate bond funds.', '''
<p class="lead">A bond ETF holds a basket of bonds, which are loans to governments or companies that pay interest. The ETF passes that interest to you, usually every month. Bond ETFs are usually steadier than stock ETFs, but their prices move with interest rates.</p>
<h2>The one rule to remember</h2>
<figure class="ig"><div class="seesaw"><div><b>Interest rates</b><span class="up">▲ go up</span></div><div class="pivot">⇄</div><div><b>Bond prices</b><span class="dn">▼ go down</span></div></div><figcaption>When rates rise, older bonds paying less become less valuable, so bond fund prices fall. The reverse happens when rates drop.</figcaption></figure>
<p>How much a fund moves depends on its <b>duration</b>, roughly the average time until its bonds pay back. A fund with a duration of 2 years might fall about 2% if rates rise 1 point. A fund with a duration of 17 years might fall about 17%. That is why long-term Treasury funds like $TLT swing so much more than short-term funds.</p>
<h2>The main kinds of bond ETFs</h2>
<table class="t2"><thead><tr><th>Type</th><th>What it holds</th><th>Rate risk</th></tr></thead><tbody>
<tr><td><b>T-bill / cash-like</b></td><td>U.S. Treasury bills maturing within a year</td><td>Very low</td></tr>
<tr><td><b>Intermediate Treasury</b></td><td>U.S. government bonds, about 3 to 10 years</td><td>Medium</td></tr>
<tr><td><b>Long-term Treasury</b></td><td>U.S. government bonds, 20+ years</td><td>High</td></tr>
<tr><td><b>Total bond market</b></td><td>A mix of government, corporate and mortgage bonds</td><td>Medium</td></tr>
<tr><td><b>Corporate and high-yield</b></td><td>Company debt; higher yield, more credit risk</td><td>Medium, plus default risk</td></tr>
<tr><td><b>Municipal</b></td><td>State and local bonds; income often federal tax-free</td><td>Medium</td></tr></tbody></table>
<p>Browse them all in <a href="/category/bonds">bond ETFs</a>, sorted by grade, yield or return.</p>
<h2>Who uses bond ETFs</h2>
<ul><li>People who need money in the next few years and can't afford a big drop.</li><li>Retirees who want steadier income.</li><li>Anyone parking cash: T-bill ETFs are a popular alternative to a savings account.</li></ul>
<div class="next"><b>Next step:</b> <a href="/guides/how-many-etfs-should-you-own">Putting it together: how many ETFs to own</a></div>''')

add('dividend-income-calculator', 'Building wealth', 'Income', 'How Much Dividend Income Can You Make? (Calculator)',
'Pick any ETF and an amount to see its yearly and monthly income, plus how reinvesting grows the paycheck over time.', '''
<p class="lead">Your dividend income is roughly your investment times the fund's yield. $50,000 in an ETF yielding 4% pays about $2,000 a year. Reinvest those payouts and both your share count and your income keep growing. Try any ETF below. It uses the live trailing yield from our database.</p>
<div class="tool" data-tool="income"></div>
<h2>Yield vs. growth: the trade-off</h2>
<p>A high yield pays more today, but very high-yield funds often see their share price shrink over time, which can shrink future payouts too. Lower-yield dividend growth funds pay less now but have historically raised their payouts year after year. I hold both kinds for exactly that reason: some income today, and income that keeps growing for later.</p>
<p>Before chasing a big number, check the fund's <b>Income quality</b> score in its grade. It looks at whether the price is holding up, whether payouts are growing and whether they've been cut.</p>
<h2>How much do you need to live off dividends?</h2>
<p>Work backwards: yearly expenses divided by yield. To make $40,000 a year at a 4% yield, you'd need about $1,000,000. At 3%, about $1,333,000. That's a big number, and it's why starting early and reinvesting matters so much.</p>
<p style="color:#8A948E;font-size:13px">Yields change, payouts aren't guaranteed, and the projection assumes a steady yield and payout growth for illustration only.</p>
<div class="next"><b>Next step:</b> <a href="/guides/how-etf-dividends-work">How ETF dividends actually get paid</a></div>''')

add('how-to-read-an-etf-page', 'Start here', 'Using this site', 'How to Read an ETF Page (and What Our Grade Means)',
'A quick tour of every number on an EverythingETFs fund page: yield, returns, payouts, grade and key facts.', '''
<p class="lead">Every one of our {N} ETF pages follows the same layout, so once you can read one, you can read them all. Here is what each part tells you and what I personally look at first.</p>
<h2>1. The header</h2>
<p>The ticker, full name, today's price and price change, and the <b>grade badge</b> next to the ticker. The pills under the name show the category, issuer, how often it pays and when it launched.</p>
<h2>2. The price chart and key returns</h2>
<ul><li><b>Dividend yield (TTM):</b> the last 12 months of payouts divided by today's price.</li><li><b>1-year price return:</b> how much the share price changed, not counting payouts.</li><li><b>3- and 5-year (per year):</b> the yearly average over longer stretches, which says far more than one year.</li></ul>
<h2>3. The EverythingETFs Grade</h2>
<p>One letter from A+ to F that rolls more than 25 measurements into seven pillars: performance against a benchmark, income quality, risk and downside protection, cost and value, tax efficiency, trading and liquidity, and size and flows. The bullets under the bars explain in plain English what's driving the grade. Full details are on the <a href="/methodology">methodology page</a>.</p>
<h2>4. Dividends by year</h2>
<p>Total payouts per share for each full calendar year. Rising bars mean a growing paycheck. Bars that shrink mean the payout has been falling, which is worth understanding before you buy.</p>
<h2>5. Key facts</h2>
<p>Total assets, expense ratio, payout frequency, issuer and exchange. If a fund is small and expensive, you'll see it here.</p>
<h2>What I check first</h2>
<ol><li>The 3- and 5-year returns <i>with</i> the yield, not the yield alone.</li><li>Whether the dividend bars are rising.</li><li>The expense ratio.</li><li>The grade bullets, to see what's helping and what's hurting.</li></ol>
<p>Try it on a popular fund like <a href="/etf/schd">$SCHD</a> or <a href="/etf/voo">$VOO</a>.</p>''')

ORDER_EXISTING = {'what-is-an-etf': 'Start here', 'how-etf-dividends-work': 'Building wealth', 'covered-call-etfs-explained': 'Income strategies', 'leveraged-etfs-explained': 'Advanced', 'how-to-choose-an-etf': 'Start here', 'etf-vs-mutual-fund': 'Start here'}

import json
old = json.load(open('/home/claude/ee/site/content/guides.json'))
new_slugs = {g['slug'] for g in G}
for o in old:
    if o['slug'] in new_slugs: continue
    o['section'] = ORDER_EXISTING.get(o['slug'], 'Start here')
    G.append(o)
for g in G:
    if g['slug'] == 'covered-call-etfs-explained': g['section'] = 'Income strategies'
json.dump(G, open('/home/claude/ee/site/content/guides.json', 'w'))
print(len(G), sorted({g['section'] for g in G}))
