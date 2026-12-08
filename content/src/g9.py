from gx import add, save, NOTE, nxt
S='Building wealth'
def t(slug, tag, title, desc, html, faq=()): add(slug, S, tag, title, desc, html, faq)

t('first-1000-dollars','Start','How to Invest Your First $1,000 in ETFs',
'A simple, step-by-step plan for putting your first $1,000 to work in ETFs, with three example portfolios.', f'''
<p class="lead">You don't need a lot of money to start. With fractional shares, $1,000 can buy a diversified mix of hundreds of companies today. The most important thing is starting and then adding to it regularly.</p>
<h2>Step by step</h2>
<ol><li>Have a small emergency cushion first (see <a href="/guides/emergency-fund-vs-investing">emergency fund vs. investing</a>).</li><li>Open a Roth IRA if you have earned income, or a regular brokerage account (<a href="/guides/where-to-buy-etfs">where to buy ETFs</a>).</li><li>Pick one to three funds from the examples below.</li><li>Turn on dividend reinvestment.</li><li>Set up an automatic monthly deposit, even $50.</li></ol>
<h2>Three simple starting points</h2>
<div class="cards3"><div><b>One and done</b><p>100% a total market or S&amp;P 500 ETF like $VTI or $VOO.</p></div><div><b>Growth + income</b><p>60% $VOO, 40% a dividend growth ETF like $SCHD.</p></div><div><b>Global</b><p>70% $VTI, 30% $VXUS.</p></div></div>
<p>Not sure which fits? Take the <a href="/tools/which-etf-quiz">"Which ETF is right for me?" quiz</a>.</p>
{nxt('invest-500-a-month','Investing $500 a month')}''',
[('Can I start investing in ETFs with $1,000?','Yes. Most brokers have no minimums and offer fractional shares, so $1,000 can buy a diversified ETF right away.')])

t('invest-500-a-month','Strategy','What Investing $500 a Month in ETFs Can Become',
'What steady monthly investing can grow into over 10, 20 and 30 years, and how to automate it.', f'''
<p class="lead">Investing $500 a month is $6,000 a year. At a 7% average return, that grows to roughly $87,000 in 10 years, $260,000 in 20 years and over $600,000 in 30 years. The money you add matters most early; compounding takes over later.</p>
<div class="tool" data-tool="growth"></div>
<p>Automate it: schedule a monthly transfer and an automatic purchase on payday, and turn on dividend reinvestment. See <a href="/guides/dollar-cost-averaging">dollar-cost averaging</a>.</p>
{nxt('three-fund-portfolio','The three-fund portfolio')}''')

t('three-fund-portfolio','Portfolio','The Three-Fund Portfolio With ETFs',
'The classic three-fund portfolio (U.S. stocks, international stocks, bonds), sample mixes by age, and how to keep it balanced.', f'''
<p class="lead">The three-fund portfolio holds just a U.S. total market fund, an international fund and a bond fund. It's cheap, broadly diversified and easy to stick with, which is the whole point.</p>
<table class="t2"><thead><tr><th>Stage</th><th>U.S. stocks ($VTI)</th><th>International ($VXUS)</th><th>Bonds ($BND)</th></tr></thead><tbody><tr><td>Aggressive (decades away)</td><td>70%</td><td>20%</td><td>10%</td></tr><tr><td>Balanced</td><td>50%</td><td>20%</td><td>30%</td></tr><tr><td>Conservative (near or in retirement)</td><td>35%</td><td>15%</td><td>50%</td></tr></tbody></table>
<p style="font-size:13px;color:#8A948E">Examples only, not recommendations.</p>
<p>Keep it on track with a yearly <a href="/guides/how-to-rebalance">rebalance</a>.</p>
{nxt('how-to-rebalance','How to rebalance')}''')

t('how-to-rebalance','Portfolio','How (and How Often) to Rebalance Your ETF Portfolio',
'What rebalancing is, simple once-a-year and threshold methods, and how to rebalance without triggering taxes.', f'''
<p class="lead">Over time your winners grow into a bigger share of your portfolio. Rebalancing brings it back to your target mix, which keeps your risk where you want it and quietly makes you trim what's expensive and add to what's cheap.</p>
<ul><li><b>Once a year</b>: pick a date and reset.</li><li><b>Threshold</b>: rebalance when anything drifts more than 5 points from target.</li><li><b>Tax-smart</b>: use new contributions and dividends to buy what's underweight, and do selling inside IRAs where it isn't taxed.</li></ul>
{nxt('retirement-income-with-etfs','Retirement income with ETFs')}''')

t('retirement-income-with-etfs','Retirement','Living Off Your ETF Portfolio: Retirement Income Strategies',
'The 4% rule, living off dividends, and the bucket strategy, with a calculator for how much you need to retire.', f'''
<p class="lead">There are three common ways to turn a portfolio into a paycheck: withdraw a set percentage (like the 4% rule), live off the dividends, or keep a few years of cash in "buckets" and refill them from growth. Many retirees blend all three.</p>
<div class="tool" data-tool="retire"></div>
<div class="cards3"><div><b>The 4% rule</b><p>Withdraw about 4% in year one, then adjust for inflation. Based on historical studies of 30-year retirements.</p></div><div><b>Live off income</b><p>Hold dividend and bond ETFs whose payouts cover your spending, so you rarely sell.</p></div><div><b>Buckets</b><p>1 to 2 years in cash or T-bill ETFs, then bonds, then stocks for the long run.</p></div></div>
<p>Related: <a href="/guides/how-much-to-retire-on-dividends">how much you need to retire on dividends</a>.</p>
{nxt('how-much-to-retire-on-dividends','How much do you need to retire on dividends?')}''')

t('how-much-to-retire-on-dividends','Retirement','How Much Do You Need to Retire on Dividends?',
'The simple math for how big a portfolio you need to cover your bills with dividends, at different yields.', f'''
<p class="lead">Divide the yearly income you need by your portfolio's yield. To get $40,000 a year at a 4% yield you need $1,000,000. At 3%, about $1.33 million. At 6%, about $667,000, but higher yields usually come with more risk or less growth.</p>
<table class="t2"><thead><tr><th>Yearly income</th><th>At 3%</th><th>At 4%</th><th>At 6%</th></tr></thead><tbody><tr><td>$24,000 ($2K/mo)</td><td>$800,000</td><td>$600,000</td><td>$400,000</td></tr><tr><td>$48,000 ($4K/mo)</td><td>$1.6M</td><td>$1.2M</td><td>$800,000</td></tr><tr><td>$72,000 ($6K/mo)</td><td>$2.4M</td><td>$1.8M</td><td>$1.2M</td></tr></tbody></table>
<p>Before taxes. Social Security, pensions and part-time income lower what you need. Try the <a href="/tools/dividend-freedom-calculator">dividend freedom calculator</a> to see how long it could take.</p>
{nxt('income-vs-growth-investing','Income vs. growth investing')}''')

t('income-vs-growth-investing','Strategy','Income vs. Growth Investing: Which Is Right for You?',
'The real trade-offs between high-income and growth ETFs, and why many investors blend both depending on age.', f'''
<p class="lead">Growth investing aims to maximize total wealth; income investing aims for cash flow now. They aren't enemies. Most people lean growth while building wealth and shift toward income as they get closer to needing it.</p>
<p>Personally, I like both: growth for the long-term compounding, and safe high income where the share price holds up. The mistake is chasing yield too early, when growth would have built a bigger base to produce income from later.</p>
{nxt('when-to-sell-an-etf','When to sell an ETF')}''')

t('when-to-sell-an-etf','Strategy','When Should You Sell an ETF? 6 Good Reasons (and 3 Bad Ones)',
'Clear reasons to sell an ETF, emotional reasons to avoid, and how to sell without a big tax bill.', f'''
<p class="lead">Good investing involves very little selling. But there are good reasons to sell, and knowing them in advance keeps you from selling for the wrong ones.</p>
<div class="cards3"><div><b>Good reasons</b><p>You need the money; your goals changed; the fund changed its strategy; a much cheaper near-identical fund exists; rebalancing; tax-loss harvesting.</p></div><div><b>Bad reasons</b><p>The market dropped; a scary headline; a friend's hot tip.</p></div><div><b>Before you sell</b><p>Check how long you've held it (short vs. long-term gains) and which lots to sell.</p></div></div>
{nxt('common-etf-mistakes','Common ETF mistakes')}''')

t('common-etf-mistakes','Mistakes','12 Common ETF Mistakes (I Made Some of These)',
'The most common mistakes new ETF investors make, from chasing yield to owning five versions of the same fund.', f'''
<p class="lead">Most investing damage comes from a handful of avoidable mistakes. Here are the big ones, a few of which I learned the hard way.</p>
<ol><li>Chasing the highest yield without checking total return.</li><li>Owning five funds that hold the same stocks (check overlap on our <a href="/vs/qqq-vs-voo">head-to-head pages</a>).</li><li>Ignoring fees.</li><li>Market orders on thinly traded funds.</li><li>Selling in a crash.</li><li>Buying a theme after it already soared.</li><li>Holding leveraged ETFs long term.</li><li>Not using tax-advantaged accounts.</li><li>Putting tax-heavy funds in a taxable account.</li><li>Not reinvesting dividends while building.</li><li>Checking prices every day.</li><li>Waiting for the "right time" to start.</li></ol>
{nxt('emergency-fund-vs-investing','Emergency fund vs. investing')}''')

t('emergency-fund-vs-investing','Start','Emergency Fund vs. Investing: What Comes First?',
'Why a cash cushion comes before investing, how big it should be, and where to keep it so it still earns something.', f'''
<p class="lead">A common order: pay off high-interest debt, build a starter emergency fund, grab any employer 401(k) match, then invest steadily. The cushion means a car repair never forces you to sell investments at a bad time.</p>
<p>Many people aim for 3 to 6 months of expenses. Keep it somewhere safe and accessible, like a high-yield savings account, money market fund or <a href="/guides/t-bill-money-market-etfs">T-bill ETF</a>.</p>
{nxt('first-1000-dollars','How to invest your first $1,000')}''')
save()
