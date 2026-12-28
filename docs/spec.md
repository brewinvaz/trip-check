# Trip Check: how it behaves

Trip Check answers one question for people who take the TTC: **is my trip okay right now?** Commutes, their verdict and notifications need an account. Everything else is open. All times are Toronto time.

## Live data

Every live answer says how fresh it is: `live`, `stale` (vehicles and arrivals over 90 seconds old, alerts over 5 minutes) or `down`. Unless it is live, the screen says so and leaves the old data out.

## Commutes

A commute has a name (up to 60 characters), days, "I leave at", "I arrive by" and 1 to 4 rides. Walks of 1 to 60 minutes can go before, between or after the rides, but never two in a row. A person can have 20.

The builder asks one thing at a time: where you get on, what you take (only routes that leave from there), and where you get off (only later stops). The next ride starts where the last one ended, at the station when the stop is at one. An "arrive by" before the "leave at" is on the next day. A trip that isn't saved yet is kept in the browser's tab, so a reload or signing in again doesn't lose it.

**Home** gives one large answer, for the commute that is on or on soonest, and a line to each of the others. It asks again every 20 seconds.

**A commute's screen** has "Edit" at the top, beside its name, and again at the end with "Delete".

**The lines on Home** have a title and one sentence, such as "Line 5 Eglinton is disrupted". Slow zones alone still say "No disruptions right now", and it never says that when a line can't be checked.

**Two rides join** when the second starts at the stop or station where the first one ended, or within 500 m of it, or when a walk comes between them. After a change or a removal, a ride that no longer joins says so, and a new or changed trip with such a gap can't be saved. A trip that was saved with one before can still change its name or times.

**The way back** reverses the rides and walks. It gets a walk where two rides would no longer join. Each stop becomes the nearest one within 250 m that the route serves in the other direction. A stop with no match is left to choose by hand. Morning times move 9 hours later, and a later trip comes back as soon as it ends.

## The verdict

Only an active alert counts: one that has started and hasn't ended. It **hits** a ride when it names the ride's route, fits its direction, and names no place or one between its two ends. The first rule that fits decides:

1. **Disrupted:** a closure hits a ride, trains pass a station where one starts or ends, or a detour misses a stop where one does.
2. **Can't tell:** the alerts, or the times for a ride, aren't live.
3. **Not running:** nothing is coming for a ride in the next 30 minutes, which is as far as live times look. The next scheduled time is shown.
4. **Slower:** a detour or delay hits a ride, or the first departure is over 20 minutes away.
5. **Okay.**

When more than one rule fits, the reasons come in this order. Slow zones, elevators and escalators are notes of one sentence, and never change the verdict. The last two count only where a ride starts or ends. Buses can show a detour for hours after it is over, so while the TTC's list of service alerts is live, one that isn't on it is a note too: "May be over". On a route with branches, only the vehicles that reach the stop where the ride ends count. Each reason starts with its route: "504: Detour via Queen St".

**When you'd arrive** adds up the walks, the wait for each ride, its scheduled time on board, and 3 minutes for each change without a walk. Later rides use the live departures from when you'd get there, or half the usual gap when live times don't reach that far. There is no arrival time when the trip is disrupted or not running, or when a part can't be timed.

**The latest you can leave** is just in time for the last departure that still arrives by "I arrive by", less the walk before it. It adds nothing to be safe. With a 4 minute walk, streetcars live at 8:15 and 8:25, and 20 minutes on board, someone who has to arrive by 8:40 reads "Leave by 8:11 to arrive by 8:40". After the last live departure it goes on with the timetable, without cancelled trips and without one due within half the usual gap of the last live one, which is probably the same one. Then it says "about", and also when a later ride has no live times that far ahead. When it is too late, it says "Leave now: you'd arrive about 8:45, 5 min late". It isn't there on other days, or when there is no arrival time. On Home and on the commute's screen it comes first, and when you'd arrive if you left now is the line under it. A time that has gone by isn't shown.

**Another way** shows when a trip is disrupted or not running because of one ride: one bus or streetcar, without a change, from within 500 m of where that ride starts to within 500 m of where it ends. It has to have a live departure that you can walk to within 30 minutes, no disruption on that stretch, live alerts, and a time that beats walking. The one that arrives first is shown, and when there is none the app says so. A walk is the straight line and a quarter more, at 80 m a minute.

| Example                                               | Verdict           |
| ----------------------------------------------------- | ----------------- |
| Eglinton to Union, no service St Clair to Bloor-Yonge | Disrupted         |
| The same closure, starting at 11 tonight, at 8 am     | Okay              |
| Eglinton to Union, slow zone Union to King            | Okay, with a note |
| A detour misses a stop part way along my bus ride     | Slower            |
| A detour misses the stop where I get on               | Disrupted         |
| A detour that only buses still show                   | Okay, with a note |
| Nothing wrong, but the alerts are 10 minutes old      | Can't tell        |

## Notifications

Once a minute, for each commute from an hour before it starts until it ends, on its days, everyone is told about a disruption that hits a ride. Each person is told once, and it is recorded before it is sent. One "all clear" follows when the alert has been missing from three good checks in a row while the commute is on. A disruption that comes back after that, or on a later day, is new, so people are told again. One that is still on, is missing for a check or two, or changes its name is not. A device belongs to whoever turned notifications on last, and signing out turns them off there.

**Time to go** is off until someone turns it on, for each commute: "Work: leave by 7:42. Your trip looks okay." It goes out 10 minutes before the latest time to leave, or before "I leave at" when the trip can't be timed, once for each day's trip. It is recorded before it is sent. It is never sent while the trip is disrupted, isn't running or can't be checked, nor within 5 minutes of a disruption notification. If a delay takes away the last minutes at once, it says "leave now".

## Signing in

A six-digit code by email. It lasts 10 minutes, works once and allows five tries. An address can ask every 30 seconds and 6 times an hour, and a network 100 times an hour. Codes and sessions are stored only as hashes. A session lasts 90 days.

## Transit

- **Bunches and gaps:** two vehicles of a route within 2 minutes of each other are a bunch. A wait over twice the usual one, and at least 15 minutes, is a gap, and the app says how often one usually comes there at this time, when the timetable is even enough to say. A strip shows the vehicles as dots along the route.
- **Early or late:** the predicted time at the next stop against the timetable, for the same trip and stop. On time is 1 minute early to 5 late. The TTC uses those limits only where a route starts, so its own figure is a different one. Our figure always says "on time at their next stop".
- **Speed:** a chosen bus or streetcar shows its speed in km/h, or "Stopped" under 3 km/h. It is left out when the vehicle hasn't reported for 90 seconds.
- **How full:** seats, few seats or full, only when the feed says so.
- **Step-free:** a station counts only when every platform has a step-free way in, the alerts are live and none of its elevators is out. When that can't be checked, it says "We don't know".
- **The number on Alerts** in the toolbar is how many disruptions are on now. Slow zones and elevators are always there, so they are not counted, and there is no number when the alerts are not live.
- **Alerts:** the subway and the worst come first. Slow zones fold into one card, elevators have a screen of their own, and an alert that hasn't started is under "Coming up".
- **Cancelled trips:** a stop shows one for the hour before it was due, crossed out and marked "Cancelled". It never counts as the next departure or as a scheduled time. A commute has a note when the trip that someone would have taken is cancelled: "504: the 5:10 pm is cancelled". The time comes from the timetable, so a trip that isn't in it can't be shown.
- **Scheduled times:** only when nothing live is coming, always labelled "Scheduled".
- **The timetable** covers a few weeks. The app looks for a newer one every morning, and when it starts with one that is about to end, and changes to it without a restart. If the next one isn't out in time, scheduled times are those of a similar day, and a live vehicle is placed by its route and next stops, without saying how late it is.
- **Trains on the map** are estimates from next-train times, and say so. A chosen one shows its line, where it is going and its next stations. Trains keep their order, so each new estimate goes to the train that it moves the least.
- **Vehicles on the map** that would cover each other are drawn a little apart.
- **Choosing on the map** lights the route, dims the rest, and puts the choice in the address so it can be shared. Following a vehicle keeps it in the middle until the map is moved.
- **Closed parts** of a subway line are grey and dashed. **Bike Share docks and road closures** are off until switched on.
- **Lines:** 1, 2, 4, 5 and 6 are each normal, slow zones, disrupted, or "can't tell" when the feed isn't live.
- **Bike Share near a stop** or station is up to three docks within 300 m. Each is a ring that fills with the share of bikes.
- **The departure board** fills the screen for a stop or station, is always dark, and keeps the screen on where the browser allows it.
- **Search** finds routes, stations and stops by name or number while a word is still being typed, so "yonge stree" finds what "yonge street" does. A bus's branch letter is allowed: "52G" finds the 52. The timetable doesn't list the letters, so any letter after a real number does.
- **Saved places** stay in the browser and need no account. A person can have 20.
- **Location** is asked for after a tap, sent once and not kept. A walk is the straight line and a quarter more, at 80 m a minute.
- **The middle of the map** is a second way to find stops, and needs no location. The list is made once for each tap, and "Look here again" waits until the map has moved. Each walk is from that middle. The address rounds it to about 100 metres, because the map can be centred on where someone is.

## When a page is missing or breaks

- **404:** a wrong address, or a route, stop, station, board or commute that doesn't exist, shows a streetcar's sign saying "Not in service". The words name what is missing, and lead to search and Home.
- **500:** a screen that crashes says "Out of service", with "Try again" and "Go to Home". If the whole app crashes, the same page comes with its own styles, in the saved theme.

## Left out, and why

- **Offline mode:** old times could mislead people, and live times are the point. Without a connection, one plain screen says so, shows no times, and opens the page again when the connection is back.
- **A 3D ride along the route:** downtown buildings hide the vehicle, and it doesn't answer the question.
