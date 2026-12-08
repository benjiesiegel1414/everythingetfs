import json
P = []
P.append(dict(slug='dgro-the-dividend-fund-that-skips-the-highest-yielders', ticker='DGRO', date='2026-12-08', author='Benjie',
title='DGRO: The Dividend ETF That Deliberately Skips the Highest Yielders',
desc="Why the iShares Core Dividend Growth ETF throws out the top 10% of yielders, what that has meant for its payout, and where it fits in a real portfolio.",
tag='ETF of the Day', html='''
<p class="lead">$DGRO is a dividend ETF that does something that sounds backwards: it refuses to own the highest-yielding stocks. And that one rule is a big part of why its payout has grown every full year since 2022, with no cuts.</p>
<p>I've spent a decade building a dividend portfolio, and if there's one lesson I had to learn the hard way, it's that the biggest yield on the screen is rarely the best income in the long run. $DGRO is basically that lesson turned into a fund.</p>
<h2>The one-sentence version</h2>
<p>The iShares Core Dividend Growth ETF owns about 400 U.S. companies that have raised their dividends for at least five years in a row, can afford to keep doing it, and <i>aren't</i> among the highest yielders in the market.</p>
<h2>How it picks stocks</h2>
<p>$DGRO tracks the Morningstar US Dividend Growth Index. To get in, a company has to pass four screens:</p>
<ol><li><b>Five straight years of dividend growth.</b></li><li><b>A payout ratio under 75%</b>, so it isn't paying out nearly everything it earns.</li><li><b>A positive earnings forecast</b> from analysts.</li><li><b>Its dividend yield can't be in the top 10%</b> of the market.</li></ol>
<p>That last rule is the twist. A very high yield is often a warning sign: the stock price has fallen because investors are worried, or the company is paying out more than it can sustain. By cutting those off, $DGRO tilts toward companies that are growing their payouts rather than stretching them. Holdings are weighted by how many dividend dollars each company pays, with a cap so no single stock dominates, and the list is rebuilt once a year.</p>
<h2>What the payout has actually done</h2>
<figure class="ig"><div class="dbars">
<div><b>$1.17</b><i style="height:80%"></i><small>2022</small></div>
<div><b>$1.32</b><i style="height:90%"></i><small>2023</small></div>
<div><b>$1.39</b><i style="height:95%"></i><small>2024</small></div>
<div><b>$1.45</b><i style="height:100%"></i><small>2025</small></div></div>
<figcaption>Total $DGRO distributions per share by calendar year. Up every year, from $1.17 to $1.45.</figcaption></figure>
<p>That's roughly 7.5% a year of payout growth over the full years in our data, and the last 12 months ($1.49 per share) are about 8% higher than the 12 months before. That's the kind of steady, boring raise I want from the dividend side of my portfolio.</p>
<h2>The trade-off: you get less income today</h2>
<p>At about 1.9% today, $DGRO's yield isn't exciting. $10,000 pays roughly $190 a year right now. If you need a big paycheck immediately, this isn't that fund.</p>
<p>What you get instead is growth on both sides. Over the last five years, $DGRO's total return with dividends reinvested was about <b>10.7% a year</b>, almost dead even with the S&amp;P 500's 10.9% over the same stretch. Its share price grew about 8% a year on its own. That's a dividend fund keeping pace with the market while paying you a rising income. Not many can say that.</p>
<h2>How it holds up when things get ugly</h2>
<p>This is the part I care about most. In the weeks the S&amp;P 500 fell over the last five years, $DGRO dropped on average only about 65% as much. Its worst peak-to-trough decline in that window was about 19%. It gives up some upside in big rallies, but it cushions the bad weeks, which makes it a lot easier to keep holding and keep reinvesting.</p>
<h2>What I like</h2>
<ul><li>A 0.08% expense ratio. That's $8 a year on $10,000.</li><li>About $45 billion in assets and huge daily trading volume, so it's cheap and easy to trade.</li><li>A rule-based way to avoid yield traps.</li><li>Qualified dividends, which are taxed more gently than the income from most high-yield funds.</li></ul>
<h2>What would make me pause</h2>
<ul><li><b>The low starting yield.</b> If you're retired and living off the checks, you may want a higher-yield fund alongside it.</li><li><b>Overlap.</b> If you already own $SCHD, $VIG or an S&amp;P 500 fund, many of the same big names show up. Check the overlap before stacking dividend growth funds.</li><li><b>It does trail in hot growth markets.</b> It beat or matched the S&amp;P 500 in only about 28% of rolling 12-month stretches.</li></ul>
<h2>Who it's for</h2>
<p>Someone with 10+ years ahead of them who wants a growing dividend, low costs and a smoother ride than the full market. It also works well as the "growth" half of an income portfolio, next to a higher-yield fund.</p>
<h2>My take</h2>
<p>$DGRO is one of the cleanest examples of what dividend growth investing is supposed to look like: a modest yield today, a payout that keeps rising, and total returns that roughly keep up with the market. It's not flashy, and that's the point. It earns an <b>A-</b> in our grading, held back mostly by trailing the S&amp;P 500 in strong growth years. If I were building a dividend portfolio from scratch, it's one of the first funds I'd shortlist.</p>
<p style="color:#8A948E;font-size:13px">Numbers are from our database as of December 8, 2026, and the index rules come from Morningstar's published methodology. This is my opinion and education, not financial advice. Do your own research before investing.</p>'''))
json.dump(P, open('/home/claude/ee/site/content/blog.json', 'w'))
print('ok')
