from gx import add, save, NOTE, nxt
S='Taxes'
QT = '''<table class="t2"><thead><tr><th>Tax year</th><th>Filing status</th><th>0% rate up to</th><th>15% rate up to</th><th>20% rate above</th></tr></thead><tbody>
<tr><td rowspan="4"><b>2026</b></td><td>Single</td><td>$49,450</td><td>$545,500</td><td>$545,500</td></tr><tr><td>Married filing jointly</td><td>$98,900</td><td>$613,700</td><td>$613,700</td></tr><tr><td>Head of household</td><td>$66,200</td><td>$579,600</td><td>$579,600</td></tr><tr><td>Married filing separately</td><td>$49,450</td><td>$306,850</td><td>$306,850</td></tr>
<tr><td rowspan="4"><b>2025</b></td><td>Single</td><td>$48,350</td><td>$533,400</td><td>$533,400</td></tr><tr><td>Married filing jointly</td><td>$96,700</td><td>$600,050</td><td>$600,050</td></tr><tr><td>Head of household</td><td>$64,750</td><td>$566,700</td><td>$566,700</td></tr><tr><td>Married filing separately</td><td>$48,350</td><td>$300,000</td><td>$300,000</td></tr>
<tr><td rowspan="3"><b>2024</b></td><td>Single</td><td>$47,025</td><td>$518,900</td><td>$518,900</td></tr><tr><td>Married filing jointly</td><td>$94,050</td><td>$583,750</td><td>$583,750</td></tr><tr><td>Head of household</td><td>$63,000</td><td>$551,350</td><td>$551,350</td></tr>
</tbody></table><p style="font-size:13px;color:#8A948E">Taxable income thresholds for qualified dividends and long-term capital gains. Source: IRS Revenue Procedures 2023-34, 2024-40 and 2025-32.</p>'''

add('how-dividends-are-taxed', S, 'Taxes', 'How Dividends Are Taxed in 2026 (and 2025, 2024): Qualified vs. Ordinary',
'Qualified and ordinary dividend tax rates by year and filing status, the 3.8% investment tax, and a calculator to estimate your bill.', f'''
<p class="lead">In a regular brokerage account, dividends are taxed in the year you receive them. <b>Qualified dividends</b> get the lower long-term capital gains rates of 0%, 15% or 20%. <b>Ordinary dividends</b> are taxed at your regular income tax rate, from 10% to 37%. Inside an IRA, 401(k) or Roth IRA, neither is taxed when paid.</p>
{NOTE}
<div class="tool" data-tool="divtax"></div>
<h2>Qualified dividend rates by year</h2>
{QT}
<p>Your rate depends on your <b>total taxable income</b>, not just your dividends. Lots of people in lower brackets pay 0% on qualified dividends.</p>
<h2>Which ETF payouts are qualified?</h2>
<table class="t2"><thead><tr><th>Usually qualified</th><th>Usually ordinary</th></tr></thead><tbody>
<tr><td>Dividends from U.S. stock ETFs like $VOO, $SCHD, $VIG</td><td>Bond ETF interest ($BND, $AGG, T-bill funds)</td></tr>
<tr><td>Many international stock ETF dividends (from qualifying countries)</td><td>REIT ETF dividends (though see the <a href="/guides/section-199a-reit-dividends">199A deduction</a>)</td></tr>
<tr><td></td><td>Most covered call and option income (unless it's <a href="/guides/return-of-capital-explained">return of capital</a> or index option gains)</td></tr></tbody></table>
<p>You also have to meet a <a href="/guides/qualified-dividend-holding-period">holding period</a> for a dividend to count as qualified.</p>
<h2>The 3.8% net investment income tax</h2>
<p>If your modified adjusted gross income is above $200,000 (single) or $250,000 (married filing jointly), an extra 3.8% applies to investment income, including dividends. These thresholds are not adjusted for inflation.</p>
<h2>Ordinary income brackets (2026)</h2>
<table class="t2"><thead><tr><th>Rate</th><th>Single</th><th>Married filing jointly</th></tr></thead><tbody>
<tr><td>10%</td><td>Up to $12,400</td><td>Up to $24,800</td></tr><tr><td>12%</td><td>Up to $50,400</td><td>Up to $100,800</td></tr><tr><td>22%</td><td>Up to $105,700</td><td>Up to $211,400</td></tr><tr><td>24%</td><td>Up to $201,775</td><td>Up to $403,550</td></tr><tr><td>32%</td><td>Up to $256,225</td><td>Up to $512,450</td></tr><tr><td>35%</td><td>Up to $640,600</td><td>Up to $768,700</td></tr><tr><td>37%</td><td>Above $640,600</td><td>Above $768,700</td></tr></tbody></table>
<p>State taxes are extra in most states (Florida, Texas and a handful of others have no state income tax).</p>
{nxt('return-of-capital-explained','Return of capital (ROC) explained')}''',
[('How are ETF dividends taxed in 2026?','Qualified dividends are taxed at 0%, 15% or 20% depending on taxable income. In 2026 the 0% rate applies up to $49,450 for single filers and $98,900 for married couples filing jointly. Ordinary dividends are taxed at regular income rates.'),('Are dividends taxed in a Roth IRA?','No. Dividends inside a Roth IRA are not taxed when paid, and qualified withdrawals are tax-free.'),('What is the qualified dividend tax rate for 2025?','0% up to $48,350 of taxable income for single filers ($96,700 married filing jointly), 15% up to $533,400 ($600,050), and 20% above that.')])

add('qualified-dividend-holding-period', S, 'Taxes', 'The Qualified Dividend Holding Period (the 61-Day Rule)',
'How long you must hold an ETF for its dividends to count as qualified, with a simple example and the dates that matter.', f'''
<p class="lead">To get the lower qualified rate, you must hold the shares for more than 60 days during the 121-day window that starts 60 days before the ex-dividend date. In practice: hold at least 61 days around the ex-date and you're fine.</p>
{NOTE}
<h2>Example</h2>
<p>An ETF goes ex-dividend on March 20. The window runs from January 19 to May 19. If you owned the shares for 61 or more days inside that window, the dividend can be qualified. If you bought on March 10 and sold on March 25, it's taxed as ordinary income.</p>
<h2>Who this affects</h2>
<p>Mostly traders who move in and out quickly. Long-term holders meet the rule automatically. The ETF itself also has to meet the holding rules on the stocks it owns, which is why your 1099 shows qualified and ordinary amounts separately.</p>
{nxt('return-of-capital-explained','Return of capital explained')}''',
[('How long do I need to hold an ETF for qualified dividends?','More than 60 days during the 121-day period that begins 60 days before the ex-dividend date.')])

add('return-of-capital-explained', S, 'Taxes', 'Return of Capital (ROC) Explained: Good ROC vs. Bad ROC',
'What return of capital means on an ETF distribution, how it lowers your cost basis, when it is a tax advantage and when it is a warning sign.', f'''
<p class="lead">Return of capital (ROC) is a distribution that the fund classifies as giving you back part of your own investment rather than paying you income. It usually isn't taxed when you receive it. Instead, it lowers your <a href="/guides/cost-basis-explained">cost basis</a>, which means a bigger taxable gain (or smaller loss) when you eventually sell.</p>
{NOTE}
<h2>A simple example</h2>
<p>You buy 100 shares at $50 ($5,000). Over a year you receive $600, and the fund says $400 of it was return of capital. You pay no tax on that $400 now, and your cost basis drops to $4,600. Sell later for $5,000 and you have a $400 gain, taxed then, often at long-term rates.</p>
<h2>"Good" ROC vs. "bad" ROC</h2>
<div class="cards3"><div><b>Tax-efficient ROC</b><p>Many covered call and option funds use accounting rules that classify part of their payout as ROC even when the fund earned the money. You defer the tax, and the share price holds up.</p></div><div><b>Destructive ROC</b><p>The fund pays out more than it earns and literally hands back your principal. The giveaway: the share price keeps sliding. That's <a href="/guides/nav-erosion-price-decay">price decay</a>.</p></div><div><b>How to tell</b><p>Look at total return and the share price trend over several years. ROC plus a stable or rising price is usually fine.</p></div></div>
<h2>Where to see it</h2>
<ul><li><b>19a-1 notices</b>: funds that pay from sources other than income must publish an estimate of the breakdown with each payment. These are estimates.</li><li><b>Form 1099-DIV, box 3</b>: the final, official nondividend (ROC) amount for the year.</li></ul>
<p>If ROC ever reduces your cost basis to zero, any further ROC is taxed as a capital gain.</p>
{nxt('form-1099-div-explained','Form 1099-DIV explained')}''',
[('Is return of capital taxable?','Not when you receive it. It lowers your cost basis instead, so you pay tax later as a capital gain when you sell, unless your basis has already hit zero.'),('Is return of capital bad?','Not always. Many option income funds classify payouts as ROC for tax reasons while the share price holds steady. It is a problem when the fund pays out more than it earns and the price keeps falling.')])

add('form-1099-div-explained', S, 'Taxes', 'Form 1099-DIV Explained: What Each Box Means for ETF Investors',
'A plain-English walkthrough of the 1099-DIV boxes that matter for ETF investors: 1a, 1b, 2a, 3, 5 and 7.', f'''
<p class="lead">Each winter your broker sends a Form 1099-DIV summarizing the distributions you received in a regular brokerage account. It's the official breakdown of how each dollar is taxed. You don't get one for IRAs or Roth IRAs.</p>
{NOTE}
<table class="t2"><thead><tr><th>Box</th><th>What it shows</th><th>What it means for you</th></tr></thead><tbody>
<tr><td><b>1a</b></td><td>Total ordinary dividends</td><td>All dividends, including the qualified part</td></tr>
<tr><td><b>1b</b></td><td>Qualified dividends</td><td>The part taxed at 0%, 15% or 20%</td></tr>
<tr><td><b>2a</b></td><td>Total capital gain distributions</td><td>Taxed at long-term capital gains rates</td></tr>
<tr><td><b>3</b></td><td>Nondividend distributions</td><td><a href="/guides/return-of-capital-explained">Return of capital</a>; lowers your cost basis</td></tr>
<tr><td><b>5</b></td><td>Section 199A dividends</td><td>REIT dividends that may qualify for a 20% deduction</td></tr>
<tr><td><b>7</b></td><td>Foreign tax paid</td><td>May qualify for the <a href="/guides/foreign-tax-credit-international-etfs">foreign tax credit</a></td></tr>
<tr><td><b>12</b></td><td>Exempt-interest dividends</td><td>Municipal bond income, generally free of federal tax</td></tr></tbody></table>
<h2>Why it sometimes arrives late or gets corrected</h2>
<p>Funds don't finalize the breakdown until after year-end. Brokers often send 1099s in mid-February and corrected ones in March for funds with ROC. If you hold income ETFs, waiting until March to file can save you an amended return.</p>
{nxt('section-199a-reit-dividends','REIT dividends and the 199A deduction')}''')

add('section-199a-reit-dividends', S, 'Taxes', 'REIT ETF Dividends and the Section 199A Deduction',
'Why REIT ETF dividends are mostly ordinary income, how the 20% qualified business income deduction lowers the tax, and where to hold REIT funds.', f'''
<p class="lead">Most dividends from REIT ETFs are ordinary dividends, not qualified. The good news: the portion reported in box 5 of your 1099-DIV (Section 199A dividends) generally qualifies for a 20% deduction, which effectively lowers the tax rate on that income. The 2025 tax law made this deduction permanent.</p>
{NOTE}
<h2>What it means in numbers</h2>
<p>In the 24% bracket, $1,000 of ordinary REIT dividends would normally cost $240 in federal tax. With the 20% deduction, only $800 is taxed: about $192. There's a holding period requirement (more than 45 days around the ex-date).</p>
<h2>Where to hold REIT ETFs</h2>
<p>Even with the deduction, REIT income is taxed more heavily than qualified dividends, so many investors prefer holding REIT funds in an IRA or Roth IRA. See <a href="/guides/asset-location">asset location</a>, and browse <a href="/best/reit-etfs">the best REIT ETFs</a>.</p>
{nxt('foreign-tax-credit-international-etfs','The foreign tax credit')}''')

add('foreign-tax-credit-international-etfs', S, 'Taxes', 'International ETFs and the Foreign Tax Credit',
'Why foreign countries withhold tax on your international ETF dividends and how to get some of it back on your U.S. return.', f'''
<p class="lead">Many countries withhold tax on dividends paid to foreign investors. When your international ETF receives dividends, some is withheld before it reaches you. In a taxable account, you can usually claim a credit for that foreign tax (box 7 of your 1099-DIV), so you aren't taxed twice.</p>
{NOTE}
<ul><li>Under $300 of foreign tax ($600 married filing jointly), most people can claim the credit directly without the extra Form 1116.</li><li>In an IRA or Roth IRA, the withheld foreign tax is lost; you can't claim the credit. That's one reason some investors hold international funds in taxable accounts.</li></ul>
<p>Compare international funds in <a href="/best/international-etfs">the best international ETFs</a>.</p>
{nxt('k1-etfs-mlp-commodity','K-1 ETFs: MLPs and commodity funds')}''')

add('k1-etfs-mlp-commodity', S, 'Taxes', 'K-1 ETFs: Commodity Futures Funds, MLPs and Why Taxes Get Messy',
'Which ETFs send a Schedule K-1 instead of a 1099, why it complicates your taxes, and the 1099-friendly alternatives.', f'''
<p class="lead">Most ETFs send a simple 1099. A few, mostly commodity futures funds structured as partnerships, send a Schedule K-1 instead. K-1s often arrive late, can be complex, and may create state filing obligations. Many investors simply avoid them.</p>
{NOTE}
<h2>Common K-1 situations</h2>
<ul><li><b>Commodity futures partnerships</b>: some oil, natural gas and broad commodity funds.</li><li><b>Futures-based funds taxed under the 60/40 rule</b>: gains are taxed 60% long-term and 40% short-term regardless of holding period.</li><li><b>Physical gold and silver trusts</b>: no K-1, but gains are taxed as collectibles at up to 28%.</li></ul>
<h2>The 1099 alternatives</h2>
<p>Many commodity funds now use a structure that sends a 1099 instead ("No K-1" funds). Most MLP ETFs, like <a href="/etf/amlp">$AMLP</a>, are structured as corporations and send a 1099, though that structure has its own tax drag.</p>
{nxt('wash-sale-rule-etfs','The wash sale rule')}''')

add('wash-sale-rule-etfs', S, 'Taxes', 'The Wash Sale Rule for ETFs, in Plain English',
'What counts as a wash sale, the 30-day window, how it applies to similar ETFs and dividend reinvestment, and how to avoid it.', f'''
<p class="lead">If you sell an investment at a loss and buy the same or a "substantially identical" one within 30 days before or after the sale, the loss is disallowed for now. It isn't gone forever: it's added to the cost basis of the new shares.</p>
{NOTE}
<h2>Watch out for</h2>
<ul><li><b>Automatic dividend reinvestment</b>: a reinvested dividend within 30 days can trigger a small wash sale.</li><li><b>Buying in an IRA</b>: buying the same fund in your IRA within the window can disallow the loss permanently.</li><li><b>"Substantially identical"</b>: the IRS hasn't defined it precisely for ETFs. Two S&amp;P 500 funds from different issuers are a gray area; swapping to a fund that tracks a different index is generally treated as safer.</li></ul>
{nxt('tax-loss-harvesting-etfs','Tax-loss harvesting with ETFs')}''')

add('tax-loss-harvesting-etfs', S, 'Taxes', 'Tax-Loss Harvesting With ETFs: Turn Down Years Into Tax Savings',
'How selling an ETF at a loss can offset gains and up to $3,000 of income, while staying invested by swapping to a similar fund.', f'''
<p class="lead">Tax-loss harvesting means selling an investment that's down to lock in the loss for taxes, then buying a similar (not identical) fund so you stay invested. Losses offset capital gains, plus up to $3,000 a year of regular income, and unused losses carry forward.</p>
{NOTE}
<h2>How it works</h2>
<ol><li>Your ETF is down $5,000 in a taxable account.</li><li>You sell it and immediately buy a fund with a different index but similar exposure.</li><li>You use the $5,000 loss against gains or income, and you're still invested.</li><li>Wait at least 31 days before buying the original fund back, if you want it back (see the <a href="/guides/wash-sale-rule-etfs">wash sale rule</a>).</li></ol>
<p>Use <a href="/vs/voo-vs-vti">head-to-head comparisons</a> and the <a href="/advanced-screener">screener</a> to find similar funds.</p>
{nxt('capital-gains-distributions-etfs','Capital gains distributions')}''')

add('capital-gains-distributions-etfs', S, 'Taxes', 'ETF Capital Gains Distributions: Why They Are Rare (and When They Happen)',
'Why most ETFs avoid paying capital gains, which types still do, and how to check before buying late in the year.', f'''
<p class="lead">When a fund sells holdings at a profit, it has to pass those gains to shareholders as a capital gains distribution, which is taxable in a regular account. Most index ETFs rarely do this, thanks to the in-kind redemption process (see <a href="/guides/how-etfs-work-creation-redemption">how ETFs work</a>).</p>
{NOTE}
<h2>Which ETFs are more likely to distribute gains</h2>
<ul><li>Some actively managed ETFs and option strategy funds.</li><li>Bond funds and funds holding futures.</li><li>Funds converted from mutual funds, or funds with big strategy changes.</li></ul>
<h2>Before buying in November or December</h2>
<p>Issuers often publish estimated year-end distributions in the fall. If a fund is about to pay a large one, buying after the ex-date avoids getting taxed on gains you didn't earn.</p>
{nxt('covered-call-etf-taxes','How covered call ETFs are taxed')}''')

add('covered-call-etf-taxes', S, 'Taxes', 'How Covered Call ETF Distributions Are Taxed',
'Ordinary income, return of capital and the 60/40 rule for index options: what actually shows up on your 1099 from option income funds.', f'''
<p class="lead">Covered call and option income ETFs can produce three different tax treatments, and the mix depends on how the fund is built. That's why two funds with the same yield can leave you with very different after-tax income.</p>
{NOTE}
<table class="t2"><thead><tr><th>Source</th><th>Typical tax treatment</th></tr></thead><tbody>
<tr><td>Premiums from options on individual stocks or ETFs</td><td>Often short-term gains, paid out as ordinary dividends</td></tr>
<tr><td>Options on broad indexes like the S&amp;P 500 or Nasdaq-100 (Section 1256 contracts)</td><td>60% long-term / 40% short-term, regardless of holding period</td></tr>
<tr><td>Structured notes (ELNs)</td><td>Generally ordinary income</td></tr>
<tr><td>Payouts classified as return of capital</td><td>Not taxed now; lowers your cost basis</td></tr></tbody></table>
<p>Funds that use index options and report large ROC portions can be noticeably more tax-efficient in a taxable account. In an IRA or Roth, none of this matters while the money stays inside.</p>
<p>Read more in <a href="/guides/covered-call-etfs-explained">covered call ETFs explained</a> and <a href="/guides/return-of-capital-explained">return of capital</a>.</p>
{nxt('net-investment-income-tax','The 3.8% net investment income tax')}''')

add('net-investment-income-tax', S, 'Taxes', 'The 3.8% Net Investment Income Tax on Dividends',
'Who owes the extra 3.8% tax on dividends and capital gains, the income thresholds, and why they never go up.', f'''
<p class="lead">The net investment income tax (NIIT) is an extra 3.8% on dividends, interest, capital gains and other investment income for higher earners. It applies to the smaller of your net investment income or the amount your modified AGI exceeds the threshold.</p>
{NOTE}
<table class="t2"><thead><tr><th>Filing status</th><th>Threshold (modified AGI)</th></tr></thead><tbody><tr><td>Single or head of household</td><td>$200,000</td></tr><tr><td>Married filing jointly</td><td>$250,000</td></tr><tr><td>Married filing separately</td><td>$125,000</td></tr></tbody></table>
<p>These thresholds are not adjusted for inflation, so more people owe NIIT every year. Investment income inside IRAs, 401(k)s and Roth IRAs isn't counted.</p>
{nxt('cost-basis-explained','Cost basis explained')}''')

add('cost-basis-explained', S, 'Taxes', 'Cost Basis Explained: FIFO, Specific Lots and Average Cost',
'What cost basis is, how reinvested dividends and return of capital change it, and which lot method can lower your taxes when you sell.', f'''
<p class="lead">Your cost basis is what you paid for your shares, including reinvested dividends. When you sell, your taxable gain is the sale price minus your basis. Track it well and you can choose which shares to sell, which can lower your tax bill.</p>
{NOTE}
<h2>Lot methods</h2>
<table class="t2"><thead><tr><th>Method</th><th>How it works</th></tr></thead><tbody><tr><td><b>FIFO</b></td><td>First shares bought are the first sold. Often the default.</td></tr><tr><td><b>Specific identification</b></td><td>You pick the lots, for example the highest-cost shares to realize the smallest gain.</td></tr><tr><td><b>Average cost</b></td><td>Common for mutual funds; some brokers allow it for ETFs.</td></tr></tbody></table>
<h2>What changes your basis</h2>
<ul><li>Reinvested dividends add new lots (and raise total basis).</li><li><a href="/guides/return-of-capital-explained">Return of capital</a> lowers your basis.</li><li>Disallowed <a href="/guides/wash-sale-rule-etfs">wash sale</a> losses get added to the replacement shares.</li></ul>
{nxt('roth-ira-etfs','Roth IRAs for ETF investors')}''')

save()
