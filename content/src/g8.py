from gx import add, save, NOTE, nxt
S='Reading the numbers'
def t(slug, tag, title, desc, html, faq=()): add(slug, S, tag, title, desc, html, faq)

t('total-return-vs-price-return','Metrics','Total Return vs. Price Return: The Number That Actually Matters',
'Why price charts hide dividends, how total return is calculated, and why it is the fairest way to compare income ETFs.', f'''
<p class="lead">Price return is how much the share price changed. Total return adds the dividends, assuming you reinvested them. For anything that pays a dividend, total return is the true scorecard; a price chart alone makes high-yield funds look worse than they are and hides when a big yield came out of your principal.</p>
<table class="t2"><thead><tr><th></th><th>Fund A</th><th>Fund B</th></tr></thead><tbody><tr><td>Price change over 5 years</td><td>+40%</td><td>-15%</td></tr><tr><td>Yield</td><td>1.5%</td><td>12%</td></tr><tr><td>Total return over 5 years (approx.)</td><td>+48%</td><td>+50%</td></tr></tbody></table>
<p style="font-size:13px;color:#8A948E">Illustration only.</p>
<p>Both funds roughly matched each other here, but in very different ways. Fund B paid you a lot while its price slid. Which one fits depends on whether you need income now. Every fund page here shows total return over 1 month to since launch, next to its benchmark.</p>
{nxt('nav-erosion-price-decay','NAV erosion and price decay')}''',
[('What is the difference between total return and price return?','Price return only counts the change in share price. Total return also includes dividends, assuming they were reinvested.')])

t('nav-erosion-price-decay','Metrics','NAV Erosion and Price Decay: When a Big Yield Eats Your Principal',
'What price decay is, why it happens in high-yield and option income ETFs, how to spot it and when it is acceptable.', f'''
<p class="lead">Price decay (or NAV erosion) is when a fund's share price steadily declines over time because it pays out more than it earns. You collect big distributions, but your shares are worth less each year. Your total wealth may grow slower than the yield suggests, or even shrink.</p>
<h2>How to spot it</h2>
<ul><li>A share price trending down for years while the fund keeps paying a high yield.</li><li>Total return far below the yield.</li><li>Payouts that shrink as the price shrinks (the yield stays high, but the dollars fall).</li></ul>
<p>The <b>5Y price /yr</b> column in the <a href="/advanced-screener?view=Income">advanced screener</a> shows this instantly, and the "Price decay check" preset finds high yielders with falling prices.</p>
<h2>Is it always bad?</h2>
<p>Not if you know what you're buying. Someone spending the income in retirement may accept some decay for a big paycheck. But if you're reinvesting to build wealth, decaying funds usually make that harder. I personally like high yield only when the price holds up: my <a href="/best/high-yield-etfs">safe high-yield list</a> is built around that idea.</p>
{nxt('nav-premium-discount','NAV, premium and discount')}''')

t('nav-premium-discount','Mechanics','NAV, Premium and Discount: Is the ETF Price Fair?',
'What net asset value means, why ETF prices can trade slightly above or below it, and when that gap matters.', f'''
<p class="lead">NAV (net asset value) is what the fund's holdings are worth per share. An ETF's market price usually stays very close to NAV because big traders arbitrage any gap (see <a href="/guides/how-etfs-work-creation-redemption">how ETFs work</a>). When the price is above NAV it trades at a premium; below, a discount.</p>
<p>For large U.S. stock ETFs, the gap is usually tiny. It can widen for funds holding hard-to-trade assets (some bonds, international stocks when foreign markets are closed, niche funds) or during market stress. Issuer websites publish daily premium/discount data.</p>
{nxt('bid-ask-spread','The bid-ask spread')}''')

t('bid-ask-spread','Trading','The Bid-Ask Spread: The Hidden Cost of Trading an ETF',
'What the bid-ask spread is, why small ETFs cost more to trade, and simple habits like limit orders that keep trading costs low.', f'''
<p class="lead">The bid is the highest price buyers will pay; the ask is the lowest price sellers will accept. The gap between them is the spread, and you pay it every time you trade. Popular ETFs often have spreads of a penny. Thinly traded funds can cost 0.5% or more per trade.</p>
<h2>Habits that help</h2>
<ul><li>Use <b>limit orders</b>, not market orders, especially for smaller funds.</li><li>Avoid trading in the first and last few minutes of the day, when spreads tend to be wider.</li><li>Check the spread and daily dollar volume (shown in the <a href="/advanced-screener?view=Trading">screener's Trading view</a>).</li></ul>
<p>Our grade's <b>Trading and liquidity</b> pillar scores this for every fund.</p>
{nxt('aum-liquidity','Fund size (AUM) and liquidity')}''')

t('aum-liquidity','Metrics','Fund Size (AUM) and Liquidity: Does a Bigger ETF Mean a Better One?',
'What assets under management tell you, the real risk of small ETFs closing, and why an ETF can be liquid even with low volume.', f'''
<p class="lead">AUM (assets under management) is how much money is invested in a fund. Bigger funds usually trade with tighter spreads and are less likely to close. But size alone doesn't make a fund good, and a small fund that holds liquid stocks can still be easy to trade.</p>
<ul><li><b>Closure risk</b>: funds under roughly $50 million are more likely to be shut down. You get your money back, but possibly at a bad time for taxes.</li><li><b>Real liquidity</b>: an ETF is about as liquid as what it holds, thanks to creation and redemption.</li><li><b>Flows</b>: steady inflows show investors trust the fund; our grade tracks this.</li></ul>
{nxt('tracking-error','Tracking error')}''')

t('tracking-error','Metrics','Tracking Error: How Closely Does an Index ETF Follow Its Index?',
'What tracking difference and tracking error mean, what causes them, and why the best index funds lag by almost exactly their fee.', f'''
<p class="lead">An index ETF should match its index, minus its fee. The gap between the fund's return and the index's return is the tracking difference. How much that gap wobbles over time is tracking error. Great index funds trail their index by about their expense ratio and not much more.</p>
<p>Causes include fees, cash drag, sampling (holding a representative subset of a huge index), trading costs and, on the plus side, securities lending income that can offset fees.</p>
{nxt('max-drawdown-volatility','Max drawdown and volatility')}''')

t('max-drawdown-volatility','Risk','Max Drawdown, Volatility and Down Capture: Reading ETF Risk',
'Plain-English definitions of the risk numbers on our fund pages and how to use them to pick funds you can actually hold through a crash.', f'''
<p class="lead">Risk numbers tell you how bumpy the ride has been. The most useful question is simple: could you have held this fund through its worst stretch without selling?</p>
<table class="t2"><thead><tr><th>Number</th><th>What it means</th></tr></thead><tbody>
<tr><td><b>Max drawdown</b></td><td>The biggest drop from a high to a low. -35% means $10,000 fell to $6,500 at the worst point.</td></tr>
<tr><td><b>Volatility</b></td><td>How much returns swing week to week, annualized. Higher = bumpier.</td></tr>
<tr><td><b>Down capture</b></td><td>In weeks the benchmark fell, how much this fund fell on average. 70% = took 70% of the hit.</td></tr>
<tr><td><b>Up capture</b></td><td>The same, for up weeks.</td></tr>
<tr><td><b>Recovery time</b></td><td>How long it took to get back to the old high after the worst drop.</td></tr></tbody></table>
<p>Filter by all of these in the <a href="/advanced-screener?view=Risk">screener's Risk view</a>.</p>
{nxt('how-etfs-work-creation-redemption','How ETFs actually work')}''')

t('how-etfs-work-creation-redemption','Mechanics','How ETFs Actually Work: Creation, Redemption and Why They Are Tax-Efficient',
'The behind-the-scenes process that keeps ETF prices near their value and helps them avoid capital gains distributions.', f'''
<p class="lead">ETF shares are created and destroyed by large firms called authorized participants. When demand rises, they deliver a basket of stocks to the fund and get new ETF shares. When investors sell, they return ETF shares and get stocks back. This keeps the ETF's price close to its NAV.</p>
<h2>Why it makes ETFs tax-efficient</h2>
<p>When shares are redeemed, the fund can hand over stocks "in kind" instead of selling them. It can give away its lowest-cost shares, which removes built-in gains without a taxable sale. That's why most index ETFs rarely pay <a href="/guides/capital-gains-distributions-etfs">capital gains distributions</a>, while many mutual funds do.</p>
{nxt('how-to-read-an-etf-page','How to read an ETF page')}''')
save()
