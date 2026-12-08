from gx import add, save, NOTE, nxt
S='Dividends 101'

add('what-is-a-dividend', S, 'Basics', 'What Is a Dividend? A Simple Guide for New Investors',
'What a dividend is, where the money comes from, how ETFs pass dividends to you and why they matter for long-term investors.', f'''
<p class="lead">A dividend is a cash payment a company makes to its shareholders, usually out of its profits. When you own an ETF, the fund collects the dividends from every company it holds and passes them on to you, typically every month or every quarter.</p>
<p>The first dividend I ever got was a few cents. It felt silly. But it was the first time money showed up in my account without me working for it, and that changed how I thought about investing.</p>
<h2>Where the money comes from</h2>
<div class="cards3"><div><b>1. Companies earn profits</b><p>A business like Coca-Cola or Johnson &amp; Johnson makes more money than it needs to run and grow.</p></div><div><b>2. They share some of it</b><p>The board declares a dividend, say $0.50 per share, and sets the dates.</p></div><div><b>3. The ETF passes it on</b><p>Your ETF collects dividends from all its holdings and pays them out to you per share you own.</p></div></div>
<h2>A quick example</h2>
<p>Say you own 100 shares of an ETF that pays $0.25 per share every quarter. Each quarter you get $25, or $100 a year. If the ETF costs $40 a share, your $4,000 investment is paying you 2.5% a year. That percentage is the <a href="/guides/dividend-yield-explained">dividend yield</a>.</p>
<h2>Why dividends matter</h2>
<ul><li><b>They're a big part of returns.</b> Over long periods, reinvested dividends have made up a large share of the stock market's total return.</li><li><b>They're real cash.</b> You can spend them or <a href="/guides/drip-dividend-reinvestment">reinvest them</a> to buy more shares.</li><li><b>Growing dividends can beat inflation.</b> Many companies raise their payout every year.</li></ul>
<h2>Do all ETFs pay dividends?</h2>
<p>No. Funds that hold growth companies may pay very little, and some funds (like most bitcoin ETFs) pay nothing. Every fund page here shows its yield, how often it pays and its full payout history.</p>
{nxt('dividend-yield-explained','Dividend yield explained')}''',
[('What is a dividend in simple terms?','A dividend is a cash payment from a company to its shareholders, usually from profits. ETFs collect dividends from the companies they own and pass them to you.'),('How often do ETFs pay dividends?','Most stock ETFs pay quarterly. Many bond and income ETFs pay monthly, and some covered call ETFs pay weekly.')])

add('dividend-yield-explained', S, 'Basics', 'Dividend Yield Explained: TTM Yield, Distribution Rate and SEC Yield',
'The three yields you will see on ETF pages, what each one really measures, and which one to trust for income planning.', f'''
<p class="lead">Dividend yield is the yearly income a fund pays divided by its price. A $50 ETF paying $2 a year yields 4%. The catch: there are three common ways to calculate it, and they can give very different numbers for the same fund.</p>
<h2>The three yields</h2>
<table class="t2"><thead><tr><th>Yield</th><th>How it's calculated</th><th>Best for</th></tr></thead><tbody>
<tr><td><b>Trailing 12-month (TTM)</b></td><td>Everything paid in the last 12 months ÷ today's price</td><td>Steady payers like most dividend stock ETFs</td></tr>
<tr><td><b>Distribution rate</b></td><td>The latest payment × payments per year ÷ price</td><td>Monthly and weekly payers whose checks change often</td></tr>
<tr><td><b>SEC 30-day yield</b></td><td>A standardized formula based on the fund's net income over 30 days</td><td>Bond funds, comparing funds apples to apples</td></tr></tbody></table>
<h2>Why they can disagree</h2>
<p>Take a covered call fund that paid big checks earlier in the year and smaller ones lately. Its TTM yield looks high because it still counts the old, bigger checks. Its distribution rate looks lower because it only uses the latest one. On this site, monthly and weekly payers show the <b>distribution rate</b> as the headline, with the 12-month yield underneath.</p>
<h2>A high yield isn't always a good thing</h2>
<p>Yield goes up when price goes down. If a fund's price has been sliding, its yield can look huge while your total wealth shrinks. That's why I always check <a href="/guides/total-return-vs-price-return">total return</a> and <a href="/guides/nav-erosion-price-decay">price decay</a> before I get excited about a yield.</p>
<h2>Special payouts</h2>
<p>Some funds pay a one-time extra distribution in December. We strip those out of the headline yield so a fund doesn't look like a high-yielder because of one unusual payment. You'll see a note on the fund page when that happens.</p>
{nxt('ex-dividend-date-explained','Ex-dividend, record and pay dates')}''',
[('What is a good dividend yield for an ETF?','For broad dividend stock ETFs, 2% to 4% is typical. Bond ETFs often pay 3% to 5%. Yields above 8% usually come from option strategies or higher-risk holdings, so check total return too.'),('What is the difference between distribution rate and dividend yield?','Distribution rate annualizes the most recent payment. Trailing yield adds up the last 12 months of payments. They differ when payouts change.')])

add('ex-dividend-date-explained', S, 'Basics', 'Ex-Dividend Date, Record Date and Pay Date: What They Mean',
'When you need to own an ETF to get its next dividend, why the price drops on the ex-date, and when the cash actually lands.', f'''
<p class="lead">To get a dividend, you must own the ETF before the <b>ex-dividend date</b>. Buy on or after the ex-date and the next payment goes to the seller instead. The cash then arrives on the <b>pay date</b>, usually a few days to a couple of weeks later.</p>
<h2>The four dates</h2>
<table class="t2"><thead><tr><th>Date</th><th>What happens</th></tr></thead><tbody>
<tr><td><b>Declaration date</b></td><td>The fund announces the amount and the dates.</td></tr>
<tr><td><b>Ex-dividend date</b></td><td>The cutoff. You must own shares at the open of this day's trading (bought by the prior business day) to get paid.</td></tr>
<tr><td><b>Record date</b></td><td>The fund checks its list of owners. Since U.S. trades settle in one business day, this is usually the same day as the ex-date.</td></tr>
<tr><td><b>Pay date</b></td><td>The cash hits your brokerage account.</td></tr></tbody></table>
<h2>Why the price drops on the ex-date</h2>
<p>On the ex-date, the fund's price usually falls by roughly the dividend amount, because that cash is leaving the fund. That's why buying right before the ex-date just to "catch" a dividend doesn't make you money: you get the dividend, but your shares are worth about that much less. In a taxable account, you may even owe tax on it.</p>
<h2>Does timing matter for long-term investors?</h2>
<p>Not really. If you're buying to hold for years, don't stress about the ex-date. For taxes, there is one timing rule worth knowing: the <a href="/guides/qualified-dividend-holding-period">holding period for qualified dividends</a>.</p>
{nxt('drip-dividend-reinvestment','Reinvesting dividends (DRIP)')}''',
[('Do I get the dividend if I buy on the ex-dividend date?','No. You need to own the shares before the ex-dividend date. If you buy on the ex-date, the seller gets that payment.'),('Why does an ETF price drop on the ex-dividend date?','Because the dividend cash is leaving the fund. The price typically falls by roughly the amount paid.')])

add('drip-dividend-reinvestment', S, 'Strategy', 'DRIP: How Reinvesting Dividends Snowballs Your Wealth (Calculator)',
'How automatic dividend reinvestment works at your broker, how much difference it makes over 10 to 30 years, and when to turn it off.', f'''
<p class="lead">A DRIP (dividend reinvestment plan) automatically uses each dividend to buy more shares of the same ETF. Those new shares pay dividends too, which buy more shares. Over decades, this loop is one of the most powerful forces in investing.</p>
<p>This is the exact habit that built my portfolio. For years I never spent a single dividend. Play with the numbers below and you'll see why.</p>
<div class="tool" data-tool="drip"></div>
<h2>How to turn it on</h2>
<p>Most brokers (Schwab, Fidelity, Vanguard, Robinhood and others) have a DRIP setting per holding or for the whole account. It's free, and most buy fractional shares, so every cent gets reinvested.</p>
<h2>When to turn it off</h2>
<ul><li>When you start living off the income, for example in retirement.</li><li>When you'd rather send the cash to a different fund to rebalance.</li><li>When a fund's price keeps falling and you don't want to keep adding to it.</li></ul>
<h2>Taxes still apply</h2>
<p>Reinvested dividends are still taxable in a regular brokerage account, even though you never touched the cash. Each reinvestment also creates a new small purchase lot, which your broker tracks for <a href="/guides/cost-basis-explained">cost basis</a>.</p>
{nxt('yield-on-cost','Yield on cost')}''',
[('Should I reinvest dividends?','While you are building wealth, reinvesting usually grows your money faster because each dividend buys more income-producing shares. When you need the income, you can turn it off.'),('Are reinvested dividends taxed?','Yes, in a taxable account they are taxed the same as if you took the cash. In an IRA or Roth IRA they are not taxed when paid.')])

add('yield-on-cost', S, 'Metrics', 'Yield on Cost: Why Long-Term Dividend Investors Love It (Calculator)',
'What yield on cost means, how to calculate it, and why a 3% yield today can become a 10% yield on what you paid.', f'''
<p class="lead">Yield on cost is your yearly dividend income divided by what you originally paid, not today's price. If you bought an ETF at $20 and it now pays $1.50 a year, your yield on cost is 7.5%, even if new buyers only get 3%.</p>
<div class="tool" data-tool="yoc"></div>
<h2>Why it matters</h2>
<p>It's a simple way to see how much a growing dividend rewards patience. A fund that grows its payout 8% a year doubles its dividend in about 9 years. If you held the whole time, your yield on cost roughly doubled too.</p>
<h2>What it doesn't tell you</h2>
<p>Yield on cost is a feel-good number, not a decision tool. When deciding whether to keep a fund, compare its current yield and total return with your alternatives today. The money is worth today's price, not what you paid.</p>
{nxt('dividend-growth-investing','Dividend growth investing')}''',
[('How do you calculate yield on cost?','Divide the yearly dividend per share by the price you originally paid per share. $1.50 a year on a $20 purchase is a 7.5% yield on cost.')])

add('dividend-growth-investing', S, 'Strategy', 'Dividend Growth Investing With ETFs: The Patient Path to Income',
'Why growing dividends often beat high yields over time, how dividend growth ETFs pick stocks, and what to look for.', f'''
<p class="lead">Dividend growth investing means owning companies (or ETFs of companies) that raise their dividends year after year. You start with a modest yield, but the income keeps climbing, and the companies that can afford raises tend to be strong businesses.</p>
<h2>Growth vs. high yield, side by side</h2>
<table class="t2"><thead><tr><th>Year</th><th>Fund A: 3% yield, grows 8%/yr</th><th>Fund B: 6% yield, no growth</th></tr></thead><tbody>
<tr><td>1</td><td>$300</td><td>$600</td></tr><tr><td>5</td><td>$408</td><td>$600</td></tr><tr><td>10</td><td>$600</td><td>$600</td></tr><tr><td>15</td><td>$881</td><td>$600</td></tr><tr><td>20</td><td>$1,295</td><td>$600</td></tr></tbody></table>
<p style="font-size:13px;color:#8A948E">Income on $10,000, before reinvesting. Illustration only.</p>
<p>And this ignores price. Funds whose dividends grow usually see their share price grow too, while many very high yielders slowly lose value.</p>
<h2>How dividend growth ETFs choose stocks</h2>
<ul><li>A track record of raises (for example, 10 or 25+ straight years).</li><li>Quality screens: profits, cash flow, debt levels.</li><li>Caps on the highest yielders, which are often the most likely to cut.</li></ul>
<p>Popular examples include <a href="/etf/schd">$SCHD</a>, <a href="/etf/vig">$VIG</a>, <a href="/etf/dgro">$DGRO</a> and <a href="/etf/nobl">$NOBL</a>. See them compared in <a href="/vs/schd-vs-vig">$SCHD vs $VIG</a> and ranked in <a href="/best/dividend-etfs">the best dividend ETFs</a>.</p>
{nxt('monthly-vs-quarterly-dividends','Monthly vs. quarterly dividends')}''',
[('What is the best dividend growth ETF?','Popular choices include SCHD, VIG and DGRO. Check each fund page for its current grade, dividend growth rate and total return.')])

add('monthly-vs-quarterly-dividends', S, 'Basics', 'Monthly vs. Quarterly vs. Weekly Dividends: Does It Matter?',
'Whether payout frequency changes your returns, why monthly payers are popular for retirees, and the trade-offs of weekly payers.', f'''
<p class="lead">How often an ETF pays doesn't change how much it pays in total. A fund paying $0.10 a month and one paying $0.30 a quarter both pay $1.20 a year. Frequency is about cash flow and convenience, not returns.</p>
<h2>The trade-offs</h2>
<div class="cards3"><div><b>Quarterly</b><p>Most stock ETFs. Lumpy income, but includes many of the highest-quality dividend funds.</p></div><div><b>Monthly</b><p>Common for bond, REIT and income funds. Easier to match with monthly bills.</p></div><div><b>Weekly</b><p>Newer, mostly option income funds. Fun to watch, but payouts can swing a lot week to week.</p></div></div>
<h2>A tiny edge for reinvestors</h2>
<p>If you reinvest, more frequent payouts get back to work a few weeks sooner. Over decades it adds a little, but it's small compared with differences in fees, yield and growth.</p>
<h2>Building a "monthly paycheck" from quarterly funds</h2>
<p>You can mix quarterly payers with different schedules (some pay in March, June, September, December; others in January, April, July, October) to get income most months. Or browse <a href="/best/monthly-dividend-etfs-ranked">the best monthly dividend ETFs</a>.</p>
{nxt('special-dividends','Special dividends and capital gains distributions')}''')

add('special-dividends', S, 'Basics', 'Special Dividends and Year-End Distributions Explained',
'Why some ETFs pay an extra distribution in December, why it inflates the yield you see, and how it is taxed.', f'''
<p class="lead">A special distribution is a one-time extra payment on top of a fund's normal dividend. For ETFs, it's most common in December, when funds pay out capital gains or extra income they collected during the year.</p>
<h2>Why it can fool you</h2>
<p>A fund that normally yields 2% might pay a big December distribution and show a 6% trailing yield for the next 12 months. Buy it expecting 6% and you'll be disappointed. On EverythingETFs, we detect these one-time payments and leave them out of the headline yield, with a note showing the yield with and without them.</p>
<h2>Price drops by about the same amount</h2>
<p>Like any distribution, the fund's price falls by roughly the special payment on the ex-date. You aren't richer; part of your investment was handed back to you.</p>
<h2>Taxes</h2>
<p>Year-end capital gains distributions are taxable in a regular account even if you just bought the fund. If you're investing new money in a taxable account in late November or December, it can be worth checking the fund's estimated distribution before buying. See <a href="/guides/capital-gains-distributions-etfs">capital gains distributions</a>.</p>
{nxt('dividend-cuts-what-to-do','What to do when a dividend gets cut')}''')

add('dividend-cuts-what-to-do', S, 'Strategy', 'My ETF Cut Its Dividend. What Should I Do?',
'Why ETF payouts go down, which drops are normal and which are warning signs, and a simple checklist before you sell.', f'''
<p class="lead">ETF payouts go down for many reasons, and not all of them are bad. A dividend ETF can trim its payout when a few holdings cut, when it rebalances, or simply because of timing. Option income funds change their payouts constantly. Before reacting, check why.</p>
<h2>Normal vs. warning sign</h2>
<table class="t2"><thead><tr><th>Usually normal</th><th>Worth a closer look</th></tr></thead><tbody>
<tr><td>A quarterly payment a bit lower than last year's same quarter after a big special payout</td><td>Payouts falling for several periods in a row</td></tr>
<tr><td>Weekly or monthly option-income payouts moving with market volatility</td><td>Price falling at the same time as the payout (price decay)</td></tr>
<tr><td>A bond fund's payout drifting with interest rates</td><td>The fund changing its strategy or index</td></tr></tbody></table>
<h2>My simple checklist</h2>
<ol><li>Look at the full payout history on the fund page, not just the last payment.</li><li>Check the 12-month total and compare it with a year ago.</li><li>Check <a href="/guides/total-return-vs-price-return">total return</a>: is the fund still doing its job?</li><li>Read the issuer's notice for any explanation.</li><li>Only then decide. Selling after a cut, then missing the recovery, is a common mistake.</li></ol>
<p>Our weekly <a href="/this-week">This Week in ETFs</a> page lists notable dividend raises and cuts across larger funds.</p>
{nxt('dividend-snowball','The dividend snowball')}''')

add('dividend-snowball', S, 'Strategy', 'The Dividend Snowball: How Small Payouts Become Real Income',
'How reinvesting, adding money and dividend growth work together to turn small dividends into income you can live on.', f'''
<p class="lead">The dividend snowball is what happens when three forces stack: you keep adding money, you reinvest every dividend, and the dividends themselves grow. Each force is small on its own. Together they compound, and the income curve bends upward.</p>
<p>My own income looked tiny for years. Then one year it covered my phone bill. Then my car payment. That's the snowball. It's slow, then it isn't.</p>
<div class="tool" data-tool="freedom"></div>
<h2>The three levers</h2>
<div class="cards3"><div><b>Add money</b><p>The biggest lever early on. Even $200 a month matters.</p></div><div><b>Reinvest</b><p>Every dividend buys more shares that pay more dividends.</p></div><div><b>Dividend growth</b><p>Funds that raise payouts add income without you doing anything.</p></div></div>
<h2>Keep it simple</h2>
<p>You don't need dozens of funds. Two or three solid dividend ETFs, bought every month, reinvested, for many years, is how most dividend snowballs are built. See <a href="/guides/how-many-etfs-should-you-own">how many ETFs to own</a>.</p>
{nxt('how-dividends-are-taxed','How dividends are taxed')}''')

save()
