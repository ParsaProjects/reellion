(function () {
  "use strict";

  window.Krillion = window.Krillion || {};

  const TIERS = {
    0: { key: "missed", name: "CUT", points: 0, depth: 0, color: "var(--muted)", cssVar: "--muted" },
    10: { key: "plankton", name: "TRAILER", points: 10, depth: 100, color: "var(--plankton)", cssVar: "--plankton" },
    30: { key: "schooler", name: "MATINEE", points: 30, depth: 300, color: "var(--cyan)", cssVar: "--cyan" },
    60: { key: "rare", name: "INDIE", points: 60, depth: 600, color: "var(--pink)", cssVar: "--pink" },
    85: { key: "deep", name: "DIRECTOR'S CUT", points: 85, depth: 850, color: "var(--violet)", cssVar: "--violet" },
    100: { key: "krillion", name: "CULT CLASSIC", points: 100, depth: 1000, color: "var(--gold)", cssVar: "--gold" }
  };

  function getTierInfo(points) {
    return TIERS[points] || TIERS[0];
  }

  function getBearingInfo(totalScore) {
    if (totalScore >= 450) return { key: "krillion", name: "CULT CLASSIC", color: "var(--gold)", cssVar: "--gold" };
    if (totalScore >= 351) return { key: "deep", name: "DIRECTOR'S CUT", color: "var(--violet)", cssVar: "--violet" };
    if (totalScore >= 251) return { key: "rare", name: "INDIE", color: "var(--pink)", cssVar: "--pink" };
    if (totalScore >= 151) return { key: "schooler", name: "MATINEE", color: "var(--cyan)", cssVar: "--cyan" };
    return { key: "plankton", name: "TRAILER", color: "var(--plankton)", cssVar: "--plankton" };
  }

  // Pixel art matrices (10x10) for 9 Theater Mascots
  const BUDDIES = [
    {
      id: "popcorn",
      name: "Buttered Popcorn",
      desc: "Freshly popped cinema companion.",
      unlockText: "Unlocked from the start",
      isUnlocked: function () { return true; },
      palette: { "1": "#ff4d79", "2": "#fff7ed", "3": "#ffd166", "4": "#b91c1c" },
      grid: [
        "...32.2...",
        "..232232..",
        ".23232232.",
        ".12121212.",
        ".14141414.",
        ".12121212.",
        "..141414..",
        "..121212..",
        "..141414..",
        "..111111.."
      ]
    },
    {
      id: "ticket",
      name: "Golden Ticket",
      desc: "Admit one to the front row.",
      unlockText: "Attend 2 screenings",
      isUnlocked: function (s) { return s.played >= 2; },
      palette: { "1": "#ffd166", "2": "#f59e0b", "3": "#fffbeb", "4": "#78350f" },
      grid: [
        "..........",
        ".11111111.",
        "1233333321",
        "2234444322",
        "2233333322",
        "2234444322",
        "1233333321",
        ".11111111.",
        "..........",
        ".........."
      ]
    },
    {
      id: "clapper",
      name: "Clapperboard",
      desc: "Snaps tight on every take.",
      unlockText: "Roll 2,000 ft in one showing",
      isUnlocked: function (s) { return s.bestDepth >= 2000; },
      palette: { "1": "#1e293b", "2": "#f8fafc", "3": "#ffd166", "4": "#ff4d79" },
      grid: [
        ".12211221.",
        ".22112211.",
        ".11111111.",
        ".11111111.",
        ".12222221.",
        ".11133111.",
        ".12222221.",
        ".11144111.",
        ".11111111.",
        ".........."
      ]
    },
    {
      id: "glasses",
      name: "3D Glasses",
      desc: "Red and cyan retro depth vision.",
      unlockText: "Attend 4 screenings",
      isUnlocked: function (s) { return s.played >= 4; },
      palette: { "1": "#f8fafc", "2": "#ff4d79", "3": "#38e8ff", "4": "#94a3b8" },
      grid: [
        "..........",
        "..........",
        ".14....41.",
        "1111111111",
        "1221111331",
        "1221..1331",
        "1111..1111",
        "..........",
        "..........",
        ".........."
      ]
    },
    {
      id: "reel",
      name: "35mm Reel",
      desc: "Spooling pure celluloid magic.",
      unlockText: "Roll 3,500 ft in one showing",
      isUnlocked: function (s) { return s.bestDepth >= 3500; },
      palette: { "1": "#94a3b8", "2": "#e2e8f0", "3": "#180a12", "4": "#ffd166" },
      grid: [
        "..111111..",
        ".12211221.",
        "1233113321",
        "1233113321",
        "1111441111",
        "1233113321",
        "1233113321",
        ".12211221.",
        "..111111..",
        ".........."
      ]
    },
    {
      id: "soda",
      name: "Cinema Soda",
      desc: "Extra-large fizzy lobby classic.",
      unlockText: "Keep a 2-day streak",
      isUnlocked: function (s) { return s.streak >= 2; },
      palette: { "1": "#ff4d79", "2": "#fff7ed", "3": "#38e8ff", "4": "#ffd166" },
      grid: [
        ".....33...",
        "....3.....",
        "..222222..",
        "..111111..",
        "..224422..",
        "..114411..",
        "..222222..",
        "...1111...",
        "...2222...",
        "...1111..."
      ]
    },
    {
      id: "projector",
      name: "Booth Projector",
      desc: "Burns bright through midnight cuts.",
      unlockText: "Roll 4,000+ ft in one showing",
      isUnlocked: function (s) { return s.bestDepth >= 4000; },
      palette: { "1": "#475569", "2": "#94a3b8", "3": "#ffd166", "4": "#fffbeb" },
      grid: [
        ".222..222.",
        "2112..2112",
        ".222..222.",
        "..111111..",
        "..12211134",
        "..11111134",
        "..111111..",
        "...1..1...",
        "..1....1..",
        ".........."
      ]
    },
    {
      id: "camera",
      name: "Vintage Camera",
      desc: "Captures every auteur frame.",
      unlockText: "Attend 7 screenings",
      isUnlocked: function (s) { return s.played >= 7; },
      palette: { "1": "#334155", "2": "#cbd5e1", "3": "#ff4d79", "4": "#ffd166" },
      grid: [
        "..22..22..",
        ".21122112.",
        "..22..22..",
        "..111111..",
        ".21134111.",
        "221144111.",
        "..111111..",
        "...1..1...",
        "..1....1..",
        ".........."
      ]
    },
    {
      id: "statue",
      name: "Golden Statue",
      desc: "Best Picture trophy of the lobby.",
      unlockText: "Roll 5,000 ft in one showing",
      isUnlocked: function (s) { return s.bestDepth >= 5000; },
      palette: { "1": "#ffd166", "2": "#fffbeb", "3": "#d97706", "4": "#78350f" },
      grid: [
        "....11....",
        "...1221...",
        "....11....",
        "..111111..",
        "..121121..",
        "...1111...",
        "...1331...",
        "...1111...",
        "..444444..",
        ".44444444."
      ]
    }
  ];

  // Cinema icons for the 5 score tiers + missed
  const TIER_CREATURES = {
    0: {
      palette: { "1": "#64748b", "2": "#94a3b8" },
      grid: ["........", ".1....1.", "..1..1..", "...11...", "...11...", "..1..1..", ".1....1.", "........"]
    },
    10: {
      palette: { "1": "#60a5fa", "2": "#dbeafe" },
      grid: ["........", ".111111.", "12222221", ".221122.", "12222221", ".111111.", "........", "........"]
    },
    30: {
      palette: { "1": "#38e8ff", "2": "#fff7ed", "3": "#ffd166" },
      grid: ["..32.2..", ".232232.", ".121212.", ".121212.", "..1212..", "..1212..", "..1111..", "........"]
    },
    60: {
      palette: { "1": "#ff4d79", "2": "#fff7ed", "3": "#180a12" },
      grid: [".121212.", ".333333.", ".322223.", ".331133.", ".322223.", ".333333.", "........", "........"]
    },
    85: {
      palette: { "1": "#a855f7", "2": "#ffd166", "3": "#180a12" },
      grid: ["..1111..", ".131131.", "13311331", "11122111", "13311331", ".131131.", "..1111..", "........"]
    },
    100: {
      palette: { "1": "#ffd166", "2": "#fffbeb", "3": "#ff4d79" },
      grid: ["...11...", "...21...", ".112111.", "..1331..", "..1111..", ".11..11.", "1......1", "........"]
    }
  };

  function a(canonical, pts, picks, aliases, fact) {
    return {
      canonical: canonical,
      points: pts,
      picks: picks,
      aliases: aliases || [],
      fact: fact || ""
    };
  }

  // 35 Movie Trivia Prompts across 4 categories: directors, oscars, genres, animation
  const PROMPTS = [
    // ================= DIRECTORS (7) =================
    {
      id: "dir-nolan",
      category: "directors",
      scoringMode: "mechanical",
      text: "Name a feature film directed by Christopher Nolan",
      answers: [
        a("Inception", 10, 54200), a("The Dark Knight", 10, 51800, ["Dark Knight"]),
        a("Interstellar", 10, 48900), a("Oppenheimer", 10, 42100),
        a("Batman Begins", 30, 19400), a("The Dark Knight Rises", 30, 17800, ["Dark Knight Rises"]),
        a("Dunkirk", 30, 15200), a("Tenet", 30, 13900),
        a("Memento", 60, 6400), a("The Prestige", 60, 5800, ["Prestige"]),
        a("Insomnia", 85, 840, [], "A 2002 remake of a Norwegian thriller starring Al Pacino and Robin Williams."),
        a("Following", 100, 195, [], "Nolan's 1998 black-and-white debut shot on 16mm weekends for about $6,000.")
      ]
    },
    {
      id: "dir-spielberg",
      category: "directors",
      scoringMode: "mechanical",
      text: "Name a feature film directed by Steven Spielberg",
      answers: [
        a("Jurassic Park", 10, 55900), a("Jaws", 10, 51400),
        a("E.T. the Extra-Terrestrial", 10, 46800, ["ET", "E.T."]),
        a("Schindler's List", 10, 39200, ["Schindlers List"]),
        a("Raiders of the Lost Ark", 30, 19800, ["Indiana Jones"]),
        a("Saving Private Ryan", 30, 18400), a("Catch Me If You Can", 30, 15100),
        a("Hook", 30, 13600), a("Ready Player One", 30, 12100),
        a("The Lost World: Jurassic Park", 30, 11400, ["Lost World", "Jurassic Park 2"]),
        a("Indiana Jones and the Last Crusade", 30, 10900, ["Last Crusade"]),
        a("Indiana Jones and the Temple of Doom", 30, 10200, ["Temple of Doom"]),
        a("Close Encounters of the Third Kind", 60, 5900, ["Close Encounters"]),
        a("Minority Report", 60, 5200), a("War of the Worlds", 60, 4900),
        a("Lincoln", 60, 4600), a("The Terminal", 60, 4100, ["Terminal"]),
        a("West Side Story", 60, 3500), a("A.I. Artificial Intelligence", 60, 3100, ["AI"]),
        a("The Color Purple", 60, 2900), a("Indiana Jones and the Kingdom of the Crystal Skull", 60, 2700, ["Crystal Skull"]),
        a("The Post", 60, 2400), a("The Adventures of Tintin", 60, 2100, ["Tintin"]),
        a("The Fabelmans", 85, 820, [], "Semi-autobiographical drama inspired by Spielberg's teenage filmmaking."),
        a("Empire of the Sun", 85, 710, [], "Featured a 13-year-old Christian Bale in his breakout dramatic role."),
        a("Bridge of Spies", 85, 640, [], "Earned Mark Rylance the Best Supporting Actor Oscar."),
        a("Munich", 85, 580, [], "Earned five Oscar nominations including Best Picture and Best Director."),
        a("Amistad", 85, 510, [], "Historical drama starring Djimon Hounsou, Morgan Freeman, and Anthony Hopkins."),
        a("War Horse", 85, 480, [], "WWI epic following thoroughbred Joey across Europe's battlefields."),
        a("The BFG", 85, 430, ["BFG"], "Roald Dahl adaptation starring Mark Rylance as the Big Friendly Giant."),
        a("Duel", 100, 190, [], "Spielberg's 1971 suspense breakthrough about a motorist chased by an unseen tanker truck."),
        a("The Sugarland Express", 100, 135, [], "His 1974 theatrical feature debut, starring Goldie Hawn."),
        a("Always", 85, 620, [], "1989 aerial-firefighting romance starring Richard Dreyfuss and Holly Hunter."),
        a("1941", 100, 105, [], "Spielberg's slapstick WWII comedy starring John Belushi and Dan Aykroyd.")
      ]
    },
    {
      id: "dir-tarantino",
      category: "directors",
      scoringMode: "mechanical",
      text: "Name a feature film directed by Quentin Tarantino",
      answers: [
        a("Pulp Fiction", 10, 56800), a("Kill Bill: Vol. 1", 10, 46100, ["Kill Bill", "Kill Bill Vol 1", "Kill Bill 1"]),
        a("Inglourious Basterds", 10, 41900, ["Inglorious Bastards"]),
        a("Django Unchained", 10, 38400, ["Django"]),
        a("Once Upon a Time in Hollywood", 30, 18600, ["Once Upon a Time... in Hollywood"]),
        a("Reservoir Dogs", 30, 16900), a("The Hateful Eight", 30, 14100, ["Hateful Eight"]),
        a("Kill Bill: Vol. 2", 60, 6200, ["Kill Bill 2", "Kill Bill Vol 2"]),
        a("Jackie Brown", 85, 890, [], "Adapted from Elmore Leonard's novel 'Rum Punch', starring Pam Grier."),
        a("Death Proof", 100, 210, [], "Tarantino's half of the 2007 Grindhouse double feature with Kurt Russell.")
      ]
    },
    {
      id: "dir-scorsese",
      category: "directors",
      scoringMode: "mechanical",
      text: "Name a feature film directed by Martin Scorsese",
      answers: [
        a("Goodfellas", 10, 54100), a("The Wolf of Wall Street", 10, 51200, ["Wolf of Wall Street"]),
        a("Taxi Driver", 10, 42800), a("The Departed", 10, 39600, ["Departed"]),
        a("Shutter Island", 30, 19200), a("Casino", 30, 16400),
        a("Raging Bull", 30, 14800), a("The Irishman", 30, 13100, ["Irishman"]),
        a("Gangs of New York", 60, 5900), a("Killers of the Flower Moon", 60, 5200),
        a("Hugo", 60, 4100), a("The Aviator", 60, 3800, ["Aviator"]),
        a("Cape Fear", 60, 3400), a("The Color of Money", 60, 2900),
        a("The King of Comedy", 85, 790, ["King of Comedy"], "Rupert Pupkin's obsession heavily inspired 2019's 'Joker'."),
        a("Silence", 85, 680, [], "A 28-year passion project adapting Shusaku Endo's historical novel."),
        a("The Age of Innocence", 85, 610, [], "Edith Wharton adaptation starring Daniel Day-Lewis, Michelle Pfeiffer, and Winona Ryder."),
        a("The Last Temptation of Christ", 85, 540, [], "Willem Dafoe stars in Nikos Kazantzakis's controversial 1988 adaptation."),
        a("Bringing Out the Dead", 85, 490, [], "Nicolas Cage plays a sleep-deprived Manhattan paramedic."),
        a("Alice Doesn't Live Here Anymore", 85, 430, [], "Ellen Burstyn won the Best Actress Oscar for this 1974 road drama."),
        a("After Hours", 100, 185, [], "A manic dark comedy following one disastrous night in SoHo, winning Best Director at Cannes."),
        a("Mean Streets", 100, 155, [], "Scorsese's 1973 Little Italy breakthrough starring Harvey Keitel and Robert De Niro."),
        a("Kundun", 85, 410, [], "Biographical epic about the 14th Dalai Lama scored by Philip Glass."),
        a("New York, New York", 100, 110, [], "1977 musical drama starring Liza Minnelli and Robert De Niro.")
      ]
    },
    {
      id: "dir-hitchcock",
      category: "directors",
      scoringMode: "mechanical",
      text: "Name a film directed by Alfred Hitchcock",
      answers: [
        a("Psycho", 10, 56200), a("The Birds", 10, 47400, ["Birds"]),
        a("Vertigo", 10, 41800), a("Rear Window", 30, 19800),
        a("North by Northwest", 30, 16900), a("Dial M for Murder", 60, 5800),
        a("Rebecca", 60, 5100), a("Rope", 60, 4400),
        a("Strangers on a Train", 60, 3900), a("The Man Who Knew Too Much", 60, 3400),
        a("To Catch a Thief", 60, 3100), a("Suspicion", 60, 2600),
        a("Notorious", 85, 790, [], "Featured Cary Grant and Ingrid Bergman in a post-WWII espionage thriller."),
        a("Shadow of a Doubt", 85, 680, [], "Hitchcock frequently cited this 1943 thriller as his personal favorite."),
        a("The 39 Steps", 85, 740, ["39 Steps"], "Defined the classic Hitchcock 'wrong man' on-the-run formula."),
        a("The Lady Vanishes", 85, 620, [], "1938 British railway mystery starring Margaret Lockwood and Michael Redgrave."),
        a("Lifeboat", 85, 560, [], "All 97 minutes take place aboard a single adrift WWII lifeboat."),
        a("Marnie", 85, 510, [], "Psychological thriller starring Tippi Hedren and Sean Connery."),
        a("The Trouble with Harry", 85, 450, [], "Offbeat Vermont dark comedy featuring Shirley MacLaine's film debut."),
        a("Spellbound", 100, 175, [], "Included a surrealist dream sequence designed by Salvador Dali."),
        a("Frenzy", 100, 140, [], "Hitchcock's penultimate film, returning to London in 1972."),
        a("Foreign Correspondent", 85, 420, [], "1940 wartime thriller nominated for Best Picture."),
        a("The Wrong Man", 85, 390, [], "Docudrama starring Henry Fonda as a bassist falsely accused of robbery."),
        a("Family Plot", 100, 95, [], "Hitchcock's playful final feature released in 1976.")
      ]
    },
    {
      id: "dir-miyazaki",
      category: "directors",
      scoringMode: "mechanical",
      text: "Name an animated film directed by Hayao Miyazaki",
      answers: [
        a("Spirited Away", 10, 55800), a("My Neighbor Totoro", 10, 49100, ["Totoro"]),
        a("Howl's Moving Castle", 10, 44600, ["Howls Moving Castle", "Howls"]),
        a("Princess Mononoke", 30, 19600, ["Mononoke"]),
        a("Kiki's Delivery Service", 30, 16800, ["Kikis Delivery Service", "Kiki"]),
        a("Ponyo", 30, 15200), a("The Boy and the Heron", 60, 6100, ["Boy and the Heron"]),
        a("Castle in the Sky", 60, 5400, ["Laputa"]), a("Porco Rosso", 60, 4600),
        a("Nausicaa of the Valley of the Wind", 85, 840, ["Nausicaa", "Nausicaä"], "Made in 1984—its success led directly to founding Studio Ghibli."),
        a("The Wind Rises", 85, 720, [], "A biographical drama about aircraft designer Jiro Horikoshi."),
        a("The Castle of Cagliostro", 100, 195, ["Castle of Cagliostro", "Cagliostro"], "Miyazaki's 1979 feature directorial debut starring Lupin III.")
      ]
    },
    {
      id: "dir-wes-anderson",
      category: "directors",
      scoringMode: "mechanical",
      text: "Name a feature film directed by Wes Anderson",
      answers: [
        a("The Grand Budapest Hotel", 10, 53900, ["Grand Budapest Hotel"]),
        a("Fantastic Mr. Fox", 10, 44200, ["Fantastic Mr Fox"]),
        a("Moonrise Kingdom", 30, 18900), a("Isle of Dogs", 30, 15600),
        a("The Royal Tenenbaums", 30, 14800, ["Royal Tenenbaums"]),
        a("Asteroid City", 60, 5400), a("The French Dispatch", 60, 4700, ["French Dispatch"]),
        a("The Life Aquatic with Steve Zissou", 60, 4300, ["Life Aquatic"]),
        a("The Phoenician Scheme", 60, 3200, ["Phoenician Scheme"]),
        a("Rushmore", 85, 810, [], "Co-written with Owen Wilson, launching Bill Murray's indie collaboration with Anderson."),
        a("The Darjeeling Limited", 85, 690, ["Darjeeling Limited"], "Shot largely aboard a real moving train across Rajasthan, India."),
        a("Bottle Rocket", 100, 185, [], "Anderson's 1996 feature debut starring brothers Owen and Luke Wilson.")
      ]
    },

    // ================= OSCARS & CLASSICS (9) =================
    {
      id: "osc-best-picture",
      category: "oscars",
      scoringMode: "mechanical",
      text: "Name an Academy Award Best Picture winner",
      answers: [
        a("Titanic", 10, 52400), a("The Godfather", 10, 48900, ["Godfather"]),
        a("Parasite", 10, 45200), a("Everything Everywhere All at Once", 10, 41100, ["EEAAO"]),
        a("Oppenheimer", 10, 39800), a("Forrest Gump", 10, 38200),
        a("Gladiator", 30, 19200), a("The Lord of the Rings: The Return of the King", 30, 17800, ["Return of the King"]),
        a("The Silence of the Lambs", 30, 15400, ["Silence of the Lambs"]),
        a("Schindler's List", 30, 14200), a("Casablanca", 30, 12900),
        a("Braveheart", 30, 12100), a("Rocky", 30, 11800),
        a("Gone with the Wind", 30, 11200), a("The Sound of Music", 30, 10600),
        a("Moonlight", 60, 5800), a("No Country for Old Men", 60, 5200),
        a("The Departed", 60, 4800), a("Green Book", 60, 4100),
        a("Nomadland", 60, 3600), a("Anora", 60, 3300),
        a("CODA", 60, 3100), a("Slumdog Millionaire", 60, 2950),
        a("A Beautiful Mind", 60, 2800), a("Argo", 60, 2600),
        a("12 Years a Slave", 60, 2500), a("The King's Speech", 60, 2350),
        a("The Shape of Water", 60, 2200), a("Birdman", 60, 2100),
        a("Chicago", 60, 1950), a("American Beauty", 60, 1850),
        a("Million Dollar Baby", 60, 1750), a("The Godfather Part II", 60, 1650),
        a("One Flew Over the Cuckoo's Nest", 60, 1550), a("West Side Story", 60, 1450),
        a("Ben-Hur", 60, 1350), a("Rain Man", 60, 1250),
        a("Spotlight", 85, 820, [], "Won Best Picture in 2016 while winning only one other Oscar (Original Screenplay)."),
        a("Amadeus", 85, 740, [], "Swept 8 Academy Awards for Milos Forman's portrait of Mozart and Salieri."),
        a("The Apartment", 85, 660, [], "Billy Wilder's 1960 comedy-drama was the last black-and-white winner for 33 years."),
        a("The Hurt Locker", 85, 620, [], "Kathryn Bigelow became the first woman to win Best Director with this 2009 winner."),
        a("The Artist", 85, 580, [], "The first silent film to win Best Picture since the inaugural 1927 ceremony."),
        a("Unforgiven", 85, 540, [], "Clint Eastwood's revisionist Western dedicated to mentors Sergio Leone and Don Siegel."),
        a("Annie Hall", 85, 510, [], "One of the rare romantic comedies to win Best Picture (1977)."),
        a("The Sting", 85, 480, [], "1973 caper starring Paul Newman and Robert Redford with Scott Joplin ragtime."),
        a("Lawrence of Arabia", 85, 450, [], "Won 7 Oscars including Best Picture for David Lean's desert epic."),
        a("On the Waterfront", 85, 420, [], "Marlon Brando won Best Actor for 'I coulda been a contender'."),
        a("All About Eve", 85, 390, [], "Earned a record-tying 14 Academy Award nominations in 1950."),
        a("Wings", 100, 195, [], "The very first Best Picture winner (1927), and the only silent film to win until 'The Artist'."),
        a("Marty", 100, 140, [], "At 90 minutes, the shortest film ever to win Best Picture."),
        a("It Happened One Night", 100, 130, [], "The very first film to sweep the 'Big Five' Oscars (1934)."),
        a("All Quiet on the Western Front", 85, 370, [], "1930 anti-war landmark that won Best Picture and Best Director.")
      ]
    },
    {
      id: "osc-color-title",
      category: "oscars",
      scoringMode: "hybrid",
      text: "Name a movie with a color in its title",
      answers: [
        a("The Green Mile", 10, 49200, ["Green Mile"]), a("Black Panther", 10, 46800),
        a("The Color Purple", 10, 39400), a("Black Widow", 10, 36200),
        a("Red Notice", 10, 32400), a("Turning Red", 30, 18900),
        a("Blue Velvet", 30, 16900), a("A Clockwork Orange", 30, 15400, ["Clockwork Orange"]),
        a("The Pink Panther", 30, 14200, ["Pink Panther"]),
        a("Black Swan", 30, 13600), a("Red", 30, 13800), a("Green Book", 30, 12400),
        a("Green Lantern", 30, 11800), a("Pretty in Pink", 30, 11200),
        a("The Black Phone", 30, 10500), a("Black Adam", 30, 9800),
        a("The Thin Red Line", 60, 5200), a("Silver Linings Playbook", 60, 4800),
        a("Men in Black", 60, 4500), a("Soylent Green", 60, 3900),
        a("The Hunt for Red October", 60, 3600, ["Red October"]),
        a("GoldenEye", 60, 3200), a("Purple Rain", 60, 2900),
        a("Black Hawk Down", 60, 2700), a("White Chicks", 60, 2500),
        a("Red Eye", 60, 2200), a("Red Dragon", 60, 2100),
        a("Blue Beetle", 60, 1950), a("Fried Green Tomatoes", 60, 1800),
        a("The Golden Compass", 60, 1650), a("Goldfinger", 60, 1550),
        a("Crimson Peak", 85, 790, [], "Guillermo del Toro's gothic romance starring Mia Wasikowska and Jessica Chastain."),
        a("Three Colors: Blue", 85, 610, ["Blue"], "Krzysztof Kieslowski's acclaimed 1993 French drama starring Juliette Binoche."),
        a("White Heat", 85, 680, [], "1949 James Cagney gangster classic ending with 'Top of the world, Ma!'"),
        a("Pitch Black", 85, 590, [], "2000 sci-fi horror that introduced Vin Diesel's Riddick."),
        a("Blue Jasmine", 85, 520, [], "Cate Blanchett won the Best Actress Oscar for her 2013 performance."),
        a("Red Dawn", 85, 480, [], "1984 Cold War action film starring Patrick Swayze."),
        a("Deep Blue Sea", 100, 195, [], "1999 sci-fi shark thriller featuring genetically engineered mako sharks."),
        a("Yellow Submarine", 100, 160, [], "1968 psychedelic animated feature starring The Beatles' music."),
        a("The Red Shoes", 100, 135, [], "1948 Powell & Pressburger Technicolor ballet masterpiece."),
        a("Blue Ruin", 85, 620, [], "Jeremy Saulnier's taut 2013 indie revenge thriller."),
        a("Green Room", 85, 740, [], "Punk band fights for survival in a backwoods Oregon venue."),
        a("Silverado", 85, 440, [], "Lawrence Kasdan's 1985 Western starring Kevin Kline, Scott Glenn, and Kevin Costner.")
      ]
    },
    {
      id: "osc-number-title",
      category: "oscars",
      scoringMode: "hybrid",
      text: "Name a movie with a number in its title",
      answers: [
        a("1917", 10, 48200), a("12 Angry Men", 10, 44900, ["Twelve Angry Men"]),
        a("Seven", 10, 41200, ["Se7en", "7"]), a("2001: A Space Odyssey", 10, 38600, ["2001"]),
        a("21 Jump Street", 10, 36400), a("50 First Dates", 10, 33800),
        a("10 Things I Hate About You", 30, 18900), a("300", 30, 16400),
        a("Ocean's Eleven", 30, 15100, ["Oceans Eleven", "Oceans 11"]),
        a("12 Years a Slave", 30, 13800), a("The Sixth Sense", 30, 12900, ["Sixth Sense"]),
        a("101 Dalmatians", 30, 12200, ["One Hundred and One Dalmatians"]),
        a("8 Mile", 30, 11600), a("The Fifth Element", 30, 10800, ["5th Element"]),
        a("500 Days of Summer", 30, 10200, ["(500) Days of Summer"]),
        a("13 Going on 30", 30, 9800), a("28 Days Later", 30, 9400),
        a("The 40-Year-Old Virgin", 30, 9100, ["40 Year Old Virgin"]),
        a("District 9", 60, 5400), a("127 Hours", 60, 4900),
        a("Apollo 13", 60, 4600), a("Super 8", 60, 3900),
        a("9 to 5", 60, 3400), a("The Hateful Eight", 60, 3100),
        a("22 Jump Street", 60, 2900), a("Fast Five", 60, 2700),
        a("2 Fast 2 Furious", 60, 2500), a("Blade Runner 2049", 60, 2300),
        a("Zero Dark Thirty", 60, 2100), a("10 Cloverfield Lane", 60, 1950),
        a("Ocean's Twelve", 60, 1800, ["Oceans 12"]), a("Ocean's Thirteen", 60, 1700, ["Oceans 13"]),
        a("Ocean's 8", 60, 1600, ["Oceans 8"]), a("2012", 60, 1500),
        a("Four Weddings and a Funeral", 60, 1400), a("42", 60, 1300),
        a("8 1/2", 85, 760, ["8.5", "Eight and a Half"], "Federico Fellini's surreal masterpiece about a blocked film director."),
        a("Stalag 17", 85, 640, [], "Billy Wilder's 1953 POW camp drama starring Oscar winner William Holden."),
        a("Seven Samurai", 85, 720, [], "Akira Kurosawa's 1954 epic that inspired 'The Magnificent Seven' and 'A Bug's Life'."),
        a("3:10 to Yuma", 85, 580, [], "Classic Western filmed in 1957 and remade in 2007 with Russell Crowe and Christian Bale."),
        a("Three Billboards Outside Ebbing, Missouri", 85, 540, ["Three Billboards"], "Won Oscars for both Frances McDormand and Sam Rockwell."),
        a("Four Lions", 85, 720, [], "Chris Morris's 2010 British dark satire."),
        a("The Taking of Pelham One Two Three", 100, 175, ["Pelham 123"], "1974 NYC subway heist thriller starring Walter Matthau."),
        a("Five Easy Pieces", 100, 145, [], "1970 New Hollywood milestone starring Jack Nicholson."),
        a("Fahrenheit 451", 100, 125, [], "Francois Truffaut's 1966 adaptation of Ray Bradbury's dystopian novel.")
      ]
    },
    {
      id: "osc-one-word",
      category: "oscars",
      scoringMode: "hybrid",
      text: "Name a famous movie with a one-word title",
      answers: [
        a("Titanic", 10, 56200), a("Inception", 10, 51400), a("Jaws", 10, 48900),
        a("Avatar", 10, 45800), a("Barbie", 10, 42100), a("Shrek", 10, 40800),
        a("Frozen", 10, 39400), a("Oppenheimer", 10, 38100),
        a("Alien", 30, 19800), a("Gladiator", 30, 18400), a("Parasite", 30, 16900),
        a("Dune", 30, 15400), a("Interstellar", 30, 14100), a("Wicked", 30, 13600),
        a("Up", 30, 12900), a("Coco", 30, 12400), a("Moana", 30, 11900),
        a("Rocky", 30, 11400), a("Goodfellas", 30, 10800), a("Joker", 30, 10200),
        a("Sinners", 30, 9600), a("Anora", 30, 9200), a("Halloween", 30, 8900),
        a("Scream", 30, 8600), a("Brave", 30, 8200), a("Tangled", 30, 7900),
        a("Whiplash", 60, 5900), a("Memento", 60, 5200), a("Her", 60, 4600),
        a("Arrival", 60, 4300), a("Moonlight", 60, 3900), a("Vertigo", 60, 3500),
        a("Fargo", 60, 3300), a("Drive", 60, 3100), a("Twister", 60, 2900),
        a("Beetlejuice", 60, 2700), a("Scarface", 60, 2500), a("Zodiac", 60, 2300),
        a("Coraline", 60, 2100), a("Juno", 60, 1950), a("Psycho", 60, 1850),
        a("Casablanca", 60, 1750), a("Chinatown", 60, 1600), a("Sicario", 60, 1450),
        a("Metropolis", 85, 810, [], "Fritz Lang's 1927 silent sci-fi landmark of German Expressionism."),
        a("Rashomon", 85, 720, [], "Akira Kurosawa's 1950 film that coined the 'Rashomon effect' of conflicting witnesses."),
        a("Akira", 85, 680, [], "Katsuhiro Otomo's 1988 cyberpunk anime milestone."),
        a("Oldboy", 85, 640, [], "Park Chan-wook's 2003 South Korean neo-noir thriller."),
        a("Amelie", 85, 590, ["Amélie"], "Jean-Pierre Jeunet's whimsical 2001 Parisian romantic comedy."),
        a("M", 85, 780, [], "Fritz Lang's 1931 German thriller starring Peter Lorre."),
        a("Climax", 85, 690, [], "Gaspar Noé's 2018 French dance-troupe nightmare."),
        a("Stalker", 100, 190, [], "Andrei Tarkovsky's hypnotic 1979 expedition into the mysterious Zone."),
        a("Koyaanisqatsi", 100, 130, [], "Wordless 1982 visual symphony scored by Philip Glass.")
      ]
    },
    {
      id: "osc-stephen-king",
      category: "oscars",
      scoringMode: "hybrid",
      text: "Name a movie adapted from a Stephen King story or novel",
      answers: [
        a("The Shining", 10, 55100, ["Shining"]),
        a("The Shawshank Redemption", 10, 51900, ["Shawshank Redemption", "Shawshank"]),
        a("It", 10, 47200), a("The Green Mile", 10, 41800, ["Green Mile"]),
        a("Carrie", 30, 18900), a("Misery", 30, 17400),
        a("Stand by Me", 30, 15800), a("Pet Sematary", 30, 13600),
        a("It Chapter Two", 30, 12400), a("The Mist", 60, 5600, ["Mist"]),
        a("Doctor Sleep", 60, 4800), a("Christine", 60, 4100),
        a("Cujo", 60, 3700), a("Gerald's Game", 60, 3100),
        a("The Running Man", 60, 2900), a("Firestarter", 60, 2600),
        a("Children of the Corn", 60, 2400), a("The Boogeyman", 60, 2100),
        a("Salem's Lot", 60, 1950, ["Salems Lot"]), a("The Monkey", 60, 1800),
        a("The Dead Zone", 85, 790, ["Dead Zone"], "Directed by David Cronenberg and starring Christopher Walken."),
        a("Dolores Claiborne", 85, 680, [], "Kathy Bates stars in Taylor Hackford's intense Maine mystery."),
        a("1408", 85, 720, [], "John Cusack battles a haunted Manhattan hotel room."),
        a("Secret Window", 85, 620, [], "Johnny Depp stars as a writer confronted over plagiarism in rural Maine."),
        a("1922", 85, 540, [], "Thomas Jane stars in this bleak 2017 Netflix adaptation."),
        a("Apt Pupil", 100, 165, [], "Adapted from King's 'Different Seasons' novella collection—same book as Shawshank."),
        a("Thinner", 85, 490, [], "Adapted from King's 1984 novel published under his Richard Bachman pen name."),
        a("Needful Things", 100, 120, [], "Max von Sydow plays mysterious Castle Rock shopkeeper Leland Gaunt."),
        a("Silver Bullet", 100, 110, [], "1985 werewolf thriller adapted from King's 'Cycle of the Werewolf'.")
      ]
    },
    {
      id: "osc-nyc",
      category: "oscars",
      scoringMode: "hybrid",
      text: "Name a movie famously set in New York City",
      answers: [
        a("Home Alone 2: Lost in New York", 10, 48100, ["Home Alone 2"]),
        a("Spider-Man", 10, 45600, ["Spiderman"]), a("Ghostbusters", 10, 41200),
        a("Elf", 10, 38900), a("The Devil Wears Prada", 10, 35400),
        a("The Wolf of Wall Street", 10, 33100), a("Taxi Driver", 30, 18900),
        a("Breakfast at Tiffany's", 30, 16400, ["Breakfast at Tiffanys"]),
        a("When Harry Met Sally...", 30, 15100, ["When Harry Met Sally"]),
        a("Goodfellas", 30, 13800), a("King Kong", 30, 12400),
        a("Men in Black", 30, 11800), a("John Wick", 30, 11200),
        a("Night at the Museum", 30, 10600), a("Enchanted", 30, 9900),
        a("Do the Right Thing", 60, 5400), a("West Side Story", 60, 4900),
        a("Uncut Gems", 60, 4200), a("Manhattan", 60, 3800),
        a("American Psycho", 60, 3500), a("Gangs of New York", 60, 3300),
        a("Wall Street", 60, 3100), a("Cloverfield", 60, 2900),
        a("You've Got Mail", 60, 2700), a("Black Swan", 60, 2500),
        a("Ghost", 60, 2300), a("The Godfather", 60, 2150),
        a("Birdman", 60, 1950), a("In the Heights", 60, 1800),
        a("Ocean's 8", 60, 1650), a("Die Hard with a Vengeance", 60, 1500),
        a("Dog Day Afternoon", 85, 810, [], "Based on a real 1972 Brooklyn bank robbery, starring Al Pacino."),
        a("Rear Window", 85, 740, [], "Shot entirely on a colossal Greenwich Village courtyard set built inside Paramount."),
        a("The French Connection", 85, 680, [], "Gene Hackman's Popeye Doyle chases an elevated train through Brooklyn."),
        a("Serpico", 85, 620, [], "Al Pacino portrays NYPD whistleblower Frank Serpico."),
        a("A Bronx Tale", 85, 560, [], "Robert De Niro's directorial debut set in 1960s Belmont."),
        a("25th Hour", 85, 780, [], "Spike Lee's post-9/11 NYC drama starring Edward Norton."),
        a("Cruising", 85, 560, [], "William Friedkin's 1980 Greenwich Village thriller starring Al Pacino."),
        a("Kids", 85, 720, [], "Larry Clark's raw 1995 Manhattan teen drama written by Harmony Korine."),
        a("The Warriors", 100, 195, [], "Cult 1979 odyssey of a Coney Island gang fighting its way home across the boroughs."),
        a("Frances Ha", 100, 150, [], "Noah Baumbach and Greta Gerwig's black-and-white love letter to 20s Brooklyn."),
        a("Inside Llewyn Davis", 100, 130, [], "Follows a struggling folk singer through 1961 Greenwich Village.")
      ]
    },
    {
      id: "osc-biopic",
      category: "oscars",
      scoringMode: "hybrid",
      text: "Name a biographical movie (biopic) about a real person",
      answers: [
        a("Oppenheimer", 10, 54900), a("Bohemian Rhapsody", 10, 49800),
        a("The Social Network", 10, 43200, ["Social Network"]),
        a("Schindler's List", 10, 39100), a("Catch Me If You Can", 10, 35400),
        a("The Wolf of Wall Street", 10, 33800), a("Rocketman", 30, 18400),
        a("Elvis", 30, 16800), a("The Imitation Game", 30, 15200, ["Imitation Game"]),
        a("A Beautiful Mind", 30, 13900), a("Hidden Figures", 30, 12600),
        a("The Blind Side", 30, 11800), a("Moneyball", 30, 11200),
        a("American Sniper", 30, 10600), a("12 Years a Slave", 30, 10100),
        a("Lincoln", 60, 5400), a("Walk the Line", 60, 4800),
        a("Ray", 60, 4400), a("Selma", 60, 3900), a("Spotlight", 60, 3400),
        a("Green Book", 60, 3200), a("Ford v Ferrari", 60, 3000),
        a("The Theory of Everything", 60, 2800), a("The King's Speech", 60, 2600),
        a("A Complete Unknown", 60, 2400), a("King Richard", 60, 2200),
        a("BlacKkKlansman", 60, 2000), a("Malcolm X", 60, 1850),
        a("Erin Brockovich", 60, 1700), a("Sully", 60, 1550),
        a("127 Hours", 60, 1450), a("The Aviator", 60, 1350),
        a("Capote", 85, 790, [], "Philip Seymour Hoffman won the Best Actor Oscar for portraying Truman Capote."),
        a("Milk", 85, 710, [], "Sean Penn won his second Best Actor Oscar playing Harvey Milk."),
        a("Ed Wood", 100, 165, [], "Tim Burton's affectionate black-and-white tribute starring Johnny Depp."),
        a("I, Tonya", 85, 590, [], "Margot Robbie stars in this sharp-edged retelling of Tonya Harding's career."),
        a("Frida", 85, 540, [], "Salma Hayek earned a Best Actress nomination playing Frida Kahlo."),
        a("Steve Jobs", 85, 490, [], "Written by Aaron Sorkin in three acts backstage before Apple product launches."),
        a("Control", 85, 690, [], "Anton Corbijn's monochrome portrait of Joy Division frontman Ian Curtis."),
        a("Mishima: A Life in Four Chapters", 100, 155, ["Mishima"], "Paul Schrader's stylized portrait of Japanese author Yukio Mishima."),
        a("Lawrence of Arabia", 85, 450, [], "David Lean's 1962 epic on T.E. Lawrence—won 7 Academy Awards including Best Picture."),
        a("Gandhi", 100, 180, [], "Ben Kingsley won Best Actor in Richard Attenborough's 1982 Best Picture winner.")
      ]
    },
    {
      id: "osc-musical",
      category: "oscars",
      scoringMode: "hybrid",
      text: "Name a live-action movie musical",
      answers: [
        a("The Sound of Music", 10, 52100, ["Sound of Music"]),
        a("La La Land", 10, 48900), a("Grease", 10, 46400),
        a("The Wizard of Oz", 10, 41200, ["Wizard of Oz"]),
        a("Wicked", 10, 39800), a("The Greatest Showman", 30, 19800, ["Greatest Showman"]),
        a("Mamma Mia!", 30, 18100, ["Mamma Mia"]), a("Wonka", 30, 16900),
        a("West Side Story", 30, 15200), a("Chicago", 30, 13800),
        a("Hairspray", 30, 12400), a("Hamilton", 30, 11800),
        a("Singin' in the Rain", 60, 6200, ["Singin in the Rain", "Singing in the Rain"]),
        a("Les Miserables", 60, 5400, ["Les Mis", "Les Misérables"]),
        a("Mary Poppins", 60, 4900), a("Moulin Rouge!", 60, 4200, ["Moulin Rouge"]),
        a("The Rocky Horror Picture Show", 60, 3800, ["Rocky Horror"]),
        a("Sweeney Todd: The Demon Barber of Fleet Street", 60, 3400, ["Sweeney Todd"]),
        a("In the Heights", 60, 3100), a("Tick, Tick... Boom!", 60, 2800, ["Tick Tick Boom"]),
        a("Willy Wonka & the Chocolate Factory", 60, 2600, ["Willy Wonka"]),
        a("Dreamgirls", 60, 2400), a("Annie", 60, 2200),
        a("The Color Purple", 60, 1950), a("Into the Woods", 60, 1800),
        a("Little Shop of Horrors", 85, 810, [], "Frank Oz's 1986 adaptation starring Rick Moranis and a giant singing plant."),
        a("Cabaret", 85, 720, [], "Bob Fosse's 1972 classic won 8 Oscars—more than any film that lost Best Picture."),
        a("Fiddler on the Roof", 85, 640, [], "Norman Jewison's 1971 classic featuring Topol as Tevye."),
        a("My Fair Lady", 85, 590, [], "Audrey Hepburn and Rex Harrison star in the 1964 Best Picture winner."),
        a("The Blues Brothers", 85, 540, [], "John Landis's 1980 musical comedy featuring Aretha Franklin, Ray Charles, and James Brown."),
        a("Hedwig and the Angry Inch", 85, 640, [], "2001 glam-rock musical starring John Cameron Mitchell."),
        a("Phantom of the Paradise", 85, 580, [], "Brian De Palma's 1974 glam-rock Faustian cult musical."),
        a("The Umbrellas of Cherbourg", 100, 175, [], "Jacques Demy's 1964 French classic where every single line of dialogue is sung."),
        a("All That Jazz", 100, 145, [], "Bob Fosse's semi-autobiographical Palme d'Or co-winner."),
        a("Newsies", 100, 130, [], "1992 Disney musical starring a teenage Christian Bale.")
      ]
    },
    {
      id: "osc-sequel",
      category: "oscars",
      scoringMode: "hybrid",
      text: "Name a movie sequel that won or was nominated for Best Picture",
      answers: [
        a("The Godfather Part II", 10, 54200, ["Godfather 2", "Godfather Part 2", "Godfather II"]),
        a("The Lord of the Rings: The Return of the King", 10, 49800, ["Return of the King", "LOTR Return of the King"]),
        a("Toy Story 3", 10, 43100), a("Top Gun: Maverick", 30, 21400, ["Top Gun 2", "Maverick"]),
        a("Dune: Part Two", 30, 18900, ["Dune 2", "Dune Part 2"]),
        a("Mad Max: Fury Road", 30, 16400, ["Fury Road"]),
        a("Avatar: The Way of Water", 60, 6100, ["Avatar 2", "The Way of Water"]),
        a("The Lord of the Rings: The Two Towers", 60, 5400, ["Two Towers", "LOTR Two Towers"]),
        a("The Godfather Part III", 85, 890, ["Godfather 3", "Godfather Part 3", "Godfather III"], "Earned 7 Oscar nominations despite mixed initial reviews."),
        a("The Bells of St. Mary's", 100, 165, ["Bells of St Marys"], "1945 follow-up to 'Going My Way'—the first sequel ever nominated for Best Picture."),
        a("Broadway Melody of 1936", 100, 120, [], "1935 MGM follow-up to 1929's 'The Broadway Melody', nominated for Best Picture.")
      ]
    },

    // ================= GENRES & THEMES (10) =================
    {
      id: "gen-space",
      category: "genres",
      scoringMode: "hybrid",
      text: "Name a movie set primarily in outer space or on another planet",
      answers: [
        a("Interstellar", 10, 55200), a("Star Wars", 10, 52400, ["A New Hope"]),
        a("The Martian", 10, 46100, ["Martian"]), a("Gravity", 10, 41800),
        a("Avatar", 10, 39400), a("Guardians of the Galaxy", 30, 19400),
        a("Alien", 30, 17800), a("2001: A Space Odyssey", 30, 16200, ["2001"]),
        a("Dune", 30, 14900), a("WALL-E", 30, 13400, ["Wall E"]),
        a("Star Wars: The Empire Strikes Back", 30, 12600, ["Empire Strikes Back"]),
        a("Dune: Part Two", 30, 11800, ["Dune 2"]),
        a("Rogue One", 30, 10900), a("Aliens", 30, 10200),
        a("Apollo 13", 60, 5900), a("Moon", 60, 4800), a("Star Trek", 60, 4400),
        a("Event Horizon", 60, 3900), a("Ad Astra", 60, 3300),
        a("The Fifth Element", 60, 3100), a("Spaceballs", 60, 2900),
        a("Galaxy Quest", 60, 2700), a("Starship Troopers", 60, 2500),
        a("Total Recall", 60, 2300), a("Prometheus", 60, 2100),
        a("First Man", 60, 1900), a("Passengers", 60, 1750),
        a("Treasure Planet", 60, 1600), a("Lightyear", 60, 1450),
        a("Solaris", 85, 790, [], "Andrei Tarkovsky's 1972 philosophical sci-fi about an oceanic sentient planet."),
        a("Sunshine", 85, 740, [], "Danny Boyle's 2007 mission to reignite a dying Sun."),
        a("The Right Stuff", 85, 680, [], "Chronicled the Mercury Seven astronauts breaking the sound barrier and reaching orbit."),
        a("Mickey 17", 85, 620, [], "Bong Joon-ho's sci-fi black comedy starring Robert Pattinson as an expendable colonist."),
        a("Dark Star", 85, 590, [], "John Carpenter and Dan O'Bannon's 1974 deep-space satire."),
        a("Aniara", 85, 520, [], "2018 Swedish sci-fi adaptation about a luxury Mars liner knocked off course."),
        a("Europa Report", 85, 640, [], "2013 found-footage expedition to Jupiter's icy moon."),
        a("Forbidden Planet", 100, 195, [], "1956 sci-fi landmark introducing Robby the Robot and an all-electronic score."),
        a("Silent Running", 100, 140, [], "1972 eco-sci-fi starring Bruce Dern tending Earth's last forests aboard a space freighter."),
        a("Barbarella", 100, 120, [], "1968 camp space-opera starring Jane Fonda.")
      ]
    },
    {
      id: "gen-ocean",
      category: "genres",
      scoringMode: "hybrid",
      text: "Name a movie set on or under the ocean",
      answers: [
        a("Titanic", 10, 56800), a("Jaws", 10, 52100),
        a("Finding Nemo", 10, 49400), a("Pirates of the Caribbean", 10, 41200),
        a("Avatar: The Way of Water", 10, 37600, ["Avatar 2"]),
        a("The Little Mermaid", 30, 19800, ["Little Mermaid"]),
        a("Aquaman", 30, 17200), a("Moana", 30, 15900),
        a("Life of Pi", 30, 14100), a("Cast Away", 30, 12800),
        a("The Meg", 30, 11900, ["Meg"]), a("Free Willy", 30, 10800),
        a("The Abyss", 60, 5800, ["Abyss"]), a("The Hunt for Red October", 60, 5100, ["Red October"]),
        a("Master and Commander", 60, 4600), a("Das Boot", 60, 3900),
        a("Waterworld", 60, 3400), a("Finding Dory", 60, 3100),
        a("The SpongeBob SquarePants Movie", 60, 2900, ["SpongeBob Movie"]),
        a("Shark Tale", 60, 2700), a("The Perfect Storm", 60, 2400),
        a("Captain Phillips", 60, 2200), a("The Shallows", 60, 1950),
        a("Deep Blue Sea", 60, 1800), a("Jaws 2", 60, 1650),
        a("Luca", 60, 1500), a("U-571", 60, 1350),
        a("Sphere", 60, 3200), a("Open Water", 60, 2900),
        a("The Life Aquatic with Steve Zissou", 85, 810, ["Life Aquatic"], "Bill Murray plays oceanographer Steve Zissou hunting the Jaguar Shark."),
        a("Leviathan", 85, 580, [], "1989 deep-sea mining station creature thriller starring Peter Weller."),
        a("Crimson Tide", 85, 720, [], "Denzel Washington and Gene Hackman clash aboard a nuclear submarine."),
        a("Ponyo", 85, 690, [], "Miyazaki's hand-drawn fairytale about a magical goldfish princess."),
        a("All Is Lost", 85, 610, [], "Nearly wordless survival drama starring Robert Redford alone on a sinking yacht."),
        a("Greyhound", 85, 550, [], "Tom Hanks commands a WWII destroyer protecting an Atlantic convoy."),
        a("20,000 Leagues Under the Sea", 100, 195, ["20000 Leagues Under the Sea"], "1954 Disney adventure featuring Captain Nemo's iconic Nautilus."),
        a("The Poseidon Adventure", 100, 155, [], "1972 disaster classic set inside an overturned ocean liner."),
        a("Underwater", 100, 135, [], "2020 deep-sea trench survival thriller starring Kristen Stewart.")
      ]
    },
    {
      id: "gen-time-travel",
      category: "genres",
      scoringMode: "hybrid",
      text: "Name a time-travel movie",
      answers: [
        a("Back to the Future", 10, 57900), a("The Terminator", 10, 46800, ["Terminator"]),
        a("Avengers: Endgame", 10, 42100, ["Endgame"]),
        a("Terminator 2: Judgment Day", 10, 38400, ["Terminator 2", "T2"]),
        a("Interstellar", 30, 19200), a("Groundhog Day", 30, 17600),
        a("Looper", 30, 15400), a("Tenet", 30, 14100),
        a("Back to the Future Part II", 30, 13200, ["Back to the Future 2"]),
        a("X-Men: Days of Future Past", 30, 12400, ["Days of Future Past"]),
        a("Click", 30, 11400), a("13 Going on 30", 30, 10600),
        a("Donnie Darko", 60, 5900), a("12 Monkeys", 60, 5400, ["Twelve Monkeys"]),
        a("About Time", 60, 4800), a("The Butterfly Effect", 60, 4100, ["Butterfly Effect"]),
        a("Bill & Ted's Excellent Adventure", 60, 3600, ["Bill and Ted"]),
        a("Edge of Tomorrow", 60, 3400), a("Palm Springs", 60, 3100),
        a("The Adam Project", 60, 2900), a("Midnight in Paris", 60, 2700),
        a("Source Code", 60, 2400), a("Hot Tub Time Machine", 60, 2200),
        a("The Time Traveler's Wife", 60, 1950), a("Deadpool 2", 60, 1800),
        a("Harry Potter and the Prisoner of Azkaban", 60, 1650),
        a("Primer", 85, 840, [], "Micro-budget 2004 cult puzzle box written and directed by engineer Shane Carruth."),
        a("Predestination", 85, 720, [], "Mind-bending adaptation of Robert Heinlein's 'All You Zombies'."),
        a("Frequency", 85, 640, [], "Dennis Quaid and Jim Caviezel communicate 30 years apart via ham radio."),
        a("Time Bandits", 85, 580, [], "Terry Gilliam's 1981 fantasy adventure through historical eras."),
        a("Coherence", 85, 780, [], "Micro-budget 2013 dinner-party reality-branching sci-fi puzzle."),
        a("Triangle", 85, 710, [], "2009 ocean-liner time-loop thriller starring Melissa George."),
        a("Nirvanna the Band the Show the Movie", 85, 420, ["Nirvana the Band the Show the Movie", "NTBTSTM", "Nirvanna the Band the Show"], "2025 Canadian time-travel mockumentary comedy directed by Matt Johnson."),
        a("Safety Not Guaranteed", 85, 690, [], "2012 indie sci-fi comedy starring Aubrey Plaza and Jake Johnson."),
        a("Frequently Asked Questions About Time Travel", 85, 510, ["FAQ About Time Travel"], "2009 British pub time-travel comedy starring Chris O'Dowd."),
        a("The Map of Tiny Perfect Things", 85, 560, [], "2021 teen romantic time-loop film directed by Ian Samuels."),
        a("Totally Killer", 85, 620, [], "2023 slasher comedy where a teen travels back to 1987."),
        a("Synchronic", 85, 480, [], "2019 sci-fi thriller by Justin Benson and Aaron Moorhead starring Anthony Mackie."),
        a("Beyond the Infinite Two Minutes", 85, 390, [], "2020 single-take Japanese time-loop comedy about a monitor seeing two minutes ahead."),
        a("Timecrimes", 100, 185, ["Los Cronocrimenes"], "Spanish 2007 thriller by Nacho Vigalondo built around a one-hour loop."),
        a("La Jetee", 100, 145, ["La Jetée"], "1962 French sci-fi short told almost entirely in still photographs—inspired '12 Monkeys'."),
        a("Somewhere in Time", 100, 125, [], "1980 romantic drama starring Christopher Reeve and Jane Seymour.")
      ]
    },
    {
      id: "gen-heist",
      category: "genres",
      scoringMode: "hybrid",
      text: "Name a heist movie",
      answers: [
        a("Ocean's Eleven", 10, 56200, ["Oceans Eleven", "Oceans 11"]),
        a("Inception", 10, 47400), a("The Italian Job", 10, 41200, ["Italian Job"]),
        a("Now You See Me", 10, 36800), a("Baby Driver", 30, 19800),
        a("Heat", 30, 15400), a("Reservoir Dogs", 30, 14100),
        a("Fast Five", 30, 13200), a("National Treasure", 30, 12400),
        a("Mission: Impossible", 30, 11800, ["Mission Impossible"]),
        a("Ant-Man", 30, 10800), a("Ocean's Twelve", 30, 10200, ["Oceans 12"]),
        a("Inside Man", 60, 5800), a("The Sting", 60, 5100),
        a("Dog Day Afternoon", 60, 4600), a("The Town", 60, 4200),
        a("Logan Lucky", 60, 3600), a("Snatch", 60, 3300),
        a("Ocean's Thirteen", 60, 3000, ["Oceans 13"]), a("Ocean's 8", 60, 2800, ["Oceans 8"]),
        a("Point Break", 60, 2600), a("The Thomas Crown Affair", 60, 2300),
        a("The Usual Suspects", 60, 2100), a("Hell or High Water", 60, 1900),
        a("Den of Thieves", 60, 1700), a("Tower Heist", 60, 1500),
        a("Rififi", 85, 790, [], "1955 French noir famous for a tense 30-minute jewelry heist without dialogue or music."),
        a("Thief", 85, 710, [], "Michael Mann's 1981 neon-lit debut starring James Caan with a Tangerine Dream score."),
        a("A Fish Called Wanda", 85, 650, [], "1988 British jewel-heist comedy starring John Cleese and Kevin Kline."),
        a("Ronin", 85, 590, [], "John Frankenheimer's 1998 thriller famed for practical Parisian car chases."),
        a("Le Cercle Rouge", 100, 175, [], "Jean-Pierre Melville's cool, rain-soaked 1970 Parisian jewel caper."),
        a("The Killing", 100, 150, [], "Stanley Kubrick's 1956 racetrack robbery told in nonlinear timelines."),
        a("The Asphalt Jungle", 100, 120, [], "John Huston's 1950 blueprint for the modern caper movie.")
      ]
    },
    {
      id: "gen-superhero",
      category: "genres",
      scoringMode: "hybrid",
      text: "Name a superhero movie",
      answers: [
        a("The Dark Knight", 10, 56100, ["Dark Knight", "Batman"]),
        a("The Avengers", 10, 51400, ["Avengers"]),
        a("Spider-Man", 10, 48200, ["Spiderman"]), a("Iron Man", 10, 43900),
        a("Avengers: Endgame", 10, 41200, ["Endgame"]),
        a("Avengers: Infinity War", 10, 39100, ["Infinity War"]),
        a("Black Panther", 30, 19400), a("Spider-Man: Into the Spider-Verse", 30, 17800, ["Into the Spider-Verse", "Spider-Verse"]),
        a("Guardians of the Galaxy", 30, 16200), a("The Incredibles", 30, 15100, ["Incredibles"]),
        a("Spider-Man: No Way Home", 30, 14400, ["No Way Home"]),
        a("The Batman", 30, 13600), a("Deadpool & Wolverine", 30, 12800, ["Deadpool and Wolverine"]),
        a("Captain America: Civil War", 30, 11900, ["Civil War"]),
        a("Spider-Man 2", 30, 11200), a("Spider-Man: Across the Spider-Verse", 30, 10600, ["Across the Spider-Verse"]),
        a("Logan", 60, 5800), a("Deadpool", 60, 5400), a("Wonder Woman", 60, 4600),
        a("Superman", 60, 4100), a("Thor: Ragnarok", 60, 3800),
        a("Captain America: The Winter Soldier", 60, 3500, ["Winter Soldier"]),
        a("Doctor Strange", 60, 3200), a("Ant-Man", 60, 2950),
        a("Black Widow", 60, 2700), a("Shang-Chi", 60, 2500, ["Shang-Chi and the Legend of the Ten Rings"]),
        a("Aquaman", 60, 2300), a("Shazam!", 60, 2100),
        a("X-Men", 60, 1950), a("Big Hero 6", 60, 1800),
        a("Incredibles 2", 60, 1650), a("The Suicide Squad", 60, 1500),
        a("Dredd", 60, 4400),
        a("Blade", 85, 810, [], "1998 vampire-hunter hit that helped kick off the modern comic-book movie era."),
        a("Unbreakable", 85, 740, [], "M. Night Shyamalan's grounded 2000 superhero origin starring Bruce Willis."),
        a("Chronicle", 85, 620, [], "Found-footage teen telekinesis thriller directed by Josh Trank."),
        a("Hellboy", 85, 580, [], "Guillermo del Toro's 2004 dark fantasy adaptation starring Ron Perlman."),
        a("Kick-Ass", 85, 530, [], "Matthew Vaughn's irreverent 2010 comic adaptation."),
        a("The Rocketeer", 100, 185, [], "1991 Art Deco adventure about a stunt pilot who finds a jetpack."),
        a("Darkman", 100, 145, [], "Sam Raimi's 1990 pulp-hero creation starring Liam Neeson."),
        a("The Crow", 100, 125, [], "1994 gothic cult classic starring Brandon Lee.")
      ]
    },
    {
      id: "gen-horror",
      category: "genres",
      scoringMode: "hybrid",
      text: "Name a classic or modern horror movie",
      answers: [
        a("The Shining", 10, 54200), a("Halloween", 10, 49100),
        a("The Exorcist", 10, 46800), a("Scream", 10, 42900),
        a("It", 10, 40400), a("A Quiet Place", 10, 37900),
        a("A Nightmare on Elm Street", 30, 19400, ["Nightmare on Elm Street"]),
        a("Get Out", 30, 18200), a("Hereditary", 30, 15800),
        a("Friday the 13th", 30, 14900), a("Alien", 30, 13400),
        a("Saw", 30, 12600), a("The Ring", 30, 11800),
        a("Smile", 30, 11100), a("M3GAN", 30, 10400, ["Megan"]),
        a("Sinners", 30, 9900), a("Psycho", 30, 9500),
        a("The Thing", 60, 6200), a("Midsommar", 60, 5400),
        a("The Conjuring", 60, 4900), a("The Silence of the Lambs", 60, 4400),
        a("The Blair Witch Project", 60, 3900, ["Blair Witch"]),
        a("Us", 60, 3600), a("Nope", 60, 3300),
        a("Poltergeist", 60, 3000), a("The Texas Chain Saw Massacre", 60, 2800, ["Texas Chainsaw Massacre"]),
        a("Insidious", 60, 2600), a("Sinister", 60, 2400),
        a("Talk to Me", 60, 2200), a("Barbarian", 60, 2000),
        a("Longlegs", 60, 1850), a("The Cabin in the Woods", 60, 1700),
        a("Child's Play", 60, 1550, ["Chucky"]), a("Final Destination", 60, 1450),
        a("Rosemary's Baby", 85, 820, ["Rosemarys Baby"], "Roman Polanski's 1968 Manhattan paranoia classic starring Mia Farrow."),
        a("Suspiria", 85, 740, [], "Dario Argento's 1977 Technicolor nightmare set at a German ballet academy."),
        a("The Babadook", 85, 690, [], "Jennifer Kent's acclaimed Australian allegory of grief."),
        a("Train to Busan", 85, 640, [], "Relentless 2016 South Korean zombie thriller aboard a high-speed train."),
        a("Candyman", 85, 580, [], "Bernard Rose's 1992 Chicago urban-legend classic."),
        a("Possession", 85, 690, [], "Andrzej Zulawski's ferocious 1981 Berlin psychological horror classic."),
        a("Nosferatu", 100, 195, [], "F.W. Murnau's unauthorized 1922 silent adaptation of 'Dracula'."),
        a("The Wicker Man", 100, 155, [], "1973 British folk-horror classic set on isolated Summerisle."),
        a("Let the Right One In", 100, 130, [], "2008 Swedish vampire coming-of-age masterpiece.")
      ]
    },
    {
      id: "gen-sports",
      category: "genres",
      scoringMode: "hybrid",
      text: "Name a sports movie",
      answers: [
        a("Rocky", 10, 56400), a("Space Jam", 10, 46200),
        a("Remember the Titans", 10, 41900), a("Happy Gilmore", 10, 37400),
        a("The Karate Kid", 10, 35200, ["Karate Kid"]),
        a("Moneyball", 30, 19600), a("Rudy", 30, 16800),
        a("Creed", 30, 15400), a("The Sandlot", 30, 14600, ["Sandlot"]),
        a("Field of Dreams", 30, 13200), a("The Blind Side", 30, 12400),
        a("Ford v Ferrari", 30, 11600), a("Coach Carter", 30, 10800),
        a("The Mighty Ducks", 30, 10200, ["Mighty Ducks"]),
        a("Miracle", 60, 5400), a("A League of Their Own", 60, 4900),
        a("Rush", 60, 4300), a("Raging Bull", 60, 3900),
        a("Hoosiers", 60, 3600), a("Cool Runnings", 60, 3400),
        a("Dodgeball", 60, 3100), a("Talladega Nights", 60, 2900),
        a("Jerry Maguire", 60, 2700), a("White Men Can't Jump", 60, 2500),
        a("42", 60, 2300), a("Million Dollar Baby", 60, 2100),
        a("The Fighter", 60, 1900), a("I, Tonya", 60, 1750),
        a("King Richard", 60, 1600), a("Major League", 60, 1450),
        a("Warrior", 60, 4200),
        a("Challengers", 85, 810, [], "Luca Guadagnino's high-octane tennis triangle scored by Trent Reznor & Atticus Ross."),
        a("Hoop Dreams", 85, 720, [], "Landmark 1994 documentary following two Chicago high school basketball hopefuls."),
        a("Bull Durham", 85, 650, [], "Kevin Costner and Susan Sarandon star in Ron Shelton's minor-league baseball classic."),
        a("Bend It Like Beckham", 85, 590, [], "2002 British soccer comedy-drama starring Parminder Nagra and Keira Knightley."),
        a("Slap Shot", 100, 185, [], "1977 cult hockey comedy starring Paul Newman as player-coach Reggie Dunlop."),
        a("Breaking Away", 100, 140, [], "1979 cycling coming-of-age film that won the Oscar for Best Original Screenplay."),
        a("The Wrestler", 100, 125, [], "Darren Aronofsky's 2008 Golden Lion winner starring Mickey Rourke.")
      ]
    },
    {
      id: "gen-courtroom",
      category: "genres",
      scoringMode: "hybrid",
      text: "Name a courtroom or legal drama movie",
      answers: [
        a("12 Angry Men", 10, 53400, ["Twelve Angry Men"]),
        a("To Kill a Mockingbird", 10, 47800),
        a("A Few Good Men", 10, 44100), a("Legally Blonde", 30, 19800),
        a("My Cousin Vinny", 30, 18100), a("Philadelphia", 30, 14200),
        a("Erin Brockovich", 30, 13600), a("Liar Liar", 30, 12400),
        a("The Lincoln Lawyer", 30, 11400, ["Lincoln Lawyer"]),
        a("Anatomy of a Fall", 60, 5900), a("The Trial of the Chicago 7", 60, 4800),
        a("Primal Fear", 60, 4300), a("Michael Clayton", 60, 3900),
        a("A Time to Kill", 60, 3500), a("The Firm", 60, 3100),
        a("Just Mercy", 60, 2700), a("Kramer vs. Kramer", 60, 2400),
        a("Juror #2", 60, 2100, ["Juror 2"]), a("Runaway Jury", 60, 1800),
        a("The Verdict", 85, 790, [], "Sidney Lumet's 1982 Boston malpractice drama starring Paul Newman."),
        a("Witness for the Prosecution", 85, 710, [], "Billy Wilder's twist-filled adaptation of Agatha Christie's play."),
        a("Anatomy of a Murder", 85, 650, [], "Otto Preminger's 1959 courtroom procedural scored by Duke Ellington."),
        a("Presumed Innocent", 85, 590, [], "1990 Alan J. Pakula thriller starring Harrison Ford."),
        a("The Rainmaker", 85, 520, [], "Francis Ford Coppola's John Grisham adaptation starring Matt Damon."),
        a("Paths of Glory", 85, 760, [], "Stanley Kubrick's 1957 WWI court-martial classic starring Kirk Douglas."),
        a("Judgment at Nuremberg", 100, 180, [], "Stanley Kramer's 1961 drama starring Spencer Tracy and Maximilian Schell."),
        a("Inherit the Wind", 100, 145, [], "1960 dramatization of the 1925 Scopes 'Monkey' Trial."),
        a("...And Justice for All", 100, 120, ["And Justice for All"], "Al Pacino shouts 'You're out of order!' in Norman Jewison's 1979 satire.")
      ]
    },
    {
      id: "gen-bond",
      category: "genres",
      scoringMode: "mechanical",
      text: "Name a James Bond movie",
      answers: [
        a("Skyfall", 10, 54100), a("Casino Royale", 10, 51200),
        a("Goldfinger", 10, 44900), a("No Time to Die", 10, 38600),
        a("GoldenEye", 30, 19400), a("Spectre", 30, 16200),
        a("Dr. No", 30, 14800, ["Dr No"]), a("Die Another Day", 30, 12400),
        a("Tomorrow Never Dies", 30, 11200),
        a("From Russia with Love", 60, 5600), a("Thunderball", 60, 4600),
        a("Quantum of Solace", 60, 4200), a("You Only Live Twice", 60, 3800),
        a("Live and Let Die", 60, 3400), a("The Spy Who Loved Me", 60, 3100),
        a("The World Is Not Enough", 60, 2800), a("Diamonds Are Forever", 60, 2500),
        a("Moonraker", 60, 2200), a("Octopussy", 60, 1950),
        a("The Man with the Golden Gun", 60, 1750), a("A View to a Kill", 60, 1550),
        a("On Her Majesty's Secret Service", 85, 810, [], "George Lazenby's sole outing as 007—now widely praised by Bond fans."),
        a("Licence to Kill", 85, 690, ["License to Kill"], "Timothy Dalton's gritty 1989 revenge thriller."),
        a("The Living Daylights", 100, 185, [], "Introduced Timothy Dalton's 007 in 1987 with an a-ha title song."),
        a("For Your Eyes Only", 100, 150, [], "Grounded 1981 Roger Moore Cold War entry featuring underwater wreckage recovery."),
        a("Never Say Never Again", 100, 125, [], "Sean Connery's 1983 unofficial return as Bond in a remake of Thunderball.")
      ]
    },
    {
      id: "gen-videogame",
      category: "genres",
      scoringMode: "hybrid",
      text: "Name a movie based on a video game",
      answers: [
        a("The Super Mario Bros. Movie", 10, 54800, ["Super Mario Bros Movie", "Mario", "Super Mario"]),
        a("Sonic the Hedgehog", 10, 48900, ["Sonic"]),
        a("A Minecraft Movie", 10, 46200, ["Minecraft", "Minecraft Movie"]),
        a("Detective Pikachu", 10, 42100, ["Pokemon Detective Pikachu"]),
        a("Uncharted", 30, 18600), a("Five Nights at Freddy's", 30, 16900, ["FNAF", "Five Nights at Freddys"]),
        a("Tomb Raider", 30, 15200, ["Lara Croft", "Lara Croft: Tomb Raider"]),
        a("Mortal Kombat", 30, 14100), a("Sonic the Hedgehog 2", 30, 13400, ["Sonic 2"]),
        a("Sonic the Hedgehog 3", 30, 12800, ["Sonic 3"]),
        a("Resident Evil", 60, 5900), a("Silent Hill", 60, 4800),
        a("Warcraft", 60, 4200), a("The Angry Birds Movie", 60, 3800, ["Angry Birds"]),
        a("Gran Turismo", 60, 3400), a("Rampage", 60, 2900),
        a("Assassin's Creed", 60, 2700, ["Assassins Creed"]),
        a("Borderlands", 60, 2400), a("Until Dawn", 60, 2100),
        a("Pokemon: The First Movie", 60, 1950, ["Pokemon"]),
        a("Need for Speed", 60, 1750), a("Hitman", 60, 1550),
        a("The Angry Birds Movie 2", 60, 1400, ["Angry Birds 2"]),
        a("Prince of Persia: The Sands of Time", 85, 790, ["Prince of Persia"], "2010 fantasy adventure starring Jake Gyllenhaal."),
        a("Werewolves Within", 85, 680, [], "Acclaimed 2021 horror-comedy whodunit adapted from Ubisoft's VR game."),
        a("Doom", 85, 620, [], "2005 sci-fi action movie starring Karl Urban and Dwayne Johnson."),
        a("Max Payne", 85, 560, [], "2008 neo-noir thriller starring Mark Wahlberg."),
        a("Monster Hunter", 85, 510, [], "2020 action fantasy starring Milla Jovovich and Tony Jaa."),
        a("Super Mario Bros.", 85, 480, ["Super Mario Bros 1993"], "1993 live-action cult curiosity starring Bob Hoskins and John Leguizamo."),
        a("Final Fantasy: The Spirits Within", 85, 440, ["Final Fantasy"], "2001 photorealistic CGI milestone."),
        a("Street Fighter", 100, 190, [], "1994 camp classic featuring Raul Julia's iconic final screen performance as M. Bison."),
        a("Professor Layton and the Eternal Diva", 85, 410, [], "2009 anime mystery feature continuing the Nintendo DS puzzle series."),
        a("Final Fantasy VII: Advent Children", 100, 150, ["Advent Children"], "2005 CGI sequel to the landmark PlayStation RPG."),
        a("Ratchet & Clank", 85, 390, ["Ratchet and Clank"], "2016 animated buddy-sci-fi adventure."),
        a("Wing Commander", 100, 105, [], "1999 space-combat adaptation directed by game creator Chris Roberts.")
      ]
    },

    // ================= ANIMATION & STAR CASTS (9) =================
    {
      id: "ani-pixar",
      category: "animation",
      scoringMode: "mechanical",
      text: "Name a Pixar animated feature film",
      answers: [
        a("Toy Story", 10, 56900), a("Finding Nemo", 10, 51400),
        a("Up", 10, 46800), a("The Incredibles", 10, 43200, ["Incredibles"]),
        a("Inside Out 2", 10, 39800), a("Monsters, Inc.", 30, 19800, ["Monsters Inc"]),
        a("Ratatouille", 30, 18400), a("Inside Out", 30, 17100),
        a("WALL-E", 30, 15800, ["Wall E"]), a("Coco", 30, 14900),
        a("Cars", 30, 13400), a("Toy Story 3", 30, 12600),
        a("Toy Story 2", 30, 11800), a("Incredibles 2", 30, 11100),
        a("Toy Story 4", 30, 10400), a("Monsters University", 30, 9600),
        a("Soul", 60, 5800), a("Brave", 60, 5100),
        a("Finding Dory", 60, 4600), a("A Bug's Life", 60, 4200, ["Bugs Life"]),
        a("Turning Red", 60, 3800), a("Luca", 60, 3400),
        a("Cars 3", 60, 2900),
        a("Onward", 85, 790, [], "Fantasy road trip starring Tom Holland and Chris Pratt as elf brothers."),
        a("The Good Dinosaur", 85, 680, [], "Pixar's 2015 alternate-history tale where the asteroid missed Earth."),
        a("Elemental", 85, 740, [], "2023 romantic comedy set in Element City that became a sleeper hit."),
        a("Elio", 85, 610, [], "2025 sci-fi adventure about a boy mistaken for Earth's intergalactic ambassador."),
        a("Lightyear", 100, 190, [], "2022 sci-fi spin-off framed as the movie Andy watched before getting his Buzz toy."),
        a("Cars 2", 100, 160, [], "2011 international espionage caper starring Mater alongside Michael Caine as Finn McMissile.")
      ]
    },
    {
      id: "ani-disney",
      category: "animation",
      scoringMode: "mechanical",
      text: "Name a Walt Disney Animation Studios film",
      answers: [
        a("The Lion King", 10, 57100, ["Lion King"]),
        a("Frozen", 10, 52400), a("Beauty and the Beast", 10, 44800),
        a("Aladdin", 10, 41900), a("Moana", 30, 19800),
        a("Mulan", 30, 18200), a("The Little Mermaid", 30, 16900, ["Little Mermaid"]),
        a("Tangled", 30, 15400), a("Encanto", 30, 14100),
        a("Cinderella", 30, 12900), a("Zootopia", 30, 12200),
        a("Big Hero 6", 30, 11400), a("Wreck-It Ralph", 30, 10800),
        a("The Princess and the Frog", 30, 10200, ["Princess and the Frog"]),
        a("Frozen II", 30, 9800, ["Frozen 2"]), a("Moana 2", 30, 9200),
        a("Snow White and the Seven Dwarfs", 60, 5800, ["Snow White"]),
        a("Hercules", 60, 5100), a("Lilo & Stitch", 60, 4800, ["Lilo and Stitch"]),
        a("Sleeping Beauty", 60, 3700), a("The Jungle Book", 60, 3500, ["Jungle Book"]),
        a("Tarzan", 60, 3300), a("Peter Pan", 60, 3100),
        a("Pinocchio", 60, 2900), a("Bambi", 60, 2700),
        a("Dumbo", 60, 2500), a("101 Dalmatians", 60, 2350),
        a("Alice in Wonderland", 60, 2200), a("Lady and the Tramp", 60, 2000),
        a("Pocahontas", 60, 1850), a("The Hunchback of Notre Dame", 60, 1700, ["Hunchback of Notre Dame"]),
        a("Robin Hood", 60, 1550), a("Raya and the Last Dragon", 60, 1400),
        a("Bolt", 60, 1300), a("Wish", 60, 1200),
        a("The Emperor's New Groove", 85, 840, ["Emperors New Groove"], "Cult slapstick comedy starring David Spade as Llama Kuzco."),
        a("Treasure Planet", 85, 760, [], "2002 sci-fi retelling of 'Treasure Island' blending 2D animation and 3D galleons."),
        a("Atlantis: The Lost Empire", 85, 790, ["Atlantis"], "Visualized with comic-book legend Mike Mignola's production design."),
        a("Fantasia", 85, 720, [], "1940 concert animation featuring Mickey Mouse as The Sorcerer's Apprentice."),
        a("The Aristocats", 85, 650, [], "1970 Parisian jazz-cat adventure featuring 'Ev'rybody Wants to Be a Cat'."),
        a("Brother Bear", 85, 590, [], "2003 animated adventure featuring songs by Phil Collins."),
        a("Meet the Robinsons", 85, 540, [], "2007 time-travel comedy with the motto 'Keep Moving Forward'."),
        a("The Great Mouse Detective", 100, 190, [], "1986 Sherlock-inspired hit that helped spark the Disney Renaissance."),
        a("The Black Cauldron", 100, 145, [], "1985 dark fantasy—Disney's first animated feature rated PG."),
        a("The Sword in the Stone", 100, 130, [], "1963 Arthurian comedy featuring Merlin's wizard duel with Madam Mim."),
        a("Oliver & Company", 85, 490, [], "1988 NYC canine retelling of 'Oliver Twist' starring Billy Joel.")
      ]
    },
    {
      id: "ani-dreamworks",
      category: "animation",
      scoringMode: "mechanical",
      text: "Name a DreamWorks Animation feature film",
      answers: [
        a("Shrek", 10, 57800), a("Kung Fu Panda", 10, 49200),
        a("How to Train Your Dragon", 10, 46400),
        a("Madagascar", 10, 41200), a("Shrek 2", 30, 19800),
        a("Megamind", 30, 16900), a("Puss in Boots: The Last Wish", 30, 15400, ["Puss in Boots"]),
        a("The Boss Baby", 30, 12800, ["Boss Baby"]),
        a("Trolls", 30, 12100), a("The Croods", 30, 11400, ["Croods"]),
        a("The Bad Guys", 30, 10800, ["Bad Guys"]),
        a("Kung Fu Panda 2", 30, 10200), a("How to Train Your Dragon 2", 30, 9600),
        a("The Prince of Egypt", 60, 6100, ["Prince of Egypt"]),
        a("The Wild Robot", 60, 5400, ["Wild Robot"]),
        a("Wallace & Gromit: The Curse of the Were-Rabbit", 60, 4100, ["Curse of the Were-Rabbit"]),
        a("Bee Movie", 60, 3900), a("Monsters vs. Aliens", 60, 3300),
        a("Shrek the Third", 60, 3100, ["Shrek 3"]),
        a("Shrek Forever After", 60, 2800, ["Shrek 4"]),
        a("Shark Tale", 60, 2600), a("Madagascar: Escape 2 Africa", 60, 2400, ["Madagascar 2"]),
        a("Madagascar 3", 60, 2200), a("Kung Fu Panda 3", 60, 2000),
        a("Kung Fu Panda 4", 60, 1850), a("How to Train Your Dragon: The Hidden World", 60, 1700, ["How to Train Your Dragon 3"]),
        a("Home", 60, 1550), a("Turbo", 60, 1400),
        a("Dog Man", 60, 1300),
        a("Over the Hedge", 85, 810, [], "2006 suburban heist comedy featuring Ben Folds's soundtrack."),
        a("Rise of the Guardians", 85, 720, [], "Pairs Jack Frost with Santa, the Easter Bunny, and the Tooth Fairy."),
        a("The Road to El Dorado", 85, 790, ["El Dorado"], "2000 buddy adventure scored by Elton John and Hans Zimmer."),
        a("Chicken Run", 85, 680, [], "2000 Aardman stop-motion classic—the highest-grossing stop-motion film ever."),
        a("Spirit: Stallion of the Cimarron", 85, 610, ["Spirit"], "2002 Western animated feature scored by Hans Zimmer and Bryan Adams."),
        a("Captain Underpants", 85, 540, ["Captain Underpants: The First Epic Movie"], "2017 adaptation of Dav Pilkey's bestselling books."),
        a("Sinbad: Legend of the Seven Seas", 100, 170, ["Sinbad"], "2003 traditional-plus-CG swashbuckler starring Brad Pitt."),
        a("Antz", 100, 145, [], "DreamWorks Animation's very first feature release in 1998."),
        a("Flushed Away", 100, 130, [], "2006 Aardman-DreamWorks subterranean London sewer adventure.")
      ]
    },
    {
      id: "ani-tom-hanks",
      category: "animation",
      scoringMode: "mechanical",
      text: "Name a movie starring Tom Hanks",
      answers: [
        a("Forrest Gump", 10, 56900), a("Toy Story", 10, 49800),
        a("Cast Away", 10, 46100), a("Saving Private Ryan", 10, 42400),
        a("The Green Mile", 30, 19200, ["Green Mile"]),
        a("Apollo 13", 30, 16800), a("Catch Me If You Can", 30, 15400),
        a("Big", 30, 14600), a("Sleepless in Seattle", 30, 12900),
        a("Toy Story 2", 30, 12100), a("Toy Story 3", 30, 11400),
        a("Toy Story 4", 30, 10800), a("Elvis", 30, 9900),
        a("The Polar Express", 60, 5800, ["Polar Express"]),
        a("Captain Phillips", 60, 5100), a("The Da Vinci Code", 60, 4600, ["Da Vinci Code"]),
        a("Philadelphia", 60, 4200), a("Sully", 60, 3700),
        a("A League of Their Own", 60, 3400), a("You've Got Mail", 60, 3100),
        a("Bridge of Spies", 60, 2800), a("A Man Called Otto", 60, 2500),
        a("The Terminal", 60, 2300), a("Turner & Hooch", 60, 2000),
        a("Saving Mr. Banks", 60, 1800), a("A Beautiful Day in the Neighborhood", 60, 1600),
        a("That Thing You Do!", 85, 790, ["That Thing You Do"], "Written and directed by Hanks himself about a 1964 one-hit-wonder band."),
        a("Road to Perdition", 85, 690, [], "Sam Mendes's 2002 Depression-era crime drama shot by Conrad Hall."),
        a("Greyhound", 85, 610, [], "Written by and starring Hanks as a WWII convoy commander."),
        a("Splash", 85, 560, [], "1984 mermaid romantic comedy directed by Ron Howard."),
        a("Joe Versus the Volcano", 100, 185, [], "1990 cult romantic fable pairing Hanks and Meg Ryan for the first time."),
        a("The Burbs", 100, 150, ["The 'Burbs"], "Joe Dante's 1989 suburban paranoia comedy."),
        a("Cloud Atlas", 100, 130, [], "2012 sci-fi epic where Hanks plays six distinct characters across centuries.")
      ]
    },
    {
      id: "ani-dicaprio",
      category: "animation",
      scoringMode: "mechanical",
      text: "Name a movie starring Leonardo DiCaprio",
      answers: [
        a("Titanic", 10, 56800), a("Inception", 10, 52100),
        a("The Wolf of Wall Street", 10, 49400, ["Wolf of Wall Street"]),
        a("The Revenant", 10, 41800, ["Revenant"]),
        a("Shutter Island", 30, 19800), a("Catch Me If You Can", 30, 17900),
        a("The Great Gatsby", 30, 16200, ["Great Gatsby"]),
        a("Once Upon a Time in Hollywood", 30, 14800),
        a("Django Unchained", 30, 13900),
        a("The Departed", 60, 5900), a("Blood Diamond", 60, 4900),
        a("Killers of the Flower Moon", 60, 4400), a("Don't Look Up", 60, 3800),
        a("Romeo + Juliet", 60, 3500, ["Romeo and Juliet"]),
        a("Gangs of New York", 60, 3200), a("The Beach", 60, 2900),
        a("The Man in the Iron Mask", 60, 2500), a("Body of Lies", 60, 2100),
        a("J. Edgar", 60, 1800),
        a("What's Eating Gilbert Grape", 85, 810, [], "Earned a 19-year-old DiCaprio his very first Oscar nomination."),
        a("The Aviator", 85, 740, [], "DiCaprio's first Best Actor Oscar nomination playing Howard Hughes."),
        a("The Quick and the Dead", 85, 620, [], "Sam Raimi's 1995 Western co-starring Sharon Stone and Gene Hackman."),
        a("Revolutionary Road", 100, 185, [], "Reunited DiCaprio and Kate Winslet 11 years after 'Titanic'."),
        a("The Basketball Diaries", 100, 145, [], "1995 adaptation of Jim Carroll's New York memoir."),
        a("This Boy's Life", 100, 120, [], "1993 coming-of-age drama co-starring Robert De Niro.")
      ]
    },
    {
      id: "ani-meryl-streep",
      category: "animation",
      scoringMode: "mechanical",
      text: "Name a movie starring Meryl Streep",
      answers: [
        a("The Devil Wears Prada", 10, 56200, ["Devil Wears Prada"]),
        a("Mamma Mia!", 10, 49800, ["Mamma Mia"]),
        a("Sophie's Choice", 10, 41200, ["Sophies Choice"]),
        a("Kramer vs. Kramer", 30, 18400), a("Julie & Julia", 30, 16900, ["Julie and Julia"]),
        a("Little Women", 30, 15200), a("The Iron Lady", 30, 13800),
        a("Don't Look Up", 30, 12400),
        a("Into the Woods", 60, 5400), a("Death Becomes Her", 60, 4900),
        a("Doubt", 60, 4300), a("Out of Africa", 60, 3900),
        a("Fantastic Mr. Fox", 60, 3400), a("The Bridges of Madison County", 60, 3100),
        a("The Post", 60, 2800), a("Florence Foster Jenkins", 60, 2400),
        a("August: Osage County", 60, 2100), a("The Hours", 60, 1900),
        a("It's Complicated", 60, 1750), a("The Deer Hunter", 60, 1600),
        a("Silkwood", 85, 790, [], "Mike Nichols's 1983 nuclear-whistleblower drama co-starring Cher."),
        a("Adaptation", 85, 720, [], "Spike Jonze and Charlie Kaufman's meta-comedy about orchids and screenwriting."),
        a("The Manchurian Candidate", 85, 590, [], "Jonathan Demme's 2004 political thriller remake."),
        a("Postcards from the Edge", 100, 175, [], "Written by Carrie Fisher from her semi-autobiographical novel."),
        a("A Cry in the Dark", 100, 135, [], "Earned Streep the Best Actress prize at Cannes in 1989."),
        a("Defending Your Life", 100, 120, [], "Albert Brooks's 1991 afterlife romantic comedy.")
      ]
    },
    {
      id: "ani-keanu",
      category: "animation",
      scoringMode: "mechanical",
      text: "Name a movie starring Keanu Reeves",
      answers: [
        a("The Matrix", 10, 57400, ["Matrix"]), a("John Wick", 10, 54100),
        a("Speed", 10, 44900), a("Sonic the Hedgehog 3", 10, 39200, ["Sonic 3"]),
        a("Point Break", 30, 19200),
        a("Bill & Ted's Excellent Adventure", 30, 17800, ["Bill and Ted"]),
        a("Constantine", 30, 15900), a("Toy Story 4", 30, 13400),
        a("The Matrix Reloaded", 30, 12800), a("John Wick: Chapter 4", 30, 12100, ["John Wick 4"]),
        a("John Wick: Chapter 2", 30, 11400, ["John Wick 2"]),
        a("John Wick: Chapter 3", 30, 10800, ["John Wick 3"]),
        a("The Devil's Advocate", 60, 5400, ["Devils Advocate"]),
        a("Bram Stoker's Dracula", 60, 4600, ["Dracula"]),
        a("A Scanner Darkly", 60, 3900), a("The Lake House", 60, 3400),
        a("47 Ronin", 60, 3100), a("The Matrix Revolutions", 60, 2800),
        a("The Day the Earth Stood Still", 60, 2400), a("Always Be My Maybe", 60, 2100),
        a("Bill & Ted's Bogus Journey", 60, 1800), a("Knock Knock", 60, 1550),
        a("My Own Private Idaho", 85, 810, [], "Gus Van Sant's 1991 indie classic co-starring River Phoenix."),
        a("The Neon Demon", 85, 680, [], "Nicolas Winding Refn's stylized thriller where Reeves plays a sleazy motel manager."),
        a("Parenthood", 85, 610, [], "Ron Howard's 1989 ensemble comedy starring Steve Martin."),
        a("River's Edge", 100, 175, ["Rivers Edge"], "1986 indie drama that put young Keanu Reeves on critics' radar."),
        a("Johnny Mnemonic", 100, 145, [], "1995 cyberpunk adaptation of William Gibson's short story."),
        a("The Gift", 100, 120, [], "Sam Raimi's 2000 Southern Gothic thriller starring Cate Blanchett.")
      ]
    },
    {
      id: "ani-scarlett",
      category: "animation",
      scoringMode: "mechanical",
      text: "Name a movie starring Scarlett Johansson",
      answers: [
        a("The Avengers", 10, 53800, ["Avengers"]), a("Black Widow", 10, 49200),
        a("Lost in Translation", 10, 43900), a("Avengers: Endgame", 10, 40400, ["Endgame"]),
        a("Marriage Story", 30, 19400), a("Jojo Rabbit", 30, 17600),
        a("Her", 30, 15900), a("Lucy", 30, 14200),
        a("Iron Man 2", 30, 12900), a("Captain America: The Winter Soldier", 30, 12100),
        a("Avengers: Infinity War", 30, 11400), a("Captain America: Civil War", 30, 10800),
        a("The Prestige", 60, 5800), a("Under the Skin", 60, 5100),
        a("Sing", 60, 4600), a("Asteroid City", 60, 3900),
        a("Match Point", 60, 3400), a("Isle of Dogs", 60, 3100),
        a("The Jungle Book", 60, 2800), a("Ghost in the Shell", 60, 2500),
        a("Don Jon", 60, 2200), a("Vicky Cristina Barcelona", 60, 1950),
        a("Fly Me to the Moon", 60, 1700), a("We Bought a Zoo", 60, 1550),
        a("Ghost World", 85, 810, [], "2001 cult indie adaptation of Daniel Clowes's comic co-starring Thora Birch."),
        a("Chef", 85, 740, [], "Jon Favreau's feel-good food truck comedy."),
        a("Hail, Caesar!", 85, 620, [], "Coen brothers 1950s Hollywood satire."),
        a("The Horse Whisperer", 100, 175, [], "1998 drama directed by Robert Redford starring a 13-year-old Johansson."),
        a("Manny & Lo", 100, 125, [], "1996 indie drama that earned an 11-year-old Johansson an Independent Spirit nod."),
        a("Home Alone 3", 100, 140, [], "A 12-year-old Johansson played Alex Pruitt's older sister Molly.")
      ]
    },
    {
      id: "ani-john-williams",
      category: "animation",
      scoringMode: "mechanical",
      text: "Name a movie with an original score by John Williams",
      answers: [
        a("Star Wars", 10, 56900, ["A New Hope"]), a("Jaws", 10, 52100),
        a("Jurassic Park", 10, 49400), a("Harry Potter and the Sorcerer's Stone", 10, 44800, ["Harry Potter"]),
        a("Indiana Jones", 30, 19800, ["Raiders of the Lost Ark"]),
        a("E.T. the Extra-Terrestrial", 30, 18100, ["ET", "E.T."]),
        a("Superman", 30, 15900), a("Home Alone", 30, 14800),
        a("Schindler's List", 30, 13400),
        a("Star Wars: The Empire Strikes Back", 30, 12600, ["Empire Strikes Back"]),
        a("Star Wars: Return of the Jedi", 30, 11800, ["Return of the Jedi"]),
        a("Harry Potter and the Prisoner of Azkaban", 30, 10900),
        a("Saving Private Ryan", 60, 5400), a("Hook", 60, 4900),
        a("Catch Me If You Can", 60, 4400), a("Memoirs of a Geisha", 60, 3800),
        a("Close Encounters of the Third Kind", 60, 3500, ["Close Encounters"]),
        a("The Lost World: Jurassic Park", 60, 3100), a("Home Alone 2: Lost in New York", 60, 2800),
        a("Lincoln", 60, 2500), a("War Horse", 60, 2200),
        a("The Terminal", 60, 1950), a("Munich", 60, 1750),
        a("Born on the Fourth of July", 60, 1550), a("JFK", 60, 1400),
        a("Empire of the Sun", 85, 790, [], "Features the haunting Welsh lullaby 'Suo Gan'."),
        a("The Fabelmans", 85, 710, [], "Marked Williams's 29th feature collaboration with Steven Spielberg."),
        a("The Book Thief", 85, 620, [], "Earned Williams his 49th Academy Award nomination."),
        a("The Long Goodbye", 100, 175, [], "Williams composed the endlessly recurring title theme for Robert Altman's 1973 neo-noir."),
        a("Black Sunday", 100, 130, [], "1977 John Frankenheimer thriller scored right between 'Jaws' and 'Star Wars'."),
        a("The Cowboys", 100, 115, [], "1972 John Wayne Western that first caught Steven Spielberg's ear.")
      ]
    },

    // --- Decades (5) ---
    {
      id: "dec-1980s",
      category: "decades",
      scoringMode: "hybrid",
      text: "Name a classic movie released in the 1980s",
      answers: [
        a("Back to the Future", 10, 58200), a("The Shining", 10, 51400),
        a("Ghostbusters", 10, 49600), a("Raiders of the Lost Ark", 10, 46900, ["Indiana Jones"]),
        a("E.T. the Extra-Terrestrial", 10, 45200, ["ET", "E.T."]),
        a("The Breakfast Club", 30, 21400), a("Ferris Bueller's Day Off", 30, 20100, ["Ferris Bueller"]),
        a("The Princess Bride", 30, 19300), a("Die Hard", 30, 18900),
        a("Blade Runner", 30, 17400), a("Aliens", 30, 16200),
        a("Beetlejuice", 30, 15100), a("Top Gun", 30, 14600),
        a("Stand by Me", 60, 5900), a("The Thing", 60, 5400),
        a("Do the Right Thing", 60, 4800), a("Heathers", 60, 4300),
        a("Blue Velvet", 60, 3900), a("This Is Spinal Tap", 60, 3500, ["Spinal Tap"]),
        a("Labyrinth", 60, 3100), a("Big Trouble in Little China", 60, 2700),
        a("Brazil", 85, 860, [], "Terry Gilliam's 1985 bureaucratic dystopian satire."),
        a("Blow Out", 85, 780, [], "Brian De Palma's 1981 thriller starring John Travolta as a sound recordist."),
        a("Paris, Texas", 85, 710, [], "Wim Wenders's 1984 Palme d'Or-winning desert road drama."),
        a("Buckaroo Banzai", 100, 185, ["The Adventures of Buckaroo Banzai Across the 8th Dimension"], "1984 cult sci-fi starring Peter Weller as a neurosurgeon rock star."),
        a("Repo Man", 100, 155, [], "Alex Cox's 1984 punk sci-fi satire starring Emilio Estevez."),
        a("Thief", 100, 125, [], "Michael Mann's 1981 neon-noir feature debut starring James Caan.")
      ]
    },
    {
      id: "dec-1990s",
      category: "decades",
      scoringMode: "hybrid",
      text: "Name a memorable movie released in the 1990s",
      answers: [
        a("Pulp Fiction", 10, 61400), a("Titanic", 10, 58900),
        a("The Shawshank Redemption", 10, 56700, ["Shawshank Redemption"]),
        a("Jurassic Park", 10, 54200), a("The Matrix", 10, 52800),
        a("Forrest Gump", 30, 23400), a("Goodfellas", 30, 21100),
        a("Fight Club", 30, 19800), a("The Lion King", 30, 18900),
        a("Toy Story", 30, 17600), a("Clueless", 30, 16300),
        a("The Silence of the Lambs", 30, 15400, ["Silence of the Lambs"]),
        a("The Truman Show", 60, 6100), a("The Big Lebowski", 60, 5500),
        a("Heat", 60, 4900), a("Office Space", 60, 4400),
        a("Groundhog Day", 60, 4100), a("Point Break", 60, 3600),
        a("Boogie Nights", 60, 3100), a("Being John Malkovich", 60, 2600),
        a("Dark City", 85, 840, [], "Alex Proyas's 1998 noir sci-fi predating The Matrix by a year."),
        a("Gattaca", 85, 790, [], "1997 dystopian drama starring Ethan Hawke and Uma Thurman."),
        a("Bound", 85, 690, [], "The Wachowskis' 1996 neo-noir debut thriller."),
        a("Tremors", 100, 195, [], "1990 desert monster comedy starring Kevin Bacon against Graboids."),
        a("The Hudsucker Proxy", 100, 145, [], "The Coen brothers' 1994 screwball fable about inventing the hula hoop."),
        a("Dead Man", 100, 120, [], "Jim Jarmusch's 1995 monochrome acid Western scored by Neil Young.")
      ]
    },
    {
      id: "dec-2000s",
      category: "decades",
      scoringMode: "hybrid",
      text: "Name a standout movie released in the 2000s",
      answers: [
        a("The Dark Knight", 10, 62100), a("Shrek", 10, 54800),
        a("Spirited Away", 10, 48900), a("Mean Girls", 10, 46400),
        a("Finding Nemo", 10, 44900),
        a("The Lord of the Rings: The Fellowship of the Ring", 30, 22400, ["Fellowship of the Ring", "Lord of the Rings"]),
        a("Gladiator", 30, 20600), a("No Country for Old Men", 30, 18800),
        a("Superbad", 30, 17500), a("Iron Man", 30, 16900),
        a("Eternal Sunshine of the Spotless Mind", 30, 15200, ["Eternal Sunshine"]),
        a("Spider-Man", 30, 14700),
        a("Children of Men", 60, 5800), a("Zoolander", 60, 5300),
        a("Shaun of the Dead", 60, 4900), a("Pan's Labyrinth", 60, 4400),
        a("Memento", 60, 3900), a("Zodiac", 60, 3400),
        a("Hot Fuzz", 60, 3000), a("In Bruges", 60, 2500),
        a("Brick", 85, 830, [], "Rian Johnson's 2005 high-school neo-noir starring Joseph Gordon-Levitt."),
        a("Primer", 85, 760, [], "Shane Carruth's 2004 micro-budget time-travel puzzle."),
        a("Kiss Kiss Bang Bang", 85, 720, [], "Shane Black's 2005 buddy-detective comedy with Robert Downey Jr. and Val Kilmer."),
        a("Speed Racer", 100, 190, [], "The Wachowskis' 2008 hyper-saturated live-action anime adaptation."),
        a("The Fall", 100, 150, [], "Tarsem Singh's 2006 visual odyssey filmed across more than 20 countries."),
        a("Sunshine", 100, 130, [], "Danny Boyle's 2007 sci-fi mission to reignite a dying Sun.")
      ]
    },
    {
      id: "dec-2010s",
      category: "decades",
      scoringMode: "hybrid",
      text: "Name a landmark movie released in the 2010s",
      answers: [
        a("Inception", 10, 60800), a("Parasite", 10, 57400),
        a("Avengers: Endgame", 10, 55100), a("Frozen", 10, 51200),
        a("Interstellar", 10, 49800),
        a("Mad Max: Fury Road", 30, 22900, ["Fury Road"]),
        a("Get Out", 30, 21300), a("Spider-Man: Into the Spider-Verse", 30, 19700, ["Into the Spider-Verse"]),
        a("La La Land", 30, 18400), a("Whiplash", 30, 17100),
        a("The Social Network", 30, 16400), a("Toy Story 3", 30, 15100),
        a("Arrival", 60, 5900), a("Knives Out", 60, 5300),
        a("John Wick", 60, 4800), a("Her", 60, 4300),
        a("Ex Machina", 60, 3900), a("Nightcrawler", 60, 3500),
        a("Moonlight", 60, 3100), a("Lady Bird", 60, 2700),
        a("Under the Skin", 85, 810, [], "Jonathan Glazer's hypnotic 2013 sci-fi starring Scarlett Johansson."),
        a("The Nice Guys", 85, 760, [], "2016 1970s Los Angeles buddy detective comedy with Gosling and Crowe."),
        a("Attack the Block", 85, 690, [], "2011 South London alien-invasion breakout starring John Boyega."),
        a("Popstar: Never Stop Never Stopping", 100, 190, ["Popstar"], "The Lonely Island's 2016 music-industry mockumentary."),
        a("Hunt for the Wilderpeople", 100, 155, [], "Taika Waititi's 2016 New Zealand bush-fugitive comedy."),
        a("Paddington 2", 100, 175, [], "Universally beloved 2017 sequel praised alongside Citizen Kane by critics.")
      ]
    },
    {
      id: "dec-2020s",
      category: "decades",
      scoringMode: "hybrid",
      text: "Name a notable movie released in the 2020s",
      answers: [
        a("Barbie", 10, 59400), a("Oppenheimer", 10, 56700),
        a("Top Gun: Maverick", 10, 51200), a("Everything Everywhere All at Once", 10, 48900, ["EEAAO"]),
        a("Dune", 10, 46300, ["Dune: Part One"]),
        a("Spider-Man: Across the Spider-Verse", 30, 21400, ["Across the Spider-Verse"]),
        a("The Batman", 30, 19800), a("Inside Out 2", 30, 18400),
        a("Dune: Part Two", 30, 17900, ["Dune 2"]),
        a("Spider-Man: No Way Home", 30, 16800, ["No Way Home"]),
        a("Poor Things", 30, 14900), a("The Holdovers", 30, 13400),
        a("Puss in Boots: The Last Wish", 60, 5600), a("RRR", 60, 5100),
        a("Palm Springs", 60, 4600), a("Past Lives", 60, 4100),
        a("Tar", 60, 3600, ["Tár"]), a("Anatomy of a Fall", 60, 3100),
        a("The Banshees of Inisherin", 60, 2800), a("A Minecraft Movie", 60, 2600, ["Minecraft"]),
        a("Marcel the Shell with Shoes On", 85, 810, [], "2021 stop-motion mockumentary about an adorable one-inch shell."),
        a("Pig", 85, 740, [], "2021 quiet culinary drama starring Nicolas Cage seeking his stolen truffle pig."),
        a("Bottoms", 85, 680, [], "2023 high-school fight club teen comedy."),
        a("The Green Knight", 100, 185, [], "David Lowery's 2021 hallucinatory Arthurian epic starring Dev Patel."),
        a("Hundreds of Beavers", 100, 145, [], "Black-and-white slapstick indie hit shot on a micro-budget in Wisconsin."),
        a("Minari", 100, 160, [], "Lee Isaac Chung's tender 2020 family farming drama.")
      ]
    },

    // --- Genres & Vibes (12) ---
    {
      id: "gen-romcom",
      category: "genre",
      scoringMode: "hybrid",
      text: "Name a classic or modern romantic comedy movie",
      answers: [
        a("When Harry Met Sally...", 10, 51400, ["When Harry Met Sally"]),
        a("Clueless", 10, 47200), a("10 Things I Hate About You", 10, 45800),
        a("Pretty Woman", 10, 44100), a("Crazy Rich Asians", 10, 41900),
        a("Notting Hill", 30, 19800), a("Sleepless in Seattle", 30, 18200),
        a("How to Lose a Guy in 10 Days", 30, 17400), a("Bridget Jones's Diary", 30, 16100),
        a("The Proposal", 30, 15200), a("500 Days of Summer", 30, 14400, ["(500) Days of Summer"]),
        a("Love Actually", 30, 13900),
        a("You've Got Mail", 60, 5400), a("My Big Fat Greek Wedding", 60, 4900),
        a("Crazy, Stupid, Love", 60, 4400), a("Forgetting Sarah Marshall", 60, 3900),
        a("Anyone But You", 60, 3500), a("Set It Up", 60, 3100),
        a("Always Be My Maybe", 60, 2700), a("Palm Springs", 60, 2400),
        a("Moonstruck", 85, 820, [], "1987 Brooklyn operatic romance that won Cher an Academy Award."),
        a("The Philadelphia Story", 85, 740, [], "1940 screwball classic starring Cary Grant, Katharine Hepburn, and Jimmy Stewart."),
        a("Broadcast News", 85, 690, [], "James L. Brooks's 1987 newsroom love triangle."),
        a("About Time", 100, 195, [], "Richard Curtis's heartfelt 2013 time-traveling family and romance story."),
        a("Punch-Drunk Love", 100, 145, [], "Paul Thomas Anderson's offbeat 2002 romance starring Adam Sandler."),
        a("Amelie", 100, 165, ["Amélie"], "Jean-Pierre Jeunet's whimsical 2001 Parisian tale of quiet kindness.")
      ]
    },
    {
      id: "gen-comedy",
      category: "genre",
      scoringMode: "hybrid",
      text: "Name an iconic comedy movie",
      answers: [
        a("Superbad", 10, 54200), a("Mean Girls", 10, 51900),
        a("Step Brothers", 10, 48700), a("The Hangover", 10, 46300),
        a("Home Alone", 10, 44800),
        a("Monty Python and the Holy Grail", 30, 21400, ["Holy Grail"]),
        a("Airplane!", 30, 19600), a("Dumb and Dumber", 30, 18100),
        a("Anchorman: The Legend of Ron Burgundy", 30, 17300, ["Anchorman"]),
        a("Ghostbusters", 30, 16200), a("Mrs. Doubtfire", 30, 15100),
        a("Groundhog Day", 30, 14400),
        a("Bridesmaids", 60, 5600), a("Office Space", 60, 5100),
        a("Blazing Saddles", 60, 4600), a("Zoolander", 60, 4100),
        a("Game Night", 60, 3600), a("Tropic Thunder", 60, 3200),
        a("Shaun of the Dead", 60, 2800), a("Napoleon Dynamite", 60, 2500),
        a("Some Like It Hot", 85, 840, [], "Billy Wilder's 1959 farce starring Marilyn Monroe, Tony Curtis, and Jack Lemmon."),
        a("Bringing Up Baby", 85, 760, [], "1938 screwball comedy featuring Katharine Hepburn, Cary Grant, and a leopard."),
        a("What We Do in the Shadows", 85, 710, [], "2014 New Zealand vampire flatmate mockumentary."),
        a("Wet Hot American Summer", 100, 190, [], "2001 summer-camp parody stacked with future comedy stars."),
        a("Clue", 100, 170, [], "1985 board-game whodunit released in theaters with three different endings."),
        a("Airplane II: The Sequel", 100, 120, ["Airplane 2"], "1982 space-shuttle spoof featuring William Shatner.")
      ]
    },
    {
      id: "gen-holiday",
      category: "genre",
      scoringMode: "hybrid",
      text: "Name a Christmas or holiday movie",
      answers: [
        a("Home Alone", 10, 61200), a("Elf", 10, 58400),
        a("How the Grinch Stole Christmas", 10, 53100, ["The Grinch"]),
        a("It's a Wonderful Life", 10, 49200), a("Die Hard", 10, 45900),
        a("The Nightmare Before Christmas", 30, 22400), a("A Christmas Story", 30, 20100),
        a("The Polar Express", 30, 18600), a("Love Actually", 30, 17400),
        a("National Lampoon's Christmas Vacation", 30, 16200, ["Christmas Vacation"]),
        a("The Santa Clause", 30, 15100), a("Home Alone 2: Lost in New York", 30, 13800),
        a("The Muppet Christmas Carol", 60, 5800), a("Klaus", 60, 5200),
        a("Scrooged", 60, 4600), a("The Holiday", 60, 4100),
        a("Miracle on 34th Street", 60, 3600), a("Jingle All the Way", 60, 3100),
        a("Gremlins", 60, 2700), a("The Holdovers", 60, 2400),
        a("Tokyo Godfathers", 85, 810, [], "Satoshi Kon's 2003 animated Christmas Eve miracle across Tokyo."),
        a("The Shop Around the Corner", 85, 740, [], "1940 Ernst Lubitsch romance that inspired 'You've Got Mail'."),
        a("Black Christmas", 85, 690, [], "Bob Clark's 1974 sorority-house holiday slasher pioneer."),
        a("The Ref", 100, 175, [], "1994 dark comedy with Denis Leary taking a bickering couple hostage on Christmas Eve."),
        a("Arthur Christmas", 100, 155, [], "Aardman and Sony's charming 2011 tactical Santa delivery adventure."),
        a("Rare Exports: A Christmas Tale", 100, 120, ["Rare Exports"], "2010 Finnish dark-fantasy thriller set in Lapland.")
      ]
    },
    {
      id: "gen-coming-of-age",
      category: "genre",
      scoringMode: "hybrid",
      text: "Name a coming-of-age or high school movie",
      answers: [
        a("Mean Girls", 10, 56800), a("The Breakfast Club", 10, 53400),
        a("Ferris Bueller's Day Off", 10, 49200, ["Ferris Bueller"]),
        a("Superbad", 10, 47100), a("Clueless", 10, 44900),
        a("Stand by Me", 30, 21600), a("Dead Poets Society", 30, 20200),
        a("Lady Bird", 30, 18900), a("The Perks of Being a Wallflower", 30, 17400),
        a("Dazed and Confused", 30, 16100), a("10 Things I Hate About You", 30, 15200),
        a("Good Will Hunting", 30, 14100),
        a("Booksmart", 60, 5400), a("Eighth Grade", 60, 4800),
        a("Boyhood", 60, 4300), a("Almost Famous", 60, 3800),
        a("Call Me by Your Name", 60, 3400), a("The Edge of Seventeen", 60, 2900),
        a("Napoleon Dynamite", 60, 2600), a("Fast Times at Ridgemont High", 60, 2300),
        a("The 400 Blows", 85, 830, [], "Francois Truffaut's 1959 French New Wave cornerstone."),
        a("Rushmore", 85, 760, [], "Wes Anderson's 1998 tale of an overcommitted prep-school student."),
        a("Sing Street", 85, 710, [], "John Carney's 2016 Dublin teen new-wave band musical."),
        a("Breaking Away", 100, 175, [], "1979 Indiana townies-vs-college-riders cycling classic."),
        a("Election", 100, 155, [], "Alexander Payne's razor-sharp 1999 student council satire."),
        a("Whisper of the Heart", 100, 130, [], "Studio Ghibli's 1995 story of a young writer discovering her voice.")
      ]
    },
    {
      id: "gen-zombie",
      category: "genre",
      scoringMode: "hybrid",
      text: "Name a zombie or apocalypse movie",
      answers: [
        a("28 Days Later", 10, 51400), a("Zombieland", 10, 49200),
        a("World War Z", 10, 46800), a("Train to Busan", 10, 44900),
        a("Shaun of the Dead", 10, 42700),
        a("Dawn of the Dead", 30, 21100), a("Night of the Living Dead", 30, 19800),
        a("I Am Legend", 30, 18400), a("Mad Max: Fury Road", 30, 17600),
        a("A Quiet Place", 30, 16300), a("The Road", 30, 14800),
        a("28 Weeks Later", 30, 13900),
        a("Resident Evil", 60, 5400), a("Warm Bodies", 60, 4700),
        a("Book of Eli", 60, 4100, ["The Book of Eli"]),
        a("Snowpiercer", 60, 3800), a("Army of the Dead", 60, 3300),
        a("Children of Men", 60, 2900), a("10 Cloverfield Lane", 60, 2500),
        a("The Girl with All the Gifts", 85, 790, [], "2016 British fungal-pandemic thriller adapted by Mike Carey."),
        a("REC", 85, 730, ["[REC]"], "2007 Spanish found-footage quarantine horror inside a Barcelona apartment building."),
        a("Threads", 85, 640, [], "Devastating 1984 British nuclear aftermath drama."),
        a("One Cut of the Dead", 100, 185, [], "2017 Japanese zombie comedy built around an unbroken 37-minute opening take."),
        a("Re-Animator", 100, 150, [], "Stuart Gordon's 1985 H.P. Lovecraft mad-scientist horror-comedy."),
        a("Return of the Living Dead", 100, 125, ["The Return of the Living Dead"], "1985 punk horror comedy that coined the zombie craving for 'brains!'.")
      ]
    },
    {
      id: "gen-western",
      category: "genre",
      scoringMode: "hybrid",
      text: "Name a Western movie",
      answers: [
        a("The Good, the Bad and the Ugly", 10, 54800),
        a("Django Unchained", 10, 51200), a("Tombstone", 10, 44900),
        a("True Grit", 10, 42100), a("Unforgiven", 10, 39800),
        a("No Country for Old Men", 30, 21400), a("Butch Cassidy and the Sundance Kid", 30, 19800),
        a("Once Upon a Time in the West", 30, 18200), a("The Magnificent Seven", 30, 16900),
        a("A Fistful of Dollars", 30, 15400), a("Blazing Saddles", 30, 14600),
        a("Rango", 30, 13800),
        a("The Hateful Eight", 60, 5400), a("3:10 to Yuma", 60, 4800),
        a("Hell or High Water", 60, 4300), a("High Noon", 60, 3900),
        a("The Searchers", 60, 3500), a("Dances with Wolves", 60, 3100),
        a("Bone Tomahawk", 60, 2600), a("The Power of the Dog", 60, 2300),
        a("Johnny Guitar", 85, 790, [], "Nicholas Ray's 1954 Technicolor psychological Western starring Joan Crawford."),
        a("The Wild Bunch", 85, 740, [], "Sam Peckinpah's 1969 twilight-of-the-frontier landmark."),
        a("McCabe & Mrs. Miller", 85, 680, [], "Robert Altman's 1971 snow-swept anti-Western scored by Leonard Cohen."),
        a("Dead Man", 100, 165, [], "Jim Jarmusch's 1995 monochrome Western starring Johnny Depp."),
        a("The Ox-Bow Incident", 100, 135, [], "1943 frontier mob-justice drama nominated for Best Picture."),
        a("Silverado", 100, 120, [], "Lawrence Kasdan's 1985 all-star throwback Western.")
      ]
    },
    {
      id: "gen-war",
      category: "genre",
      scoringMode: "hybrid",
      text: "Name a war movie",
      answers: [
        a("Saving Private Ryan", 10, 58400), a("1917", 10, 53200),
        a("Dunkirk", 10, 49800), a("Apocalypse Now", 10, 46700),
        a("Full Metal Jacket", 10, 44100),
        a("Inglourious Basterds", 30, 22600), a("Platoon", 30, 19800),
        a("Schindler's List", 30, 18900), a("Hacksaw Ridge", 30, 17400),
        a("Black Hawk Down", 30, 16100), a("All Quiet on the Western Front", 30, 15200),
        a("The Hurt Locker", 30, 14300),
        a("Thin Red Line", 60, 5100, ["The Thin Red Line"]),
        a("Das Boot", 60, 4700), a("Paths of Glory", 60, 4200),
        a("Jojo Rabbit", 60, 3900), a("The Bridge on the River Kwai", 60, 3500),
        a("Lawrence of Arabia", 60, 3100), a("Fury", 60, 2800),
        a("Jarhead", 60, 2400),
        a("Come and See", 85, 840, [], "Elem Klimov's harrowing 1985 Soviet WWII film."),
        a("Grave of the Fireflies", 85, 790, [], "Isao Takahata's devastating 1988 Studio Ghibli war drama."),
        a("The Battle of Algiers", 85, 720, [], "Gillo Pontecorvo's 1966 documentary-style independence struggle classic."),
        a("Kelly's Heroes", 100, 180, [], "1970 WWII heist comedy starring Clint Eastwood behind enemy lines."),
        a("Three Kings", 100, 150, [], "David O. Russell's 1999 Gulf War gold-bullion satire."),
        a("The Dirty Dozen", 100, 130, [], "1967 Lee Marvin mission-behind-lines classic.")
      ]
    },
    {
      id: "gen-mystery",
      category: "genre",
      scoringMode: "hybrid",
      text: "Name a whodunit or detective mystery movie",
      answers: [
        a("Knives Out", 10, 56200), a("Se7en", 10, 52400, ["Seven"]),
        a("Sherlock Holmes", 10, 48100), a("Gone Girl", 10, 46300),
        a("Shutter Island", 10, 44900),
        a("Glass Onion", 30, 21400, ["Glass Onion: A Knives Out Mystery"]),
        a("Chinatown", 30, 19800), a("Zodiac", 30, 18400),
        a("Murder on the Orient Express", 30, 17100), a("Prisoners", 30, 16200),
        a("L.A. Confidential", 30, 15100, ["LA Confidential"]),
        a("Memento", 30, 14300),
        a("Clue", 60, 5600), a("Memories of Murder", 60, 4900),
        a("The Maltese Falcon", 60, 4300), a("Rear Window", 60, 3900),
        a("The Nice Guys", 60, 3400), a("Enola Holmes", 60, 3000),
        a("Gosford Park", 60, 2500), a("A Haunting in Venice", 60, 2200),
        a("Laura", 85, 790, [], "1944 film noir where a detective falls in love with a portrait of the victim."),
        a("The Thin Man", 85, 740, [], "1934 witty detective caper starring William Powell and Myrna Loy."),
        a("Brick", 85, 690, [], "Rian Johnson's 2005 California high-school noir."),
        a("The Last of Sheila", 100, 175, [], "1973 yacht murder-mystery game co-written by Stephen Sondheim and Anthony Perkins."),
        a("Deathtrap", 100, 135, [], "Sidney Lumet's 1982 Broadway-thriller puzzle starring Michael Caine and Christopher Reeve."),
        a("Who Framed Roger Rabbit", 100, 195, [], "1988 toon-noir detective mystery starring Bob Hoskins as Eddie Valiant.")
      ]
    },
    {
      id: "gen-dystopia",
      category: "genre",
      scoringMode: "hybrid",
      text: "Name a dystopian or cyberpunk sci-fi movie",
      answers: [
        a("The Matrix", 10, 60400), a("Blade Runner", 10, 54200),
        a("The Hunger Games", 10, 51800), a("Mad Max: Fury Road", 10, 47900),
        a("WALL-E", 10, 45600),
        a("Blade Runner 2049", 30, 22100), a("Akira", 30, 19600),
        a("A Clockwork Orange", 30, 18400), a("Children of Men", 30, 17100),
        a("V for Vendetta", 30, 16200), a("Ghost in the Shell", 30, 15100),
        a("Divergent", 30, 13800),
        a("Metropolis", 60, 5500), a("Gattaca", 60, 4900),
        a("The Truman Show", 60, 4400), a("Snowpiercer", 60, 3900),
        a("District 9", 60, 3500), a("RoboCop", 60, 3100),
        a("Total Recall", 60, 2700), a("Dredd", 60, 2400),
        a("Brazil", 85, 830, [], "Terry Gilliam's 1985 retro-futurist surveillance nightmare."),
        a("Dark City", 85, 760, [], "1998 neon-noir metropolis reshaped every midnight by the Strangers."),
        a("Logan's Run", 85, 690, [], "1976 domed-city sci-fi where citizens live until age 30."),
        a("Strange Days", 100, 175, [], "Kathryn Bigelow's 1995 Y2K-eve VR memory black-market thriller."),
        a("Soylent Green", 100, 155, [], "1973 Charlton Heston dystopian mystery set in overcrowded 2022 New York."),
        a("THX 1138", 100, 125, [], "George Lucas's stark 1971 underground dystopian debut.")
      ]
    },
    {
      id: "gen-monster",
      category: "genre",
      scoringMode: "hybrid",
      text: "Name a giant monster or creature-feature movie",
      answers: [
        a("Godzilla", 10, 57400), a("King Kong", 10, 53800),
        a("Jaws", 10, 51200), a("Jurassic Park", 10, 49400),
        a("Alien", 10, 46900),
        a("Pacific Rim", 30, 21400), a("Godzilla Minus One", 30, 19800),
        a("Cloverfield", 30, 18200), a("Kong: Skull Island", 30, 16900),
        a("Predator", 30, 15800), a("The Thing", 30, 14900),
        a("A Quiet Place", 30, 13700),
        a("Shin Godzilla", 60, 5400), a("Tremors", 60, 4800),
        a("The Host", 60, 4300), a("Nope", 60, 3800),
        a("Rampage", 60, 3400), a("The Meg", 60, 2900),
        a("Trollhunter", 60, 2400), a("Godzilla vs. Kong", 60, 2200),
        a("Mothra", 85, 790, [], "1961 Toho kaiju classic introducing the giant guardian moth and the Shobijin."),
        a("Them!", 85, 710, [], "1954 Warner Bros. atomic-age giant-ant classic."),
        a("Creature from the Black Lagoon", 85, 760, [], "1954 Universal Monster classic starring the Gill-man."),
        a("Attack the Block", 100, 185, [], "2011 South London tower-block siege against glowing-fanged aliens."),
        a("The Blob", 100, 155, [], "1958 teen monster classic starring a young Steve McQueen."),
        a("Lake Placid", 100, 130, [], "1999 giant-crocodile comedy written by David E. Kelley.")
      ]
    },
    {
      id: "gen-roadtrip",
      category: "genre",
      scoringMode: "hybrid",
      text: "Name a road-trip movie",
      answers: [
        a("Cars", 10, 52400), a("Little Miss Sunshine", 10, 48900),
        a("Thelma & Louise", 10, 45200, ["Thelma and Louise"]),
        a("Mad Max: Fury Road", 10, 43100), a("Dumb and Dumber", 10, 40800),
        a("Planes, Trains and Automobiles", 30, 21400, ["Planes Trains and Automobiles"]),
        a("National Lampoon's Vacation", 30, 19200, ["Vacation"]),
        a("Green Book", 30, 17900), a("Easy Rider", 30, 16400),
        a("Rain Man", 30, 15300), a("A Goofy Movie", 30, 14600),
        a("We're the Millers", 30, 13500),
        a("Almost Famous", 60, 5200), a("Sideways", 60, 4700),
        a("EuroTrip", 60, 4200), a("Harold & Kumar Go to White Castle", 60, 3800, ["Harold and Kumar"]),
        a("Road Trip", 60, 3400), a("The Mitchells vs. the Machines", 60, 2900),
        a("Zombieland", 60, 2600), a("Y Tu Mama Tambien", 60, 2300, ["Y tu mamá también"]),
        a("Midnight Run", 85, 820, [], "1988 cross-country bounty-hunter comedy with Robert De Niro and Charles Grodin."),
        a("It Happened One Night", 85, 760, [], "1934 Greyhound bus screwball romance—the first film to sweep the Big Five Oscars."),
        a("Paper Moon", 85, 690, [], "1973 Depression-era con-artist road movie starring Ryan and Tatum O'Neal."),
        a("The Straight Story", 100, 185, [], "David Lynch's G-rated 1999 true story of a man crossing two states on a lawnmower."),
        a("Pee-wee's Big Adventure", 100, 165, [], "Tim Burton's 1985 feature debut hunting for a stolen red bicycle."),
        a("Tommy Boy", 100, 145, [], "1995 brake-pad sales road comedy starring Chris Farley and David Spade.")
      ]
    },
    {
      id: "gen-spy",
      category: "genre",
      scoringMode: "hybrid",
      text: "Name a spy or espionage movie (excluding James Bond)",
      answers: [
        a("Mission: Impossible", 10, 54800), a("The Bourne Identity", 10, 49600),
        a("Kingsman: The Secret Service", 10, 46900, ["Kingsman"]),
        a("Austin Powers: International Man of Mystery", 10, 43400, ["Austin Powers"]),
        a("Mr. & Mrs. Smith", 10, 41200, ["Mr and Mrs Smith"]),
        a("Mission: Impossible - Fallout", 30, 21800, ["Mission Impossible Fallout"]),
        a("Tinker Tailor Soldier Spy", 30, 18600), a("Argo", 30, 17400),
        a("Spy", 30, 16100), a("True Lies", 30, 15200),
        a("Bridge of Spies", 30, 14100), a("Tenet", 30, 13400),
        a("The Manchurian Candidate", 60, 5200), a("Atomic Blonde", 60, 4700),
        a("The Man from U.N.C.L.E.", 60, 4200, ["The Man from UNCLE"]),
        a("North by Northwest", 60, 3800), a("Burn After Reading", 60, 3300),
        a("Munich", 60, 2900), a("Red Sparrow", 60, 2500),
        a("Spy Kids", 60, 2200),
        a("Three Days of the Condor", 85, 810, [], "1975 CIA conspiracy thriller starring Robert Redford."),
        a("The Lives of Others", 85, 770, [], "2006 Oscar-winning East Berlin Stasi surveillance drama."),
        a("The Conversation", 85, 720, [], "Francis Ford Coppola's 1974 Palme d'Or wiretapping thriller."),
        a("Sneakers", 100, 185, [], "1992 hacker-security team caper starring Robert Redford and Sidney Poitier."),
        a("Ronin", 100, 155, [], "1998 John Frankenheimer espionage thriller famed for its Parisian car chases."),
        a("The Ipcress File", 100, 120, [], "1965 bespectacled Harry Palmer Cold War spy classic starring Michael Caine.")
      ]
    },

    // --- Franchises & Worlds (6) ---
    {
      id: "fra-star-wars",
      category: "franchise",
      scoringMode: "mechanical",
      text: "Name a Star Wars theatrical movie",
      answers: [
        a("Star Wars", 10, 62400, ["A New Hope", "Star Wars: Episode IV - A New Hope"]),
        a("The Empire Strikes Back", 10, 56800, ["Star Wars: Episode V - The Empire Strikes Back"]),
        a("Return of the Jedi", 10, 51400, ["Star Wars: Episode VI - Return of the Jedi"]),
        a("Star Wars: The Force Awakens", 10, 48200, ["The Force Awakens"]),
        a("Star Wars: Episode I - The Phantom Menace", 30, 23100, ["The Phantom Menace"]),
        a("Star Wars: Episode III - Revenge of the Sith", 30, 21400, ["Revenge of the Sith"]),
        a("Rogue One: A Star Wars Story", 30, 19800, ["Rogue One"]),
        a("Star Wars: The Last Jedi", 30, 17900, ["The Last Jedi"]),
        a("Star Wars: Episode II - Attack of the Clones", 60, 5800, ["Attack of the Clones"]),
        a("Star Wars: The Rise of Skywalker", 60, 5100, ["The Rise of Skywalker"]),
        a("Solo: A Star Wars Story", 85, 890, ["Solo"], "2018 standalone origin adventure starring Alden Ehrenreich as young Han Solo."),
        a("Star Wars: The Clone Wars", 100, 185, [], "2008 theatrical animated feature introducing Ahsoka Tano.")
      ]
    },
    {
      id: "fra-harry-potter",
      category: "franchise",
      scoringMode: "mechanical",
      text: "Name a Harry Potter or Wizarding World movie",
      answers: [
        a("Harry Potter and the Sorcerer's Stone", 10, 58900, ["Harry Potter and the Philosopher's Stone", "Sorcerer's Stone"]),
        a("Harry Potter and the Chamber of Secrets", 10, 51200, ["Chamber of Secrets"]),
        a("Harry Potter and the Prisoner of Azkaban", 10, 49800, ["Prisoner of Azkaban"]),
        a("Harry Potter and the Goblet of Fire", 30, 22400, ["Goblet of Fire"]),
        a("Harry Potter and the Order of the Phoenix", 30, 19800, ["Order of the Phoenix"]),
        a("Harry Potter and the Half-Blood Prince", 30, 18100, ["Half-Blood Prince"]),
        a("Harry Potter and the Deathly Hallows – Part 1", 60, 5600, ["Deathly Hallows Part 1"]),
        a("Harry Potter and the Deathly Hallows – Part 2", 60, 6200, ["Deathly Hallows Part 2"]),
        a("Fantastic Beasts and Where to Find Them", 60, 4800, ["Fantastic Beasts"]),
        a("Fantastic Beasts: The Crimes of Grindelwald", 85, 840, ["The Crimes of Grindelwald"], "2018 prequel introducing Jude Law as a younger Albus Dumbledore."),
        a("Fantastic Beasts: The Secrets of Dumbledore", 100, 185, ["The Secrets of Dumbledore"], "2022 third Wizarding World prequel with Mads Mikkelsen as Grindelwald.")
      ]
    },
    {
      id: "fra-mcu",
      category: "franchise",
      scoringMode: "mechanical",
      text: "Name a Marvel Cinematic Universe (MCU) movie",
      answers: [
        a("Iron Man", 10, 59800), a("The Avengers", 10, 57400, ["Avengers"]),
        a("Avengers: Endgame", 10, 55900), a("Black Panther", 10, 51200),
        a("Guardians of the Galaxy", 10, 48600),
        a("Avengers: Infinity War", 30, 23400), a("Spider-Man: No Way Home", 30, 21100),
        a("Thor: Ragnarok", 30, 19400), a("Captain America: Civil War", 30, 18200),
        a("Captain America: The Winter Soldier", 30, 16900, ["The Winter Soldier"]),
        a("Doctor Strange", 30, 15400), a("Spider-Man: Homecoming", 30, 14600),
        a("Ant-Man", 60, 5800), a("Shang-Chi and the Legend of the Ten Rings", 60, 5100, ["Shang-Chi"]),
        a("Deadpool & Wolverine", 60, 4800, ["Deadpool and Wolverine"]),
        a("Captain Marvel", 60, 4300), a("Iron Man 3", 60, 3800),
        a("Guardians of the Galaxy Vol. 3", 60, 3400),
        a("Thor: The Dark World", 85, 820, [], "2013 Asgardian sequel centered on the Reality Stone Aether."),
        a("Eternals", 85, 760, [], "Chloé Zhao's 2021 cosmic ensemble spanning thousands of years."),
        a("The Incredible Hulk", 100, 195, [], "2008 Phase One entry starring Edward Norton as Bruce Banner."),
        a("The Marvels", 100, 145, [], "2023 cosmic team-up switching Carol Danvers, Monica Rambeau, and Kamala Khan.")
      ]
    },
    {
      id: "fra-fast-furious",
      category: "franchise",
      scoringMode: "hybrid",
      text: "Name a Fast & Furious or street-racing movie",
      answers: [
        a("The Fast and the Furious", 10, 54200, ["Fast and Furious"]),
        a("Furious 7", 10, 48900, ["Fast & Furious 7"]),
        a("The Fast and the Furious: Tokyo Drift", 30, 22400, ["Tokyo Drift"]),
        a("2 Fast 2 Furious", 30, 19800), a("Fast Five", 30, 18400),
        a("Need for Speed", 30, 15200), a("Baby Driver", 30, 14600),
        a("Fast & Furious 6", 60, 5400), a("The Fate of the Furious", 60, 4800, ["Fast 8"]),
        a("Fast & Furious Presents: Hobbs & Shaw", 60, 4200, ["Hobbs & Shaw"]),
        a("Fast X", 60, 3700), a("Drive", 60, 3200),
        a("Gone in 60 Seconds", 60, 2800), a("Ford v Ferrari", 60, 2500),
        a("Death Race", 85, 780, [], "2008 prison-island armored-car arena action thriller."),
        a("Vanishing Point", 85, 720, [], "1971 desert white Dodge Challenger cult road classic."),
        a("Two-Lane Blacktop", 100, 175, [], "1971 minimalist cross-country drag-racing film starring James Taylor."),
        a("Better Luck Tomorrow", 100, 155, [], "Justin Lin's 2002 indie debut that first introduced Sung Kang's Han Lue."),
        a("Redline", 100, 130, [], "Madhouse's hand-drawn 2009 intergalactic hyper-racing anime.")
      ]
    },
    {
      id: "fra-jurassic",
      category: "franchise",
      scoringMode: "hybrid",
      text: "Name a movie featuring dinosaurs or prehistoric creatures",
      answers: [
        a("Jurassic Park", 10, 62400), a("Jurassic World", 10, 53800),
        a("The Land Before Time", 10, 47200), a("The Good Dinosaur", 10, 42900),
        a("Ice Age", 10, 45600),
        a("The Lost World: Jurassic Park", 30, 21400, ["Jurassic Park 2"]),
        a("Jurassic Park III", 30, 18900, ["Jurassic Park 3"]),
        a("Disney's Dinosaur", 30, 16800, ["Dinosaur"]),
        a("King Kong", 30, 15400), a("Night at the Museum", 30, 14600),
        a("Jurassic World: Fallen Kingdom", 60, 5400, ["Fallen Kingdom"]),
        a("Jurassic World Dominion", 60, 4700),
        a("Ice Age: Dawn of the Dinosaurs", 60, 4100),
        a("Fantasia", 60, 3500), a("Walking with Dinosaurs", 60, 2900),
        a("65", 60, 2500),
        a("The Valley of Gwangi", 85, 760, [], "1969 cowboys-meet-Allosaurus classic animated by Ray Harryhausen."),
        a("One Million Years B.C.", 85, 710, [], "1966 Raquel Welch Hammer adventure with Ray Harryhausen stop-motion."),
        a("The Lost World", 100, 185, [], "1925 silent Arthur Conan Doyle adaptation with Willis O'Brien dinosaurs."),
        a("We're Back! A Dinosaur's Story", 100, 155, [], "1993 Amblin animated tale of talking dinosaurs in New York City."),
        a("Carnosaur", 100, 120, [], "Roger Corman's 1993 low-budget dino thriller rushed out weeks before Jurassic Park.")
      ]
    },
    {
      id: "fra-tolkien-fantasy",
      category: "franchise",
      scoringMode: "hybrid",
      text: "Name a high-fantasy movie with swords, magic, or dragons",
      answers: [
        a("The Lord of the Rings: The Fellowship of the Ring", 10, 58400, ["Fellowship of the Ring", "Lord of the Rings"]),
        a("How to Train Your Dragon", 10, 52100),
        a("The Hobbit: An Unexpected Journey", 10, 47600, ["The Hobbit"]),
        a("The Princess Bride", 10, 45200), a("Shrek", 10, 43900),
        a("The Lord of the Rings: The Two Towers", 30, 21900, ["The Two Towers"]),
        a("The Lord of the Rings: The Return of the King", 30, 22400, ["Return of the King"]),
        a("Dungeons & Dragons: Honor Among Thieves", 30, 17800, ["Honor Among Thieves"]),
        a("The Chronicles of Narnia: The Lion, the Witch and the Wardrobe", 30, 16900, ["Narnia"]),
        a("Labyrinth", 30, 15400), a("Willow", 30, 14100),
        a("Stardust", 60, 5400), a("The NeverEnding Story", 60, 4800),
        a("Dragonheart", 60, 4200), a("Excalibur", 60, 3700),
        a("The Dark Crystal", 60, 3200), a("Conan the Barbarian", 60, 2800),
        a("Reign of Fire", 60, 2400),
        a("Ladyhawke", 85, 790, [], "1985 medieval curse romance starring Matthew Broderick, Michelle Pfeiffer, and Rutger Hauer."),
        a("Legend", 85, 740, [], "Ridley Scott's 1985 fairy tale featuring Tim Curry as Darkness."),
        a("The Green Knight", 85, 690, [], "2021 Arthurian fable starring Dev Patel as Sir Gawain."),
        a("Dragonslayer", 100, 185, [], "1981 dark Disney-Paramount fantasy with ILM's Vermithrax Pejorative."),
        a("Krull", 100, 145, [], "1983 sword-and-space fantasy built around the five-bladed Glaive."),
        a("The Last Unicorn", 100, 165, [], "1982 Rankin/Bass animated classic voiced by Mia Farrow and Jeff Bridges.")
      ]
    },

    // --- Fun Trivia Hooks & Titles (5) ---
    {
      id: "trv-animal-title",
      category: "title-hook",
      scoringMode: "hybrid",
      text: "Name a movie with an animal in its title",
      answers: [
        a("The Lion King", 10, 58900), a("Jaws", 10, 52400),
        a("Spider-Man", 10, 49800), a("The Wolf of Wall Street", 10, 47100),
        a("Black Panther", 10, 45600),
        a("The Silence of the Lambs", 30, 22400, ["Silence of the Lambs"]),
        a("101 Dalmatians", 30, 19800), a("Finding Dory", 30, 18400),
        a("Kung Fu Panda", 30, 17200), a("Crouching Tiger, Hidden Dragon", 30, 15900),
        a("Raging Bull", 30, 14800), a("Reservoir Dogs", 30, 14100),
        a("Dog Day Afternoon", 60, 5400), a("Nightcrawler", 60, 4700),
        a("Chicken Run", 60, 4300), a("Ratatouille", 60, 3900),
        a("The Lobster", 60, 3400), a("Dances with Wolves", 60, 3000),
        a("Snakes on a Plane", 60, 2700), a("To Kill a Mockingbird", 60, 2400),
        a("The Maltese Falcon", 85, 820, [], "1941 Humphrey Bogart noir named after a jewel-encrusted statuette."),
        a("Babe: Pig in the City", 85, 730, [], "George Miller's darkly whimsical 1998 urban sequel."),
        a("The Squid and the Whale", 85, 690, [], "Noah Baumbach's 2005 Brooklyn family drama."),
        a("Cat People", 100, 175, [], "Jacques Tourneur's 1942 RKO psychological horror classic."),
        a("The Day of the Dolphin", 100, 130, ["Day of the Dolphin"], "Mike Nichols's 1973 sci-fi thriller starring George C. Scott."),
        a("A Fish Called Wanda", 100, 165, [], "1988 London heist caper featuring Jamie Lee Curtis and Kevin Kline.")
      ]
    },
    {
      id: "trv-city-title",
      category: "title-hook",
      scoringMode: "hybrid",
      text: "Name a movie with a real city or country in its title",
      answers: [
        a("Casablanca", 10, 56800), a("Chinatown", 10, 49200),
        a("No Country for Old Men", 10, 46900),
        a("Gangs of New York", 10, 45400), a("Sleepless in Seattle", 10, 43900),
        a("Leaving Las Vegas", 30, 19800), a("Home Alone 2: Lost in New York", 30, 18600),
        a("An American in Paris", 30, 16900), a("Midnight in Paris", 30, 16100),
        a("Fargo", 30, 15400), a("Chicago", 30, 14600),
        a("Rio", 30, 13800), a("Roman Holiday", 30, 13200),
        a("In Bruges", 60, 5400), a("Escape from New York", 60, 4800),
        a("Fear and Loathing in Las Vegas", 60, 4300), a("Good Morning, Vietnam", 60, 3900),
        a("L.A. Confidential", 60, 3500, ["LA Confidential"]),
        a("City of God", 60, 3100), a("Madagascar", 60, 2800),
        a("An American Werewolf in London", 60, 2400),
        a("Paris, Texas", 85, 820, [], "Wim Wenders's 1984 road drama named after the Texas town."),
        a("Nashville", 85, 790, [], "Robert Altman's sprawling 1975 country-music tapestry."),
        a("Manhattan", 85, 740, [], "1979 monochrome love letter to New York's skyline."),
        a("Last Tango in Paris", 100, 145, [], "Bernardo Bertolucci's 1972 French-Italian drama."),
        a("Tokyo Story", 100, 185, [], "Yasujiro Ozu's 1953 masterpiece regularly voted among the greatest films ever made."),
        a("The Philadelphia Story", 100, 165, [], "George Cukor's sparkling 1940 high-society screwball comedy.")
      ]
    },
    {
      id: "trv-based-on-book",
      category: "title-hook",
      scoringMode: "hybrid",
      text: "Name a hit movie adapted from a bestselling novel",
      answers: [
        a("Harry Potter and the Sorcerer's Stone", 10, 59400, ["Harry Potter"]),
        a("The Lord of the Rings: The Fellowship of the Ring", 10, 56800, ["Lord of the Rings"]),
        a("The Hunger Games", 10, 52100), a("Jurassic Park", 10, 49800),
        a("The Godfather", 10, 47600),
        a("The Silence of the Lambs", 30, 22100, ["Silence of the Lambs"]),
        a("To Kill a Mockingbird", 30, 19800), a("Dune", 30, 18900),
        a("Gone Girl", 30, 17400), a("The Great Gatsby", 30, 16200),
        a("Pride & Prejudice", 30, 15100, ["Pride and Prejudice"]),
        a("Life of Pi", 30, 14200),
        a("No Country for Old Men", 60, 5600), a("The Martian", 60, 5100),
        a("A Clockwork Orange", 60, 4500), a("The Princess Bride", 60, 4100),
        a("Little Women", 60, 3600), a("Fight Club", 60, 3200),
        a("Arrival", 60, 2800), a("The Color Purple", 60, 2400),
        a("The Remains of the Day", 85, 790, [], "James Ivory's 1993 adaptation of Kazuo Ishiguro's Booker-winning novel."),
        a("Never Let Me Go", 85, 730, [], "Mark Romanek's 2010 adaptation of Kazuo Ishiguro's haunting dystopian novel."),
        a("The Virgin Suicides", 85, 690, [], "Sofia Coppola's 1999 feature debut adapted from Jeffrey Eugenides's novel."),
        a("High Fidelity", 100, 185, [], "2000 record-store comedy moving Nick Hornby's novel from London to Chicago."),
        a("The Manchurian Candidate", 100, 150, [], "1962 Cold War thriller based on Richard Condon's 1959 novel."),
        a("Solaris", 100, 130, [], "1972 Soviet sci-fi meditation adapted from Stanislaw Lem's novel.")
      ]
    },
    {
      id: "trv-twist-ending",
      category: "title-hook",
      scoringMode: "hybrid",
      text: "Name a movie famous for a shocking twist ending",
      answers: [
        a("The Sixth Sense", 10, 61200, ["Sixth Sense"]),
        a("Fight Club", 10, 56800), a("The Empire Strikes Back", 10, 52400),
        a("Se7en", 10, 49800, ["Seven"]), a("Shutter Island", 10, 46900),
        a("The Usual Suspects", 30, 22900), a("Psycho", 30, 20400),
        a("Gone Girl", 30, 18900), a("Memento", 30, 17400),
        a("Planet of the Apes", 30, 16200), a("The Prestige", 30, 15300),
        a("Saw", 30, 14600),
        a("Oldboy", 60, 5600), a("The Others", 60, 4900),
        a("Primal Fear", 60, 4300), a("Arrival", 60, 3900),
        a("Chinatown", 60, 3500), a("The Mist", 60, 3100),
        a("The Cabin in the Woods", 60, 2700), a("Scream", 60, 2400),
        a("Incendies", 85, 810, [], "Denis Villeneuve's 2010 family-history drama built around an unforgettable revelation."),
        a("Les Diaboliques", 85, 740, ["Diabolique"], "1955 French thriller whose closing title card pleaded with viewers not to spoil the ending."),
        a("The Wicker Man", 85, 690, [], "1973 British folk-horror classic culminating at May Day."),
        a("Sleepaway Camp", 100, 180, [], "1983 summer-camp slasher famous for its jaw-dropping final freeze-frame."),
        a("Witness for the Prosecution", 100, 150, [], "Billy Wilder's 1957 Agatha Christie courtroom puzzle with Tyrone Power and Marlene Dietrich."),
        a("The Game", 100, 170, [], "David Fincher's 1997 paranoia thriller starring Michael Douglas.")
      ]
    },
    {
      id: "trv-a24",
      category: "title-hook",
      scoringMode: "mechanical",
      text: "Name an A24 movie",
      answers: [
        a("Everything Everywhere All at Once", 10, 61200, ["EEAAO"]),
        a("Midsommar", 10, 53800), a("Hereditary", 10, 51400),
        a("Lady Bird", 10, 47900), a("Moonlight", 10, 45600),
        a("Uncut Gems", 30, 21400), a("Ex Machina", 30, 19800),
        a("The Witch", 30, 18200, ["The VVitch"]),
        a("The Lighthouse", 30, 16900), a("Past Lives", 30, 15800),
        a("Talk to Me", 30, 14600), a("Room", 30, 13800),
        a("The Whale", 60, 5600), a("Pearl", 60, 4900),
        a("The Florida Project", 60, 4300), a("Eighth Grade", 60, 3900),
        a("Green Room", 60, 3500), a("Minari", 60, 3100),
        a("Good Time", 60, 2800), a("Spring Breakers", 60, 2400),
        a("A Ghost Story", 85, 810, [], "2017 Casey Affleck & Rooney Mara meditation filmed in 4:3 with rounded corners."),
        a("First Reformed", 85, 760, [], "Paul Schrader's 2017 spiritual crisis drama starring Ethan Hawke."),
        a("The Farewell", 85, 710, [], "Lulu Wang's 2019 bittersweet family comedy starring Awkwafina."),
        a("Swiss Army Man", 100, 185, [], "The Daniels' 2016 surreal survival buddy film starring Paul Dano and Daniel Radcliffe."),
        a("Under the Silver Lake", 100, 150, [], "David Robert Mitchell's 2018 Los Angeles neo-noir conspiracy puzzle."),
        a("Locke", 100, 130, [], "2013 single-location car thriller starring Tom Hardy.")
      ]
    },

    // --- Directors, Stars & Composers (8) ---
    {
      id: "dir-villeneuve",
      category: "director",
      scoringMode: "mechanical",
      text: "Name a movie directed by Denis Villeneuve",
      answers: [
        a("Dune", 10, 58400, ["Dune: Part One"]),
        a("Arrival", 10, 52100), a("Blade Runner 2049", 10, 49600),
        a("Dune: Part Two", 10, 47200, ["Dune 2"]),
        a("Sicario", 30, 21400), a("Prisoners", 30, 19800),
        a("Enemy", 60, 5400), a("Incendies", 60, 4900),
        a("Polytechnique", 85, 790, [], "2009 monochrome French-Canadian drama."),
        a("Maelstrom", 100, 165, ["Maelström"], "2000 Canadian drama narrated by a talking fish."),
        a("August 32nd on Earth", 100, 125, ["Un 32 août sur terre"], "Villeneuve's 1998 feature debut selected for Un Certain Regard at Cannes.")
      ]
    },
    {
      id: "dir-fincher",
      category: "director",
      scoringMode: "mechanical",
      text: "Name a movie directed by David Fincher",
      answers: [
        a("Fight Club", 10, 61200), a("Se7en", 10, 57800, ["Seven"]),
        a("The Social Network", 10, 53400), a("Gone Girl", 10, 51200),
        a("Zodiac", 30, 21400), a("The Curious Case of Benjamin Button", 30, 18900, ["Benjamin Button"]),
        a("The Girl with the Dragon Tattoo", 30, 17400),
        a("Panic Room", 60, 5600), a("The Game", 60, 5100),
        a("The Killer", 60, 3500),
        a("Mank", 85, 790, [], "Fincher's black-and-white Hollywood portrait of Citizen Kane screenwriter Herman Mankiewicz."),
        a("Alien 3", 100, 175, ["Alien³"], "Fincher's 1992 feature directorial debut set on prison planet Fiorina 161.")
      ]
    },
    {
      id: "dir-ridley-scott",
      category: "director",
      scoringMode: "mechanical",
      text: "Name a movie directed by Ridley Scott",
      answers: [
        a("Alien", 10, 61200), a("Gladiator", 10, 58400),
        a("Blade Runner", 10, 54900), a("The Martian", 10, 51200),
        a("Thelma & Louise", 30, 21400, ["Thelma and Louise"]),
        a("Black Hawk Down", 30, 19800), a("American Gangster", 30, 17400),
        a("Prometheus", 30, 16200), a("Napoleon", 30, 14800),
        a("Kingdom of Heaven", 60, 5400), a("Hannibal", 60, 4800),
        a("House of Gucci", 60, 4200), a("The Last Duel", 60, 3600),
        a("Gladiator II", 60, 3300, ["Gladiator 2"]),
        a("Matchstick Men", 85, 790, [], "2003 con-artist comedy starring Nicolas Cage and Sam Rockwell."),
        a("Black Rain", 85, 720, [], "1989 Osaka yakuza cop thriller starring Michael Douglas."),
        a("Legend", 100, 185, [], "1985 dark fairy tale starring Tom Cruise and Tim Curry as Darkness."),
        a("The Duellists", 100, 150, [], "Scott's 1977 Napoleonic debut feature that won Best Debut at Cannes.")
      ]
    },
    {
      id: "dir-tim-burton",
      category: "director",
      scoringMode: "mechanical",
      text: "Name a movie directed by Tim Burton",
      answers: [
        a("Beetlejuice", 10, 58400), a("Edward Scissorhands", 10, 54900),
        a("Batman", 10, 51200), a("Charlie and the Chocolate Factory", 10, 47600),
        a("Corpse Bride", 30, 21400), a("Sleepy Hollow", 30, 19600),
        a("Alice in Wonderland", 30, 18100), a("Big Fish", 30, 16900),
        a("Batman Returns", 30, 15800), a("Sweeney Todd: The Demon Barber of Fleet Street", 30, 14200, ["Sweeney Todd"]),
        a("Pee-wee's Big Adventure", 60, 5400), a("Mars Attacks!", 60, 4800),
        a("Ed Wood", 60, 4300), a("Frankenweenie", 60, 3600),
        a("Beetlejuice Beetlejuice", 60, 3300),
        a("Big Eyes", 85, 790, [], "2014 biopic of painter Margaret Keane starring Amy Adams and Christoph Waltz."),
        a("Dark Shadows", 85, 720, [], "2012 gothic comedy adaptation starring Johnny Depp as Barnabas Collins."),
        a("Vincent", 100, 150, [], "Burton's 1982 black-and-white stop-motion short narrated by Vincent Price.")
      ]
    },
    {
      id: "dir-james-cameron",
      category: "director",
      scoringMode: "mechanical",
      text: "Name a movie directed by James Cameron",
      answers: [
        a("Titanic", 10, 64200), a("Avatar", 10, 61800),
        a("The Terminator", 10, 56400, ["Terminator"]),
        a("Terminator 2: Judgment Day", 10, 53900, ["Terminator 2", "T2"]),
        a("Aliens", 30, 22400), a("Avatar: The Way of Water", 30, 19800),
        a("True Lies", 30, 16900), a("The Abyss", 60, 5600),
        a("Ghosts of the Abyss", 85, 740, [], "Cameron's 2003 3D IMAX deep-sea expedition to the Titanic wreck."),
        a("Piranha II: The Spawning", 100, 175, ["Piranha 2"], "Cameron's 1982 flying-piranha directorial credit filmed in Jamaica.")
      ]
    },
    {
      id: "star-tom-cruise",
      category: "star-cast",
      scoringMode: "mechanical",
      text: "Name a movie starring Tom Cruise",
      answers: [
        a("Top Gun", 10, 61200), a("Top Gun: Maverick", 10, 58400),
        a("Mission: Impossible", 10, 55900), a("Jerry Maguire", 10, 49200),
        a("Risky Business", 30, 21400), a("Rain Man", 30, 19800),
        a("A Few Good Men", 30, 18400), a("Minority Report", 30, 17100),
        a("Edge of Tomorrow", 30, 16200), a("Mission: Impossible - Fallout", 30, 15100),
        a("Eyes Wide Shut", 60, 5400), a("Collateral", 60, 4900),
        a("The Last Samurai", 60, 4400), a("Interview with the Vampire", 60, 3900),
        a("Magnolia", 60, 3500), a("Tropic Thunder", 60, 3100),
        a("War of the Worlds", 60, 2800), a("Born on the Fourth of July", 60, 2400),
        a("The Color of Money", 85, 810, [], "Martin Scorsese's 1986 pool-hustler sequel with Paul Newman."),
        a("Legend", 85, 730, [], "1985 Ridley Scott fantasy starring Cruise as forest child Jack."),
        a("Taps", 100, 175, [], "1981 military-academy drama featuring Cruise's second screen role alongside Sean Penn."),
        a("Losin' It", 100, 125, [], "1983 Tijuana road comedy starring a 20-year-old Tom Cruise.")
      ]
    },
    {
      id: "star-denzel",
      category: "star-cast",
      scoringMode: "mechanical",
      text: "Name a movie starring Denzel Washington",
      answers: [
        a("Training Day", 10, 57400), a("Remember the Titans", 10, 52800),
        a("Malcolm X", 10, 47900), a("Gladiator II", 10, 44600),
        a("The Equalizer", 30, 21400), a("American Gangster", 30, 19800),
        a("Man on Fire", 30, 18200), a("Glory", 30, 16900),
        a("Philadelphia", 30, 15400), a("Fences", 30, 14600),
        a("Flight", 60, 5400), a("The Book of Eli", 60, 4900),
        a("Inside Man", 60, 4400), a("Crimson Tide", 60, 3900),
        a("The Hurricane", 60, 3400), a("Fallen", 60, 2900),
        a("The Tragedy of Macbeth", 60, 2500), a("Mo' Better Blues", 60, 2200),
        a("Devil in a Blue Dress", 85, 810, [], "Carl Franklin's 1995 Easy Rawlins L.A. neo-noir."),
        a("Cry Freedom", 85, 740, [], "1987 Richard Attenborough drama earning Washington his first Oscar nomination as Steve Biko."),
        a("Mississippi Masala", 100, 185, [], "Mira Nair's 1991 cross-cultural romance set in Greenwood, Mississippi."),
        a("A Soldier's Story", 100, 145, [], "1984 WWII murder mystery reprising Washington's stage role as PFC Peterson."),
        a("Virtuosity", 100, 125, [], "1995 cyber-thriller co-starring Russell Crowe as SID 6.7.")
      ]
    },
    {
      id: "star-hans-zimmer",
      category: "star-cast",
      scoringMode: "mechanical",
      text: "Name a movie with an original score by Hans Zimmer",
      answers: [
        a("The Lion King", 10, 61200), a("Inception", 10, 58400),
        a("Interstellar", 10, 56900), a("The Dark Knight", 10, 54100),
        a("Gladiator", 10, 51200),
        a("Pirates of the Caribbean: The Curse of the Black Pearl", 30, 22400, ["Pirates of the Caribbean"]),
        a("Dune", 30, 19800), a("Top Gun: Maverick", 30, 18100),
        a("Kung Fu Panda", 30, 16900), a("Madagascar", 30, 15400),
        a("Thelma & Louise", 30, 14200, ["Thelma and Louise"]),
        a("Man of Steel", 60, 5600), a("Rain Man", 60, 4900),
        a("Dunkirk", 60, 4500), a("No Time to Die", 60, 4100),
        a("12 Years a Slave", 60, 3600), a("Sherlock Holmes", 60, 3200),
        a("The Prince of Egypt", 60, 2800), a("Blade Runner 2049", 60, 2500),
        a("Crimson Tide", 85, 810, [], "1995 submarine thriller whose choral march defined 1990s action scores."),
        a("The Thin Red Line", 85, 760, [], "1998 contemplative WWII score anchored by 'Journey to the Line'."),
        a("True Romance", 100, 185, [], "1993 marimba-driven theme 'You're So Cool' inspired by Carl Orff."),
        a("Cool Runnings", 100, 155, [], "1993 Jamaican bobsled favorite scored by Zimmer."),
        a("Days of Thunder", 100, 130, [], "1990 Tony Scott NASCAR drama featuring Zimmer's guitar-synth score.")
      ]
    },
    {
      id: "cre-mockumentary",
      category: "creative",
      scoringMode: "hybrid",
      text: "Name a mockumentary or found-footage movie",
      answers: [
        a("Borat", 10, 48500, ["Borat: Cultural Learnings of America"]),
        a("The Blair Witch Project", 10, 44200, ["Blair Witch Project"]),
        a("District 9", 10, 39800),
        a("Cloverfield", 10, 36900),
        a("Paranormal Activity", 10, 33400),
        a("What We Do in the Shadows", 30, 19800),
        a("This Is Spinal Tap", 30, 18400, ["Spinal Tap"]),
        a("Chronicle", 30, 15600),
        a("Surf's Up", 30, 13200),
        a("Best in Show", 30, 11800),
        a("Popstar: Never Stop Never Stopping", 60, 5600, ["Popstar"]),
        a("REC", 60, 4900, ["[REC]"]),
        a("Waiting for Guffman", 60, 3800),
        a("Drop Dead Gorgeous", 60, 3400),
        a("Creep", 60, 3100),
        a("Marcel the Shell with Shoes On", 60, 2900),
        a("A Mighty Wind", 60, 2500),
        a("Trollhunter", 85, 810, ["The Troll Hunter"], "2010 Norwegian dark-fantasy mockumentary about student filmmakers tracking trolls."),
        a("Nirvanna the Band the Show the Movie", 85, 520, ["Nirvana the Band the Show the Movie", "NTBTSTM", "Nirvanna the Band the Show"], "2025 Canadian time-travel mockumentary comedy directed by Matt Johnson."),
        a("Lake Mungo", 85, 760, [], "2008 Australian psychological horror mockumentary about a drowned teenager."),
        a("Behind the Mask: The Rise of Leslie Vernon", 85, 620, ["Behind the Mask"], "2006 slasher mockumentary following a crew filming an aspiring killer."),
        a("Savageland", 85, 490, [], "2015 found-footage horror mockumentary built around recovered photographs."),
        a("The Dirties", 100, 180, [], "Matt Johnson's 2013 Canadian mockumentary debut winner at Slamdance."),
        a("Noroi: The Curse", 100, 165, ["Noroi"], "Koji Shiraishi's 2005 Japanese found-footage occult mystery."),
        a("Man Bites Dog", 100, 140, [], "1992 Belgian black-comedy crime mockumentary by Remy Belvaux.")
      ]
    },
    {
      id: "cre-music-band",
      category: "creative",
      scoringMode: "hybrid",
      text: "Name a movie about a band, musician, or making music",
      answers: [
        a("Whiplash", 10, 52400),
        a("Bohemian Rhapsody", 10, 49100),
        a("School of Rock", 10, 45600),
        a("La La Land", 10, 43200),
        a("A Star Is Born", 10, 39800),
        a("8 Mile", 30, 21400, ["Eight Mile"]),
        a("Almost Famous", 30, 19200),
        a("Rocketman", 30, 17800),
        a("Amadeus", 30, 16400),
        a("Walk the Line", 30, 14900),
        a("Straight Outta Compton", 30, 13600),
        a("Scott Pilgrim vs. the World", 60, 6100, ["Scott Pilgrim"]),
        a("This Is Spinal Tap", 60, 5400, ["Spinal Tap"]),
        a("Sound of Metal", 60, 4700),
        a("The Blues Brothers", 60, 4300, ["Blues Brothers"]),
        a("Ray", 60, 3900),
        a("Inside Llewyn Davis", 60, 3400),
        a("Sing Street", 60, 3100),
        a("Begin Again", 60, 2700),
        a("Green Room", 85, 820, [], "2015 punk-band survival thriller directed by Jeremy Saulnier."),
        a("That Thing You Do!", 85, 760, [], "Tom Hanks's 1996 directorial debut about fictional one-hit-wonder band The Wonders."),
        a("Once", 85, 690, [], "2007 Dublin street-musician romance featuring Glen Hansard and Marketa Irglova."),
        a("Nirvanna the Band the Show the Movie", 85, 480, ["Nirvana the Band the Show the Movie", "NTBTSTM", "Nirvanna the Band the Show"], "2025 Canadian comedy following an indie duo trying to book a gig at The Rivoli."),
        a("The Commitments", 85, 640, [], "Alan Parker's 1991 Dublin soul-band dramedy adapted from Roddy Doyle."),
        a("Frank", 100, 190, [], "2014 indie comedy starring Michael Fassbender inside a giant papier-mache head."),
        a("Hedwig and the Angry Inch", 100, 155, [], "2001 punk-glam rock musical directed by and starring John Cameron Mitchell."),
        a("Control", 100, 135, [], "Anton Corbijn's 2007 monochrome biopic of Joy Division singer Ian Curtis.")
      ]
    },
    {
      id: "cre-one-location",
      category: "creative",
      scoringMode: "hybrid",
      text: "Name a 'bottle' movie set almost entirely in one room or location",
      answers: [
        a("12 Angry Men", 10, 51200, ["Twelve Angry Men"]),
        a("The Breakfast Club", 10, 46400, ["Breakfast Club"]),
        a("Rear Window", 10, 42100),
        a("Reservoir Dogs", 10, 38900),
        a("Saw", 10, 35600),
        a("The Hateful Eight", 30, 19400, ["Hateful Eight"]),
        a("Ex Machina", 30, 18100),
        a("10 Cloverfield Lane", 30, 15900, ["Ten Cloverfield Lane"]),
        a("Panic Room", 30, 14200),
        a("Clue", 30, 12800),
        a("Phone Booth", 60, 5700),
        a("Buried", 60, 4900),
        a("Cube", 60, 4200),
        a("Rope", 60, 3600),
        a("The Lighthouse", 60, 3300, ["Lighthouse"]),
        a("Moon", 60, 2900),
        a("Locke", 85, 830, [], "2013 real-time solo-driver drama starring Tom Hardy inside one car."),
        a("Exam", 85, 760, [], "2009 British thriller locking eight job candidates in an exam room."),
        a("Coherence", 85, 720, [], "2013 single-house dinner-party sci-fi puzzle shot over five nights."),
        a("Circle", 85, 640, [], "2015 sci-fi chamber thriller starring fifty strangers in a dark room."),
        a("The Man from Earth", 100, 185, [], "2007 cabin dialogue sci-fi drama written by Jerome Bixby."),
        a("Pontypool", 100, 150, [], "2008 Canadian linguistic-virus horror set inside a small radio station."),
        a("Tape", 100, 130, [], "Richard Linklater's 2001 single-motel-room drama with Ethan Hawke and Uma Thurman.")
      ]
    },
    {
      id: "cre-international",
      category: "creative",
      scoringMode: "hybrid",
      text: "Name an acclaimed non-English-language movie",
      answers: [
        a("Parasite", 10, 56800),
        a("Spirited Away", 10, 51400),
        a("Life Is Beautiful", 10, 41200),
        a("Crouching Tiger, Hidden Dragon", 10, 38600),
        a("Pan's Labyrinth", 10, 36900),
        a("Oldboy", 30, 20600),
        a("Train to Busan", 30, 18900),
        a("City of God", 30, 17400),
        a("Amélie", 30, 16200, ["Amelie"]),
        a("RRR", 30, 14800),
        a("All Quiet on the Western Front", 30, 13400),
        a("Cinema Paradiso", 60, 5800),
        a("Seven Samurai", 60, 5300),
        a("Roma", 60, 4700),
        a("Godzilla Minus One", 60, 4400),
        a("Anatomy of a Fall", 60, 3900),
        a("Another Round", 60, 3400),
        a("The Lives of Others", 60, 3100),
        a("Portrait of a Lady on Fire", 85, 840, [], "Celine Sciamma's 2019 French romance set on an isolated Brittany island."),
        a("In the Mood for Love", 85, 790, [], "Wong Kar-wai's 2000 Hong Kong drama starring Tony Leung and Maggie Cheung."),
        a("Drive My Car", 85, 710, [], "2021 Japanese Best International Feature winner directed by Ryusuke Hamaguchi."),
        a("A Separation", 85, 650, [], "Asghar Farhadi's 2011 Iranian Oscar-winning family drama."),
        a("The Worst Person in the World", 85, 590, [], "Joachim Trier's 2021 Oslo romantic dramedy starring Renate Reinsve."),
        a("La Haine", 100, 195, [], "Mathieu Kassovitz's 1995 French black-and-white Parisian banlieue classic."),
        a("Stalker", 100, 160, [], "Andrei Tarkovsky's 1979 Soviet sci-fi odyssey into The Zone."),
        a("Persona", 100, 135, [], "Ingmar Bergman's 1966 Swedish modernist psychological chamber drama.")
      ]
    },
    {
      id: "cre-ai-robots",
      category: "creative",
      scoringMode: "hybrid",
      text: "Name a movie centered on robots, androids, or artificial intelligence",
      answers: [
        a("WALL-E", 10, 55900, ["Wall E", "WallE"]),
        a("The Terminator", 10, 51400, ["Terminator"]),
        a("The Matrix", 10, 48900, ["Matrix"]),
        a("Terminator 2: Judgment Day", 10, 44100, ["Terminator 2", "T2"]),
        a("2001: A Space Odyssey", 10, 39800, ["2001"]),
        a("Big Hero 6", 30, 21200),
        a("Ex Machina", 30, 19800),
        a("Blade Runner", 30, 18200),
        a("I, Robot", 30, 16900, ["I Robot"]),
        a("Her", 30, 15400),
        a("Blade Runner 2049", 30, 14100),
        a("The Iron Giant", 60, 6100, ["Iron Giant"]),
        a("Transformers", 60, 5600),
        a("M3GAN", 60, 4900, ["Megan"]),
        a("A.I. Artificial Intelligence", 60, 4400, ["AI Artificial Intelligence", "AI"]),
        a("The Wild Robot", 60, 4100),
        a("RoboCop", 60, 3700),
        a("Chappie", 60, 3100),
        a("Short Circuit", 60, 2600),
        a("Upgrade", 85, 820, [], "2018 cyberpunk revenge thriller about a brain-chip implant called STEM."),
        a("Alita: Battle Angel", 85, 760, ["Alita"], "2019 cyborg manga adaptation directed by Robert Rodriguez."),
        a("Companion", 85, 640, [], "2025 sci-fi thriller starring Sophie Thatcher as a companion android."),
        a("After Yang", 85, 580, [], "2021 sci-fi drama starring Colin Farrell trying to repair a family android."),
        a("Robot Dreams", 100, 190, [], "Pablo Berger's wordless 2023 animated tale set in 1980s Manhattan."),
        a("Metropolis", 100, 155, [], "Fritz Lang's 1927 silent expressionist landmark featuring the Machine-Man."),
        a("Colossus: The Forbin Project", 100, 125, ["Colossus"], "1970 Cold War thriller about a defense supercomputer seizing nuclear control.")
      ]
    },
    {
      id: "cre-prison-escape",
      category: "creative",
      scoringMode: "hybrid",
      text: "Name a prison or great-escape movie",
      answers: [
        a("The Shawshank Redemption", 10, 59400, ["Shawshank Redemption", "Shawshank"]),
        a("The Green Mile", 10, 47800, ["Green Mile"]),
        a("The Great Escape", 10, 41200, ["Great Escape"]),
        a("Chicken Run", 10, 37400),
        a("Paddington 2", 10, 33800),
        a("The Rock", 30, 19600),
        a("Escape from Alcatraz", 30, 18100),
        a("Con Air", 30, 16500),
        a("Cool Hand Luke", 30, 14800),
        a("The Grand Budapest Hotel", 30, 13400),
        a("O Brother, Where Art Thou?", 60, 5600, ["O Brother Where Art Thou"]),
        a("Papillon", 60, 4800),
        a("Escape Plan", 60, 4200),
        a("Law Abiding Citizen", 60, 3700),
        a("Midnight Express", 60, 3100),
        a("Shot Caller", 60, 2700),
        a("Bronson", 85, 790, [], "Nicolas Winding Refn's 2008 biopic starring Tom Hardy as Britain's toughest inmate."),
        a("A Prophet", 85, 720, [], "Jacques Audiard's 2009 French prison crime drama."),
        a("Starred Up", 85, 650, [], "2013 British prison drama starring Jack O'Connell and Ben Mendelsohn."),
        a("Brawl in Cell Block 99", 85, 590, [], "2017 prison thriller directed by S. Craig Zahler and starring Vince Vaughn."),
        a("A Man Escaped", 100, 175, [], "Robert Bresson's 1956 French WWII prison-break masterwork."),
        a("Le Trou", 100, 145, [], "Jacques Becker's 1960 French tunneling escape classic."),
        a("Down by Law", 100, 125, [], "Jim Jarmusch's 1986 black-and-white New Orleans prison comedy.")
      ]
    },
    {
      id: "cre-train-plane",
      category: "creative",
      scoringMode: "hybrid",
      text: "Name a movie set mainly on a train, plane, or bus",
      answers: [
        a("Snowpiercer", 10, 49200),
        a("Train to Busan", 10, 46800),
        a("Airplane!", 10, 43900, ["Airplane"]),
        a("Speed", 10, 41200),
        a("Bullet Train", 10, 38400),
        a("Snakes on a Plane", 30, 20400),
        a("Murder on the Orient Express", 30, 18900),
        a("Air Force One", 30, 17200),
        a("The Polar Express", 30, 15800, ["Polar Express"]),
        a("Sully", 30, 13900),
        a("Source Code", 60, 5800),
        a("Non-Stop", 60, 4900, ["Non Stop"]),
        a("Flightplan", 60, 4200),
        a("Red Eye", 60, 3800),
        a("Unstoppable", 60, 3400),
        a("United 93", 60, 3000),
        a("Before Sunrise", 60, 2700),
        a("The Taking of Pelham 123", 85, 820, ["The Taking of Pelham One Two Three"], "NYC subway hostage thriller adapted in 1974 and 2009."),
        a("Strangers on a Train", 85, 770, [], "Alfred Hitchcock's 1951 crisscross-murder suspense classic."),
        a("The Darjeeling Limited", 85, 710, [], "Wes Anderson's 2007 Indian railway dramedy with Owen Wilson, Adrien Brody, and Jason Schwartzman."),
        a("Carry-On", 85, 640, ["Carry On"], "2024 airport security thriller starring Taron Egerton."),
        a("Executive Decision", 85, 580, [], "1996 mid-air hijacking action thriller starring Kurt Russell."),
        a("The Lady Vanishes", 100, 180, [], "Alfred Hitchcock's 1938 British mystery set aboard a transcontinental train."),
        a("Runaway Train", 100, 150, [], "1985 Alaskan survival thriller written from a script by Akira Kurosawa.")
      ]
    },
    {
      id: "cre-about-movies",
      category: "creative",
      scoringMode: "hybrid",
      text: "Name a movie about filmmaking, actors, or cinema itself",
      answers: [
        a("La La Land", 10, 51400),
        a("The Truman Show", 10, 47800, ["Truman Show"]),
        a("Once Upon a Time in Hollywood", 10, 44900, ["Once Upon a Time in... Hollywood"]),
        a("Singin' in the Rain", 10, 41200, ["Singing in the Rain"]),
        a("Tropic Thunder", 10, 37900),
        a("Scream", 30, 20600),
        a("Cinema Paradiso", 30, 18400),
        a("Argo", 30, 16900),
        a("Birdman", 30, 15400, ["Birdman or (The Unexpected Virtue of Ignorance)"]),
        a("Sunset Boulevard", 30, 13800),
        a("The Fabelmans", 60, 5600, ["Fabelmans"]),
        a("Babylon", 60, 4900),
        a("The Artist", 60, 4400),
        a("Mulholland Drive", 60, 3900),
        a("The Disaster Artist", 60, 3500),
        a("Ed Wood", 60, 3100),
        a("Hugo", 60, 2800),
        a("Adaptation", 85, 810, ["Adaptation."], "2002 meta-screenwriting comedy by Charlie Kaufman starring Nicolas Cage."),
        a("Bowfinger", 85, 740, [], "1999 Frank Oz guerrilla-filmmaking comedy starring Steve Martin and Eddie Murphy."),
        a("Hail, Caesar!", 85, 680, ["Hail Caesar"], "Coen brothers' 2016 Golden Age Hollywood studio caper."),
        a("One Cut of the Dead", 85, 620, [], "2017 Japanese single-take zombie film-shoot comedy."),
        a("8½", 100, 195, ["8 1/2", "Eight and a Half"], "Federico Fellini's 1963 surreal masterpiece about a blocked film director."),
        a("Day for Night", 100, 160, [], "Francois Truffaut's 1973 Oscar-winning tribute to making 'Meet Pamela'."),
        a("Living in Oblivion", 100, 135, [], "Tom DiCillo's 1995 indie-filmmaking nightmare starring Steve Buscemi.")
      ]
    },
    {
      id: "cre-stop-motion",
      category: "creative",
      scoringMode: "mechanical",
      text: "Name a stop-motion or claymation feature film",
      answers: [
        a("The Nightmare Before Christmas", 10, 56400, ["Nightmare Before Christmas"]),
        a("Coraline", 10, 51200),
        a("Chicken Run", 10, 42900),
        a("Fantastic Mr. Fox", 10, 39400),
        a("Corpse Bride", 10, 36100),
        a("Wallace & Gromit: The Curse of the Were-Rabbit", 30, 20800, ["Curse of the Were-Rabbit", "Wallace and Gromit: The Curse of the Were-Rabbit"]),
        a("Isle of Dogs", 30, 18400),
        a("Kubo and the Two Strings", 30, 16900),
        a("Guillermo del Toro's Pinocchio", 30, 15200, ["Pinocchio"]),
        a("ParaNorman", 30, 13800),
        a("Frankenweenie", 60, 5400),
        a("Shaun the Sheep Movie", 60, 4800),
        a("James and the Giant Peach", 60, 4300),
        a("The Boxtrolls", 60, 3600),
        a("Marcel the Shell with Shoes On", 60, 3200),
        a("Missing Link", 60, 2700),
        a("Early Man", 60, 2300),
        a("Memoir of a Snail", 85, 780, [], "2024 Oscar-nominated Australian adult stop-motion drama by Adam Elliot."),
        a("Anomalisa", 85, 720, [], "Charlie Kaufman and Duke Johnson's 2015 R-rated stop-motion drama."),
        a("Wendell & Wild", 85, 640, ["Wendell and Wild"], "2022 Henry Selick stop-motion horror comedy co-written by Jordan Peele."),
        a("The Pirates! Band of Misfits", 85, 590, ["The Pirates! In an Adventure with Scientists!"], "2012 Aardman stop-motion swashbuckler."),
        a("Mary and Max", 100, 185, [], "Adam Elliot's 2009 claymation pen-pal drama voiced by Toni Collette and Philip Seymour Hoffman."),
        a("My Life as a Zucchini", 100, 150, ["Ma Vie de Courgette"], "Claude Barras's 2016 Swiss-French Oscar-nominated stop-motion film."),
        a("Mad God", 100, 130, [], "Phil Tippett's 30-year dark stop-motion passion project released in 2021.")
      ]
    },
    {
      id: "cre-person-name",
      category: "title-hook",
      scoringMode: "hybrid",
      text: "Name a movie whose title is just a character's or person's name",
      answers: [
        a("Forrest Gump", 10, 58200),
        a("Oppenheimer", 10, 55400),
        a("Barbie", 10, 53100),
        a("Shrek", 10, 49600),
        a("Joker", 10, 46800),
        a("Rocky", 30, 21400),
        a("Deadpool", 30, 20200),
        a("John Wick", 30, 19100),
        a("Mulan", 30, 17800),
        a("Moana", 30, 16600),
        a("Aladdin", 30, 15900),
        a("Beetlejuice", 30, 14800),
        a("Logan", 60, 6100),
        a("Elvis", 60, 5400),
        a("Coraline", 60, 4900),
        a("Matilda", 60, 4400),
        a("Amélie", 60, 3900, ["Amelie"]),
        a("Carrie", 60, 3500),
        a("Napoleon", 60, 3200),
        a("Gandhi", 60, 2800),
        a("Lincoln", 60, 2500),
        a("Anora", 85, 840, [], "Sean Baker's 2024 Palme d'Or and Best Picture winner starring Mikey Madison."),
        a("Michael Clayton", 85, 780, [], "2007 Tony Gilroy legal thriller starring George Clooney."),
        a("Barry Lyndon", 85, 710, [], "Stanley Kubrick's 1975 candlelight-lit 18th-century period drama."),
        a("Frances Ha", 85, 640, [], "Noah Baumbach's 2012 black-and-white New York dramedy starring Greta Gerwig."),
        a("Tár", 100, 190, ["Tar"], "Todd Field's 2022 psychological drama starring Cate Blanchett as Lydia Tar."),
        a("Barton Fink", 100, 155, [], "Coen brothers' 1991 Palme d'Or winner starring John Turturro.")
      ]
    },
    {
      id: "cre-neon",
      category: "creative",
      scoringMode: "mechanical",
      text: "Name a movie distributed by NEON",
      answers: [
        a("Parasite", 10, 56200),
        a("Anora", 10, 46400),
        a("Longlegs", 10, 41800),
        a("Anatomy of a Fall", 10, 37400),
        a("I, Tonya", 10, 34900, ["I Tonya"]),
        a("Palm Springs", 30, 19800),
        a("Triangle of Sadness", 30, 17900),
        a("Portrait of a Lady on Fire", 30, 16200),
        a("Pig", 30, 14600),
        a("The Monkey", 30, 13400),
        a("Spencer", 60, 5600),
        a("Ferrari", 60, 4900),
        a("Immaculate", 60, 4400),
        a("The Worst Person in the World", 60, 3900),
        a("Titane", 60, 3500),
        a("Infinity Pool", 60, 3100),
        a("Perfect Days", 60, 2700),
        a("Robot Dreams", 85, 810, [], "2023 Oscar-nominated wordless animated feature about Dog and Robot in NYC."),
        a("Cuckoo", 85, 740, [], "2024 German Alps horror thriller starring Hunter Schafer and Dan Stevens."),
        a("Possessor", 85, 680, [], "Brandon Cronenberg's 2020 corporate brain-jacking sci-fi thriller."),
        a("Ingrid Goes West", 85, 620, [], "NEON's 2017 dark social-media satire starring Aubrey Plaza."),
        a("Colossal", 100, 185, [], "NEON's very first theatrical release (2017), starring Anne Hathaway."),
        a("Border", 100, 155, [], "2018 Swedish supernatural drama directed by Ali Abbasi."),
        a("La Chimera", 100, 130, [], "Alice Rohrwacher's 2023 Italian tomb-raiding fable starring Josh O'Connor.")
      ]
    },
    {
      id: "cre-time-loop",
      category: "creative",
      scoringMode: "hybrid",
      text: "Name a time-loop or mind-bending reality movie",
      answers: [
        a("Inception", 10, 58400),
        a("Groundhog Day", 10, 54100),
        a("Everything Everywhere All at Once", 10, 49600, ["EEAAO"]),
        a("The Matrix", 10, 47200, ["Matrix"]),
        a("Interstellar", 10, 44800),
        a("Shutter Island", 30, 21400),
        a("Eternal Sunshine of the Spotless Mind", 30, 19800, ["Eternal Sunshine"]),
        a("Memento", 30, 18400),
        a("The Truman Show", 30, 17100, ["Truman Show"]),
        a("Fight Club", 30, 15900),
        a("Edge of Tomorrow", 60, 5900, ["Live Die Repeat"]),
        a("Palm Springs", 60, 5200),
        a("Donnie Darko", 60, 4800),
        a("Tenet", 60, 4300),
        a("Happy Death Day", 60, 3700),
        a("Source Code", 60, 3300),
        a("Being John Malkovich", 60, 2800),
        a("Mulholland Drive", 85, 830, [], "David Lynch's 2001 surreal Los Angeles identity puzzle."),
        a("Run Lola Run", 85, 760, [], "Tom Tykwer's 1998 German kinetic three-run thriller starring Franka Potente."),
        a("Dark City", 85, 700, [], "Alex Proyas's 1998 neo-noir sci-fi where strangers reshape the city at midnight."),
        a("Paprika", 85, 650, [], "Satoshi Kon's 2006 animated dream-invasion thriller."),
        a("Coherence", 85, 600, [], "2013 parallel-reality dinner-party sci-fi puzzle."),
        a("Beyond the Infinite Two Minutes", 100, 190, [], "2020 Japanese comedy filmed as one continuous shot around a 120-second time monitor."),
        a("Synecdoche, New York", 100, 155, [], "Charlie Kaufman's 2008 labyrinthine life-stage masterpiece starring Philip Seymour Hoffman."),
        a("Triangle", 100, 130, [], "2009 haunted ocean-liner time-loop puzzle starring Melissa George.")
      ]
    },
    {
      id: "dn-nickelodeon",
      category: "disney-nick",
      scoringMode: "mechanical",
      text: "Name a Nickelodeon Movies feature film",
      answers: [
        a("The SpongeBob SquarePants Movie", 10, 56800, ["SpongeBob SquarePants Movie", "SpongeBob Movie"]),
        a("Rango", 10, 46400),
        a("The Rugrats Movie", 10, 41200, ["Rugrats Movie"]),
        a("Teenage Mutant Ninja Turtles: Mutant Mayhem", 10, 38900, ["TMNT: Mutant Mayhem", "Mutant Mayhem"]),
        a("Good Burger", 10, 35600),
        a("Jimmy Neutron: Boy Genius", 30, 21400, ["Jimmy Neutron"]),
        a("Nacho Libre", 30, 19800),
        a("Lemony Snicket's A Series of Unfortunate Events", 30, 18100, ["A Series of Unfortunate Events"]),
        a("The SpongeBob Movie: Sponge Out of Water", 30, 16500, ["Sponge Out of Water"]),
        a("Barnyard", 30, 14800),
        a("Rugrats in Paris: The Movie", 30, 13600, ["Rugrats in Paris"]),
        a("PAW Patrol: The Movie", 30, 12400),
        a("The Adventures of Tintin", 60, 5800),
        a("The Spiderwick Chronicles", 60, 5100, ["Spiderwick Chronicles"]),
        a("Dora and the Lost City of Gold", 60, 4600),
        a("Hey Arnold!: The Movie", 60, 4100, ["Hey Arnold The Movie"]),
        a("The SpongeBob Movie: Sponge on the Run", 60, 3700, ["Sponge on the Run"]),
        a("The Wild Thornberrys Movie", 60, 3300),
        a("The Last Airbender", 60, 3000),
        a("Charlotte's Web", 60, 2700),
        a("Hotel for Dogs", 60, 2400),
        a("Rugrats Go Wild", 60, 2100),
        a("Harriet the Spy", 85, 810, [], "1996 adaptation starring Michelle Trachtenberg—Nickelodeon Movies' very first film."),
        a("Clockstoppers", 85, 720, [], "2002 teen sci-fi adventure directed by Jonathan Frakes."),
        a("Snow Day", 85, 650, [], "2000 winter-closure comedy starring Chevy Chase and Josh Peck."),
        a("Wonder Park", 85, 580, [], "2019 animated amusement-park adventure."),
        a("The Loud House Movie", 85, 520, [], "2021 Scottish castle musical adventure featuring Lincoln Loud's 10 sisters."),
        a("Good Burger 2", 100, 185, [], "2023 sequel reuniting Kenan Thompson and Kel Mitchell as Dexter and Ed."),
        a("Angus, Thongs and Perfect Snogging", 100, 150, [], "Gurinder Chadha's 2008 British teen comedy co-produced by Nickelodeon Movies."),
        a("Fun Size", 100, 125, [], "2012 Halloween teen comedy directed by Josh Schwartz and starring Victoria Justice.")
      ]
    },
    {
      id: "dn-dcom",
      category: "disney-nick",
      scoringMode: "mechanical",
      text: "Name a Disney Channel Original Movie (DCOM)",
      answers: [
        a("High School Musical", 10, 59400),
        a("Camp Rock", 10, 51200),
        a("Descendants", 10, 46800),
        a("High School Musical 2", 10, 43900),
        a("Halloweentown", 10, 40400),
        a("Zombies", 30, 21200, ["Z-O-M-B-I-E-S"]),
        a("Lemonade Mouth", 30, 19400),
        a("The Cheetah Girls", 30, 17900, ["Cheetah Girls"]),
        a("Teen Beach Movie", 30, 16200),
        a("Cadet Kelly", 30, 14800),
        a("Descendants 2", 30, 13600),
        a("Twitches", 30, 12400),
        a("Zenon: Girl of the 21st Century", 60, 5800, ["Zenon"]),
        a("Smart House", 60, 5200),
        a("Phineas and Ferb the Movie: Across the 2nd Dimension", 60, 4800, ["Across the 2nd Dimension"]),
        a("Camp Rock 2: The Final Jam", 60, 4300, ["Camp Rock 2"]),
        a("Princess Protection Program", 60, 3900),
        a("Wendy Wu: Homecoming Warrior", 60, 3400, ["Wendy Wu"]),
        a("Jump In!", 60, 3100),
        a("StarStruck", 60, 2700),
        a("Descendants 3", 60, 2400),
        a("Halloweentown II: Kalabar's Revenge", 60, 2100, ["Halloweentown 2"]),
        a("Brink!", 85, 820, [], "1998 inline-skating cult classic about 'Soul Skaters' vs. Team X-Bladz."),
        a("Johnny Tsunami", 85, 760, [], "1999 surfer-turned-snowboarder favorite set in Hawaii and Vermont."),
        a("The Luck of the Irish", 85, 700, ["Luck of the Irish"], "2001 basketball leprechaun comedy starring Ryan Merriman."),
        a("Radio Rebel", 85, 630, [], "2012 shy-DJ high school movie starring Debby Ryan."),
        a("Avalon High", 85, 560, [], "2010 King Arthur reincarnation mystery starring Britt Robertson."),
        a("Wizards of Waverly Place: The Movie", 85, 510, [], "2009 Caribbean family-vacation fantasy starring Selena Gomez."),
        a("Motocrossed", 100, 185, [], "2001 Twelfth Night-inspired motocross DCOM starring Alana Austin."),
        a("Phantom of the Megaplex", 100, 155, [], "2000 movie-theater mystery starring Taylor Handley and Mickey Rooney."),
        a("Pixel Perfect", 100, 130, [], "2004 holographic pop-star DCOM featuring the band Zetta Bytes.")
      ]
    },
    {
      id: "dn-disney-live",
      category: "disney-nick",
      scoringMode: "hybrid",
      text: "Name a live-action Walt Disney Pictures movie",
      answers: [
        a("Pirates of the Caribbean: The Curse of the Black Pearl", 10, 58600, ["Pirates of the Caribbean"]),
        a("Mary Poppins", 10, 51400),
        a("Hocus Pocus", 10, 47200),
        a("The Parent Trap", 10, 43600, ["Parent Trap"]),
        a("National Treasure", 10, 40800),
        a("Freaky Friday", 30, 21400),
        a("The Princess Diaries", 30, 19800, ["Princess Diaries"]),
        a("Enchanted", 30, 18100),
        a("Remember the Titans", 30, 16900),
        a("Maleficent", 30, 15400),
        a("Cruella", 30, 14100),
        a("The Santa Clause", 30, 12800),
        a("Holes", 60, 6100),
        a("Sky High", 60, 5400),
        a("Honey, I Shrunk the Kids", 60, 4900),
        a("The Mighty Ducks", 60, 4400, ["Mighty Ducks"]),
        a("Cool Runnings", 60, 3900),
        a("Tron", 60, 3500),
        a("Jungle Cruise", 60, 3200),
        a("Alice in Wonderland", 60, 2800),
        a("The Chronicles of Narnia: The Lion, the Witch and the Wardrobe", 60, 2500, ["The Lion, the Witch and the Wardrobe", "Narnia"]),
        a("Flubber", 60, 2200),
        a("Newsies", 85, 810, [], "1992 newspaper-boys musical starring Christian Bale with songs by Alan Menken."),
        a("George of the Jungle", 85, 740, [], "1997 slapstick adventure starring Brendan Fraser."),
        a("The Rocketeer", 85, 690, ["Rocketeer"], "Joe Johnston's 1991 Art Deco jetpack adventure."),
        a("20,000 Leagues Under the Sea", 85, 620, ["20000 Leagues Under the Sea"], "1954 Verne submarine epic starring Kirk Douglas and James Mason."),
        a("Bedknobs and Broomsticks", 85, 560, [], "1971 live-action/animation hybrid starring Angela Lansbury."),
        a("Pete's Dragon", 85, 490, [], "Magical orphan-and-dragon musical originally released in 1977."),
        a("Flight of the Navigator", 100, 190, [], "1986 time-dilation sci-fi adventure about a boy abducted to 1986."),
        a("Return to Oz", 100, 160, [], "Walter Murch's darkly whimsical 1985 sequel featuring the Wheelers and Tik-Tok."),
        a("The Black Hole", 100, 130, [], "Disney's 1979 deep-space sci-fi epic featuring V.I.N.CENT. and Maximilian.")
      ]
    },
    {
      id: "dn-disney-musical",
      category: "disney-nick",
      scoringMode: "hybrid",
      text: "Name a Disney animated musical movie",
      answers: [
        a("The Lion King", 10, 62400, ["Lion King"]),
        a("Frozen", 10, 58900),
        a("Aladdin", 10, 55100),
        a("Beauty and the Beast", 10, 52400),
        a("Moana", 10, 49800),
        a("The Little Mermaid", 30, 22400, ["Little Mermaid"]),
        a("Mulan", 30, 20600),
        a("Tangled", 30, 19100),
        a("Encanto", 30, 17800),
        a("Hercules", 30, 16200),
        a("Tarzan", 30, 14600),
        a("The Nightmare Before Christmas", 30, 13200, ["Nightmare Before Christmas"]),
        a("The Princess and the Frog", 60, 5900, ["Princess and the Frog"]),
        a("Pocahontas", 60, 5200),
        a("Coco", 60, 4700),
        a("Frozen II", 60, 4300, ["Frozen 2"]),
        a("The Jungle Book", 60, 3900, ["Jungle Book"]),
        a("Cinderella", 60, 3500),
        a("Snow White and the Seven Dwarfs", 60, 3100, ["Snow White"]),
        a("Pinocchio", 60, 2700),
        a("The Hunchback of Notre Dame", 60, 2400, ["Hunchback of Notre Dame"]),
        a("A Goofy Movie", 60, 2100),
        a("Sleeping Beauty", 85, 820, [], "1959 Tchaikovsky-adapted fairy tale designed in medieval tapestry style."),
        a("The Aristocats", 85, 760, ["Aristocats"], "1970 Parisian jazz-cat caper featuring 'Ev'rybody Wants to Be a Cat'."),
        a("Oliver & Company", 85, 690, ["Oliver and Company"], "1988 NYC Dickens adaptation with Billy Joel voicing Dodger."),
        a("Robin Hood", 85, 640, [], "1973 animal Sherwood Forest musical featuring Roger Miller's 'Whistle-Stop'."),
        a("Brother Bear", 85, 580, [], "2003 Pacific Northwest fable featuring Phil Collins songs."),
        a("Wish", 85, 490, [], "2023 centennial musical set in the kingdom of Rosas."),
        a("The Sword in the Stone", 100, 185, [], "1963 Arthurian Sherman Brothers musical released as Walt Disney's final animated film."),
        a("The Great Mouse Detective", 100, 155, [], "1986 Basil of Baker Street mystery featuring Vincent Price singing 'The World's Greatest Criminal Mind'."),
        a("The Many Adventures of Winnie the Pooh", 100, 130, ["Winnie the Pooh"], "1977 anthology compiling Disney's classic Hundred Acre Wood musical featurettes.")
      ]
    },
    {
      id: "dn-tv-movies",
      category: "disney-nick",
      scoringMode: "hybrid",
      text: "Name a movie based on a Disney or Nickelodeon TV show",
      answers: [
        a("The SpongeBob SquarePants Movie", 10, 57600, ["SpongeBob SquarePants Movie", "SpongeBob Movie"]),
        a("A Goofy Movie", 10, 48900, ["Goofy Movie"]),
        a("The Rugrats Movie", 10, 43400, ["Rugrats Movie"]),
        a("Hannah Montana: The Movie", 10, 39200, ["Hannah Montana Movie"]),
        a("The Lizzie McGuire Movie", 10, 36800, ["Lizzie McGuire Movie"]),
        a("Jimmy Neutron: Boy Genius", 30, 21200, ["Jimmy Neutron"]),
        a("Good Burger", 30, 19400),
        a("Rugrats in Paris: The Movie", 30, 17800, ["Rugrats in Paris"]),
        a("Chip 'n Dale: Rescue Rangers", 30, 16400, ["Chip n Dale Rescue Rangers"]),
        a("The SpongeBob Movie: Sponge Out of Water", 30, 14900, ["Sponge Out of Water"]),
        a("Wizards of Waverly Place: The Movie", 30, 13600),
        a("Phineas and Ferb the Movie: Across the 2nd Dimension", 30, 12200, ["Across the 2nd Dimension"]),
        a("Hey Arnold!: The Movie", 60, 5600, ["Hey Arnold The Movie"]),
        a("The Wild Thornberrys Movie", 60, 4900),
        a("Recess: School's Out", 60, 4400),
        a("DuckTales the Movie: Treasure of the Lost Lamp", 60, 3900, ["DuckTales the Movie"]),
        a("The Tigger Movie", 60, 3500),
        a("The Even Stevens Movie", 60, 3100, ["Even Stevens Movie"]),
        a("Phineas and Ferb the Movie: Candace Against the Universe", 60, 2800),
        a("Big Time Movie", 60, 2500),
        a("Drake & Josh Go Hollywood", 60, 2200, ["Drake and Josh Go Hollywood"]),
        a("Kim Possible Movie: So the Drama", 60, 1950, ["Kim Possible: So the Drama", "So the Drama"]),
        a("The Proud Family Movie", 85, 810, [], "2005 DCOM finale sending Penny Proud to Legume Island against Dr. Carver."),
        a("An Extremely Goofy Movie", 85, 760, [], "2000 direct-to-video college sequel featuring Goofy and Max at the X-Games."),
        a("Piglet's Big Movie", 85, 680, [], "2003 Winnie the Pooh spin-off scored with new Carly Simon songs."),
        a("Doug's 1st Movie", 85, 620, ["Dougs First Movie"], "1999 Bluffington Lake monster comedy ending Disney's run of Doug."),
        a("The Loud House Movie", 85, 560, [], "2021 Netflix animated feature sending the Loud family to Scotland."),
        a("Hey Arnold!: The Jungle Movie", 85, 510, [], "2017 two-hour TV film that finally resolved the mystery of Arnold's parents."),
        a("Teacher's Pet", 100, 185, [], "Gary Baseman's 2004 musical feature adaptation starring Nathan Lane as Spot."),
        a("Pooh's Heffalump Movie", 100, 150, [], "2005 Hundred Acre Wood feature introducing Lumpy the Heffalump."),
        a("Rugrats Go Wild", 100, 130, [], "2003 Nickelodeon crossover uniting the Rugrats and the Wild Thornberrys.")
      ]
    },
    {
      id: "fun-villain-wins",
      category: "party",
      scoringMode: "hybrid",
      text: "Name a movie where the villain wins (or gets away with it)",
      answers: [
        a("Avengers: Infinity War", 10, 61200, ["Infinity War"]),
        a("Se7en", 10, 52400, ["Seven"]),
        a("No Country for Old Men", 10, 48900),
        a("The Empire Strikes Back", 10, 46200, ["Star Wars: Episode V - The Empire Strikes Back", "Empire Strikes Back"]),
        a("The Silence of the Lambs", 10, 42100, ["Silence of the Lambs"]),
        a("Gone Girl", 30, 21400),
        a("The Usual Suspects", 30, 19800, ["Usual Suspects"]),
        a("Chinatown", 30, 18200),
        a("The Dark Knight", 30, 16900),
        a("Saw", 30, 15400),
        a("Oldboy", 30, 14100),
        a("Nightcrawler", 60, 6100),
        a("Whiplash", 60, 5400),
        a("Watchmen", 60, 4800),
        a("Upgrade", 60, 4300),
        a("Hereditary", 60, 3900),
        a("Primal Fear", 60, 3500),
        a("The Omen", 60, 3100),
        a("Match Point", 60, 2700),
        a("Arlington Road", 85, 810, [], "1999 paranoia thriller starring Jeff Bridges and Tim Robbins."),
        a("The Vanishing", 85, 720, ["Spoorloos"], "1988 Dutch psychological thriller ending with one of cinema's bleakest turns."),
        a("Eden Lake", 85, 650, [], "2008 British survival horror starring Kelly Reilly and Michael Fassbender."),
        a("Funny Games", 85, 590, [], "Michael Haneke's chilling home-invasion meta-thriller."),
        a("Fallen", 100, 185, [], "1998 Denzel Washington supernatural thriller ending on 'Time Is on My Side'."),
        a("Skeleton Key", 100, 155, ["The Skeleton Key"], "2005 Louisiana hoodoo gothic thriller starring Kate Hudson."),
        a("Brightburn", 100, 130, [], "2019 dark superhero horror asking what if young Superman turned evil.")
      ]
    },
    {
      id: "fun-sequel-better",
      category: "party",
      scoringMode: "hybrid",
      text: "Name a movie sequel widely considered as good as (or better than) the original",
      answers: [
        a("The Dark Knight", 10, 62800),
        a("Terminator 2: Judgment Day", 10, 57400, ["Terminator 2", "T2"]),
        a("Spider-Man 2", 10, 52100, ["Spiderman 2"]),
        a("Shrek 2", 10, 49600),
        a("The Empire Strikes Back", 10, 46900, ["Empire Strikes Back"]),
        a("Top Gun: Maverick", 30, 22400),
        a("The Godfather Part II", 30, 20800, ["Godfather 2", "Godfather Part 2"]),
        a("Aliens", 30, 19400),
        a("Toy Story 2", 30, 17900),
        a("Captain America: The Winter Soldier", 30, 16500, ["Winter Soldier"]),
        a("Dune: Part Two", 30, 15100, ["Dune 2"]),
        a("Paddington 2", 60, 6200),
        a("Blade Runner 2049", 60, 5600),
        a("Mad Max 2: The Road Warrior", 60, 4900, ["The Road Warrior", "Mad Max 2"]),
        a("Thor: Ragnarok", 60, 4400),
        a("Dawn of the Planet of the Apes", 60, 3900),
        a("John Wick: Chapter 4", 60, 3500, ["John Wick 4"]),
        a("Evil Dead II", 60, 3100, ["Evil Dead 2"]),
        a("Across the Spider-Verse", 60, 2800, ["Spider-Man: Across the Spider-Verse"]),
        a("Before Sunset", 85, 820, [], "Richard Linklater's 2004 Paris reunion walk-and-talk sequel."),
        a("Gremlins 2: The New Batch", 85, 760, ["Gremlins 2"], "Joe Dante's unhinged 1990 studio-satire sequel set in a smart skyscraper."),
        a("Logan", 85, 690, [], "2017 R-rated Western farewell to Wolverine."),
        a("Star Trek II: The Wrath of Khan", 85, 630, ["The Wrath of Khan", "Star Trek 2"], "Nicholas Meyer's 1982 submarine-style sci-fi comeback."),
        a("The Bride of Frankenstein", 100, 190, ["Bride of Frankenstein"], "James Whale's witty 1935 Universal Monsters masterpiece."),
        a("For a Few Dollars More", 100, 155, [], "Sergio Leone's 1965 Dollars Trilogy middle entry with Clint Eastwood and Lee Van Cleef."),
        a("22 Jump Street", 100, 130, [], "2014 college comedy openly mocking the formula of big-budget sequels.")
      ]
    },
    {
      id: "fun-fake-place",
      category: "party",
      scoringMode: "hybrid",
      text: "Name a movie set mostly in a fictional city, country, or world",
      answers: [
        a("Black Panther", 10, 56800),
        a("Avatar", 10, 53400),
        a("The Lord of the Rings: The Fellowship of the Ring", 10, 49200, ["Lord of the Rings", "Fellowship of the Ring"]),
        a("The Wizard of Oz", 10, 45600, ["Wizard of Oz"]),
        a("The Batman", 10, 41200),
        a("Zootopia", 30, 21200, ["Zootropolis"]),
        a("Dune", 30, 19800),
        a("Star Wars", 30, 18400, ["A New Hope"]),
        a("The Grand Budapest Hotel", 30, 16900, ["Grand Budapest Hotel"]),
        a("Mad Max: Fury Road", 30, 15400),
        a("Wicked", 30, 14100),
        a("Barbie", 60, 5900, ["Barbieland"], "Greta Gerwig's 2023 hit set largely in pastel-pink Barbieland."),
        a("The Truman Show", 60, 5400, ["Truman Show"]),
        a("Coco", 60, 4800),
        a("Wonka", 60, 4300),
        a("Metropolis", 60, 3700),
        a("Coming to America", 60, 3200),
        a("The Princess Bride", 60, 2800),
        a("Dark City", 85, 810, [], "1998 noir sci-fi city rebuilt every night by the Strangers."),
        a("Duck Soup", 85, 740, [], "Marx Brothers' 1933 farce starring Rufus T. Firefly ruling Freedonia."),
        a("The Mouse That Roared", 85, 670, [], "1959 Peter Sellers satire about the tiny Duchy of Grand Fenwick."),
        a("A Bug's Life", 85, 590, [], "Pixar's 1998 Ant Island adventure."),
        a("Sin City", 100, 185, [], "Robert Rodriguez and Frank Miller's stylized 2005 Basin City noir."),
        a("City of Ember", 100, 150, [], "2008 subterranean dying-generator dystopia starring Saoirse Ronan."),
        a("Dinotopia", 100, 125, [], "Gurney-inspired hidden island where humans and dinosaurs coexist.")
      ]
    },
    {
      id: "fun-talking-animal",
      category: "party",
      scoringMode: "hybrid",
      text: "Name a movie where an animal talks (animated or live-action)",
      answers: [
        a("The Lion King", 10, 61900, ["Lion King"]),
        a("Finding Nemo", 10, 57400),
        a("Shrek", 10, 53800),
        a("Zootopia", 10, 49200, ["Zootropolis"]),
        a("Ratatouille", 10, 45900),
        a("Toy Story", 30, 21400),
        a("Kung Fu Panda", 30, 19800),
        a("Paddington", 30, 18200),
        a("Ted", 30, 16900),
        a("Babe", 30, 15400),
        a("Garfield", 30, 13900),
        a("Guardians of the Galaxy", 60, 6100),
        a("Stuart Little", 60, 5400),
        a("Alvin and the Chipmunks", 60, 4700),
        a("Dr. Dolittle", 60, 4200, ["Doctor Dolittle"]),
        a("Charlotte's Web", 60, 3800),
        a("The Jungle Book", 60, 3400),
        a("Fantastic Mr. Fox", 60, 2900),
        a("The Fox and the Hound", 85, 810, [], "1981 Disney tearjerker about Tod and Copper."),
        a("Secret of NIMH", 85, 740, ["The Secret of NIMH"], "Don Bluth's lush 1982 animated mouse adventure."),
        a("The Mitchells vs. the Machines", 85, 670, [], "Features Monchi the pug eventually speaking via voice translator."),
        a("Milo & Otis", 85, 590, ["The Adventures of Milo and Otis"], "1986 live-action cat-and-pug cross-country narration favorite."),
        a("Cats Don't Dance", 100, 185, [], "1997 Gene Kelly-choreographed animated musical about Danny the cat in Hollywood."),
        a("A Talking Cat!?!", 100, 150, [], "Notorious 2013 low-budget family comedy voiced by Eric Roberts."),
        a("Babe: Pig in the City", 100, 125, [], "George Miller's darkly inventive 1998 urban follow-up.")
      ]
    },
    {
      id: "fun-wedding",
      category: "party",
      scoringMode: "hybrid",
      text: "Name a movie featuring a memorable wedding (or wedding disaster)",
      answers: [
        a("Bridesmaids", 10, 56400),
        a("Wedding Crashers", 10, 51200),
        a("The Godfather", 10, 46900, ["Godfather"]),
        a("Mamma Mia!", 10, 42800, ["Mamma Mia"]),
        a("My Big Fat Greek Wedding", 10, 39600),
        a("27 Dresses", 30, 21200, ["Twenty Seven Dresses"]),
        a("The Wedding Singer", 30, 19400),
        a("The Hangover", 30, 17900),
        a("Crazy Rich Asians", 30, 16500),
        a("Father of the Bride", 30, 15100),
        a("Shrek", 30, 13600),
        a("Palm Springs", 60, 5800),
        a("Bride Wars", 60, 5100),
        a("Four Weddings and a Funeral", 60, 4600),
        a("The Princess Bride", 60, 4100),
        a("Kill Bill: Volume 1", 60, 3600, ["Kill Bill Vol 1"]),
        a("Runaway Bride", 60, 3100),
        a("The Graduate", 60, 2700),
        a("Rachel Getting Married", 85, 810, [], "Jonathan Demme's 2008 family wedding drama starring Anne Hathaway."),
        a("Monsoon Wedding", 85, 740, [], "Mira Nair's vibrant 2001 Golden Lion-winning Delhi Punjabi wedding comedy-drama."),
        a("Melancholia", 85, 670, [], "Lars von Trier's 2011 apocalypse wedding reception starring Kirsten Dunst."),
        a("Muriel's Wedding", 85, 590, [], "1994 Australian ABBA-fueled comedy-drama starring Toni Collette."),
        a("Ready or Not", 100, 185, [], "2019 wedding-night hide-and-seek horror comedy starring Samara Weaving."),
        a("REC 3: Genesis", 100, 150, ["[REC] 3: Genesis"], "2012 Spanish zombie outbreak crashing a daytime wedding reception."),
        a("The Philadelphia Story", 100, 125, [], "George Cukor's razor-sharp 1940 society wedding screwball classic.")
      ]
    },
    {
      id: "fun-con-artist",
      category: "party",
      scoringMode: "hybrid",
      text: "Name a movie about a con artist, scam, or elaborate fake identity",
      answers: [
        a("Catch Me If You Can", 10, 59800),
        a("Ocean's Eleven", 10, 53400, ["Oceans Eleven", "Oceans 11"]),
        a("The Wolf of Wall Street", 10, 48900),
        a("Now You See Me", 10, 44600),
        a("Parasite", 10, 41200),
        a("The Sting", 30, 20600),
        a("American Hustle", 30, 18900),
        a("Focus", 30, 17200),
        a("The Talented Mr. Ripley", 30, 15800),
        a("Saltburn", 30, 14100),
        a("Mrs. Doubtfire", 30, 12800),
        a("Dirty Rotten Scoundrels", 60, 5800),
        a("Matchstick Men", 60, 5100),
        a("Paper Moon", 60, 4400),
        a("School of Rock", 60, 3900),
        a("The Brothers Bloom", 60, 3300),
        a("I Care a Lot", 60, 2800),
        a("The Handmaiden", 85, 820, [], "Park Chan-wook's 2016 three-part Korean con thriller."),
        a("House of Games", 85, 750, [], "David Mamet's 1987 directorial debut about a poker confidence ring."),
        a("Nine Queens", 85, 680, ["Nueve Reinas"], "2000 Argentine street-con thriller about forged stamps."),
        a("The Spanish Prisoner", 85, 610, [], "1997 Mamet corporate-espionage puzzle starring Campbell Scott and Steve Martin."),
        a("The Grifters", 100, 185, [], "Stephen Frears's 1990 neo-noir with Anjelica Huston, John Cusack, and Annette Bening."),
        a("Diggstown", 100, 150, [], "1992 boxing-town ten-man bet con starring James Woods and Louis Gossett Jr."),
        a("F for Fake", 100, 125, [], "Orson Welles's 1973 playful essay film on art forger Elmyr de Hory.")
      ]
    },
    {
      id: "fun-single-day",
      category: "party",
      scoringMode: "hybrid",
      text: "Name a movie whose plot happens in a single day or night",
      answers: [
        a("Ferris Bueller's Day Off", 10, 56800, ["Ferris Bueller"]),
        a("The Breakfast Club", 10, 52400, ["Breakfast Club"]),
        a("Superbad", 10, 48900),
        a("Groundhog Day", 10, 44100),
        a("12 Angry Men", 10, 40600, ["Twelve Angry Men"]),
        a("Training Day", 30, 21200),
        a("Friday", 30, 19800),
        a("Die Hard", 30, 18400),
        a("Dazed and Confused", 30, 16900),
        a("Before Sunrise", 30, 15200),
        a("Collateral", 30, 13800),
        a("Do the Right Thing", 60, 6100),
        a("After Hours", 60, 5400),
        a("Dog Day Afternoon", 60, 4700),
        a("Clerks", 60, 4100),
        a("Good Time", 60, 3500),
        a("1917", 60, 3100),
        a("American Graffiti", 60, 2700),
        a("Run Lola Run", 85, 810, [], "20-minute real-time Berlin dash repeated three ways."),
        a("Locke", 85, 740, [], "85 real-time minutes inside one BMW driving toward London."),
        a("La Haine", 85, 680, [], "Follows 20 hours in a Parisian housing project after a night of unrest."),
        a("Victoria", 85, 610, [], "2015 Berlin heist thriller filmed in one uninterrupted 138-minute single take."),
        a("Cleo from 5 to 7", 100, 185, ["Cléo from 5 to 7"], "Agnes Varda's 1962 French New Wave afternoon waiting on test results."),
        a("Shiva Baby", 100, 150, [], "Emma Seligman's 2020 panic-attack comedy inside one Brooklyn shiva."),
        a("Night on Earth", 100, 125, [], "Jim Jarmusch's 1991 anthology following five nocturnal taxi rides simultaneously.")
      ]
    },
    {
      id: "fun-school-college",
      category: "party",
      scoringMode: "hybrid",
      text: "Name a movie about college life, boarding school, or a legendary teacher",
      answers: [
        a("Dead Poets Society", 10, 58400),
        a("Good Will Hunting", 10, 53200),
        a("Monsters University", 10, 47900),
        a("Legally Blonde", 10, 44100),
        a("School of Rock", 10, 40800),
        a("Animal House", 30, 20600),
        a("Whiplash", 30, 18900),
        a("21 Jump Street", 30, 17400),
        a("The Holdovers", 30, 15900),
        a("Pitch Perfect", 30, 14600),
        a("Stand and Deliver", 30, 13100),
        a("Matilda", 60, 5700),
        a("Freedom Writers", 60, 4900),
        a("Mona Lisa Smile", 60, 4200),
        a("October Sky", 60, 3600),
        a("Everybody Wants Some!!", 60, 3100, ["Everybody Wants Some"]),
        a("Goodbye, Mr. Chips", 60, 2600),
        a("Rushmore", 85, 810, [], "Wes Anderson's 1998 eccentric prep-school comedy starring Jason Schwartzman."),
        a("The Prime of Miss Jean Brodie", 85, 730, [], "1969 Oscar winner starring Maggie Smith at a 1930s Edinburgh girls' school."),
        a("Dangerous Minds", 85, 660, [], "1995 high school drama starring Michelle Pfeiffer set to 'Gangsta's Paradise'."),
        a("PCU", 85, 590, [], "1994 Port Chester University campus comedy starring Jeremy Piven and David Spade."),
        a("Real Genius", 100, 185, [], "1985 Caltech-inspired laser prodigy comedy starring Val Kilmer."),
        a("To Sir, with Love", 100, 155, [], "Sidney Poitier's beloved 1967 East End London classroom drama."),
        a("Kicking and Screaming", 100, 130, [], "Noah Baumbach's 1995 post-graduation inertia comedy about lingering on campus.")
      ]
    },
    {
      id: "fun-food-cooking",
      category: "party",
      scoringMode: "hybrid",
      text: "Name a movie centered on food, cooking, or a restaurant",
      answers: [
        a("Ratatouille", 10, 62400),
        a("Chef", 10, 51800),
        a("The Menu", 10, 47600),
        a("Willy Wonka & the Chocolate Factory", 10, 43400, ["Willy Wonka", "Charlie and the Chocolate Factory"]),
        a("Cloudy with a Chance of Meatballs", 10, 38900),
        a("Julie & Julia", 30, 20400, ["Julie and Julia"]),
        a("Burnt", 30, 18100),
        a("Waitress", 30, 16500),
        a("Chocolat", 30, 14900),
        a("The Hundred-Foot Journey", 30, 13400, ["Hundred Foot Journey"]),
        a("My Big Fat Greek Wedding", 30, 11800),
        a("Sausage Party", 60, 5600),
        a("Harold & Kumar Go to White Castle", 60, 4800, ["Harold and Kumar Go to White Castle"]),
        a("Jiro Dreams of Sushi", 60, 4200),
        a("The Platform", 60, 3700),
        a("Big Night", 60, 3100),
        a("Mystic Pizza", 60, 2600),
        a("Babette's Feast", 85, 810, [], "1987 Danish Oscar-winning fable about a Paris chef cooking for an austere village."),
        a("Eat Drink Man Woman", 85, 740, [], "Ang Lee's 1994 Taipei master-chef Sunday-dinner family drama."),
        a("Boiling Point", 85, 670, [], "2021 single-take London kitchen meltdown starring Stephen Graham."),
        a("Pig", 85, 590, [], "2021 Portland culinary-soul drama starring Nicolas Cage searching for his truffle pig."),
        a("Tampopo", 100, 185, [], "Juzo Itami's 1985 Japanese 'ramen western' about crafting the perfect noodle bowl."),
        a("Like Water for Chocolate", 100, 150, [], "1992 Mexican magical-realist romance where emotions infuse every dish."),
        a("The Taste of Things", 100, 125, ["La Passion de Dodin Bouffant"], "Tran Anh Hung's 2023 Cannes Best Director French culinary romance.")
      ]
    },
    {
      id: "fun-survival",
      category: "party",
      scoringMode: "hybrid",
      text: "Name a movie about surviving in the wilderness, desert, or stranded alone",
      answers: [
        a("Cast Away", 10, 61200),
        a("The Martian", 10, 55800),
        a("The Revenant", 10, 49400),
        a("Life of Pi", 10, 45600),
        a("127 Hours", 10, 41200),
        a("Into the Wild", 30, 21200),
        a("The Grey", 30, 18900),
        a("Gravity", 30, 17400),
        a("Society of the Snow", 30, 15800),
        a("Alive", 30, 14100),
        a("Swiss Army Man", 30, 12600),
        a("All Is Lost", 60, 5700),
        a("The Shallows", 60, 4900),
        a("Arctic", 60, 4200),
        a("Jungle", 60, 3600),
        a("Touch of the Void", 60, 3100, ["Touching the Void"]),
        a("Jeremiah Johnson", 60, 2700),
        a("The Edge", 85, 810, [], "1997 Alaskan bear-survival showdown starring Anthony Hopkins and Alec Baldwin."),
        a("Walkabout", 85, 740, [], "Nicolas Roeg's 1971 Australian Outback survival odyssey."),
        a("Rescue Dawn", 85, 660, [], "Werner Herzog's 2006 jungle-escape drama starring Christian Bale."),
        a("Rabbit-Proof Fence", 85, 590, [], "2002 Australian 1,500-mile desert trek based on a true story."),
        a("Hell in the Pacific", 100, 185, [], "John Boorman's 1968 two-man desert-island standoff with Lee Marvin and Toshiro Mifune."),
        a("Flight of the Phoenix", 100, 155, ["The Flight of the Phoenix"], "1965 Sahara plane-crash crew rebuilding a flyable aircraft from wreckage."),
        a("Kon-Tiki", 100, 130, ["Kon Tiki"], "2012 Norwegian true-story balsa-raft Pacific crossing nominated for an Oscar.")
      ]
    },
    {
      id: "tv-sitcoms",
      category: "tv",
      scoringMode: "hybrid",
      text: "Name a classic or modern TV sitcom",
      answers: [
        a("Friends", 10, 62400),
        a("The Office", 10, 60800, ["Office"]),
        a("Seinfeld", 10, 54200),
        a("Modern Family", 10, 49600),
        a("How I Met Your Mother", 10, 46800, ["HIMYM"]),
        a("Parks and Recreation", 30, 21400, ["Parks and Rec"]),
        a("Brooklyn Nine-Nine", 30, 20200, ["Brooklyn 99", "B99"]),
        a("Community", 30, 18900),
        a("It's Always Sunny in Philadelphia", 30, 17400, ["Always Sunny"]),
        a("Schitt's Creek", 30, 16100, ["Schitts Creek"]),
        a("Abbott Elementary", 30, 14600),
        a("Arrested Development", 60, 6100),
        a("30 Rock", 60, 5600, ["Thirty Rock"]),
        a("The Good Place", 60, 5100),
        a("Curb Your Enthusiasm", 60, 4700),
        a("Frasier", 60, 4200),
        a("Cheers", 60, 3800),
        a("Scrubs", 60, 3400),
        a("New Girl", 60, 2900),
        a("Peep Show", 85, 810, [], "Cult 2003 British POV sitcom starring David Mitchell and Robert Webb."),
        a("Derry Girls", 85, 740, [], "Critically acclaimed 1990s Northern Ireland teen sitcom by Lisa McGee."),
        a("Party Down", 85, 620, [], "LA catering-crew comedy starring Adam Scott and Lizzy Caplan."),
        a("Better Off Ted", 100, 185, [], "Satirical 2009 workplace comedy set inside amoral megacorp Veridian Dynamics."),
        a("Garth Marenghi's Darkplace", 100, 145, ["Darkplace"], "2004 British horror-hospital parody posing as a lost 1980s cult series.")
      ]
    },
    {
      id: "tv-animated",
      category: "tv",
      scoringMode: "hybrid",
      text: "Name an animated TV series or cartoon (kids or adult)",
      answers: [
        a("The Simpsons", 10, 63200, ["Simpsons"]),
        a("SpongeBob SquarePants", 10, 61400, ["SpongeBob"]),
        a("Avatar: The Last Airbender", 10, 54800, ["Avatar Last Airbender", "ATLA"]),
        a("Rick and Morty", 10, 51200),
        a("South Park", 10, 48600),
        a("Family Guy", 30, 21900),
        a("Gravity Falls", 30, 20100),
        a("Adventure Time", 30, 18800),
        a("Futurama", 30, 17200),
        a("Bob's Burgers", 30, 15900),
        a("Bluey", 30, 14800),
        a("Batman: The Animated Series", 60, 5900, ["Batman Animated Series"]),
        a("BoJack Horseman", 60, 5400),
        a("Phineas and Ferb", 60, 4800),
        a("Regular Show", 60, 4300),
        a("Arcane", 60, 3900),
        a("Scooby-Doo, Where Are You!", 60, 3500, ["Scooby Doo", "Scooby-Doo"]),
        a("Steven Universe", 60, 2900),
        a("Over the Garden Wall", 85, 820, [], "Cartoon Network's 2014 autumnal 10-part miniseries with Elijah Wood."),
        a("Samurai Jack", 85, 760, [], "Genndy Tartakovsky's stylized 2001 time-displaced warrior saga."),
        a("The Venture Bros.", 85, 670, ["Venture Bros"], "Adult Swim's razor-sharp 2003 Jonny Quest and spy parody."),
        a("Primal", 85, 590, [], "Dialogue-free prehistoric survival series created by Genndy Tartakovsky."),
        a("Home Movies", 100, 180, [], "Brendon Small and Loren Bouchard's improvisational 1999 cult cartoon."),
        a("Infinity Train", 100, 145, [], "Anthology sci-fi mystery aboard a desert train of glowing puzzle cars.")
      ]
    },
    {
      id: "tv-drama",
      category: "tv",
      scoringMode: "hybrid",
      text: "Name a prestige TV drama series",
      answers: [
        a("Breaking Bad", 10, 64100),
        a("Game of Thrones", 10, 61800, ["GOT"]),
        a("Stranger Things", 10, 57200),
        a("The Sopranos", 10, 51400, ["Sopranos"]),
        a("Better Call Saul", 10, 46800),
        a("Succession", 30, 21400),
        a("The Last of Us", 30, 19800, ["Last of Us"]),
        a("The Wire", 30, 18400, ["Wire"]),
        a("Mad Men", 30, 16900),
        a("Lost", 30, 15200),
        a("The Bear", 30, 13800),
        a("Severance", 60, 6200),
        a("Chernobyl", 60, 5600),
        a("True Detective", 60, 5100),
        a("The Crown", 60, 4500),
        a("Fargo", 60, 4100),
        a("Peaky Blinders", 60, 3600),
        a("Twin Peaks", 60, 3100),
        a("Mr. Robot", 85, 830, ["Mr Robot"], "Sam Esmail's hacker thriller starring Rami Malek as Elliot Alderson."),
        a("The Leftovers", 85, 760, [], "Damon Lindelof's haunting HBO drama after 2% of humanity vanishes."),
        a("Deadwood", 85, 690, [], "David Milch's Shakespearean South Dakota gold-camp drama."),
        a("Halt and Catch Fire", 100, 190, [], "AMC's four-season 1980s–90s PC and early-web character drama."),
        a("Rectify", 100, 155, [], "Slow-burn Georgia drama about a man released after 19 years on death row."),
        a("Patriot", 100, 130, [], "Dryly comic espionage drama starring Michael Dorman as folk-singing spy John Tavner.")
      ]
    },
    {
      id: "tv-anime",
      category: "tv",
      scoringMode: "hybrid",
      text: "Name a famous anime series",
      answers: [
        a("Naruto", 10, 61200, ["Naruto Shippuden"]),
        a("Attack on Titan", 10, 58400, ["Shingeki no Kyojin", "AOT"]),
        a("One Piece", 10, 56900),
        a("Dragon Ball Z", 10, 54100, ["DBZ", "Dragon Ball"]),
        a("Death Note", 10, 49800),
        a("Demon Slayer", 30, 21800, ["Kimetsu no Yaiba"]),
        a("Pokemon", 30, 20400, ["Pokémon"]),
        a("Jujutsu Kaisen", 30, 19100, ["JJK"]),
        a("My Hero Academia", 30, 17600, ["Boku no Hero Academia", "MHA"]),
        a("Fullmetal Alchemist: Brotherhood", 30, 16200, ["Fullmetal Alchemist", "FMAB"]),
        a("Hunter x Hunter", 30, 14800),
        a("Cowboy Bebop", 60, 6100),
        a("Sailor Moon", 60, 5400),
        a("Bleach", 60, 4900),
        a("Chainsaw Man", 60, 4400),
        a("Neon Genesis Evangelion", 60, 3900, ["Evangelion"]),
        a("Spy x Family", 60, 3400),
        a("Mob Psycho 100", 60, 2900),
        a("Steins;Gate", 85, 820, ["Steins Gate"], "2011 microwave-time-travel thriller adapted from 5pb.'s visual novel."),
        a("Vinland Saga", 85, 760, [], "Makoto Yukimura's Viking revenge-and-pacifism historical epic."),
        a("Monster", 85, 680, [], "Naoki Urasawa's 74-episode Berlin psychological thriller starring Dr. Tenma."),
        a("Samurai Champloo", 85, 610, [], "Shinichiro Watanabe's 2004 hip-hop Edo period road series."),
        a("Mushishi", 100, 185, [], "Serene supernatural anthology following wandering researcher Ginko."),
        a("Odd Taxi", 100, 150, [], "2021 tight-knit Tokyo crime mystery told with anthropomorphic animal characters.")
      ]
    },
    {
      id: "tv-reality",
      category: "tv",
      scoringMode: "hybrid",
      text: "Name a reality TV or competition show",
      answers: [
        a("Survivor", 10, 59400),
        a("American Idol", 10, 54200),
        a("The Bachelor", 10, 49800, ["The Bachelorette"]),
        a("RuPaul's Drag Race", 10, 46200, ["Drag Race"]),
        a("Keeping Up with the Kardashians", 10, 42900, ["KUWTK"]),
        a("MasterChef", 30, 21200),
        a("The Great British Bake Off", 30, 19600, ["Great British Baking Show", "GBBO"]),
        a("Shark Tank", 30, 18100),
        a("Big Brother", 30, 16500),
        a("The Voice", 30, 15200),
        a("Love Island", 30, 13900),
        a("The Amazing Race", 60, 5800),
        a("Hell's Kitchen", 60, 5100),
        a("Top Chef", 60, 4600),
        a("Love Is Blind", 60, 4100),
        a("Project Runway", 60, 3500),
        a("The Traitors", 60, 3100, ["Traitors"]),
        a("Queer Eye", 60, 2700),
        a("Taskmaster", 85, 820, [], "Greg Davies and Alex Horne's gloriously absurd British comedy task show."),
        a("Alone", 85, 740, [], "Self-filmed wilderness endurance competition with zero camera crew."),
        a("Physical: 100", 85, 670, ["Physical 100"], "South Korean Netflix tournament testing 100 elite athletes."),
        a("Forged in Fire", 85, 590, [], "History Channel bladesmithing competition culminating in historical weapons."),
        a("The Mole", 100, 185, [], "Saboteur-hunting adventure race revived globally by Netflix."),
        a("The Joe Schmo Show", 100, 145, [], "2003 hoax reality parody where every contestant except one was an actor.")
      ]
    },
    {
      id: "tv-scifi-fantasy",
      category: "tv",
      scoringMode: "hybrid",
      text: "Name a sci-fi or fantasy TV series",
      answers: [
        a("Stranger Things", 10, 61200),
        a("Game of Thrones", 10, 58900),
        a("The Mandalorian", 10, 52400, ["Mandalorian"]),
        a("Doctor Who", 10, 47800),
        a("Black Mirror", 10, 44200),
        a("The Witcher", 30, 21200, ["Witcher"]),
        a("The Boys", 30, 19800, ["Boys"]),
        a("Severance", 30, 18100),
        a("Star Trek: The Next Generation", 30, 16400, ["Star Trek TNG", "Star Trek"]),
        a("The X-Files", 30, 14900, ["X Files", "X-Files"]),
        a("Westworld", 30, 13400),
        a("Buffy the Vampire Slayer", 60, 5900, ["Buffy"]),
        a("Dark", 60, 5200),
        a("Andor", 60, 4700),
        a("The Expanse", 60, 4100),
        a("Battlestar Galactica", 60, 3600),
        a("Firefly", 60, 3100),
        a("Silo", 60, 2700),
        a("Fringe", 85, 810, [], "J.J. Abrams's parallel-universe FBI science division starring Anna Torv and John Noble."),
        a("Orphan Black", 85, 730, [], "Tatiana Maslany plays over a dozen distinct clones."),
        a("Babylon 5", 85, 660, [], "1993 five-year pre-plotted space-station diplomacy saga."),
        a("Farscape", 100, 185, [], "Jim Henson Creature Shop's wild 1999 living-ship sci-fi cult favorite."),
        a("Counterpart", 100, 150, [], "J.K. Simmons stars as two cold-war versions of himself in parallel Berlins."),
        a("Dirk Gently's Holistic Detective Agency", 100, 125, [], "Max Landis and Samuel Barnett's hyper-connected Douglas Adams adaptation.")
      ]
    },
    {
      id: "mus-bands",
      category: "music",
      scoringMode: "hybrid",
      text: "Name a legendary rock, pop, or indie band",
      answers: [
        a("The Beatles", 10, 64200, ["Beatles"]),
        a("Queen", 10, 60800),
        a("Nirvana", 10, 56400),
        a("Pink Floyd", 10, 51900),
        a("Coldplay", 10, 48200),
        a("Fleetwood Mac", 30, 21800),
        a("Led Zeppelin", 30, 20200),
        a("The Rolling Stones", 30, 18900, ["Rolling Stones"]),
        a("Metallica", 30, 17400),
        a("Radiohead", 30, 16100),
        a("Green Day", 30, 14600),
        a("Linkin Park", 60, 6200),
        a("Arctic Monkeys", 60, 5700),
        a("AC/DC", 60, 5100, ["ACDC"]),
        a("Red Hot Chili Peppers", 60, 4600, ["RHCP"]),
        a("Daft Punk", 60, 4100),
        a("Tame Impala", 60, 3600),
        a("The Strokes", 60, 3200),
        a("Paramore", 60, 2800),
        a("Talking Heads", 85, 830, [], "David Byrne's New Wave art-rock pioneers behind 'Stop Making Sense'."),
        a("The Smiths", 85, 760, [], "Manchester 1980s indie giants led by Morrissey and Johnny Marr."),
        a("Pixies", 85, 690, [], "Boston quiet-loud alt-rock trailblazers behind 'Doolittle'."),
        a("King Gizzard & the Lizard Wizard", 100, 190, ["King Gizzard"], "Prolific Australian psychedelic rockers with 25+ studio albums."),
        a("Cocteau Twins", 100, 155, [], "Scottish dream-pop innovators famous for Elizabeth Fraser's ethereal vocals."),
        a("Ween", 100, 130, [], "Genre-hopping cult duo Dean and Gene Ween behind 'The Mollusk'.")
      ]
    },
    {
      id: "mus-solo-artists",
      category: "music",
      scoringMode: "hybrid",
      text: "Name a famous solo pop, R&B, or country singer",
      answers: [
        a("Taylor Swift", 10, 64800),
        a("Michael Jackson", 10, 61900),
        a("Beyoncé", 10, 57800, ["Beyonce"]),
        a("The Weeknd", 10, 53400, ["Weeknd"]),
        a("Adele", 10, 49200),
        a("Billie Eilish", 30, 21900),
        a("Bruno Mars", 30, 20400),
        a("Rihanna", 30, 18900),
        a("Lady Gaga", 30, 17400),
        a("Ariana Grande", 30, 16100),
        a("Elvis Presley", 30, 14800, ["Elvis"]),
        a("Madonna", 60, 6100),
        a("Frank Ocean", 60, 5600),
        a("SZA", 60, 5100),
        a("Prince", 60, 4600),
        a("David Bowie", 60, 4100),
        a("Lana Del Rey", 60, 3600),
        a("Dolly Parton", 60, 3100),
        a("Stevie Wonder", 60, 2700),
        a("Johnny Cash", 85, 830, [], "The Man in Black, famous for 'At Folsom Prison' and 'Ring of Fire'."),
        a("Charli XCX", 85, 760, [], "Hyperpop and club-pop auteur behind 'Brat' and 'Pop 2'."),
        a("Kate Bush", 85, 690, [], "Art-pop visionary behind 'Hounds of Love' and 'Wuthering Heights'."),
        a("Björk", 100, 190, ["Bjork"], "Icelandic avant-pop icon known for 'Homogenic' and 'Vespertine'."),
        a("Sade", 100, 155, [], "Smooth-soul collective fronted by Sade Adu, creators of 'Diamond Life'."),
        a("Fiona Apple", 100, 130, [], "Critically revered pianist-songwriter behind 'Tidal' and 'Fetch the Bolt Cutters'.")
      ]
    },
    {
      id: "mus-hiphop",
      category: "music",
      scoringMode: "hybrid",
      text: "Name a famous rapper or hip-hop group",
      answers: [
        a("Eminem", 10, 63400),
        a("Kendrick Lamar", 10, 60200),
        a("Drake", 10, 57800),
        a("Kanye West", 10, 53100, ["Ye"]),
        a("Snoop Dogg", 10, 48900),
        a("Tupac Shakur", 30, 21400, ["2Pac", "Tupac"]),
        a("Jay-Z", 30, 19800, ["Jay Z"]),
        a("Travis Scott", 30, 18400),
        a("Nicki Minaj", 30, 16900),
        a("Tyler, the Creator", 30, 15400, ["Tyler the Creator"]),
        a("OutKast", 30, 13900),
        a("Wu-Tang Clan", 60, 6100, ["Wu Tang Clan"]),
        a("The Notorious B.I.G.", 60, 5400, ["Biggie Smalls", "Biggie"]),
        a("J. Cole", 60, 4900, ["J Cole"]),
        a("Lil Wayne", 60, 4400),
        a("Nas", 60, 3900),
        a("50 Cent", 60, 3400),
        a("Beastie Boys", 60, 2900),
        a("MF DOOM", 85, 830, ["MF Doom"], "Metal-masked underground lyricist behind 'Madvillainy' and 'MM..FOOD'."),
        a("A Tribe Called Quest", 85, 760, ["Tribe Called Quest"], "1990s jazz-rap pioneers of 'The Low End Theory'."),
        a("Lauryn Hill", 85, 690, [], "Fugees voice and creator of Grammy-sweeping solo classic 'The Miseducation'."),
        a("Run the Jewels", 85, 610, ["RTJ"], "El-P and Killer Mike's hard-hitting rap duo."),
        a("J Dilla", 100, 190, [], "Detroit beatmaking legend revered for 2006's instrumental opus 'Donuts'."),
        a("JPEGMAFIA", 100, 150, [], "Experimental producer-rapper behind 'Veteran' and 'SCARING THE HOES'."),
        a("Del the Funky Homosapien", 100, 125, [], "Oakland sci-fi lyricist from Hieroglyphics and 'Deltron 3030'.")
      ]
    },
    {
      id: "mus-one-word-song",
      category: "music",
      scoringMode: "hybrid",
      text: "Name a hit song with a one-word title",
      answers: [
        a("Thriller", 10, 59400),
        a("Hello", 10, 55800),
        a("Happy", 10, 52100),
        a("Imagine", 10, 48600),
        a("Yesterday", 10, 44900),
        a("Umbrella", 30, 21200),
        a("Toxic", 30, 19800),
        a("Dreams", 30, 18400),
        a("Creep", 30, 16900),
        a("Wonderwall", 30, 15200),
        a("Hallelujah", 30, 13800),
        a("Respect", 60, 5900),
        a("Royals", 60, 5400),
        a("Zombie", 60, 4800),
        a("Shallow", 60, 4300),
        a("Chandelier", 60, 3800),
        a("Espresso", 60, 3400),
        a("Levitating", 60, 2900),
        a("Jolene", 85, 820, [], "Dolly Parton's 1973 pleading country classic covered across generations."),
        a("Superstition", 85, 760, [], "Stevie Wonder's 1972 clavinet funk landmark."),
        a("Paranoid", 85, 690, [], "Black Sabbath's blistering 1970 two-minute heavy metal anthem."),
        a("Vienna", 85, 620, [], "Billy Joel's 1977 'The Stranger' ballad about slowing down."),
        a("Teardrop", 100, 190, [], "Massive Attack's 1998 trip-hop centerpiece sung by Elizabeth Fraser."),
        a("Linger", 100, 155, [], "The Cranberries' 1993 breakout ballad driven by Dolores O'Riordan."),
        a("Sledgehammer", 100, 130, [], "Peter Gabriel's 1986 stop-motion-video chart topper.")
      ]
    },
    {
      id: "mus-classic-albums",
      category: "music",
      scoringMode: "hybrid",
      text: "Name a classic or iconic music album",
      answers: [
        a("Thriller", 10, 62900),
        a("Abbey Road", 10, 58400),
        a("The Dark Side of the Moon", 10, 54800, ["Dark Side of the Moon"]),
        a("Rumours", 10, 49600),
        a("Nevermind", 10, 46200),
        a("Back in Black", 30, 21200),
        a("Purple Rain", 30, 19600),
        a("1989", 30, 18100),
        a("Good Kid, M.A.A.D City", 30, 16800, ["Good Kid MAAD City", "GKMC"]),
        a("OK Computer", 30, 15400),
        a("To Pimp a Butterfly", 30, 14100, ["TPAB"]),
        a("Blonde", 60, 6100),
        a("Discovery", 60, 5400),
        a("Lemonade", 60, 4900),
        a("Random Access Memories", 60, 4400),
        a("Appetite for Destruction", 60, 3800),
        a("IGOR", 60, 3400),
        a("Pet Sounds", 60, 2900),
        a("The Miseducation of Lauryn Hill", 85, 820, ["Miseducation of Lauryn Hill"], "1998 landmark winning five Grammys including Album of the Year."),
        a("Songs in the Key of Life", 85, 760, [], "Stevie Wonder's sprawling 1976 double-LP masterpiece."),
        a("Kind of Blue", 85, 690, [], "Miles Davis's 1959 modal-jazz cornerstone with John Coltrane and Bill Evans."),
        a("In the Aeroplane Over the Sea", 100, 190, [], "Neutral Milk Hotel's 1998 surreal brass-soaked indie folk touchstone."),
        a("Loveless", 100, 155, [], "My Bloody Valentine's 1991 shoegaze guitar-wall milestone."),
        a("Madvillainy", 100, 130, [], "2004 underground rap masterwork uniting MF DOOM and Madlib.")
      ]
    },
    {
      id: "mus-screen-songs",
      category: "music",
      scoringMode: "hybrid",
      text: "Name a famous song from a movie or TV show",
      answers: [
        a("Let It Go", 10, 62400),
        a("My Heart Will Go On", 10, 57800),
        a("Eye of the Tiger", 10, 53200),
        a("Lose Yourself", 10, 49600),
        a("Shallow", 10, 45800),
        a("Sunflower", 30, 21400),
        a("Skyfall", 30, 19600),
        a("Stayin' Alive", 30, 18100, ["Staying Alive"]),
        a("Footloose", 30, 16500),
        a("All Star", 30, 15100),
        a("We Don't Talk About Bruno", 30, 13800),
        a("Ghostbusters", 60, 5900),
        a("Danger Zone", 60, 5200),
        a("Don't You (Forget About Me)", 60, 4700, ["Dont You Forget About Me"]),
        a("A Whole New World", 60, 4200),
        a("Kiss from a Rose", 60, 3600),
        a("Running Up That Hill", 60, 3100),
        a("Pure Imagination", 85, 810, [], "Gene Wilder's tender 1971 'Willy Wonka' Chocolate Room anthem."),
        a("Mrs. Robinson", 85, 740, [], "Simon & Garfunkel's 1967 classic written for Mike Nichols's 'The Graduate'."),
        a("The Rainbow Connection", 85, 680, ["Rainbow Connection"], "Kermit the Frog's banjo opening number in 'The Muppet Movie'."),
        a("Falling", 100, 185, [], "Julee Cruise and Angelo Badalamenti's dreamy 'Twin Peaks' vocal theme."),
        a("Nightcall", 100, 150, ["Kavinsky Nightcall"], "Kavinsky's 2010 synthwave opener cruising nighttime Los Angeles in 'Drive'.")
      ]
    },
    {
      id: "gam-nintendo",
      category: "games",
      scoringMode: "hybrid",
      text: "Name a Nintendo video game or franchise",
      answers: [
        a("Super Mario Bros.", 10, 63400, ["Mario", "Super Mario"]),
        a("Mario Kart 8", 10, 59800, ["Mario Kart"]),
        a("The Legend of Zelda: Breath of the Wild", 10, 55400, ["Breath of the Wild", "Zelda"]),
        a("Animal Crossing: New Horizons", 10, 51200, ["Animal Crossing"]),
        a("Super Smash Bros. Ultimate", 10, 48600, ["Super Smash Bros", "Smash Bros"]),
        a("Pokemon Red", 30, 21400, ["Pokemon", "Pokémon"]),
        a("Wii Sports", 30, 19800),
        a("Super Mario Odyssey", 30, 18200),
        a("Super Mario 64", 30, 16900),
        a("Splatoon", 30, 15100),
        a("Donkey Kong Country", 30, 13800, ["Donkey Kong"]),
        a("Metroid Prime", 60, 5900, ["Metroid"]),
        a("Kirby and the Forgotten Land", 60, 5200, ["Kirby"]),
        a("Luigi's Mansion", 60, 4600),
        a("Pikmin", 60, 4100),
        a("Fire Emblem: Three Houses", 60, 3500, ["Fire Emblem"]),
        a("Star Fox 64", 60, 3000, ["Star Fox"]),
        a("Paper Mario", 60, 2700),
        a("EarthBound", 85, 820, ["Mother 2"], "1994 quirky Americana RPG starring Ness that inspired 'Undertale'."),
        a("Xenoblade Chronicles", 85, 760, [], "Monolith Soft's sprawling sci-fi RPG set atop giant frozen titans."),
        a("F-Zero", 85, 680, [], "1990 futuristic anti-gravity racer introducing Captain Falcon."),
        a("Golden Sun", 100, 185, [], "Camelot's beloved 2001 Game Boy Advance Djinn-collecting RPG."),
        a("Chibi-Robo!", 100, 150, ["Chibi Robo"], "2005 GameCube cult adventure about a four-inch household helper robot."),
        a("Rhythm Heaven", 100, 130, ["Rhythm Paradise"], "Wacky microgame rhythm series produced by Japanese pop star Tsunku.")
      ]
    },
    {
      id: "gam-franchises",
      category: "games",
      scoringMode: "hybrid",
      text: "Name an iconic video game franchise",
      answers: [
        a("Minecraft", 10, 64100),
        a("Grand Theft Auto", 10, 61900, ["GTA"]),
        a("Call of Duty", 10, 58600, ["COD"]),
        a("Mario", 10, 56200, ["Super Mario"]),
        a("Pokemon", 10, 53400, ["Pokémon"]),
        a("Fortnite", 30, 21900),
        a("The Legend of Zelda", 30, 20600, ["Zelda"]),
        a("Halo", 30, 18900),
        a("Final Fantasy", 30, 17400),
        a("Sonic the Hedgehog", 30, 15900, ["Sonic"]),
        a("Resident Evil", 30, 14200),
        a("Assassin's Creed", 60, 6100, ["Assassins Creed"]),
        a("God of War", 60, 5500),
        a("The Elder Scrolls", 60, 4900, ["Elder Scrolls", "Skyrim"]),
        a("Fallout", 60, 4400),
        a("Street Fighter", 60, 3900),
        a("Metal Gear Solid", 60, 3400, ["Metal Gear"]),
        a("Dark Souls", 60, 2900),
        a("Half-Life", 85, 820, [], "Valve's silent-protagonist sci-fi shooter starring Gordon Freeman."),
        a("Mass Effect", 85, 760, [], "BioWare's Normandy space-opera RPG trilogy."),
        a("BioShock", 85, 690, [], "2007 underwater Art Deco dystopia in Rapture."),
        a("Silent Hill", 85, 620, [], "Konami's fog-drenched psychological survival-horror series."),
        a("Persona", 100, 190, [], "Atlus's stylish social-sim and demon-fusion RPG spinoff."),
        a("Chrono Trigger", 100, 155, [], "1995 Dream Team time-travel SNES RPG with Akira Toriyama art."),
        a("Deus Ex", 100, 130, [], "2000 cyberpunk immersive sim rewarding stealth, hacking, or dialogue.")
      ]
    },
    {
      id: "gam-characters",
      category: "games",
      scoringMode: "hybrid",
      text: "Name a famous video game character",
      answers: [
        a("Mario", 10, 64600),
        a("Pikachu", 10, 61800),
        a("Sonic the Hedgehog", 10, 57900, ["Sonic"]),
        a("Link", 10, 53400),
        a("Pac-Man", 10, 49200, ["PacMan"]),
        a("Steve", 30, 21400),
        a("Kratos", 30, 19800),
        a("Master Chief", 30, 18400),
        a("Luigi", 30, 16900),
        a("Lara Croft", 30, 15400),
        a("Donkey Kong", 30, 13900),
        a("Kirby", 60, 6100),
        a("Bowser", 60, 5400),
        a("Princess Peach", 60, 4900, ["Peach"]),
        a("Cloud Strife", 60, 4400, ["Cloud"]),
        a("Geralt of Rivia", 60, 3900, ["Geralt"]),
        a("Arthur Morgan", 60, 3400),
        a("Solid Snake", 60, 2900, ["Snake"]),
        a("Samus Aran", 85, 820, ["Samus"], "Nintendo's bounty hunter hero whose gender reveal shocked 1986 NES players."),
        a("GLaDOS", 85, 760, [], "Portal's darkly sarcastic AI testing administrator voiced by Ellen McLain."),
        a("Sans", 85, 690, [], "'Undertale' pun-loving skeleton hiding one of gaming's toughest boss fights."),
        a("Ellie", 85, 610, [], "Survivor protagonist of Naughty Dog's 'The Last of Us'."),
        a("Kiryu Kazuma", 100, 185, ["Kazuma Kiryu"], "The Dragon of Dojima across SEGA's 'Yakuza / Like a Dragon' series."),
        a("Vivi Ornitier", 100, 150, ["Vivi"], "Timid black mage at the philosophical heart of 'Final Fantasy IX'.")
      ]
    },
    {
      id: "gam-indie",
      category: "games",
      scoringMode: "hybrid",
      text: "Name a beloved indie video game",
      answers: [
        a("Minecraft", 10, 62800),
        a("Among Us", 10, 57400),
        a("Stardew Valley", 10, 53200),
        a("Undertale", 10, 49600),
        a("Hollow Knight", 10, 45800),
        a("Cuphead", 30, 21200),
        a("Hades", 30, 19800),
        a("Terraria", 30, 18200),
        a("Celeste", 30, 16500),
        a("Balatro", 30, 14900),
        a("Five Nights at Freddy's", 30, 13400, ["FNAF"]),
        a("Shovel Knight", 60, 5800),
        a("Slay the Spire", 60, 5100),
        a("Subnautica", 60, 4500),
        a("Dead Cells", 60, 3900),
        a("Hotline Miami", 60, 3400),
        a("Disco Elysium", 60, 2900),
        a("Outer Wilds", 85, 830, [], "Mobius Digital's 22-minute solar-system archaeological time-loop mystery."),
        a("Return of the Obra Dinn", 85, 760, ["Obra Dinn"], "Lucas Pope's 1-bit maritime insurance-detective puzzle aboard a ghost ship."),
        a("Tunic", 85, 670, [], "Isometric fox adventure hidden inside an unreadable manual."),
        a("Baba Is You", 85, 590, [], "Mind-bending block-pushing puzzle where every rule can be rewritten."),
        a("Kentucky Route Zero", 100, 185, [], "Seven-year magical-realist anthology driving a secret underground highway."),
        a("Cave Story", 100, 150, ["Doukutsu Monogatari"], "Studio Pixel's 2004 solo-developed freeware platformer that sparked the indie boom.")
      ]
    },
    {
      id: "gam-multiplayer",
      category: "games",
      scoringMode: "hybrid",
      text: "Name a popular multiplayer or party video game",
      answers: [
        a("Fortnite", 10, 64200),
        a("Minecraft", 10, 61400),
        a("Among Us", 10, 56900),
        a("Roblox", 10, 53400),
        a("Mario Kart 8", 10, 49800, ["Mario Kart"]),
        a("Super Smash Bros.", 30, 21400, ["Smash Bros", "Super Smash Bros Ultimate"]),
        a("League of Legends", 30, 19800, ["LOL"]),
        a("Valorant", 30, 18100),
        a("Rocket League", 30, 16500),
        a("Counter-Strike", 30, 14900, ["CSGO", "CS2"]),
        a("Overwatch", 30, 13400, ["Overwatch 2"]),
        a("Mario Party", 60, 5900),
        a("Apex Legends", 60, 5200),
        a("Call of Duty: Warzone", 60, 4700, ["Warzone"]),
        a("Fall Guys", 60, 4100),
        a("Overcooked", 60, 3600, ["Overcooked 2"]),
        a("Helldivers 2", 60, 3100),
        a("It Takes Two", 60, 2700),
        a("Jackbox Party Pack", 85, 820, ["Jackbox", "Quiplash"], "Phone-browser couch party staples including Quiplash and Fibbage."),
        a("Lethal Company", 85, 750, [], "Four-player proximity-chat scrap-scavenging phenomenon by Zeekerss."),
        a("Left 4 Dead 2", 85, 680, ["Left 4 Dead"], "Valve's co-op AI-Director zombie-survival shooter."),
        a("TowerFall", 100, 185, ["TowerFall Ascension"], "Matt Thorson's lightning-fast four-player couch archery brawler."),
        a("Keep Talking and Nobody Explodes", 100, 150, [], "Asymmetric bomb-defusal party game played with a printed paper manual.")
      ]
    },
    {
      id: "gam-rpg-openworld",
      category: "games",
      scoringMode: "hybrid",
      text: "Name an open-world or RPG video game",
      answers: [
        a("The Elder Scrolls V: Skyrim", 10, 62800, ["Skyrim"]),
        a("Grand Theft Auto V", 10, 60400, ["GTA V", "GTA 5"]),
        a("Red Dead Redemption 2", 10, 56200, ["RDR2"]),
        a("Elden Ring", 10, 51900),
        a("The Witcher 3: Wild Hunt", 10, 47800, ["Witcher 3", "The Witcher 3"]),
        a("The Legend of Zelda: Breath of the Wild", 30, 21400, ["Breath of the Wild", "Tears of the Kingdom"]),
        a("Cyberpunk 2077", 30, 19800),
        a("Baldur's Gate 3", 30, 18400, ["BG3"]),
        a("Fallout: New Vegas", 30, 16500, ["Fallout New Vegas", "Fallout 4"]),
        a("Final Fantasy VII", 30, 14900, ["FF7", "Final Fantasy 7"]),
        a("Persona 5", 30, 13400, ["Persona 5 Royal"]),
        a("Ghost of Tsushima", 60, 5900),
        a("Horizon Zero Dawn", 60, 5200),
        a("Mass Effect 2", 60, 4600),
        a("Assassin's Creed II", 60, 4100, ["Assassins Creed 2"]),
        a("Bloodborne", 60, 3600),
        a("Starfield", 60, 3100),
        a("Dragon Age: Origins", 85, 810, [], "BioWare's 2009 dark-fantasy RPG with six playable origin prologues."),
        a("Nier: Automata", 85, 740, ["NieR Automata"], "Yoko Taro and PlatinumGames's android existential action-RPG."),
        a("Morrowind", 85, 670, ["The Elder Scrolls III: Morrowind"], "2002 Bethesda open world famous for Vvardenfell's alien silt striders."),
        a("Planescape: Torment", 100, 185, [], "1999 philosophical Infinity Engine RPG opening inside the Mortuary."),
        a("Kenshi", 100, 145, [], "Unforgiving squad-based desert sandbox RPG built over 12 years by Lo-Fi Games.")
      ]
    },
    {
      id: "pop-fast-food",
      category: "pop-culture",
      scoringMode: "hybrid",
      text: "Name a fast-food chain or coffee shop",
      answers: [
        a("McDonald's", 10, 64900, ["McDonalds"]),
        a("Starbucks", 10, 61800),
        a("Chick-fil-A", 10, 56400, ["Chick fil A", "Chickfila"]),
        a("Taco Bell", 10, 52900),
        a("Wendy's", 10, 48600, ["Wendys"]),
        a("Burger King", 30, 21800),
        a("Subway", 30, 20200),
        a("KFC", 30, 18900, ["Kentucky Fried Chicken"]),
        a("Chipotle", 30, 17400),
        a("In-N-Out Burger", 30, 15900, ["In N Out"]),
        a("Dunkin'", 30, 14400, ["Dunkin Donuts", "Dunkin"]),
        a("Popeyes", 60, 6100),
        a("Five Guys", 60, 5400),
        a("Raising Cane's", 60, 4900, ["Raising Canes"]),
        a("Domino's", 60, 4300, ["Dominos"]),
        a("Panda Express", 60, 3800),
        a("Shake Shack", 60, 3300),
        a("Arby's", 60, 2900, ["Arbys"]),
        a("Whataburger", 85, 810, [], "Texas orange-and-white burger landmark operating since 1950."),
        a("Culver's", 85, 740, ["Culvers"], "Midwest ButterBurger and frozen-custard drive-in chain."),
        a("Tim Hortons", 85, 670, [], "Canadian coffee-and-Timbits institution founded in 1964."),
        a("Jollibee", 85, 590, [], "Filipino fast-food giant beloved for Chickenjoy and sweet spaghetti."),
        a("Waffle House", 100, 185, [], "24/7 Southern diner icon used informally to gauge storm severity."),
        a("Cook Out", 100, 145, [], "Southeastern drive-thru famous for 40+ milkshake flavors and trays.")
      ]
    },
    {
      id: "pop-snacks-candy",
      category: "pop-culture",
      scoringMode: "hybrid",
      text: "Name a snack, chip, or candy brand",
      answers: [
        a("Doritos", 10, 63400),
        a("Oreo", 10, 60200, ["Oreos"]),
        a("Lay's", 10, 55800, ["Lays"]),
        a("Reese's", 10, 51400, ["Reeses", "Reese's Peanut Butter Cups"]),
        a("M&M's", 10, 48200, ["M&Ms", "MMs"]),
        a("Snickers", 30, 21400),
        a("Cheetos", 30, 19800),
        a("Pringles", 30, 18400),
        a("Kit Kat", 30, 16900, ["KitKat"]),
        a("Skittles", 30, 15200),
        a("Goldfish", 30, 13800),
        a("Takis", 60, 5900),
        a("Twix", 60, 5300),
        a("Sour Patch Kids", 60, 4700),
        a("Cheez-It", 60, 4200, ["Cheez Its", "Cheez-Its"]),
        a("Starburst", 60, 3600),
        a("Haribo", 60, 3100),
        a("Ritz", 60, 2700),
        a("Pocky", 85, 810, [], "Glico's Japanese chocolate-dipped biscuit sticks launched in 1966."),
        a("Hi-Chew", 85, 740, ["Hi Chew"], "Morinaga's famously chewy Japanese fruit taffy."),
        a("Nerds", 85, 670, ["Nerds Gummy Clusters"], "Two-chamber crunchy tangy candy pebbles introduced in 1983."),
        a("Zapp's", 100, 185, ["Zapps", "Voodoo Chips"], "Louisiana kettle-cooked potato chips famous for Voodoo flavor."),
        a("Tim Tam", 100, 150, ["Tim Tams"], "Australian chocolate-malted biscuit celebrated for the 'Tim Tam Slam'.")
      ]
    },
    {
      id: "pop-board-games",
      category: "pop-culture",
      scoringMode: "hybrid",
      text: "Name a classic or modern board game or card game",
      answers: [
        a("Monopoly", 10, 64400),
        a("Uno", 10, 61200),
        a("Chess", 10, 56800),
        a("Scrabble", 10, 51400),
        a("Clue", 10, 46800, ["Cluedo"]),
        a("Catan", 30, 21400, ["Settlers of Catan"]),
        a("Risk", 30, 19600),
        a("Connect 4", 30, 18100, ["Connect Four"]),
        a("Checkers", 30, 16500),
        a("Sorry!", 30, 14900, ["Sorry"]),
        a("Battleship", 30, 13400),
        a("Cards Against Humanity", 60, 5900),
        a("Ticket to Ride", 60, 5200),
        a("Codenames", 60, 4600),
        a("Jenga", 60, 4100),
        a("Yahtzee", 60, 3600),
        a("Dungeons & Dragons", 60, 3100, ["D&D", "DnD"]),
        a("Candy Land", 60, 2700),
        a("Wingspan", 85, 820, [], "Elizabeth Hargrave's acclaimed bird-habitat engine builder."),
        a("Pandemic", 85, 760, [], "Cooperative globe-trotting board game fighting four simultaneous outbreaks."),
        a("Exploding Kittens", 85, 690, [], "2015 Russian-roulette card game by Elan Lee and The Oatmeal."),
        a("Azul", 85, 610, [], "2018 Spiel des Jahres winner drafting colorful Portuguese mosaic tiles."),
        a("Root", 100, 185, [], "Asymmetric woodland warfare game featuring cats, birds, and the Vagabond."),
        a("Twilight Imperium", 100, 145, [], "Epic 6–8 hour galactic-senate board game marathon.")
      ]
    },
    {
      id: "pop-in-pairs",
      category: "pop-culture",
      scoringMode: "hybrid",
      text: "Name something that comes in pairs",
      answers: [
        a("Socks", 10, 64600),
        a("Shoes", 10, 61900),
        a("Eyes", 10, 56200),
        a("Hands", 10, 51800),
        a("Gloves", 10, 47400),
        a("Ears", 30, 21200),
        a("Chopsticks", 30, 19600),
        a("Twins", 30, 18100),
        a("Glasses", 30, 16500),
        a("Earrings", 30, 14900),
        a("Scissors", 30, 13400),
        a("Lungs", 60, 5800),
        a("Skis", 60, 5100),
        a("Headphones", 60, 4600),
        a("Dice", 60, 4100),
        a("Wings", 60, 3500),
        a("AirPods", 60, 2900),
        a("Cufflinks", 85, 810, [], "Two-piece dress-shirt fasteners traditionally matched cleanly."),
        a("Bookends", 85, 740, [], "Weighted shelf supports flanking a row of hardcovers."),
        a("Roller Skates", 85, 670, [], "Quad boots worn two at a time at the rink."),
        a("Antlers", 85, 590, [], "Branched symmetrical headgear grown seasonally by deer and elk."),
        a("Castanets", 100, 185, [], "Paired Spanish hardwood shells clicked in flamenco rhythm."),
        a("Nostrils", 100, 150, [], "Twin breathing passages hiding right above your upper lip."),
        a("Pince-nez", 100, 125, ["Pince Nez"], "Classic armless spectacles pinching the bridge of the nose.")
      ]
    },
    {
      id: "pop-superheroes",
      category: "pop-culture",
      scoringMode: "hybrid",
      text: "Name a famous superhero or comic-book character",
      answers: [
        a("Spider-Man", 10, 65100, ["Spiderman"]),
        a("Batman", 10, 62800),
        a("Superman", 10, 58400),
        a("Iron Man", 10, 54900, ["Ironman"]),
        a("Captain America", 10, 51200),
        a("Wonder Woman", 30, 21400),
        a("Wolverine", 30, 19800),
        a("Thor", 30, 18400),
        a("The Hulk", 30, 16900, ["Hulk"]),
        a("Deadpool", 30, 15600),
        a("Black Panther", 30, 14100),
        a("The Flash", 60, 6100, ["Flash"]),
        a("Doctor Strange", 60, 5400, ["Dr Strange"]),
        a("Aquaman", 60, 4800),
        a("Ant-Man", 60, 4300, ["Antman"]),
        a("Daredevil", 60, 3800),
        a("Scarlet Witch", 60, 3400, ["Wanda Maximoff"]),
        a("Green Lantern", 60, 2900),
        a("Invincible", 85, 820, ["Mark Grayson"], "Robert Kirkman's animated/comic teenage Viltrumite hero."),
        a("Nightwing", 85, 760, ["Dick Grayson"], "Former first Robin patrolling Bludhaven in blue and black."),
        a("Hellboy", 85, 690, [], "Mike Mignola's Right Hand of Doom paranormal investigator."),
        a("Spawn", 85, 610, ["Al Simmons"], "Todd McFarlane's 1992 Image Comics caped hellspawn antihero."),
        a("Squirrel Girl", 100, 185, ["Doreen Green"], "Unbeatable Marvel hero who famously defeated Thanos and Doctor Doom."),
        a("Booster Gold", 100, 145, [], "25th-century glory-seeking DC time traveler with robot Skeets.")
      ]
    },
    {
      id: "pop-drinks-cereal",
      category: "pop-culture",
      scoringMode: "hybrid",
      text: "Name a famous soda, beverage, or breakfast cereal",
      answers: [
        a("Coca-Cola", 10, 64800, ["Coke"]),
        a("Pepsi", 10, 61200),
        a("Sprite", 10, 56900),
        a("Dr Pepper", 10, 52400, ["Dr. Pepper"]),
        a("Cheerios", 10, 48200),
        a("Mountain Dew", 30, 21400, ["Mtn Dew"]),
        a("Gatorade", 30, 19800),
        a("Red Bull", 30, 18400),
        a("Frosted Flakes", 30, 16900),
        a("Froot Loops", 30, 15200),
        a("Lucky Charms", 30, 13800),
        a("Fanta", 60, 5900),
        a("Cinnamon Toast Crunch", 60, 5400, ["CTC"]),
        a("Monster Energy", 60, 4800, ["Monster"]),
        a("Root Beer", 60, 4200, ["A&W Root Beer", "Barq's"]),
        a("Cap'n Crunch", 60, 3600, ["Captain Crunch"]),
        a("LaCroix", 60, 3100, ["La Croix"]),
        a("Reese's Puffs", 60, 2700, ["Reeses Puffs"]),
        a("Arizona Iced Tea", 85, 820, ["AriZona"], "Iconic 99-cent tallboy iced tea brand with cherry-blossom cans."),
        a("Baja Blast", 85, 760, ["Mountain Dew Baja Blast"], "Tropical-lime Taco Bell exclusive soda born in 2004."),
        a("Cocoa Puffs", 85, 680, [], "General Mills chocolate puffs famous for Sonny the Cuckoo Bird."),
        a("Irn-Bru", 100, 190, ["Irn Bru"], "Scotland's bright-orange national fizzy drink outselling colas."),
        a("Moxie", 100, 150, [], "Maine's fiercely bittersweet 1884 soft drink made with gentian root."),
        a("Grape-Nuts", 100, 125, ["Grape Nuts"], "1897 ultra-crunchy wheat-and-barley cereal containing neither grapes nor nuts.")
      ]
    }
  ];

  const THEMED_PACKS = [
    {
      id: "pack-directors",
      name: "Directors & Auteurs",
      desc: "Nolan, Spielberg, Tarantino, Scorsese, Hitchcock, Miyazaki & Wes Anderson.",
      promptIds: [
        "dir-nolan", "dir-spielberg", "dir-tarantino", "dir-scorsese",
        "dir-hitchcock", "dir-miyazaki", "dir-wes-anderson"
      ]
    },
    {
      id: "pack-oscars",
      name: "Oscars & Classics",
      desc: "Best Picture winners, colors, numbers, biopics, and timeless hits.",
      promptIds: [
        "osc-best-picture", "osc-color-title", "osc-number-title", "osc-one-word",
        "osc-stephen-king", "osc-nyc", "osc-musical"
      ]
    },
    {
      id: "pack-genres",
      name: "Sci-Fi, Horror & Action",
      desc: "Outer space, deep ocean, time travel, heists, superheroes, and 007.",
      promptIds: [
        "gen-space", "gen-ocean", "gen-time-travel", "gen-heist",
        "gen-superhero", "gen-horror", "gen-bond"
      ]
    },
    {
      id: "pack-animation",
      name: "Animation & Star Casts",
      desc: "DreamWorks, plus Hanks, DiCaprio, Streep, Keanu, Scarlett & John Williams.",
      promptIds: [
        "ani-dreamworks", "ani-tom-hanks", "ani-dicaprio", "ani-meryl-streep",
        "ani-keanu", "ani-scarlett", "ani-john-williams"
      ]
    },
    {
      id: "pack-creative",
      name: "Cult & Creative",
      desc: "Mockumentaries, bottle movies, stop-motion, AI, time loops & world cinema.",
      promptIds: [
        "cre-mockumentary", "cre-music-band", "cre-one-location", "cre-international",
        "cre-ai-robots", "cre-stop-motion", "cre-time-loop"
      ]
    },
    {
      id: "pack-disney-nick",
      name: "Disney & Nickelodeon",
      desc: "Disney Animation, Pixar, Nickelodeon Movies, DCOMs, musicals & TV movies.",
      promptIds: [
        "ani-disney", "dn-nickelodeon", "dn-dcom", "dn-disney-live",
        "ani-pixar", "dn-disney-musical", "dn-tv-movies"
      ]
    },
    {
      id: "pack-party-picks",
      name: "Crowd Favorites",
      desc: "Villains winning, talking animals, single-day plots, scams, food & survival.",
      promptIds: [
        "fun-villain-wins", "fun-sequel-better", "fun-talking-animal", "fun-wedding",
        "fun-con-artist", "fun-single-day", "fun-survival"
      ]
    },
    {
      id: "pack-tv-games",
      name: "TV & Gaming",
      desc: "Sitcoms, animated shows, prestige dramas, anime, Nintendo & indie games.",
      promptIds: [
        "tv-sitcoms", "tv-animated", "tv-drama", "tv-anime",
        "gam-nintendo", "gam-characters", "gam-indie"
      ]
    },
    {
      id: "pack-music-pop",
      name: "Music & Pop Culture",
      desc: "Bands, solo stars, hip-hop, classic albums, fast food, snacks & board games.",
      promptIds: [
        "mus-bands", "mus-solo-artists", "mus-hiphop", "mus-classic-albums",
        "pop-fast-food", "pop-snacks-candy", "pop-board-games"
      ]
    }
  ];

  function normalizeAnswer(raw) {
    if (!raw) return "";
    if (window.Krillion.Curation && typeof window.Krillion.Curation.normalizeTitle === "function") {
      return window.Krillion.Curation.normalizeTitle(raw);
    }
    return String(raw)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/½/g, " 1 2 ")
      .toLowerCase()
      .replace(/[&+]/g, " and ")
      .replace(/['’`]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^(?:the|a|an)\s+/, "");
  }

  const NUMBER_WORDS = {
    zero: "0", one: "1", two: "2", three: "3", four: "4", five: "5",
    six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
    eleven: "11", twelve: "12", thirteen: "13", fourteen: "14", fifteen: "15",
    sixteen: "16", seventeen: "17", eighteen: "18", nineteen: "19", twenty: "20",
    thirty: "30", forty: "40", fifty: "50", hundred: "100"
  };

  function normalizeNumberWords(normStr) {
    if (!normStr) return "";
    return normStr.split(" ").map(function (w) {
      return NUMBER_WORDS[w] || w;
    }).join(" ");
  }

  function damerauLevenshtein(aStr, bStr) {
    const m = aStr.length;
    const n = bStr.length;
    if (m === 0) return n;
    if (n === 0) return m;
    const stride = n + 1;
    const d = new Int32Array((m + 1) * stride);
    for (let i = 0; i <= m; i++) d[i * stride] = i;
    for (let j = 0; j <= n; j++) d[j] = j;
    for (let i = 1; i <= m; i++) {
      const aCh = aStr[i - 1];
      for (let j = 1; j <= n; j++) {
        const bCh = bStr[j - 1];
        const cost = aCh === bCh ? 0 : 1;
        let val = Math.min(
          d[(i - 1) * stride + j] + 1,
          d[i * stride + (j - 1)] + 1,
          d[(i - 1) * stride + (j - 1)] + cost
        );
        if (i > 1 && j > 1 && aCh === bStr[j - 2] && aStr[i - 2] === bCh) {
          const trans = d[(i - 2) * stride + (j - 2)] + 1;
          if (trans < val) val = trans;
        }
        d[i * stride + j] = val;
      }
    }
    return d[m * stride + n];
  }

  function getMaxEditDistance(len) {
    if (len < 3) return 0;
    if (len <= 6) return 1;
    if (len <= 11) return 2;
    if (len <= 17) return 3;
    return 4;
  }

  function tokenFuzzyMatch(normWords, candWords) {
    if (normWords.length < 2 || normWords.length !== candWords.length) return Infinity;
    let totalDist = 0;
    for (let i = 0; i < normWords.length; i++) {
      const nw = normWords[i];
      const cw = candWords[i];
      if (nw === cw) continue;
      const maxWordDist = cw.length >= 6 ? 2 : 1;
      if (cw.length < 3 && nw !== cw) return Infinity;
      const dist = damerauLevenshtein(nw, cw);
      if (dist > maxWordDist) return Infinity;
      totalDist += dist;
    }
    return totalDist <= Math.max(2, candWords.length) ? totalDist : Infinity;
  }

  function buildPromptIndex(prompt) {
    const exactMap = new Map();
    const spacelessMap = new Map();
    const stemMap = new Map();
    const candList = [];
    const subCounts = new Map();
    const subAnswer = new Map();
    const prefixCounts = new Map();
    const prefixAnswers = new Map();
    const movieTrimCounts = new Map();
    const movieTrimAnswer = new Map();

    function setExact(key, ans) {
      if (!key) return;
      if (!exactMap.has(key)) exactMap.set(key, ans);
      const numKey = normalizeNumberWords(key);
      if (numKey && !exactMap.has(numKey)) exactMap.set(numKey, ans);
    }

    for (let i = 0; i < prompt.answers.length; i++) {
      const ans = prompt.answers[i];
      const candidates = [ans.canonical].concat(ans.aliases || []);
      const seenPerAns = new Set();

      for (let k = 0; k < candidates.length; k++) {
        const cNorm = normalizeAnswer(candidates[k]);
        if (!cNorm) continue;
        setExact(cNorm, ans);

        const noSpace = cNorm.replace(/\s+/g, "");
        if (noSpace.length >= 5 && !spacelessMap.has(noSpace)) {
          spacelessMap.set(noSpace, ans);
        }
        const noSpaceNum = normalizeNumberWords(cNorm).replace(/\s+/g, "");
        if (noSpaceNum.length >= 5 && !spacelessMap.has(noSpaceNum)) {
          spacelessMap.set(noSpaceNum, ans);
        }

        if (!seenPerAns.has(cNorm)) {
          seenPerAns.add(cNorm);
          candList.push({ ans: ans, norm: cNorm, words: cNorm.split(" ") });
        }
      }

      // Inspect canonical title for automatic subtitle / franchise stem / "... movie" shorthands
      const sepMatch = ans.canonical.match(/^(.+?)\s*(?::|\s[-–—]\s)\s*(.+)$/);
      if (sepMatch) {
        const leftNorm = normalizeAnswer(sepMatch[1]);
        const rightNorm = normalizeAnswer(sepMatch[2]);
        if (leftNorm && leftNorm.length >= 4) {
          prefixCounts.set(leftNorm, (prefixCounts.get(leftNorm) || 0) + 1);
          if (!prefixAnswers.has(leftNorm)) prefixAnswers.set(leftNorm, []);
          prefixAnswers.get(leftNorm).push(ans);
        }
        if (rightNorm && rightNorm.length >= 5) {
          subCounts.set(rightNorm, (subCounts.get(rightNorm) || 0) + 1);
          subAnswer.set(rightNorm, ans);
        }
      }

      const canonNorm = normalizeAnswer(ans.canonical);
      if (canonNorm.endsWith(" movie")) {
        const trimmed = canonNorm.slice(0, -6).trim();
        if (trimmed.length >= 4) {
          movieTrimCounts.set(trimmed, (movieTrimCounts.get(trimmed) || 0) + 1);
          movieTrimAnswer.set(trimmed, ans);
        }
      }
    }

    // Register unambiguous subtitles, main prefixes, and "... movie" trims; keep multi-match stems for suggestions
    subCounts.forEach(function (cnt, key) {
      if (cnt === 1 && !exactMap.has(key)) setExact(key, subAnswer.get(key));
    });
    movieTrimCounts.forEach(function (cnt, key) {
      if (cnt === 1 && !exactMap.has(key)) setExact(key, movieTrimAnswer.get(key));
    });
    prefixCounts.forEach(function (cnt, key) {
      const list = prefixAnswers.get(key);
      if (cnt === 1 && !exactMap.has(key)) {
        setExact(key, list[0]);
      } else if (cnt >= 2) {
        const sorted = list.slice().sort(function (x, y) { return (y.picks || 0) - (x.picks || 0); });
        stemMap.set(key, sorted);
        const numKey = normalizeNumberWords(key);
        if (numKey && !stemMap.has(numKey)) stemMap.set(numKey, sorted);
      }
    });

    prompt._index = {
      exactMap: exactMap,
      spacelessMap: spacelessMap,
      stemMap: stemMap,
      candList: candList
    };
    return prompt._index;
  }

  function getPromptIndex(prompt) {
    return prompt._index || buildPromptIndex(prompt);
  }

  function matchAnswer(prompt, rawInput, allowCorrections) {
    const norm = normalizeAnswer(rawInput);
    if (!norm) return null;

    const idx = getPromptIndex(prompt);
    const normNum = normalizeNumberWords(norm);

    // 1. Exact + unambiguous variation match (O(1) lookup)
    const exactHit = idx.exactMap.get(norm) || idx.exactMap.get(normNum);
    if (exactHit) {
      return { answer: exactHit, corrected: false };
    }

    // 2. Exact spaceless match (e.g. "findingnemo", "spiderman", "walle")
    const normNoSpace = norm.replace(/\s+/g, "");
    const normNumNoSpace = normNum.replace(/\s+/g, "");
    if (normNoSpace.length >= 5) {
      const spaceHit = idx.spacelessMap.get(normNoSpace) || idx.spacelessMap.get(normNumNoSpace);
      if (spaceHit) {
        return { answer: spaceHit, corrected: false };
      }
    }

    if (!allowCorrections) return null;

    // 3. Fuzzy typo match (only used if a caller passes allowCorrections=true)
    const suggestions = getSuggestions(prompt, rawInput, 1);
    return suggestions.length > 0 ? { answer: suggestions[0], corrected: true } : null;
  }

  function getSuggestions(prompt, rawInput, limit) {
    const maxOut = typeof limit === "number" && limit > 0 ? limit : 3;
    const norm = normalizeAnswer(rawInput);
    if (!norm || norm.length < 2) return [];

    const idx = getPromptIndex(prompt);
    const normNum = normalizeNumberWords(norm);
    const normWords = norm.split(" ");
    const scored = [];
    const seenCanon = new Set();

    function addScore(ans, score) {
      if (!ans || !ans.canonical) return;
      scored.push({ ans: ans, score: score });
    }

    // 1. Ambiguous franchise stem matches (e.g. "Harry Potter", "Star Wars")
    const stemHits = idx.stemMap.get(norm) || idx.stemMap.get(normNum);
    if (stemHits && stemHits.length > 0) {
      for (let i = 0; i < stemHits.length; i++) {
        addScore(stemHits[i], 0.99 - i * 0.005);
      }
    }

    // 2. Prefix / whole-word substring & Damerau-Levenshtein fuzzy scan
    const candList = idx.candList;
    for (let i = 0; i < candList.length; i++) {
      const entry = candList[i];
      const candNorm = entry.norm;
      if (!candNorm || candNorm.length < 3) continue;

      if (norm.length >= 4) {
        if (candNorm.indexOf(norm + " ") === 0) {
          addScore(entry.ans, 0.93);
          continue;
        }
        if ((" " + candNorm + " ").indexOf(" " + norm + " ") !== -1) {
          addScore(entry.ans, 0.87);
          continue;
        }
      }

      if (norm.length === 2 && candNorm.length > 3) continue;
      const maxLen = Math.max(norm.length, candNorm.length);
      const maxDist = candNorm.length === 3
        ? 1
        : Math.max(1, Math.min(getMaxEditDistance(candNorm.length), Math.floor(maxLen * 0.35)));

      if (Math.abs(candNorm.length - norm.length) <= maxDist) {
        const dist = damerauLevenshtein(norm, candNorm);
        if (dist <= maxDist) {
          const sim = 1 - dist / maxLen;
          if (sim >= 0.58) {
            addScore(entry.ans, sim);
            continue;
          }
        }
      }

      const tDist = tokenFuzzyMatch(normWords, entry.words);
      if (tDist < Infinity) {
        const tSim = 1 - tDist / Math.max(4, candNorm.length);
        addScore(entry.ans, Math.max(0.66, tSim));
      }
    }

    scored.sort(function (x, y) {
      if (Math.abs(y.score - x.score) > 0.01) return y.score - x.score;
      return (y.ans.picks || 0) - (x.ans.picks || 0);
    });

    const out = [];
    for (let i = 0; i < scored.length && out.length < maxOut; i++) {
      const aObj = scored[i].ans;
      if (seenCanon.has(aObj.canonical)) continue;
      seenCanon.add(aObj.canonical);
      out.push(aObj);
    }
    return out;
  }

  function getSuggestion(prompt, rawInput) {
    const res = getSuggestions(prompt, rawInput, 1);
    return res.length > 0 ? res[0] : null;
  }

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    return function () {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function formatDateStr(dateObj) {
    const y = dateObj.getUTCFullYear();
    const m = String(dateObj.getUTCMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getUTCDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function getTodayDateStr() {
    return formatDateStr(new Date());
  }

  const LAUNCH_EPOCH_STR = "2026-11-26";

  function getDiveNumber(dateStr) {
    const epoch = new Date(LAUNCH_EPOCH_STR + "T00:00:00Z");
    const target = new Date(dateStr + "T00:00:00Z");
    const diff = Math.round((target - epoch) / 86400000);
    return Math.max(1, diff + 1);
  }

  function getPromptFamily(prompt) {
    if (!prompt || !prompt.id) return "genre";
    const id = prompt.id;
    if (id.indexOf("dir-") === 0) return "director";
    if (
      id === "ani-tom-hanks" || id === "ani-dicaprio" || id === "ani-meryl-streep" ||
      id === "ani-keanu" || id === "ani-scarlett" || id === "ani-john-williams" ||
      id.indexOf("star-") === 0
    ) {
      return "person";
    }
    if (id.indexOf("dec-") === 0) return "decade";
    if (
      id === "ani-pixar" || id === "ani-disney" || id === "ani-dreamworks" ||
      id === "trv-a24" || id === "cre-neon"
    ) {
      return "studio";
    }
    if (id.indexOf("fra-") === 0 || id === "gen-bond") return "franchise";
    if (
      id === "osc-color-title" || id === "osc-number-title" || id === "osc-one-word" ||
      id === "trv-animal-title" || id === "trv-city-title" || id === "cre-person-name"
    ) {
      return "title-hook";
    }
    if (id.indexOf("tv-") === 0) return "tv";
    if (id.indexOf("mus-") === 0) return "music";
    if (id.indexOf("gam-") === 0) return "games";
    if (id.indexOf("pop-") === 0) return "pop-culture";
    if (id.indexOf("dn-") === 0) return "disney-nick";
    if (id.indexOf("fun-") === 0) return "party";
    if (id.indexOf("cre-") === 0) return "creative";
    if (id.indexOf("osc-") === 0) return "oscars";
    return "genre";
  }

  function getPromptDomain(prompt) {
    if (!prompt || !prompt.id) return "movie";
    const id = prompt.id;
    if (
      id.indexOf("tv-") === 0 ||
      id.indexOf("mus-") === 0 ||
      id.indexOf("gam-") === 0 ||
      id.indexOf("pop-") === 0
    ) {
      return "non-movie";
    }
    return "movie";
  }

  function getDailyDive(dateStr) {
    const targetDate = dateStr || getTodayDateStr();
    const rng = mulberry32(hashString("krillion-movie-dive-" + targetDate));
    const pool = PROMPTS.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }

    const cappedFamilies = {
      director: 1, person: 1, decade: 1, franchise: 1, studio: 1, "title-hook": 1, "disney-nick": 1,
      tv: 2, music: 2, games: 2, "pop-culture": 2
    };
    const chosen = [];
    const usedIds = new Set();
    const familyCounts = Object.create(null);
    let nonMovieCount = 0;
    let movieCount = 0;
    const targetNonMovie = rng() < 0.5 ? 3 : 4;
    const targetMovie = 7 - targetNonMovie;

    function canTake(cand, enforceCaps, enforceNoAdjacent, desiredDomain) {
      if (usedIds.has(cand.id)) return false;
      const dom = getPromptDomain(cand);
      if (desiredDomain && dom !== desiredDomain) return false;
      const fam = getPromptFamily(cand);
      const prevFam = chosen.length > 0 ? getPromptFamily(chosen[chosen.length - 1]) : null;
      if (enforceNoAdjacent && prevFam && fam === prevFam) return false;
      if (enforceCaps && cappedFamilies[fam] && (familyCounts[fam] || 0) >= cappedFamilies[fam]) return false;
      return true;
    }

    function takeCand(cand) {
      const fam = getPromptFamily(cand);
      usedIds.add(cand.id);
      familyCounts[fam] = (familyCounts[fam] || 0) + 1;
      if (getPromptDomain(cand) === "non-movie") nonMovieCount += 1;
      else movieCount += 1;
      chosen.push(cand);
    }

    const preferNonMovieFirst = rng() < 0.5;
    for (let step = 0; step < 7 && chosen.length < 7; step++) {
      const wantNonMovie = (step % 2 === 0 ? preferNonMovieFirst : !preferNonMovieFirst);
      let wantDomain = wantNonMovie ? "non-movie" : "movie";
      if (wantDomain === "non-movie" && nonMovieCount >= targetNonMovie) wantDomain = "movie";
      if (wantDomain === "movie" && movieCount >= targetMovie) wantDomain = "non-movie";

      let picked = null;
      for (let i = 0; i < pool.length; i++) {
        if (canTake(pool[i], true, true, wantDomain)) { picked = pool[i]; break; }
      }
      if (!picked) {
        for (let i = 0; i < pool.length; i++) {
          if (canTake(pool[i], true, true, null)) { picked = pool[i]; break; }
        }
      }
      if (!picked) {
        for (let i = 0; i < pool.length; i++) {
          if (canTake(pool[i], true, false, null)) { picked = pool[i]; break; }
        }
      }
      if (!picked) {
        for (let i = 0; i < pool.length; i++) {
          if (canTake(pool[i], false, false, null)) { picked = pool[i]; break; }
        }
      }
      if (picked) takeCand(picked);
    }

    return {
      dateStr: targetDate,
      diveNumber: getDiveNumber(targetDate),
      prompts: chosen
    };
  }

  function loadDailyDive(dateStr) {
    const targetDate = dateStr || getTodayDateStr();
    const fallback = getDailyDive(targetDate);

    if (
      typeof window === "undefined" ||
      (window.location && window.location.protocol === "file:") ||
      typeof fetch !== "function"
    ) {
      return Promise.resolve(fallback);
    }

    return fetch("puzzles/" + encodeURIComponent(targetDate) + ".json", { cache: "no-cache" })
      .then(function (res) {
        if (!res.ok) return null;
        return res.json();
      })
      .then(function (json) {
        if (!json || typeof json !== "object") return fallback;
        const diveNumber = typeof json.diveNumber === "number" ? json.diveNumber : getDiveNumber(targetDate);

        if (Array.isArray(json.promptIds) && json.promptIds.length > 0) {
          const resolved = json.promptIds.map(function (id) {
            return PROMPTS.find(function (p) { return p.id === id; });
          }).filter(Boolean);
          if (resolved.length > 0) {
            return {
              dateStr: targetDate,
              diveNumber: diveNumber,
              prompts: resolved,
              source: "static-json"
            };
          }
        }

        if (Array.isArray(json.prompts) && json.prompts.length > 0) {
          const curation = window.Krillion && window.Krillion.Curation;
          const prepared = json.prompts.map(function (rawPrompt) {
            const p = Object.assign({}, rawPrompt, {
              answers: Array.isArray(rawPrompt.answers) ? rawPrompt.answers.slice() : []
            });
            if (curation && typeof curation.applyScoring === "function") {
              curation.applyScoring(p);
            }
            return p;
          });
          return {
            dateStr: targetDate,
            diveNumber: diveNumber,
            prompts: prepared,
            source: "static-json"
          };
        }

        return fallback;
      })
      .catch(function () {
        return fallback;
      });
  }

  function getArchiveList(days) {
    const count = days || 14;
    const list = [];
    const now = new Date();
    for (let i = 1; i <= count; i++) {
      const d = new Date(now);
      d.setUTCDate(now.getUTCDate() - i);
      const dateStr = formatDateStr(d);
      if (dateStr < LAUNCH_EPOCH_STR) break;
      list.push({
        dateStr: dateStr,
        diveNumber: getDiveNumber(dateStr)
      });
    }
    return list;
  }

  function getPackPrompts(packId) {
    const pack = THEMED_PACKS.find(function (p) { return p.id === packId; });
    if (!pack) return null;
    const prompts = pack.promptIds.map(function (id) {
      return PROMPTS.find(function (p) { return p.id === id; });
    }).filter(Boolean);
    return { pack: pack, prompts: prompts };
  }

  // Merge external Wikidata reference expansion while preserving curated entries & aliases
  // Supports both 4-tuple [canonical, pts, picks, fact] and 5-tuple [canonical, pts, picks, fact, sitelinks]
  (function mergeWikidataExpansion() {
    const ext = window.Krillion.WikidataExpansion;
    const curation = window.Krillion.Curation;
    PROMPTS.forEach(function (prompt) {
      const seen = new Set();
      prompt.answers.forEach(function (ans) {
        ans.source = "curated";
        seen.add(normalizeAnswer(ans.canonical));
        if (ans.aliases) {
          ans.aliases.forEach(function (al) {
            seen.add(normalizeAnswer(al));
          });
        }
      });

      const extra = ext && ext[prompt.id];
      if (Array.isArray(extra) && extra.length > 0) {
        extra.forEach(function (tuple) {
          if (!Array.isArray(tuple) || !tuple[0]) return;
          const norm = normalizeAnswer(tuple[0]);
          if (!norm || seen.has(norm)) return;
          seen.add(norm);

          const rawPts = typeof tuple[1] === "number" ? tuple[1] : 85;
          const rawPicks = typeof tuple[2] === "number" ? tuple[2] : 500;
          const rawFact = typeof tuple[3] === "string" ? tuple[3] : "";
          const hasSitelinks = tuple.length >= 5 && typeof tuple[4] === "number" && isFinite(tuple[4]);

          // Cap auto-scored Wikidata tail entries at +85; reserve +100 for curated fun-factor gems
          const rawAliases = (tuple.length >= 6 && Array.isArray(tuple[5])) ? tuple[5] : [];
          const entry = a(tuple[0], Math.min(85, rawPts), rawPicks, rawAliases, rawFact);
          entry.source = "wikidata";
          entry.gem = false;
          if (hasSitelinks) {
            entry.sitelinks = tuple[4];
          }
          rawAliases.forEach(function (al) {
            const alNorm = normalizeAnswer(al);
            if (alNorm) seen.add(alNorm);
          });
          prompt.answers.push(entry);
        });
      }

      if (curation && typeof curation.applyScoring === "function") {
        curation.applyScoring(prompt);
      } else {
        prompt.scoringMode = prompt.scoringMode || "hybrid";
        prompt.answers.forEach(function (ans) {
          ans.gem = ans.points >= 100 && ans.source === "curated";
        });
      }
      buildPromptIndex(prompt);
    });
  })();

  window.Krillion.Data = {
    TIERS: TIERS,
    BUDDIES: BUDDIES,
    TIER_CREATURES: TIER_CREATURES,
    PROMPTS: PROMPTS,
    THEMED_PACKS: THEMED_PACKS,
    getTierInfo: getTierInfo,
    getBearingInfo: getBearingInfo,
    normalizeAnswer: normalizeAnswer,
    matchAnswer: matchAnswer,
    getSuggestions: getSuggestions,
    getSuggestion: getSuggestion,
    getTodayDateStr: getTodayDateStr,
    getDiveNumber: getDiveNumber,
    getDailyDive: getDailyDive,
    loadDailyDive: loadDailyDive,
    getArchiveList: getArchiveList,
    getPackPrompts: getPackPrompts,
    getPromptFamily: getPromptFamily,
    getPromptDomain: getPromptDomain
  };
})();
