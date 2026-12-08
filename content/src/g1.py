# New beginner guides (part 1). Each: slug, section, tag, title, desc, html
G = []
def add(slug, section, tag, title, desc, html): G.append(dict(slug=slug, section=section, tag=tag, title=title, desc=desc, date='2026-12-08', html=html))

BASKET = '''<figure class="ig"><svg viewBox="0 0 640 260" role="img" aria-label="One ETF share holds a basket of many companies">
<rect x="20" y="70" width="170" height="120" rx="22" fill="#13804A"/><text x="105" y="122" fill="#fff" font-size="22" font-weight="800" text-anchor="middle">1 share</text><text x="105" y="150" fill="#d9f5e4" font-size="15" text-anchor="middle">of an S&amp;P 500 ETF</text>
<path d="M200 130 H270" stroke="#0F1A14" stroke-width="3" marker-end="url(#ar)"/><defs><marker id="ar" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#0F1A14"/></marker></defs>
<g font-size="13" font-weight="700" text-anchor="middle">
<rect x="285" y="20" width="100" height="44" rx="12" fill="#E3F5EA"/><text x="335" y="47">Apple</text>
<rect x="395" y="20" width="100" height="44" rx="12" fill="#E3F5EA"/><text x="445" y="47">Microsoft</text>
<rect x="505" y="20" width="110" height="44" rx="12" fill="#E3F5EA"/><text x="560" y="47">Nvidia</text>
<rect x="285" y="78" width="100" height="44" rx="12" fill="#E3F5EA"/><text x="335" y="105">Amazon</text>
<rect x="395" y="78" width="100" height="44" rx="12" fill="#E3F5EA"/><text x="445" y="105">JPMorgan</text>
<rect x="505" y="78" width="110" height="44" rx="12" fill="#E3F5EA"/><text x="560" y="105">Costco</text>
<rect x="285" y="136" width="100" height="44" rx="12" fill="#E3F5EA"/><text x="335" y="163">Visa</text>
<rect x="395" y="136" width="100" height="44" rx="12" fill="#E3F5EA"/><text x="445" y="163">Walmart</text>
<rect x="505" y="136" width="110" height="44" rx="12" fill="#E3F5EA"/><text x="560" y="163">Coca-Cola</text>
<rect x="285" y="194" width="330" height="44" rx="12" fill="#0F1A14"/><text x="450" y="221" fill="#fff">+ about 490 more companies</text></g></svg>
<figcaption>Buy one share, own a sliver of hundreds of companies. That is the whole idea.</figcaption></figure>'''

add('what-is-an-etf', 'Start here', 'Basics', 'What Is an ETF? The Plain-English Guide',
'How exchange-traded funds work, why investors love them, and what to check before you buy one.', f'''
<p class="lead">An ETF, or exchange-traded fund, is a basket of investments that trades on the stock market like a single stock. Buy one share and you own a small slice of everything inside it: hundreds of stocks, a pile of bonds, gold, or a strategy run by a fund manager.</p>
{BASKET}
<p>When I started investing about a decade ago, I didn't have a finance background. I didn't know what a ticker was. ETFs were the thing that made it click for me, because they let me own a piece of the whole market without having to pick the winners myself. There are now {{N}} of them listed in the U.S., and you can browse every one in the <a href="/etfs">ETF Directory</a>.</p>
<h2>How an ETF works</h2>
<p>A fund company, called the <em>issuer</em> (Vanguard, iShares, Schwab and so on), creates the ETF and decides what it holds. Most ETFs follow an index, like the S&amp;P 500. Others are actively managed, or follow a strategy like selling covered calls for income.</p>
<p>Because ETFs trade on an exchange, their price moves all day. You can buy or sell them in any brokerage account, just like a stock.</p>
<h2>Why so many people use ETFs</h2>
<div class="cards3"><div><b>Instant diversification</b><p>One share can spread your money across hundreds of companies.</p></div><div><b>Low cost</b><p>Many index ETFs charge a few hundredths of a percent a year.</p></div><div><b>Easy to trade</b><p>They trade all day, and many brokers sell fractional shares.</p></div></div>
<p>They also tend to be tax-friendly. Because of how ETF shares are created and redeemed behind the scenes, they usually pass along fewer capital gains than mutual funds.</p>
<h2>The main types of ETFs</h2>
<ul><li><a href="/category/core">Core index ETFs</a> track broad markets like the S&amp;P 500.</li>
<li><a href="/category/dividend">Dividend ETFs</a> hold companies that pay dividends.</li>
<li><a href="/category/option-income">Covered call ETFs</a> sell options to generate extra income.</li>
<li><a href="/category/bonds">Bond ETFs</a> hold Treasuries, corporate bonds or cash-like T-bills.</li>
<li><a href="/category/tech-ai">Tech and AI</a>, <a href="/category/international">international</a>, <a href="/category/crypto">crypto</a> and many more. See <a href="/categories">every category</a>.</li></ul>
<h2>What to check before you buy</h2>
<ol><li><b>What it holds.</b> Two funds with similar names can own very different things.</li><li><b>The fee.</b> The expense ratio comes out of your return every year. Our <a href="/guides/expense-ratios-explained">fee calculator</a> shows how much it adds up.</li><li><b>Total return, not just yield.</b> A big payout means little if the share price keeps sinking.</li><li><b>Its grade.</b> Every fund page shows its <a href="/methodology">EverythingETFs Grade</a>, which rolls returns, risk, income, cost, taxes and liquidity into one letter.</li></ol>
<div class="next"><b>Next step:</b> <a href="/guides/where-to-buy-etfs">Where do you actually buy an ETF?</a></div>''')

add('where-to-buy-etfs', 'Start here', 'Getting started', 'Where Do You Buy ETFs? A Step-by-Step Guide',
'You buy ETFs through a brokerage account. Here is how to pick one, open it, fund it and place your first order.', '''
<p class="lead">You buy ETFs through a brokerage account, the same kind of account you'd use to buy a stock. You can open one online in about 15 minutes, usually with no minimum and no commission on ETF trades.</p>
<figure class="ig"><div class="steps"><div><i>1</i><b>Pick a broker</b><p>A big, low-cost online broker is fine for most people.</p></div><div><i>2</i><b>Choose the account</b><p>Regular brokerage, Roth IRA or traditional IRA.</p></div><div><i>3</i><b>Add money</b><p>Link your bank and transfer cash in.</p></div><div><i>4</i><b>Search the ticker</b><p>Type the ETF's symbol, like $VOO or $SCHD.</p></div><div><i>5</i><b>Place the order</b><p>Pick how many shares (or dollars) and submit.</p></div></div><figcaption>The whole process, start to finish.</figcaption></figure>
<h2>Step 1: Pick a brokerage</h2>
<p>Most of the big online brokers now charge $0 to trade U.S. ETFs. When I compare them, I look at four things:</p>
<ul><li><b>No account minimum and $0 ETF trades.</b> This is standard now. If a broker charges commissions on ETFs, keep looking.</li><li><b>Fractional shares.</b> Lets you invest by dollar amount, like $50 into an ETF that costs $600 a share.</li><li><b>Automatic investing and dividend reinvestment.</b> These two features do more for your long-term results than anything flashy.</li><li><b>The account types you need.</b> Make sure it offers a Roth IRA if you qualify for one.</li></ul>
<h2>Step 2: Choose the right account type</h2>
<table class="t2"><thead><tr><th>Account</th><th>Good for</th><th>Taxes</th></tr></thead><tbody>
<tr><td><b>Roth IRA</b></td><td>Long-term retirement money</td><td>You put in after-tax money. Growth and qualified withdrawals in retirement are tax-free.</td></tr>
<tr><td><b>Traditional IRA</b></td><td>Retirement money, tax break today</td><td>Contributions may be deductible. You pay tax when you withdraw.</td></tr>
<tr><td><b>Regular brokerage</b></td><td>Anything, any time</td><td>No limits or withdrawal rules. You pay tax on dividends and on gains when you sell.</td></tr></tbody></table>
<p>IRAs have yearly contribution limits and rules about withdrawals, so check the current IRS limits or ask a tax professional. For high-income funds like covered call ETFs, holding them in an IRA can make a big difference. More on that in <a href="/guides/how-etf-taxes-work">how ETF taxes work</a>.</p>
<h2>Step 3: Fund the account</h2>
<p>Link your checking account and transfer money in. Transfers usually take one to three business days. Many brokers let you set up an automatic transfer every payday, which is the single best habit I ever built.</p>
<h2>Step 4: Find your ETF</h2>
<p>Every ETF has a ticker, a short code like $VOO, $SCHD or $QQQ. Search it in your broker's app. If you're still deciding, use our <a href="/etfs">directory</a>, the <a href="/top-rated">top-rated list</a> or the <a href="/compare">compare tool</a> first.</p>
<h2>Step 5: Place the order</h2>
<p>You'll choose between a <b>market order</b> (buy right now at the current price) and a <b>limit order</b> (buy only at your price or better). For big, busy ETFs during market hours, a market order is usually fine. For smaller ETFs, use a limit order. We cover this in <a href="/guides/how-to-buy-your-first-etf">how to buy your first ETF</a>.</p>
<h2>Common first-timer mistakes</h2>
<ul><li>Buying in the first few minutes after the market opens, when prices can jump around.</li><li>Leaving cash sitting uninvested after the transfer lands.</li><li>Forgetting to turn on dividend reinvestment, if you want it.</li><li>Checking the price every day. Long-term investing works best when you let it work.</li></ul>
<div class="next"><b>Next step:</b> <a href="/guides/how-to-buy-your-first-etf">Placing your first ETF order, the right way</a></div>''')

add('how-to-buy-your-first-etf', 'Start here', 'Getting started', 'How to Buy Your First ETF: Orders, Shares and Timing',
'Market vs. limit orders, fractional shares, when to trade and what the bid-ask spread is, explained simply.', '''
<p class="lead">To buy your first ETF, search its ticker in your brokerage app, choose a dollar amount or number of shares, pick a limit or market order, and submit. Here is what each of those choices actually means.</p>
<h2>Shares or dollars?</h2>
<p>If your broker offers <b>fractional shares</b>, you can buy by dollar amount: $100 buys a fraction of a share. That means you can put every dollar to work right away. If not, you buy whole shares, and the price per share decides how many you can afford.</p>
<h2>Market order vs. limit order</h2>
<table class="t2"><thead><tr><th></th><th>Market order</th><th>Limit order</th></tr></thead><tbody>
<tr><td><b>What it does</b></td><td>Buys right away at the best available price</td><td>Buys only at your price or better</td></tr>
<tr><td><b>Good for</b></td><td>Huge, heavily traded ETFs during market hours</td><td>Smaller ETFs, volatile days, or when you want control</td></tr>
<tr><td><b>Risk</b></td><td>You might pay a bit more than you expected</td><td>The order might not fill</td></tr></tbody></table>
<p>My rule: if I'm not sure, I use a limit order set right at or a few cents above the current ask price. It almost always fills, and I never get surprised.</p>
<h2>The bid-ask spread, the hidden cost</h2>
<figure class="ig"><svg viewBox="0 0 640 140" role="img" aria-label="Bid and ask prices with the spread between them"><rect x="40" y="60" width="560" height="14" rx="7" fill="#EDF2EF"/><rect x="250" y="56" width="140" height="22" rx="11" fill="#9ADDB6"/><circle cx="250" cy="67" r="12" fill="#13804A"/><circle cx="390" cy="67" r="12" fill="#0F1A14"/><text x="250" y="40" text-anchor="middle" font-size="15" font-weight="700">Bid $49.98</text><text x="250" y="112" text-anchor="middle" font-size="13" fill="#56625B">best price buyers offer</text><text x="390" y="40" text-anchor="middle" font-size="15" font-weight="700">Ask $50.02</text><text x="390" y="112" text-anchor="middle" font-size="13" fill="#56625B">best price sellers want</text><text x="320" y="132" text-anchor="middle" font-size="13" font-weight="700" fill="#13804A">the spread: $0.04</text></svg><figcaption>You buy at the ask and sell at the bid. The gap is a small cost every time you trade.</figcaption></figure>
<p>Big ETFs like $VOO often have a spread of a penny. Tiny ETFs can have spreads of 0.5% or more, which is like paying an extra fee every time you trade. Every fund page on this site shows a <b>Trading and liquidity</b> score inside its grade, so you can spot this before you buy.</p>
<h2>When to trade</h2>
<ul><li><b>Avoid the first and last 15 minutes</b> of the trading day (9:30 to 9:45 a.m. and 3:45 to 4 p.m. Eastern), when spreads can be wider.</li><li><b>Skip pre-market and after-hours</b> trading for ETFs. Fewer people are trading, so spreads get wider.</li><li><b>Don't try to time the perfect day.</b> If you're investing for years, a few cents either way won't matter. Consistency will.</li></ul>
<h2>After you buy</h2>
<ol><li>Decide whether to <b>reinvest dividends</b> automatically. If you're building wealth, reinvesting is the default I'd pick.</li><li>Set up <b>automatic investments</b> if your broker offers them.</li><li>Bookmark the fund's page here to track its grade, payouts and returns.</li></ol>
<div class="next"><b>Next step:</b> <a href="/guides/dollar-cost-averaging">Investing a little every month: dollar-cost averaging</a></div>''')
