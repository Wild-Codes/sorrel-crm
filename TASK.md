# Your task

Sorrel CRM is a small CRM: a made-up product with invented data. This repository is the base for one question of your screening.

## How it works

1. Your screening question tells you which task to do: **Task A** (fix a bug) or **Task B** (build a small feature). If it does not say, choose one.
2. Clone or download this repository and work on your own computer. Setup is in `README.md`. You need Node 22.13 or newer.
3. You have the time the screening question gives you. Use whatever tools you normally use, including AI assistants.
4. Then you record your screen and walk us through your solution. You do not upload or send any code: we only see the recording.

Not finished when the time is up? Show what you have and explain how you would finish it. A partial solution that you can explain well is worth more than a finished one that you cannot explain.

## What to cover in the recording

Talk as you go, and say the important things out loud (for example the numbers you see on the screen), do not only show them.

1. **The problem, in plain words.** For the bug: what was wrong and why it happened. For the feature: what you built and where its limits are.
2. **Your change.** Show the code you changed and walk through it.
3. **How you know it works.** Show it running. If you used an AI tool, tell us what you asked it for and how you checked what it gave you.
4. **One thing you decided against.** Another way you could have solved it, and why you did not choose it.

## Task A: fix a bug

> **SOR-142: Pipeline column totals don't match the cards**
>
> Reported by Tom Whitaker, Sales Manager
>
> On the Pipeline board, the total in a column header doesn't match the cards in that column. Example: Proposal says **$99,000**, but its four cards add up to **$45,000** ($20,000 + $14,000 + $7,500 + $3,500). The New column looks right. I use these totals in the Monday forecast, so I need to be able to trust them.
>
> One more thing: when I move a deal to another column with "Move to", the header totals don't change until I reload the page.
>
> **Expected:** every pipeline total equals the sum of the deals it covers, on the board and wherever else pipeline totals are shown, and it changes as soon as a deal moves, without a page reload.

Both problems Tom describes belong to this ticket.

## Task B: build a small feature

> **SOR-150: Show who moved a deal to its current stage**
>
> Requested by Tom Whitaker, Sales Manager
>
> On the deal page I can see since when a deal has been in its stage (for example "In stage since 16 Nov 2026"), but not who moved it there. I want to see the person as well. For example, after Maya moves a deal on 9 December: "In stage since 9 Dec 2026, moved by Maya Okafor".
>
> **Wanted:**
>
> - When the stage of a deal changes, the person who made the change is saved, however the change is made ("Move to" on the board or the form on the deal page).
> - The deal page shows that person next to "In stage since".
> - Saving a deal without changing its stage does not change the person.
> - For deals that are already in the system, nobody was saved. Decide what the page shows for them and tell us.

## For both tasks

- The numbers in the tickets are from the starting data. `npm run db:reset` puts the data back into that state at any time.
- Treat the data as production data. Do not edit the demo data or change records by hand to make numbers fit. If the data or the database needs to change, do it the way you would for a live system.
- The tests are ordinary project code. If a test is wrong, change it and say why.
- If you notice other problems, mention them in the recording and leave the code as it is.
- Please do not publish your solution: other candidates get the same task.
