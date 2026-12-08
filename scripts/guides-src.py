import json
G=[]
def add(slug,tag,title,desc,html): G.append(dict(slug=slug,tag=tag,title=title,desc=desc,date='2026-12-08',html=html))
add('what-is-an-etf','Basics','What Is an ETF? The Plain-English Guide','How exchange-traded funds work, why investors love them, and what to check before you buy one.','''
<p>An ETF, or exchange-traded fund, is a basket of investments that trades on a stock exchange like a single stock. When you buy one share of an ETF, you own a small slice of everything inside it: hundreds of stocks, a pile of bonds, a commodity like gold, or a strategy run by a fund manager.</p>
<p>There are now {N} ETFs listed in the U.S., covering almost every corner of the market. You can browse all of them in the <a href="/etfs">ETF Directory</a>.</p>
<h2>How an ETF works</h2>
<p>A fund company (the <em>issuer</em>, like Vanguard, iShares or Schwab) creates the ETF and decides what it holds. Most ETFs follow an index, such as the S&amp;P 500. Others are actively managed, or follow a strategy like selling covered calls for income.</p>
<p>Because ETFs trade on an exchange, their price moves all day. You can buy or sell them through any brokerage account, just like a stock.</p>
<h2>Why investors use ETFs</h2>
<ul><li><b>Instant diversification.</b> One share can spread your money across hundreds of companies.</li>
<li><b>Low costs.</b> Many index ETFs charge just a few hundredths of a percent per year.</li>
<li><b>Easy to buy and sell.</b> They trade all day, with no minimum beyond the price of one share (or less, with fractional shares).</li>
<li><b>Tax efficiency.</b> In the U.S., ETFs tend to pass on fewer capital gains than mutual funds because of how shares are created and redeemed.</li></ul>
<h2>The main types of ETFs</h2>
<ul><li><a href="/category/core">Core index ETFs</a> track broad markets like the S&amp;P 500.</li>
<li><a href="/category/dividend">Dividend ETFs</a> hold companies that pay dividends.</li>
<li><a href="/category/option-income">Covered call and option income ETFs</a> sell options to generate high income.</li>
<li><a href="/category/bonds">Bond ETFs</a> hold Treasuries, corporate bonds or cash-like T-bills.</li>
<li><a href="/category/tech-ai">Tech and AI ETFs</a>, <a href="/category/crypto">crypto ETFs</a>, <a href="/category/international">international ETFs</a> and many more.</li></ul>
<h2>What to check before you buy</h2>
<ul><li><b>What it holds.</b> Read the fund's holdings on the issuer's website.</li>
<li><b>Cost.</b> The expense ratio is the yearly fee. Lower is better, all else equal.</li>
<li><b>Total return, not just yield.</b> A high payout means little if the share price keeps sinking.</li>
<li><b>Size and trading volume.</b> Bigger, more traded funds usually have tighter bid-ask spreads.</li></ul>
<p>Ready to explore? <a href="/compare">Compare any ETFs side by side</a> or start with <a href="/category/core">core index ETFs</a>.</p>''')
add('covered-call-etfs-explained','Income','Covered Call ETFs Explained: Where the Income Really Comes From','How option income ETFs like JEPI, QQQI and the YieldMax funds pay such high yields, and the trade-offs that come with them.','''
<p>Covered call ETFs are some of the most popular funds in the market because of one thing: income. Many pay 8% to 15% a year, and some single-stock option funds advertise yields far higher than that. There are {CAT:option-income} option income ETFs in our <a href="/category/option-income">covered call category</a>.</p>
<h2>What a covered call is</h2>
<p>A covered call means owning a stock (or index) and selling someone else the right to buy it from you at a set price by a set date. The buyer pays you cash up front for that right, called the <em>option premium</em>. That premium is where most of the fund's income comes from.</p>
<h2>The trade-off: capped upside</h2>
<p>If the stock or index shoots past that set price, you give up the gains above it. That is why covered call ETFs tend to lag the market in strong rallies. In flat or choppy markets, the premiums can help them keep up or do better.</p>
<h2>Why yields can be so high</h2>
<p>Option premiums get bigger when the underlying asset is more volatile. That is why funds that sell options on the Nasdaq-100 usually pay more than ones on the S&amp;P 500, and funds on single volatile stocks pay the most. Higher premiums mean more income, but also more risk.</p>
<h2>Watch out for price decay</h2>
<p>Some high-yield option funds pay out more than they earn over time. When that happens, the share price slowly drifts lower, and part of each payout is really your own money coming back to you. Always compare the <b>total return</b>, which includes dividends, not just the yield. Each ETF page on EverythingETFs shows the 1-year price change next to the yield so you can spot this.</p>
<h2>Different flavors of option income ETFs</h2>
<ul><li><b>Index covered call funds</b> sell options on the S&amp;P 500 or Nasdaq-100.</li>
<li><b>Equity premium income funds</b> hold a basket of stocks and sell options against part of it.</li>
<li><b>Single-stock option funds</b> sell options on one company, like Tesla or Nvidia. These pay the most and carry the most risk.</li>
<li><b>0DTE and weekly-pay funds</b> sell very short-dated options and often pay every week.</li></ul>
<h2>Tax note</h2>
<p>Option income is often taxed differently than qualified dividends, and some funds classify part of their payouts as return of capital. The details vary by fund and by your situation, so check the issuer's tax documents or talk to a tax professional.</p>
<p>See every fund in the <a href="/category/option-income">covered call and option income category</a>, or <a href="/compare?t=JEPI,JEPQ,SPYI">compare JEPI, JEPQ and SPYI</a>.</p>''')
add('how-etf-dividends-work','Dividends','How ETF Dividends Work: Yield, Ex-Dates and Payout Schedules','Everything you need to know about ETF distributions: how yield is calculated, when you get paid and why payouts change.','''
<p>Many ETFs pass the income from their holdings on to you as <em>distributions</em>, usually called dividends. Some pay every quarter, some every month and a growing number pay every week.</p>
<h2>How yield is calculated</h2>
<p>On EverythingETFs, the dividend yield shown on every fund page is the <b>trailing 12-month (TTM) yield</b>: the total distributions paid per share over the last year, divided by today's share price. It tells you what the fund actually paid recently, not what it promises to pay.</p>
<p>Issuers often show other yield numbers too, like the <em>distribution rate</em> (the latest payment annualized) or the <em>30-day SEC yield</em> (a standardized estimate of income earned). These can differ a lot from the trailing yield, especially for funds whose payouts change every month.</p>
<h2>Key dates</h2>
<ul><li><b>Declaration date:</b> the fund announces the payout amount.</li>
<li><b>Ex-dividend date:</b> you must own the ETF before this date to receive the payout.</li>
<li><b>Pay date:</b> the cash lands in your brokerage account.</li></ul>
<p>On the ex-dividend date, the share price usually drops by roughly the amount of the payout, because that cash is leaving the fund.</p>
<h2>Payout frequency</h2>
<p>We label each ETF as weekly, monthly, quarterly, semi-annual or annual based on how many distributions it made over the last 12 months. You can filter by payout frequency in the <a href="/etfs">ETF Directory</a>.</p>
<h2>Why payouts change</h2>
<p>ETF distributions are not fixed. Dividend stock funds tend to raise payouts slowly over time as companies grow their dividends. Bond funds move with interest rates. Covered call funds can swing a lot from month to month because option premiums depend on market volatility.</p>
<h2>Yield is not the whole story</h2>
<p>A high yield is only good if the share price holds up. Look at the <b>total return</b>, which combines price change and dividends. Each fund page shows both the yield and the price return so you can see the full picture.</p>
<p>Explore <a href="/category/dividend">dividend ETFs</a> or <a href="/category/option-income">high-income option ETFs</a>.</p>''')
add('leveraged-etfs-explained','Risk','Leveraged and Inverse ETFs: Why 2x Can Lose Money Even When the Index Rises','How daily leveraged ETFs work, what volatility decay is, and why they are built for short-term trading.','''
<p>Leveraged ETFs aim to deliver a multiple, like 2x or 3x, of an index or stock's return. Inverse ETFs aim to deliver the opposite. There are {CAT:leveraged} of them in our <a href="/category/leveraged">leveraged and inverse category</a>.</p>
<h2>The key word is "daily"</h2>
<p>Almost all leveraged ETFs reset their leverage every day. A 2x fund aims to return twice the index's return <b>for one day</b>. Over weeks and months, the results can be very different from twice the index's return.</p>
<h2>Volatility decay, with a simple example</h2>
<p>Say an index starts at 100, falls 10% one day to 90, then rises 11.1% the next day back to 100. The index is flat. A 2x fund falls 20% to 80, then rises 22.2% to about 97.8. The fund lost about 2.2% while the index went nowhere. The more the market swings back and forth, the bigger this drag becomes.</p>
<h2>When they can work</h2>
<p>In a steady, strong trend, daily compounding can work in your favor, and a 2x fund can return more than twice the index. That is why these funds can post huge gains in big rallies, and also why they can lose most of their value in volatile or falling markets.</p>
<h2>Who they are for</h2>
<p>Issuers generally describe these funds as tools for experienced traders who monitor positions closely, not for long-term buy-and-hold investors. Always read the prospectus before buying one.</p>
<p>See every fund in the <a href="/category/leveraged">leveraged and inverse category</a>.</p>''')
add('how-to-choose-an-etf','Basics','How to Choose an ETF: A 6-Step Checklist','A simple checklist for comparing ETFs, from what the fund holds to costs, total return and payout history.','''
<p>With {N} ETFs to choose from, picking one can feel overwhelming. This checklist narrows it down fast.</p>
<h2>1. Start with your goal</h2>
<p>Growth, income or stability? Growth investors often start with <a href="/category/core">core index</a> or <a href="/category/growth">growth ETFs</a>. Income investors look at <a href="/category/dividend">dividend</a>, <a href="/category/option-income">option income</a> and <a href="/category/bonds">bond ETFs</a>.</p>
<h2>2. Know what's inside</h2>
<p>Two funds with similar names can hold very different things. Check the top holdings and how concentrated the fund is on the issuer's website.</p>
<h2>3. Compare costs</h2>
<p>The expense ratio comes out of your returns every year. For similar funds, cheaper usually wins over time.</p>
<h2>4. Look at total return, not just yield</h2>
<p>A fund paying 12% whose price falls 10% a year is not really paying you 12%. Compare price returns and yields together on each fund page.</p>
<h2>5. Check the track record</h2>
<p>Newer funds have less history to judge. Our fund pages show 1, 3 and 5-year returns when available, plus dividend history by year.</p>
<h2>6. Compare side by side</h2>
<p>Put your finalists into the <a href="/compare">ETF comparison tool</a> to see them next to each other.</p>
<p>Not sure where to start? Browse <a href="/categories">all ETF categories</a>.</p>''')
add('etf-vs-mutual-fund','Basics',"ETF vs. Mutual Fund: What's the Difference?",'How ETFs and mutual funds compare on trading, costs, minimums and taxes.','''
<p>ETFs and mutual funds both pool money from many investors to buy a basket of investments. The difference is in how you buy them and how they are run.</p>
<h2>Trading</h2>
<p>ETFs trade on an exchange all day at market prices. Mutual funds are bought and sold once per day at the closing net asset value (NAV).</p>
<h2>Minimums</h2>
<p>ETFs can be bought one share at a time, or even in fractions at many brokers. Many mutual funds have minimum investments.</p>
<h2>Costs</h2>
<p>Index ETFs are often among the cheapest funds available. Mutual funds can also be low cost, but some carry sales loads or higher fees.</p>
<h2>Taxes</h2>
<p>ETFs are generally more tax efficient in taxable accounts, because their structure lets them avoid passing on many capital gains. Mutual funds are more likely to distribute capital gains at year end.</p>
<h2>Which is better?</h2>
<p>For most investors buying in a brokerage account, ETFs offer more flexibility at low cost. Mutual funds can make sense in some retirement plans or for automatic investing. Explore the <a href="/etfs">full ETF directory</a> to see what is available.</p>''')
json.dump(G,open('content/guides.json','w'))
print(len(G))
