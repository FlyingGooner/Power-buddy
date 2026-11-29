# Power buddy – manual

## Get started
Power buddy shows the electricity price in your bidding zone and tells you when it is best to start the dishwasher, the washing and charging.
The first time you choose a language, your zone and how your electricity is billed. Type your postcode, or pick SE1–SE4 yourself. The postcode is not saved – only the zone.
Billing: nothing is preselected – choose what your bill or contract says (most people have Monthly average). If your bill says hourly price, choose Per hour – the plan then shows whole hours (Dishwasher from 23:00). With Monthly average or Fixed price the plan is still shown, but you save nothing by moving your usage.
Open the app, read the plan at the top, close. That is all.

## Day
The Day tab shows one day at a time – today first. Swipe left or tap › for tomorrow (once the prices are out, about 13:00), right or ‹ for earlier days. Tap the heading (↺) to go back to today.
At the top is a timeline: Now (the price right now) → when the two cheapest hours in a row start, among all known prices (the average price then, ▼ how much lower) → when the price rises again (▲ how much). The dots have the same colours as the bars: green = lower, yellow = normal, red = higher than the day's average. The time applies to everything that can wait: dishwasher, washing, shower, charging.
For a day other than today it shows the day's low period (green) and high period (red), in time order.
If the price now is at most 5 % (at least 2 öre) above the lowest, it says best now (yellow) or low price (green), and how long until the price rises (in 42 min).
prel. means preliminary: not all prices for the night are published yet. Tomorrow's prices arrive about 13:00.
If the programmes can't start at the same time, one line per programme with its own time is shown instead.
Below the timeline, Price per hour shows the whole day: the height is the price, the colour lower (▼ green), normal (● yellow) or higher (▲ red) compared with the day's average. If the day's lowest and highest hour differ by less than 10 öre/kWh the bars are grey and the app says Even price – then it doesn't matter when you start. The price is shown at now, the cheapest and the most expensive hour. Hours that have passed are faded.
Prices are excluding tax and fees, unless you chose With tax and mark-up under Settings → Price.

## How the time is chosen
Every programme has a start window – when you can press start, e.g. Dishwasher 18:00–23:00. The app never suggests a time outside the window.
For every quarter in the window the average price over the whole programme is calculated, even into the night. The cheapest start is B.
The app shows the earliest start that is at most 10 % more expensive than B (at least 2 öre). So you do not have to wait an hour to save a few öre. Change the margin under Settings → Price.

## All zones
The Zones tab shows all four zones as tiles: the price now (large), today's average and lowest–highest, coloured lower/normal/higher against the zone's own average (grey when the price is even). Your zone has a frame.
Tap a tile to see that zone's day. There you find Make it my zone.
Below the tiles a line chart shows all zones in one graph, so the difference between e.g. SE1 and SE4 is visible.

## Month
Month: every day coloured by its average price, with the number in small text. Below is the month's average, the lowest and highest day, and a comparison with last month and the same month last year.
Change month with ‹ › or by swiping. Tap the heading to go back to now. Tap a day to see that day.

## Programmes
Under Settings → Programmes there are Household (dishwasher, washing, dryer, shower – anything that can wait until the evening) and Charge car from the start. Tap a programme to change it, write your own examples or set kW, or + New programme.
Per programme: name, how long it runs (in quarters), start window (earliest and latest start), which days, and power in kW if you want to see the saving in kronor.
A window can cross midnight, e.g. 22:00–02:00.
Remove a programme with Remove – Undo is there right after.

## Price
The app first shows the electricity price only – the power exchange price, without tax, VAT or mark-up. Choose With tax and mark-up to add your supplier's mark-up, the energy tax and VAT. The grid fee is not included.
The energy tax is preset to 36 öre/kWh (2026, without VAT). Some municipalities in northern Sweden have a lower tax – change the value then.

## Bidding zone
Sweden has four zones: SE1 Luleå, SE2 Sundsvall, SE3 Stockholm and SE4 Malmö. Change it under Settings → General → Bidding zone.
The postcode lookup is approximate. The borders follow the grid, not postcodes. Near a border the app tells you – check the zone on your electricity bill.

## Where the prices come from
Electricity prices provided by Elpriset just nu.se.
A GitHub Action fetches the prices a few times a day (about 13:30, 15:00 and 18:00), checks them and saves them as files on the app's own site. The app only fetches from there – your phone never talks to anyone else.
The prices are kept on the phone, so the app works offline with what it has already fetched. Clear them under Settings → Data.

## Back
Back closes what is open (a day, a bar, a programme) and then goes back through the tabs you visited.

## Backup and moving
The backup file only holds your settings and programmes – the prices are fetched again. Under Settings → General → Data: tap Save backup file.
The file is always encrypted with your code, which the app creates for you. Under Your code there are Show, Copy and New code. Keep the code in your password manager.
Read backup file replaces the settings – Undo is there right after.
Delete all data removes settings, programmes, saved prices and the code from the phone.

## Install as an app
Android (Chrome): open the app's link, tap ⋮ and choose Install app.
iPhone (Safari): tap Share and choose Add to Home Screen.

## Privacy
No account, no analytics, no ads. The browser blocks every request except to the app's own site. The postcode is only used on the phone and is not saved.
