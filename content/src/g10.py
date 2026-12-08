from gx import add, save, NOTE, nxt
I='Income strategies'
add('option-income-etf-types', I, 'Income', 'Types of Option Income ETFs: Covered Calls, 0DTE, ELNs and Put-Writes',
'The main ways option income ETFs generate their payouts, from classic covered calls to daily options and structured notes, and what each means for you.', f'''
<p class="lead">Option income ETFs all sell options to collect premium, but they do it in very different ways. The method shapes how much upside you keep, how steady the payout is and how it's taxed.</p>
<table class="t2"><thead><tr><th>Method</th><th>How it works</th><th>Trade-off</th></tr></thead><tbody>
<tr><td><b>Classic covered call</b></td><td>Owns the stocks and sells calls on all of them</td><td>High income, little upside in rallies</td></tr>
<tr><td><b>Partial / out-of-the-money calls</b></td><td>Sells calls on part of the portfolio, or above the current price</td><td>Lower yield, more upside kept</td></tr>
<tr><td><b>Equity-linked notes (ELNs)</b></td><td>Buys notes from banks that pay option-like income</td><td>Smooth payouts, adds bank credit risk, usually ordinary income</td></tr>
<tr><td><b>0DTE / daily options</b></td><td>Sells options that expire the same day</td><td>Very high payouts that change weekly</td></tr>
<tr><td><b>Put-writing</b></td><td>Sells puts, holds T-bills as collateral</td><td>Income with downside exposure, little dividend income</td></tr>
<tr><td><b>Synthetic / single stock</b></td><td>Uses options to mimic one stock, then sells calls</td><td>Huge yields, big price-decay risk</td></tr></tbody></table>
<p>Whatever the method, judge it the same way: total return compared with simply owning the underlying index. Compare covered call funds in <a href="/best/covered-call-etfs">the best covered call ETFs</a>, and read about their <a href="/guides/covered-call-etf-taxes">taxes</a>.</p>
{nxt('monthly-income-portfolio','Building a monthly income portfolio')}''')

add('monthly-income-portfolio', I, 'Income', 'How to Build a Monthly Income Portfolio With ETFs',
'A simple framework for building ETF income that arrives every month, balancing yield, growth and safety.', f'''
<p class="lead">A monthly income portfolio mixes ETFs so cash lands in your account every month. The trick is balancing three things: yield now, growth of that yield over time, and keeping your principal intact.</p>
<h2>A simple three-layer framework</h2>
<div class="cards3"><div><b>Foundation (stable)</b><p>T-bill and bond ETFs. Lower yield, very steady principal, monthly pay.</p></div><div><b>Core (growing)</b><p>Dividend growth ETFs. Quarterly, but the income rises over time.</p></div><div><b>Boost (high income)</b><p>Covered call ETFs that have held their price. Higher monthly or weekly payouts.</p></div></div>
<p>Size the boost layer carefully and favor funds with a strong total return record. Use the <a href="/guides/dividend-income-calculator">income calculator</a> to see what each layer pays, and screen with the "Safe high yield" preset in the <a href="/advanced-screener">advanced screener</a>.</p>
{nxt('preferred-stock-etfs','Preferred stock ETFs')}''')

add('preferred-stock-etfs', I, 'Income', 'Preferred Stock ETFs Explained: Bond-Like Income From Stocks',
'How preferred stocks work, why preferred ETFs yield more than regular dividend funds, and how they react to interest rates.', f'''
<p class="lead">Preferred stocks sit between bonds and common stocks. They pay fixed dividends that must be paid before common dividends, but they usually don't grow. Preferred ETFs bundle hundreds of them, mostly from banks, insurers and utilities, for yields often in the 5% to 7% range.</p>
<ul><li><b>Rate sensitive</b>: like bonds, prices tend to fall when long-term rates rise.</li><li><b>Limited upside</b>: many can be "called" (bought back) by the issuer at a set price.</li><li><b>Taxes</b>: often a mix of qualified and ordinary dividends.</li></ul>
{nxt('high-yield-bond-etfs','High-yield bond ETFs')}''')

add('high-yield-bond-etfs', I, 'Income', 'High-Yield (Junk) Bond ETFs: More Income, More Credit Risk',
'What high-yield bond ETFs own, why they pay more than Treasuries, and how they behave in recessions.', f'''
<p class="lead">High-yield bond ETFs hold debt from companies with lower credit ratings. They pay more interest than Treasury or investment-grade funds to compensate for a higher chance of defaults. In good times they behave a bit like stocks; in recessions they can drop meaningfully.</p>
<p>Short-duration high-yield funds reduce interest rate risk; senior loan funds hold floating-rate loans whose payouts rise with rates. Compare in <a href="/best/bond-etfs">the best bond ETFs</a> and the <a href="/best/high-yield-etfs">safe high-yield list</a>.</p>
{nxt('bdc-etfs','BDC ETFs')}''')

add('bdc-etfs', I, 'Income', 'BDC ETFs: High Income From Private Company Lending',
'What business development companies are, why BDC ETFs show such high expense ratios, and the risks behind the yield.', f'''
<p class="lead">Business development companies (BDCs) lend to and invest in mid-sized private companies, and must pay out most of their income, so yields are often 9% to 12%. BDC ETFs hold a basket of them.</p>
<p>Their expense ratios look huge (sometimes 9%+) because rules require the fund to include the BDCs' own operating costs ("acquired fund fees"). That cost is already reflected in the BDCs' returns; it isn't charged twice. Dividends are mostly ordinary income, so they fit well in an IRA.</p>
{nxt('option-income-etf-types','Types of option income ETFs')}''')

C='Costs and fees'
add('hidden-etf-costs', C, 'Costs', 'The Hidden Costs of ETFs Beyond the Expense Ratio',
'Spreads, tax drag, premiums, tracking difference and trading habits: the costs that never show up on the fee line.', f'''
<p class="lead">The expense ratio is the cost you see. The others are quieter: what you pay to trade, how taxes chip away at returns, and how closely the fund follows its index. Together they can matter as much as the fee.</p>
<table class="t2"><thead><tr><th>Cost</th><th>How to keep it low</th></tr></thead><tbody>
<tr><td><a href="/guides/bid-ask-spread">Bid-ask spread</a></td><td>Trade liquid funds with limit orders</td></tr>
<tr><td>Tax drag</td><td>Use the right <a href="/guides/asset-location">account for each fund</a></td></tr>
<tr><td><a href="/guides/nav-premium-discount">Premium to NAV</a></td><td>Avoid buying niche funds at big premiums</td></tr>
<tr><td><a href="/guides/tracking-error">Tracking difference</a></td><td>Pick index funds that trail their index by about their fee</td></tr>
<tr><td>Over-trading</td><td>Fewer trades, longer holding periods</td></tr></tbody></table>
<div class="tool" data-tool="taxdrag"></div>
{nxt('expense-ratios-explained','Expense ratios explained')}''')
save()
