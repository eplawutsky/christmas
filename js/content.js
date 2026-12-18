/*
  ============================================================
  CHRISTMAS PUZZLE HUB: YOUR CONTENT
  ============================================================
  This is the only file you need to edit to change the puzzles.

  Rules of thumb:
  - Keep the quotes and commas exactly as they are around each value.
  - Letters can be typed in any case; the games use capitals.
  - After editing, open the site with #check at the end of the
    address (for example  https://yourname.github.io/christmas/#check )
    to see every puzzle solved and any problems listed in red.
  - Every game needs a unique "id". If you change a puzzle after
    people have played it, give it a new id so old scores don't mix.

  Everything below is SAMPLE content. Replace it with your own.
  ============================================================
*/

window.HUB = {
  // Shown at the top of the home screen.
  title: "Christmas Puzzle Hub",
  subtitle: "Five puzzles. Fourteen players. One champion.",

  // Paste the Google Sheet web app address here (see SETUP.md).
  // Leave it empty ("") to play without the shared leaderboard.
  scoresUrl: "",

  // The games, in the order they appear on the home screen.
  games: [

    // ---------------------------------------------------------
    // 1. WORD GUESS: guess the hidden word in six tries.
    //    The answer can be 4 to 7 letters long.
    //    Any letters are accepted as guesses (no dictionary check).
    // ---------------------------------------------------------
    {
      id: "word-2026",
      type: "wordguess",
      name: "Word Guess",
      blurb: "Find the hidden word in six tries.",
      answer: "CAROL",
      tries: 6
    },

    // ---------------------------------------------------------
    // 2. MINI CROSSWORD
    //    grid: one line per row, letters for answers and # for
    //    black squares. Every row must be the same length.
    //    Clues are matched to answers by the WORD itself,
    //    so you never have to work out the numbers.
    // ---------------------------------------------------------
    {
      id: "mini-2026",
      type: "mini",
      name: "Mini Crossword",
      blurb: "A quick five-by-five. Beat the clock.",
      grid: [
        "#DEER",
        "BELLE",
        "ALIVE",
        "RATED",
        "EYES#"
      ],
      across: {
        DEER:  "Rudolph, for one",
        BELLE: "Southern ___ (or Beauty's name in a Disney tale)",
        ALIVE: "\"The hills are ___ with the sound of music\"",
        RATED: "Like most holiday movies, G or PG",
        EYES:  "\"His ___ how they twinkled!\" (A Visit from St. Nicholas)"
      },
      down: {
        BARE:  "Like maple trees in December",
        DELAY: "Airport headache on December 23",
        ELITE: "Top tier",
        ELVES: "North Pole workshop staff",
        REED:  "Clarinet part"
      }
    },

    // ---------------------------------------------------------
    // 3. FOUR GROUPS: sort 16 words into four hidden groups.
    //    level 1 = easiest (gold), 4 = trickiest (purple).
    //    Each group needs exactly four words, all 16 different.
    // ---------------------------------------------------------
    {
      id: "groups-2026",
      type: "groups",
      name: "Four Groups",
      blurb: "Sort sixteen words into four sets of four.",
      mistakes: 4,
      groups: [
        { level: 1, name: "On the dinner table", words: ["TURKEY", "STUFFING", "GRAVY", "PUDDING"] },
        { level: 2, name: "Santa's reindeer", words: ["COMET", "CUPID", "BLITZEN", "VIXEN"] },
        { level: 3, name: "___ bell", words: ["JINGLE", "SLEIGH", "DOOR", "BLUE"] },
        { level: 4, name: "___ light", words: ["CANDLE", "MOON", "STAR", "FLASH"] }
      ]
    },

    // ---------------------------------------------------------
    // 4. THEME WORD SEARCH: find the theme words hidden as
    //    snaking paths in a 6 x 8 letter grid. Every letter is
    //    used exactly once. The "spanner" crosses the board
    //    from one side to the other.
    //    The letters in spanner + words must add up to exactly
    //    48 (the grid size). #check tells you the current total.
    //    Changing "seed" shuffles the layout.
    // ---------------------------------------------------------
    {
      id: "search-2026",
      type: "search",
      name: "Theme Search",
      blurb: "Trace the hidden theme words. Every letter counts.",
      clue: "Trim the tree",
      spanner: "DECORATE",
      words: ["TINSEL", "LIGHTS", "GARLAND", "ANGEL", "STAR", "BAUBLE", "RIBBON"],
      seed: 7
    },

    // ---------------------------------------------------------
    // 5. HIDDEN CATS: a logic puzzle. Place one cat in every
    //    row, every column and every coloured patch. Cats never
    //    touch, not even corner to corner. Some squares show
    //    how many cats are next to them, like Minesweeper.
    //    size: 6 to 9 (bigger is harder).
    //    Changing "seed" makes a brand new puzzle.
    // ---------------------------------------------------------
    {
      id: "cats-2026",
      type: "cats",
      name: "Hidden Cats",
      blurb: "Logic puzzle. Find the cats napping under the tree.",
      size: 7,
      seed: 2026
    }
  ]
};
