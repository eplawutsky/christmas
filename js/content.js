/*
  ============================================================
  CHRISTMAS PUZZLE HUB: YOUR CONTENT
  ============================================================
  This is the only file you need to edit to change the puzzles.

  The file has two lists:

    scored: [ ... ]   THE COMPETITION. Each person plays each of these
                      ONCE, and the points go to the leaderboard.

    bonus:  [ ... ]   JUST FOR FUN. Shown under "More puzzles". Never
                      scored, can be replayed as often as people like.
                      Add as many as you want.

  To move a puzzle between the two, cut it from one list and paste it
  into the other (including its { and }, and the comma after it).

  Rules of thumb:
  - Keep the quotes and commas exactly as they are around each value.
  - Letters can be typed in any case; the games use capitals.
  - After editing, open the site with #check at the end of the address
    (https://eplawutsky.github.io/christmas/#check) to see every puzzle
    solved, with any problems listed in red.
  - Every SCORED puzzle needs a unique "id". If you change a scored
    puzzle after people have played it, give it a new id.
    Bonus puzzles don't need an id.

  Puzzle types: "wordguess", "mini", "groups", "search", "cats".
  Greek works in "wordguess" and "groups" (see the Greek examples
  in the bonus list).
  Each type's fields are explained on the first example of it below.

  Everything below is SAMPLE content. Replace it with your own.
  ============================================================
*/

window.HUB = {
  // Shown at the top of the home screen.
  title: "Plawutsky Christmas Puzzles",
  subtitle: "Four scored puzzles. One champion. Plenty more for fun.",

  // Paste the Google Sheet web app address here (see SETUP.md).
  // Leave it empty ("") to play without the shared leaderboard.
  scoresUrl: "https://script.google.com/macros/s/AKfycbwsIToHgTeSANNVWSSjPANpk1hegNuM1-_QOGrUMps01XhhEZm0rikNCzDWJveGDeecmg/exec",

  // ##########################################################
  // ##  SCORED: THE COMPETITION (one try each, on the board) ##
  // ##########################################################
  scored: [

    // ---------------------------------------------------------
    // WORD GUESS: guess the hidden word in six tries.
    //   answer: 4 to 7 letters. Guesses must be real words
    //   (checked against the lists in the words folder); your
    //   answer is always accepted.
    // ---------------------------------------------------------
    {
      id: "word-final",
      type: "wordguess",
      name: "Word Guess",
      blurb: "Find the hidden word in six tries.",
      answer: "SCARF",
      tries: 6
    },

    // ---------------------------------------------------------
    // MINI CROSSWORD
    //   grid: one line per row, letters for answers and # for
    //   black squares. Every row must be the same length.
    //   Clues are matched to answers by the WORD itself,
    //   so you never have to work out the numbers.
    // ---------------------------------------------------------
    {
      id: "mini-family",
      type: "mini",
      name: "Mini Crossword",
      blurb: "A quick five-by-five. Beat the clock.",
      grid: [
        "#DASH",
        "FORCE",
        "ANGEL",
        "SOUND",
        "TREE#"
      ],
      across: {
        DASH:  "\"___ away! ___ away! ___ away all!\" (The Night Before Christmas)",
        FORCE: "Push hard",
        ANGEL: "Figure on top of many Christmas trees",
        SOUND: "Safe and ___",
        TREE:  "It gets decorated in the living room"
      },
      down: {
        FAST:  "Quick",
        DONOR: "Charity giver",
        ARGUE: "What families might do over the last piece of pie",
        SCENE: "Nativity ___",
        HELD:  "Carried in your arms"
      }
    },

    // ---------------------------------------------------------
    // FOUR GROUPS: sort 16 words into four hidden groups.
    //   level 1 = easiest (gold), 4 = trickiest (pink).
    //   Exactly four words per group, all 16 different.
    // ---------------------------------------------------------
    {
      id: "groups-family",
      type: "groups",
      name: "Four Groups",
      blurb: "Sort sixteen words into four sets of four.",
      mistakes: 4,
      groups: [
        { level: 1, name: "Winter wear", words: ["MITTENS", "TOQUE", "PARKA", "BOOTS"] },
        { level: 2, name: "___cake", words: ["FRUIT", "CUP", "PAN", "CHEESE"] },
        { level: 3, name: "Snow___", words: ["BALL", "FLAKE", "PLOW", "STORM"] },
        { level: 4, name: "Things with needles", words: ["PINE", "CACTUS", "PORCUPINE", "COMPASS"] }
      ]
    },

    // ---------------------------------------------------------
    // THEME SEARCH: find theme words hidden as snaking paths
    //   in a 6 x 8 letter grid. Every letter is used once.
    //   The "spanner" crosses the board side to side.
    //   Letters in spanner + words must add up to exactly 48.
    //   #check shows the current total. "seed" shuffles the layout.
    // ---------------------------------------------------------
    {
      id: "search-family",
      type: "search",
      name: "Theme Search",
      blurb: "Trace the hidden theme words. Every letter counts.",
      clue: "Who's at the table?",
      spanner: "OURGUESTS",
      words: ["DANNY", "TALIA", "SUMMER", "SIMON", "MARY", "MICHELLE", "STEVEN"],
      seed: 7
    }
  ],

  // ##########################################################
  // ##  BONUS: JUST FOR FUN (never scored, replay any time)  ##
  // ##########################################################
  // Only the fields that make the puzzle are needed here.
  // "name" is optional; puzzles are numbered automatically.
  bonus: [
    // HIDDEN CATS: endless logic puzzles, a fresh board every time.
    // size is the starting size (6, 7 or 8); players can switch.
    { type: "cats", size: 7 },

    // CHRISTMAS MINI PUTT: 18 built-in holes (nothing to fill in).
    { type: "putt" },

    // Extra word guesses
    { type: "wordguess", answer: "HOLLY" },
    { type: "wordguess", answer: "FROST" },
    { type: "wordguess", answer: "COCOA" },
    { type: "wordguess", answer: "CHEER" },
    { type: "wordguess", answer: "SLEIGH" },
    { type: "wordguess", answer: "WREATH" },
    { type: "wordguess", answer: "PORCH" },
    { type: "wordguess", answer: "SANTA" },
    { type: "wordguess", answer: "SANDY" },
    { type: "wordguess", answer: "VIXEN" },
    { type: "wordguess", answer: "HOCKEY" },
    { type: "wordguess", answer: "TWIST" },
    { type: "wordguess", answer: "JOLLY" },
    { type: "wordguess", answer: "FUDGE" },
    { type: "wordguess", answer: "GLAZE" },
    { type: "wordguess", answer: "SKATE" },
    { type: "wordguess", answer: "MYRRH" },
    { type: "wordguess", answer: "FJORD" },
    { type: "wordguess", answer: "KAZOO" },
    { type: "wordguess", answer: "PIXIE" },
    { type: "wordguess", answer: "GAUDY" },
    { type: "wordguess", answer: "SOOTY" },
    { type: "wordguess", answer: "TWIRL" },
    { type: "wordguess", answer: "CIDER" },
    { type: "wordguess", answer: "ROAST" },

    // Extra four groups, easiest (#1) to hardest (#10)
    {
      type: "groups",
      groups: [
        { level: 1, name: "On the dinner table", words: ["TURKEY", "STUFFING", "GRAVY", "PUDDING"] },
        { level: 2, name: "Santa's reindeer", words: ["COMET", "CUPID", "BLITZEN", "VIXEN"] },
        { level: 3, name: "___ bell", words: ["JINGLE", "SLEIGH", "DOOR", "BLUE"] },
        { level: 4, name: "___ light", words: ["CANDLE", "MOON", "STAR", "FLASH"] }
      ]
    },
    {
      type: "groups",
      groups: [
        { level: 1, name: "Winter sports", words: ["SKIING", "SKATING", "CURLING", "SLEDDING"] },
        { level: 2, name: "Gift wrap supplies", words: ["TAPE", "RIBBON", "BOW", "PAPER"] },
        { level: 3, name: "Evergreens", words: ["FIR", "SPRUCE", "PINE", "CEDAR"] },
        { level: 4, name: "Hidden ICE", words: ["NOTICE", "PRICE", "JUICE", "OFFICE"] }
      ]
    },
    {
      type: "groups",
      groups: [
        { level: 1, name: "Breakfast foods", words: ["TOAST", "PANCAKE", "BACON", "CEREAL"] },
        { level: 2, name: "Farm animals", words: ["COW", "PIG", "HORSE", "SHEEP"] },
        { level: 3, name: "Card suits", words: ["HEART", "SPADE", "CLUB", "DIAMOND"] },
        { level: 4, name: "___ cream", words: ["ICE", "SOUR", "SHAVING", "WHIPPED"] }
      ]
    },
    {
      type: "groups",
      groups: [
        { level: 1, name: "Hot drinks", words: ["COCOA", "CIDER", "TEA", "EGGNOG"] },
        { level: 2, name: "Hockey words", words: ["PUCK", "STICK", "NET", "ICING"] },
        { level: 3, name: "Card games", words: ["RUMMY", "EUCHRE", "CRIBBAGE", "HEARTS"] },
        { level: 4, name: "___ cracker", words: ["NUT", "FIRE", "SAFE", "WISE"] }
      ]
    },
    {
      type: "groups",
      groups: [
        { level: 1, name: "Words in Christmas Movies", words: ["WONDERFUL", "HOME", "ELF", "MIRACLE"] },
        { level: 2, name: "Things you hang", words: ["STOCKING", "WREATH", "MISTLETOE", "ORNAMENT"] },
        { level: 3, name: "Charlie Brown Characters", words: ["LUCY", "LINUS", "SNOOPY", "WOODSTOCK"] },
        { level: 4, name: "Cartoon Dogs", words: ["PLUTO", "ODIE", "ASTRO", "SCOOBY"] }      
      ]
    },
    {
      type: "groups",
      groups: [
        { level: 1, name: "Musical instruments", words: ["VIOLIN", "DRUM", "FLUTE", "HARP"] },
        { level: 2, name: "Kitchen appliances", words: ["TOASTER", "BLENDER", "KETTLE", "OVEN"] },
        { level: 3, name: "Things with keys", words: ["PIANO", "LOCK", "KEYBOARD", "MAP"] },
        { level: 4, name: "Hidden animals", words: ["SCATTER", "BEARD", "COWARD", "PLANTS"] }
      ]
    },
    {
      type: "groups",
      groups: [
        { level: 1, name: "Star Wars characters", words: ["LEIA", "LANDO", "YODA", "FINN"] },
        { level: 2, name: "Toronto streets", words: ["JOHN", "KING", "QUEEN", "DUNDAS"] },
        { level: 3, name: "Beatles songs", words: ["MICHELLE", "JULIA", "MARTHA", "HELP"] },
        { level: 4, name: "Books of the Bible", words: ["RUTH", "JOB", "MARK", "JUDE"] }
      ]
    },
    {
      type: "groups",
      groups: [
        { level: 1, name: "Lotharios", words: ["CASANOVA", "PLAYBOY", "PLAYER", "DON JUAN"] },
        { level: 2, name: "Garden tools", words: ["TROWEL", "HOE", "SHOVEL", "RAKE"] },
        { level: 3, name: "Detectives", words: ["SPADE", "POIROT", "HOLMES", "FLETCHER"] },
        { level: 4, name: "Old street names", words: ["MARLOWE", "ST. CHARLES", "GROSVENOR", "FIELDWOOD"] }
      ]
    },
    {
      type: "groups",
      groups: [
        { level: 1, name: "Recent Euro Trips", words: ["CROATIA", "ITALY", "PORTUGAL", "SPAIN"] },
        { level: 2, name: "Astrophysicists", words: ["TYSON", "COX", "SAGAN", "DRAKE"] },
        { level: 3, name: "Queen", words: ["MAY", "MERCURY", "TAYLOR", "DEACON"] },
        { level: 4, name: "Space Objects", words: ["VENUS", "SATURN", "MOON", "TITAN"] }
      ]
    },
    {
      type: "groups",
      groups: [
       { level: 1, name: "Chemical Elements", words: ["CA", "NE", "GA", "CU"] },
       { level: 2, name: "US State Abbrs.", words: ["TX", "ME", "HI", "OR"] },
       { level: 3, name: "2 Letter Scrabble words", words: ["OX", "AY", "ZA", "QI"] },
       { level: 4, name: "Canadian Prov. Abbrs.", words: ["ON", "NB", "PE", "QC"] }
      ]
    },

    // More mini crosswords, easiest (#1) to hardest (#10)
    {
      type: "mini",
      grid: [
        "SNOW",
        "HOPE",
        "ONES",
        "WENT"
      ],
      across: {
        SNOW: "White stuff on a Christmas wish list",
        HOPE: "Faith, ___ and charity",
        ONES: "Dollar bills",
        WENT: "Left"
      },
      down: {
        SHOW: "Christmas pageant, e.g.",
        NONE: "Not a single one",
        OPEN: "What kids do to presents on Christmas morning",
        WEST: "Where the sun sets"
      }
    },
    {
      type: "mini",
      grid: [
        "BLOW",
        "LINE",
        "EVEN",
        "WEST"
      ],
      across: {
        BLOW: "Puff out birthday candles",
        LINE: "Queue at the mall",
        EVEN: "Like 2, 4 or 6",
        WEST: "Opposite of east"
      },
      down: {
        BLEW: "Puffed, as the wind did",
        LIVE: "Not recorded",
        ONES: "Singles, in money",
        WENT: "Left"
      }
    },
    {
      type: "mini",
      grid: [
        "#SAID",
        "PANDA",
        "ANGER",
        "STEAK",
        "TALL#"
      ],
      across: {
        SAID: "Spoke",
        PANDA: "Black-and-white bear",
        ANGER: "Rage",
        STEAK: "T-bone, for one",
        TALL: "Like a giraffe"
      },
      down: {
        PAST: "Ghost of Christmas ___",
        SANTA: "Visitor on Christmas Eve",
        ANGEL: "Heavenly messenger",
        IDEAL: "Perfect",
        DARK: "Like December at 5 p.m."
      }
    },
    {
      type: "mini",
      grid: [
        "#SHOW",
        "SHAPE",
        "EATEN",
        "EVENT",
        "MESS#"
      ],
      across: {
        SHOW: "Reveal",
        SHAPE: "Star or circle, for example",
        EATEN: "All gone, like the shortbread",
        EVENT: "Happening",
        MESS: "The living room after the gifts are opened"
      },
      down: {
        SEEM: "Appear",
        SHAVE: "Something Santa never does",
        HATES: "Detests",
        OPENS: "Unwraps",
        WENT: "Took off"
      }
    },
    {
      type: "mini",
      grid: [
        "#BEST",
        "TRACE",
        "HATES",
        "EVENT",
        "NONE#"
      ],
      across: {
        BEST: "All the ___! (card sign-off)",
        TRACE: "Copy by drawing over",
        HATES: "Can't stand",
        EVENT: "Occasion",
        NONE: "Zero"
      },
      down: {
        THEN: "Back ___ (in the old days)",
        BRAVO: "Shout at the end of a play",
        EATEN: "Like Santa's cookies by morning",
        SCENE: "Nativity ___",
        TEST: "Exam"
      }
    },
    {
      type: "mini",
      grid: [
        "#SWAN",
        "THOSE",
        "HORSE",
        "ARMED",
        "TEST#"
      ],
      across: {
        SWAN: "Seven of them are a-swimming",
        THOSE: "Not these",
        HORSE: "It might pull a sleigh",
        ARMED: "Ready to go off, like a burglar alarm",
        TEST: "Driving ___"
      },
      down: {
        THAT: "This one's partner",
        SHORE: "Where the sea meets the land",
        WORMS: "Robin's catch",
        ASSET: "Something of value",
        NEED: "Must have"
      }
    },
    {
      type: "mini",
      grid: [
        "#STEW",
        "STOVE",
        "TAKEN",
        "AGENT",
        "RENT#"
      ],
      across: {
        STEW: "Fret, or a slow-cooked dish",
        STOVE: "Where the gravy simmers",
        TAKEN: "Spoken for, as a seat",
        AGENT: "Double ___ (spy)",
        RENT: "Torn, or a monthly payment"
      },
      down: {
        STAR: "It guided the wise men",
        STAGE: "Theatre platform",
        TOKEN: "Small sign of thanks",
        EVENT: "Main ___",
        WENT: "Headed off"
      }
    },
    {
      type: "mini",
      grid: [
        "#ALAS",
        "FRESH",
        "LEASE",
        "ENDED",
        "EAST#"
      ],
      across: {
        ALAS: "Sadly, in old speech",
        FRESH: "Like a new snowfall",
        LEASE: "Car deal that isn't a purchase",
        ENDED: "Over and done",
        EAST: "Where the wise men came from"
      },
      down: {
        FLEE: "Run from danger",
        ARENA: "Where the Leafs play",
        LEADS: "Takes the front",
        ASSET: "Plus on a balance sheet",
        SHED: "Lose, as a dog does its fur"
      }
    },
    {
      type: "mini",
      grid: [
        "#SLAP",
        "SCALE",
        "EERIE",
        "ANGEL",
        "TEEN#"
      ],
      across: {
        SLAP: "Kind of shot in hockey",
        SCALE: "It may deliver bad news on Boxing Day",
        EERIE: "Spooky",
        ANGEL: "Snow ___ (made lying down)",
        TEEN: "Grandchild in high school, likely"
      },
      down: {
        SEAT: "Place at the dinner table",
        SCENE: "Make a ___ (cause a fuss)",
        LARGE: "Size above medium",
        ALIEN: "Visitor from outer space",
        PEEL: "Orange's outer layer"
      }
    },
    {
      type: "mini",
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

    // Extra theme searches, easiest to hardest (letters must total 48)
    { type: "search", clue: "Down on the farm", spanner: "BARNYARD", words: ["HORSE", "SHEEP", "GOAT", "CHICKEN", "ROOSTER", "PIGLET", "TURKEY"], seed: 1 },
    { type: "search", clue: "Save room for these", spanner: "DESSERTS", words: ["COOKIE", "FUDGE", "BROWNIE", "CUPCAKE", "TOFFEE", "CANDY", "TART"], seed: 1 },
    { type: "search", clue: "Up on the rooftop", spanner: "REINDEER", words: ["DASHER", "DANCER", "PRANCER", "VIXEN", "COMET", "CUPID", "DONNER"], seed: 1 },
    { type: "search", clue: "Trim the tree", spanner: "DECORATE", words: ["TINSEL", "LIGHTS", "GARLAND", "ANGEL", "STAR", "BAUBLE", "RIBBON"], seed: 7 },
    { type: "search", clue: "Bundle up", spanner: "SNOWSUIT", words: ["MITTENS", "SCARF", "TOQUE", "BOOTS", "PARKA", "GLOVES", "SWEATER"], seed: 1 },
    { type: "search", clue: "A day off school", spanner: "SLEDDING", words: ["MITTENS", "SNOWMAN", "SHOVEL", "COCOA", "TOBOGGAN", "ICICLES"], seed: 1 },
    { type: "search", clue: "Pass the plates", spanner: "CRANBERRY", words: ["TURKEY", "GRAVY", "STUFFING", "CARROTS", "PUDDING", "TRIFLE"], seed: 1 },
    { type: "search", clue: "In the drawer by the stove", spanner: "UTENSILS", words: ["WHISK", "LADLE", "SPATULA", "GRATER", "TONGS", "PEELER", "KNIVES"], seed: 1 },
    { type: "search", clue: "Written in the stars", spanner: "HOROSCOPE", words: ["ARIES", "TAURUS", "GEMINI", "CANCER", "VIRGO", "LIBRA", "PISCES"], seed: 1 },
    { type: "search", clue: "Heavy is the head...", spanner: "CORONATION", words: ["TOOTH", "KING", "QUEEN", "WATCH", "PINEAPPLE", "HEAD", "PRINCE"], seed: 1 },

    // GREEK PUZZLES. Type Greek normally, accents included: the games
    // show it in Greek capitals, and a word guess with a Greek answer
    // automatically gets a Greek keyboard and Greek word list.
    //
    // "group" puts puzzles together under one button on the home screen.
    // Puzzles with the same group text share a button and are numbered
    // in order. The first one's "blurb" is used as the button's subtitle.
    // (To make one scored instead, move it up into the scored list and
    // give it an id.)

    // Greek Word Guesses, easiest to hardest
    { type: "wordguess", group: "Greek Word Guesses", blurb: "Μάντεψε τη λέξη! Greek keyboard.", answer: "δώρο" },
    { type: "wordguess", group: "Greek Word Guesses", answer: "χιόνι" },
    { type: "wordguess", group: "Greek Word Guesses", answer: "κερί" },
    { type: "wordguess", group: "Greek Word Guesses", answer: "έλατο" },
    { type: "wordguess", group: "Greek Word Guesses", answer: "αστέρι" },
    { type: "wordguess", group: "Greek Word Guesses", answer: "τζάκι" },
    { type: "wordguess", group: "Greek Word Guesses", answer: "καράβι" },
    { type: "wordguess", group: "Greek Word Guesses", answer: "φάτνη" },
    { type: "wordguess", group: "Greek Word Guesses", answer: "κάλαντα" },
    { type: "wordguess", group: "Greek Word Guesses", answer: "φλουρί" },

    // Greek Four Groups, easiest to hardest
    {
      type: "groups",
      group: "Greek Four Groups",
      blurb: "Τέσσερις ομάδες των τεσσάρων.",
      groups: [
        { level: 1, name: "Γλυκά των γιορτών", words: ["μελομακάρονα", "κουραμπιέδες", "δίπλες", "βασιλόπιτα"] },
        { level: 2, name: "Χρώματα", words: ["κόκκινο", "πράσινο", "χρυσό", "άσπρο"] },
        { level: 3, name: "Χειμωνιάτικος καιρός", words: ["χιόνι", "βροχή", "αέρας", "κρύο"] },
        { level: 4, name: "Στο δέντρο", words: ["αστέρι", "μπάλα", "λαμπάκια", "γιρλάντα"] }
      ]
    },
    {
      type: "groups",
      group: "Greek Four Groups",
      groups: [
        { level: 1, name: "Οικογένεια", words: ["μαμά", "μπαμπάς", "γιαγιά", "παππούς"] },
        { level: 2, name: "Ζώα της φάρμας", words: ["αγελάδα", "πρόβατο", "κατσίκα", "κότα"] },
        { level: 3, name: "Μέρες της εβδομάδας", words: ["Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη"] },
        { level: 4, name: "Νησιά", words: ["Κρήτη", "Ρόδος", "Κέρκυρα", "Νάξος"] }
      ]
    },
    {
      type: "groups",
      group: "Greek Four Groups",
      groups: [
        { level: 1, name: "Εποχές", words: ["άνοιξη", "καλοκαίρι", "φθινόπωρο", "χειμώνας"] },
        { level: 2, name: "Λαχανικά", words: ["ντομάτα", "αγγούρι", "κρεμμύδι", "μελιτζάνα"] },
        { level: 3, name: "Θαλασσινά", words: ["χταπόδι", "καλαμάρι", "γαρίδα", "αστακός"] },
        { level: 4, name: "Επαγγέλματα", words: ["γιατρός", "δάσκαλος", "ψαράς", "μάγειρας"] }
      ]
    },
    {
      type: "groups",
      group: "Greek Four Groups",
      groups: [
        { level: 1, name: "Μουσικά όργανα", words: ["μπουζούκι", "λύρα", "κλαρίνο", "σαντούρι"] },
        { level: 2, name: "Φρούτα", words: ["πορτοκάλι", "σύκο", "ροδάκινο", "καρπούζι"] },
        { level: 3, name: "Μέρη του σώματος", words: ["χέρι", "πόδι", "μάτι", "αυτί"] },
        { level: 4, name: "Μήνες", words: ["Μάρτιος", "Απρίλιος", "Μάιος", "Ιούνιος"] }
      ]
    },
    {
      type: "groups",
      group: "Greek Four Groups",
      groups: [
        { level: 1, name: "Ρούχα", words: ["φούστα", "πουκάμισο", "παλτό", "παντελόνι"] },
        { level: 2, name: "Στην κουζίνα", words: ["κατσαρόλα", "τηγάνι", "πιρούνι", "κουτάλι"] },
        { level: 3, name: "Πουλιά", words: ["αετός", "περιστέρι", "χελιδόνι", "κουκουβάγια"] },
        { level: 4, name: "Πόλεις", words: ["Αθήνα", "Θεσσαλονίκη", "Πάτρα", "Ηράκλειο"] }
      ]
    },
    {
      type: "groups",
      group: "Greek Four Groups",
      groups: [
        { level: 1, name: "Φαγητά", words: ["μουσακάς", "σουβλάκι", "παστίτσιο", "γεμιστά"] },
        { level: 2, name: "Ποτά", words: ["ούζο", "τσίπουρο", "ρετσίνα", "καφές"] },
        { level: 3, name: "Χοροί", words: ["συρτάκι", "καλαματιανός", "τσάμικο", "ζεϊμπέκικο"] },
        { level: 4, name: "Θεοί του Ολύμπου", words: ["Δίας", "Ήρα", "Αθηνά", "Απόλλωνας"] }
      ]
    },
    {
      type: "groups",
      group: "Greek Four Groups",
      groups: [
        { level: 1, name: "Αθλήματα", words: ["ποδόσφαιρο", "μπάσκετ", "κολύμπι", "τένις"] },
        { level: 2, name: "Άγρια ζώα", words: ["λιοντάρι", "ελέφαντας", "αρκούδα", "λύκος"] },
        { level: 3, name: "Ελληνικά γράμματα", words: ["άλφα", "βήτα", "γάμμα", "δέλτα"] },
        { level: 4, name: "Αρχαίοι φιλόσοφοι", words: ["Σωκράτης", "Πλάτωνας", "Αριστοτέλης", "Πυθαγόρας"] }
      ]
    },
    {
      type: "groups",
      group: "Greek Four Groups",
      groups: [
        { level: 1, name: "Δωμάτια του σπιτιού", words: ["κουζίνα", "σαλόνι", "μπάνιο", "διάδρομος"] },
        { level: 2, name: "Βουνά", words: ["Όλυμπος", "Παρνασσός", "Ταΰγετος", "Άθως"] },
        { level: 3, name: "Γυναικεία ονόματα", words: ["Ελένη", "Μαρία", "Σοφία", "Δέσποινα"] },
        { level: 4, name: "Λουλούδια", words: ["τριαντάφυλλο", "γαρύφαλλο", "τουλίπα", "μαργαρίτα"] }
      ]
    },
    {
      type: "groups",
      group: "Greek Four Groups",
      groups: [
        { level: 1, name: "Ποτάμια", words: ["Αλιάκμονας", "Αχελώος", "Πηνειός", "Έβρος"] },
        { level: 2, name: "Ήρωες της μυθολογίας", words: ["Αχιλλέας", "Οδυσσέας", "Ηρακλής", "Περσέας"] },
        { level: 3, name: "Έλληνες ποιητές", words: ["Καζαντζάκης", "Ρίτσος", "Σεφέρης", "Ελύτης"] },
        { level: 4, name: "Ζώδια", words: ["Κριός", "Ταύρος", "Λέων", "Σκορπιός"] }
      ]
    },
    {
      type: "groups",
      group: "Greek Four Groups",
      groups: [
        { level: 1, name: "Ανδρικά ονόματα", words: ["Γιώργος", "Νίκος", "Κώστας", "Γιάννης"] },
        { level: 2, name: "Νομίσματα", words: ["δραχμή", "ευρώ", "λεπτό", "οβολός"] },
        { level: 3, name: "Εργαλεία", words: ["σφυρί", "κατσαβίδι", "πριόνι", "τσεκούρι"] },
        { level: 4, name: "Πλανήτες", words: ["Ερμής", "Αφροδίτη", "Άρης", "Κρόνος"] }
      ]
    }

  ]
};
