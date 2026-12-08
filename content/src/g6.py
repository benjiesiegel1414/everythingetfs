from gx import add, save, NOTE, nxt
S='Accounts'
add('roth-ira-etfs', S, 'Accounts', 'Roth IRA for ETF Investors: 2026 Limits and the Best Funds to Hold',
'How a Roth IRA works, the 2026 contribution and income limits, and why high-growth and high-income ETFs shine inside one.', f'''
<p class="lead">A Roth IRA is a retirement account you fund with money you've already paid tax on. Everything inside grows tax-free, and qualified withdrawals in retirement are tax-free too. For ETF investors, that means no tax on dividends, no tax on rebalancing and no tax on decades of growth.</p>
{NOTE}
<h2>2026 limits</h2>
<table class="t2"><tbody><tr><td>Contribution limit</td><td><b>$7,500</b> (combined across all your IRAs)</td></tr><tr><td>Extra catch-up at 50+</td><td>$1,100 (total $8,600)</td></tr><tr><td>Income phase-out, single</td><td>$153,000 to $168,000</td></tr><tr><td>Income phase-out, married filing jointly</td><td>$242,000 to $252,000</td></tr></tbody></table>
<p>You need earned income at least equal to your contribution. Contributions (not earnings) can be withdrawn any time without tax or penalty.</p>
<h2>What to hold in a Roth</h2>
<div class="cards3"><div><b>Your highest-growth funds</b><p>Decades of tax-free compounding on funds like $QQQM or $VUG is the biggest win.</p></div><div><b>Tax-inefficient income</b><p>Covered call, REIT and bond funds that pay mostly ordinary income.</p></div><div><b>Not great: international</b><p>Foreign tax withheld inside an IRA can't be credited back.</p></div></div>
{nxt('traditional-ira-vs-roth','Traditional IRA vs. Roth IRA')}''',
[('What is the Roth IRA limit for 2026?','$7,500, or $8,600 if you are 50 or older. Eligibility phases out between $153,000 and $168,000 of modified AGI for single filers and $242,000 to $252,000 for married couples filing jointly.')])

add('traditional-ira-vs-roth', S, 'Accounts', 'Traditional IRA vs. Roth IRA: Which Is Better for You?',
'Pay tax now or later? A simple way to choose between a traditional and Roth IRA, with examples.', f'''
<p class="lead">A traditional IRA can give you a tax deduction now, and you pay tax when you withdraw in retirement. A Roth gives no deduction now, but withdrawals are tax-free. The core question: do you expect your tax rate to be higher now, or later?</p>
{NOTE}
<table class="t2"><thead><tr><th></th><th>Traditional IRA</th><th>Roth IRA</th></tr></thead><tbody><tr><td>Tax break</td><td>Now (if eligible to deduct)</td><td>Later (tax-free withdrawals)</td></tr><tr><td>Withdrawals in retirement</td><td>Taxed as income</td><td>Tax-free if qualified</td></tr><tr><td>Required minimum distributions</td><td>Yes, later in life</td><td>None for the original owner</td></tr><tr><td>Best when</td><td>Your tax rate is high now</td><td>Your tax rate is low now, or you're young</td></tr></tbody></table>
<p>Many people split the difference: traditional 401(k) at work for the deduction, Roth IRA on the side. See <a href="/guides/401k-vs-ira">401(k) vs. IRA</a>.</p>
{nxt('401k-vs-ira','401(k) vs. IRA')}''')

add('401k-vs-ira', S, 'Accounts', '401(k) vs. IRA: Where Should Your Next Dollar Go?',
'The 2026 401(k) and IRA limits, why the employer match comes first, and a simple order for funding your accounts.', f'''
<p class="lead">A 401(k) is offered through your job; an IRA you open yourself. The 401(k) has much higher limits and often an employer match. The IRA usually has more fund choices, including any ETF you want.</p>
{NOTE}
<table class="t2"><thead><tr><th>2026</th><th>401(k)</th><th>IRA</th></tr></thead><tbody><tr><td>Employee limit</td><td>$24,500</td><td>$7,500</td></tr><tr><td>Catch-up, age 50+</td><td>$8,000</td><td>$1,100</td></tr><tr><td>Catch-up, ages 60 to 63</td><td>$11,250</td><td>$1,100</td></tr><tr><td>Investment choices</td><td>Plan's menu</td><td>Almost anything</td></tr></tbody></table>
<h2>A common order of operations</h2>
<ol><li>401(k) up to the full employer match (it's free money).</li><li>Max a Roth IRA, filled with low-cost ETFs.</li><li>Back to the 401(k) toward the limit.</li><li>Then a <a href="/guides/taxable-brokerage-account">taxable brokerage account</a>.</li></ol>
{nxt('taxable-brokerage-account','The taxable brokerage account')}''')

add('taxable-brokerage-account', S, 'Accounts', 'The Taxable Brokerage Account: Flexible, Simple and Underrated',
'What a regular brokerage account is good for, how ETFs keep its tax bill low, and which funds belong there.', f'''
<p class="lead">A taxable (regular) brokerage account has no contribution limits and no withdrawal rules. You pay tax on dividends each year and on gains when you sell. ETFs are one of the best things to hold in one, because most rarely distribute capital gains.</p>
{NOTE}
<h2>Best fits</h2>
<ul><li>Broad index ETFs that pay mostly <a href="/guides/how-dividends-are-taxed">qualified dividends</a>.</li><li>International funds (you can claim the <a href="/guides/foreign-tax-credit-international-etfs">foreign tax credit</a>).</li><li>Municipal bond ETFs if you're in a high bracket.</li></ul>
<h2>Tricks that help</h2>
<ul><li>Hold over a year before selling for long-term rates.</li><li>Use <a href="/guides/tax-loss-harvesting-etfs">tax-loss harvesting</a> in down years.</li><li>Pick specific lots when selling (<a href="/guides/cost-basis-explained">cost basis</a>).</li></ul>
{nxt('hsa-investing-etfs','Investing your HSA in ETFs')}''')

add('hsa-investing-etfs', S, 'Accounts', 'Investing Your HSA in ETFs: The Triple Tax Advantage',
'How a health savings account works, the 2026 limits, and why investing the balance can make it a stealth retirement account.', f'''
<p class="lead">A health savings account (HSA) pairs with a high-deductible health plan. Contributions are tax-deductible, growth is tax-free, and withdrawals for qualified medical costs are tax-free. Many HSA providers let you invest the balance in ETFs or index funds.</p>
{NOTE}
<p>For 2026 the HSA limits are $4,400 for self-only coverage and $8,750 for family coverage, plus $1,000 extra at 55+. After 65, non-medical withdrawals are taxed like a traditional IRA, without penalty.</p>
<p>A common approach: pay current medical bills out of pocket if you can, invest the HSA in a broad low-cost ETF, and let it grow for decades.</p>
{nxt('asset-location','Asset location')}''')

add('asset-location', S, 'Accounts', 'Asset Location: Which ETFs Go in Which Account',
'A simple map of which ETF types belong in a Roth, traditional IRA or taxable account to keep more of what you earn.', f'''
<p class="lead">Asset location means putting each type of fund in the account where it's taxed the least. Same funds, same mix, potentially thousands of dollars less tax over time.</p>
{NOTE}
<table class="t2"><thead><tr><th>Account</th><th>Good homes</th></tr></thead><tbody><tr><td><b>Roth IRA</b></td><td>Highest expected growth (growth, tech, small caps); high-income funds you'll hold for decades</td></tr><tr><td><b>Traditional IRA / 401(k)</b></td><td>Taxable bonds, REITs, covered call and option income funds</td></tr><tr><td><b>Taxable account</b></td><td>Broad index ETFs, qualified-dividend funds, international funds, muni bonds</td></tr></tbody></table>
<p>Our grades include a <b>Tax efficiency</b> pillar so you can spot tax-heavy funds quickly. Filter by it in the <a href="/advanced-screener?view=Grades">advanced screener</a>.</p>
{nxt('first-1000-dollars','How to invest your first $1,000')}''')
save()
