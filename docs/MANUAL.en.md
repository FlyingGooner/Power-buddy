# Power buddy – manual

## Get started
Power buddy shows the electricity price in your bidding zone and when it is above and below today's average – so you can see when it is best to run the dishwasher, the washing and charging.
The first time you choose your zone and how your electricity is billed. Type your postcode, or pick SE1–SE4 yourself. The postcode is not saved – only the zone. You change the language (Swedish or English) under Settings.
The zone button (e.g. **SE3**) at the top, next to the version, switches to the next zone when you tap it (SE1 → SE2 → SE3 → SE4 → SE1). On a zone page under Sweden it browses the zones without changing your own zone.
Billing: nothing is preselected – choose what your bill or contract says (most people have Monthly average). Change it under Settings → Price. The billing decides which price is shown at the top of Day: the current quarter-hour price, hourly price or month average. With Monthly average or Fixed price you save nothing by moving your usage. If you have Fixed price you can enter your price (öre/kWh, excluding energy tax and grid fee). Day then shows a line with your price against the variable average for the month so far. It is a simple average over the day – when you use power is not taken into account.
Open the app, look at Day, close. That is all.

## Day
The Day tab shows one day at a time – today first. Below every day the next day is shown in its own card headed Tomorrow's average (below Yesterday: Today's average). Before tomorrow's prices are out it only says Tomorrow's prices arrive around 14:00. The card is smaller: a low chart and Lowest · Average · Highest, with how far the lowest and highest are below and above that day's average. After the heading it says how much dearer or cheaper the next day is than the day above (average vs average), e.g. Tomorrow's average 176 ▼ 29 % (the average in öre/kWh and the difference) (red dearer, green cheaper, blue about the same). Swipe right or tap ‹ for earlier days and › to go forward again; Day in the menu always takes you back to today.
At the top is the current price for how you are billed, with the period it applies to (the average for the hour you are in, e.g. Hourly price 14:00–15:00 – the same as the now bar in the chart; with a monthly average, Month average 1–29 Nov instead), and how far above or below today's average it is (▲/▼ %).
The chart shows the whole day, one bar per hour. The height is the price and the colour shows how it compares with today's average: green more than 10 % below, blue within ±10 % (normal) and red more than 10 % above. Hours that have passed are faded. With 15m/60m at the top (or Settings → Price → Chart) you can choose Quarter-hour price instead: each hour then shows four thin bars, the current quarter is white and the box at the top shows the current quarter-hour price.
Below the chart are the day's lowest hour, today's average (what everything is compared with) and the highest hour, with how far the lowest and highest are below and above the average. The colours are explained at the bottom of the card.
The 10 % limit was chosen from a year of real prices: it gives about 9 red and 10 green hours a day, so the peaks stand out clearly.
Prices are excluding tax and fees, unless you chose With tax and mark-up under Settings → Price.

## Sweden
The Sweden tab shows all four zones as tiles: the price now (large), today's average and lowest–highest, coloured as on Day against the zone's own average: green below, blue normal (±10 %), red above, grey when the price is even. The colours are explained below the tiles. Your zone has a frame.
Tap a tile to see that zone's day. There you find Make it my zone.
Below the tiles a line chart shows all zones in one graph, so the difference between e.g. SE1 and SE4 is visible.

## Month
Month: every day green more than 10 % below the month's average, blue within ±10 % and red more than 10 % above (explained below the calendar), with the day's average price in small text. Below are the lowest day, the month's average and the highest day (with ▼/▲ % against the average), and a comparison with last month and the same month last year (e.g. vs October, vs November 2025).
Change month with ‹ › or by swiping. Tap the heading to go back to now. Tap a day to see that day.
Year (the button next to the month): one bar per month with the year's lowest, average and highest; tap a month to open it. Enter your monthly use under Settings → Price (kWh, optional) to see roughly what the electricity costs per month – the spot price only, without tax and fees.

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
If the prices have not been updated (today's are missing) Day shows a red box at the top with the day the latest prices are for. Tomorrow's prices show below today's when available, normally from about 14:00.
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
