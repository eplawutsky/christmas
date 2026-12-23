# Christmas Puzzle Hub: setup guide

Everything lives in two folders:

- `site/` is the web page (games, styling, and **`site/js/content.js`, the only file you edit for puzzles**).

## Scored vs. just for fun

`content.js` has two lists, each marked with a big ##### banner:

- **`scored`**: the competition. Each person gets one try at each, and points go to the leaderboard. Each needs a unique `id`.
- **`bonus`**: just for fun, shown under "More puzzles" on the home screen. Never scored, replayable, no id needed. Add as many as you like. Hidden Cats lives here as an endless puzzle: a fresh board (6×6, 7×7 or 8×8) every time.

To move a puzzle between lists, cut and paste its `{ … },` block. The `#check` page shows the two lists under separate headings.
- `apps-script/Code.gs` is the little script that turns a Google Sheet into the shared leaderboard.

## 1. Make the leaderboard Sheet (about 10 minutes)

1. Go to sheets.new and name the sheet something like "Christmas scores".
2. Open **Extensions > Apps Script**. Delete what's there and paste in all of `apps-script/Code.gs`. Click Save.
3. Click **Deploy > New deployment**. Click the gear next to "Select type" and pick **Web app**.
   - Description: anything
   - Execute as: **Me**
   - Who has access: **Anyone** (this is what lets players skip logging in)
4. Click **Deploy**, then **Authorize access** and allow it. Google will warn that the app isn't verified, because it's your own script: choose Advanced > Go to (project name).
5. Copy the **Web app URL** (it ends in `/exec`).
6. Paste it into `site/js/content.js` as `scoresUrl: "https://script.google.com/macros/s/…/exec",`

A "Scores" tab appears in the Sheet on the first finished puzzle. Only each person's first result per puzzle counts. You can edit a Points cell to correct a score, or delete rows to reset.

If you ever change `Code.gs`, use **Deploy > Manage deployments > Edit (pencil) > Version: New version** so the URL stays the same.

## 2. Put the site online with GitHub Pages

The site needs to be a GitHub repository with Pages switched on. Claude can do this part for you once GitHub is connected; otherwise:

1. Create a free account at github.com, then a new **public** repository called `christmas`.
2. On the repository page, choose **Add file > Upload files** and drag in everything inside the `site` folder (`index.html` plus the `css` and `js` folders). Commit.
3. Go to **Settings > Pages**, set Source to **Deploy from a branch**, branch **main**, folder **/ (root)**, and Save.
4. After a minute the site is live at `https://<your-username>.github.io/christmas/`.

Note: a public repository means someone who found it could read the answers in `content.js`. Nobody will go looking, but don't link the repository itself to the family; share only the game address.

## 3. Check your puzzles

Open `https://<your-username>.github.io/christmas/#check`. It shows each puzzle solved, lists anything that needs fixing in red, and tests the leaderboard connection.

## 4. On Christmas Day

- The TV page (`#board`) shows a QR code for the game address, `img/qr.svg`. If the address ever changes, that picture and `SITE` in `js/app.js` need to change too.
- Full screen: Android phones switch to full screen on the first tap. iPhones and iPads can't do that for web pages, so suggest Share › **Add to Home Screen**: the icon then opens the puzzles full screen like an app.
- Put `…/christmas/#board` on a TV or laptop for a live leaderboard that refreshes every 20 seconds.
- When someone types their name, a row with the game "join" and 0 points is added to the Sheet. It puts them on the leaderboard so the monkeys can welcome them. It is not a puzzle and adds no points.
- The monkeys on the TV page do something new every about 30 seconds. Tap or click one to make it happen right away. To change the timing or add an antic, see `js/antics.js`.
- Each player types their first name once. Two people can share a tablet: tap "Not you?" to switch players.
- In the repository the site files sit at the top level, next to this guide.
- After your own dry run, open `#check` and tap **Clear this device**, and delete the test rows in the Sheet.

## Scoring (scored list only: 20 points max per puzzle, 100 total for all five)

| Puzzle | Points |
|---|---|
| Word guess | 20 if solved in 1 or 2 guesses, then 16, 12, 8, 4 for guesses 3 to 6; 0 if not solved |
| Mini crossword | 20 minus 1 per 30 seconds, minus 2 per "Check letters"; at least 7 if solved; 0 if given up |
| Four groups | 20 for a perfect solve; fewer for mistakes or groups left unfound |
| Theme search | 20 minus 3 per hint, at least 7; 0 if given up |
| Carol trivia | 1 point per correct answer (20 questions) |
