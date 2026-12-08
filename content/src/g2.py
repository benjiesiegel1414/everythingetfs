from g1 import G, add

add('expense-ratios-explained', 'Costs and taxes', 'Costs', 'Expense Ratios Explained (With a Fee Calculator)',
'What an ETF expense ratio is, how it is charged, and how much a small fee difference costs you over 30 years.', '''
<p class="lead">An expense ratio is the yearly fee an ETF charges, shown as a percent of your investment. A 0.10% expense ratio costs $10 a year for every $10,000 you hold. You never get a bill. It is taken out of the fund's value a little each day.</p>
<p>When I first started, I ignored fees because the numbers looked tiny. That was a mistake. Fees compound against you the same way returns compound for you. Play with the calculator below and you'll see why I now check the fee before almost anything else.</p>
<div class="tool" data-tool="fee"></div>
<h2>What's a good expense ratio?</h2>
<table class="t2"><thead><tr><th>Type of ETF</th><th>Typical range</th></tr></thead><tbody>
<tr><td>Broad index funds (S&amp;P 500, total market)</td><td>0.02% to 0.10%</td></tr>
<tr><td>Dividend index funds</td><td>0.06% to 0.40%</td></tr>
<tr><td>Sector and thematic funds</td><td>0.08% to 0.75%</td></tr>
<tr><td>Covered call and option income funds</td><td>0.35% to 1.00%+</td></tr>
<tr><td>Leveraged and single-stock funds</td><td>0.75% to 1.50%+</td></tr></tbody></table>
<p>A higher fee isn't automatically bad. Some strategies cost more to run. The question is whether the fund earns its fee. That is exactly what the <b>Cost and value</b> pillar of our <a href="/methodology">grade</a> checks: it flags funds that move almost exactly like a cheap index fund but charge a lot more.</p>
<h2>Where to find it</h2>
<p>Every fund page on EverythingETFs lists the expense ratio under <b>Key facts</b>. You can also sort and compare fees side by side with the <a href="/compare">compare tool</a>.</p>
<div class="next"><b>Next step:</b> <a href="/guides/how-etf-taxes-work">How ETFs are taxed</a></div>''')

add('dollar-cost-averaging', 'Building wealth', 'Strategy', 'Dollar-Cost Averaging: The Boring Habit That Builds Wealth',
'Investing the same amount on a schedule, why it works, and a calculator to see what monthly investing can grow into.', '''
<p class="lead">Dollar-cost averaging means investing a fixed amount on a regular schedule, like $500 every month, no matter what the market is doing. You buy more shares when prices are low and fewer when they're high, and you never have to guess the perfect moment.</p>
<p>This is the habit that did the most for me. Not a hot stock, not a perfect trade. Just money going in every single month, dividends reinvested, for years. Try your own numbers:</p>
<div class="tool" data-tool="growth"></div>
<h2>Why it works</h2>
<ul><li><b>It removes timing.</b> Nobody reliably calls market tops and bottoms. A schedule means you don't have to.</li><li><b>It turns dips into discounts.</b> When prices fall, the same $500 buys more shares.</li><li><b>It builds the habit.</b> Automatic investing happens whether you feel like it or not.</li></ul>
<h2>Lump sum vs. monthly</h2>
<p>If you already have a big chunk of cash, studies of past markets show that investing it all at once has usually come out ahead, simply because markets rise more often than they fall. But dollar-cost averaging is a perfectly reasonable choice if investing everything at once would keep you up at night. And for most people, investing from each paycheck is already dollar-cost averaging.</p>
<h2>How to set it up</h2>
<ol><li>Pick one or two core ETFs. See <a href="/guides/how-many-etfs-should-you-own">how many ETFs you need</a>.</li><li>Turn on automatic transfers from your bank.</li><li>Turn on automatic investing and dividend reinvestment at your broker.</li><li>Check in a few times a year, not a few times a day.</li></ol>
<p style="color:#8A948E;font-size:13px">The calculator assumes a steady yearly return for illustration. Real returns go up and down, and past returns don't guarantee future ones.</p>
<div class="next"><b>Next step:</b> <a href="/guides/how-many-etfs-should-you-own">How many ETFs should you own?</a></div>''')

add('how-many-etfs-should-you-own', 'Building wealth', 'Strategy', 'How Many ETFs Should You Own? Simple Portfolios That Work',
'Why one to four ETFs is plenty for most people, how overlap sneaks in, and three simple example portfolios.', '''
<p class="lead">For most people, one to four ETFs is plenty. A single broad fund can hold thousands of companies. Owning ten ETFs often just means owning the same stocks several times over, with more fees and more to keep track of.</p>
<h2>The overlap problem</h2>
<p>Say you own an S&amp;P 500 fund, a large-cap growth fund and a tech fund. It feels like three different investments. But Apple, Microsoft and Nvidia are top holdings in all three. You're making the same bet three times. Before adding a fund, ask: what does this give me that I don't already own?</p>
<h2>Three simple example portfolios</h2>
<p>These are educational examples to show how people structure portfolios, not recommendations. Your mix depends on your age, goals and comfort with risk.</p>
<div class="cards3">
<div><b>The one-fund start</b><p>100% total U.S. market or S&amp;P 500 index ETF. Simple, cheap and diversified across hundreds of companies.</p></div>
<div><b>The classic three-fund</b><p>U.S. stocks + international stocks + bonds. The mix shifts toward bonds as you get closer to needing the money.</p></div>
<div><b>Growth plus income</b><p>A core index fund for growth, plus a dividend ETF or two for a rising income stream you can reinvest now and live on later.</p></div></div>
<h2>My own approach</h2>
<p>I care a lot about income, so dividend and income ETFs are a big part of what I own. But I learned to keep a strong core, to watch total return instead of just yield, and to avoid stacking ten funds that all own the same companies. Fewer, better funds held for a long time has worked far better for me than constantly adding new tickers.</p>
<h2>Tools that help</h2>
<ul><li>The <a href="/compare">compare tool</a> lines up up to four funds side by side.</li><li>The <a href="/top-rated">top-rated list</a> shows the best-graded fund in every category.</li><li>Every fund page lists similar funds, so you can spot duplicates.</li></ul>
<div class="next"><b>Next step:</b> <a href="/guides/etf-vs-individual-stocks">ETFs vs. picking individual stocks</a></div>''')

add('etf-vs-individual-stocks', 'Start here', 'Basics', 'ETFs vs. Individual Stocks: Which Should You Buy?',
'The real trade-offs between owning ETFs and picking stocks yourself: risk, time, cost and results.', '''
<p class="lead">ETFs spread your money across many companies in one purchase. Individual stocks put your money on specific companies you pick. Most beginners are better served starting with ETFs and, if they enjoy it, adding a few individual stocks later.</p>
<table class="t2"><thead><tr><th></th><th>ETFs</th><th>Individual stocks</th></tr></thead><tbody>
<tr><td><b>Diversification</b></td><td>Built in, often hundreds of holdings</td><td>You have to build it yourself</td></tr>
<tr><td><b>Time needed</b></td><td>Low. Buy and hold.</td><td>High. Research and keep up with each company.</td></tr>
<tr><td><b>One bad company</b></td><td>Barely moves the needle</td><td>Can sink a big part of your portfolio</td></tr>
<tr><td><b>Upside</b></td><td>Roughly the market, or the strategy's return</td><td>Higher if you pick winners, lower if you don't</td></tr>
<tr><td><b>Costs</b></td><td>A small yearly expense ratio</td><td>No yearly fee</td></tr></tbody></table>
<h2>Why most stock pickers trail the index</h2>
<p>Year after year, studies like S&amp;P's SPIVA reports find that most professional active fund managers trail their index over long periods. If full-time professionals with research teams struggle to do it, it is a hard game for the rest of us. Index ETFs let you skip that game and simply own the market.</p>
<h2>When individual stocks can make sense</h2>
<ul><li>You enjoy the research and treat it like a hobby.</li><li>You keep it to a small slice of your portfolio.</li><li>You have a core of diversified ETFs underneath.</li></ul>
<div class="next"><b>Next step:</b> <a href="/guides/etf-vs-mutual-fund">ETFs vs. mutual funds</a></div>''')
