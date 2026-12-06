(function () {
  "use strict";

  window.Krillion = window.Krillion || {};

  // Two-mode scoring assignments across all 35 prompts:
  // - "mechanical": scored against the sitelinks familiarity curve
  // - "hybrid": familiarity curve + editorial/LLM-curated adjustments
  const SCORING_MODES = {
    // Directors (7) - mechanical
    "dir-nolan": "mechanical",
    "dir-spielberg": "mechanical",
    "dir-tarantino": "mechanical",
    "dir-scorsese": "mechanical",
    "dir-hitchcock": "mechanical",
    "dir-miyazaki": "mechanical",
    "dir-wes-anderson": "mechanical",

    // Oscars & Classics (9)
    "osc-best-picture": "mechanical",
    "osc-color-title": "hybrid",
    "osc-number-title": "hybrid",
    "osc-one-word": "hybrid",
    "osc-stephen-king": "hybrid",
    "osc-nyc": "hybrid",
    "osc-biopic": "hybrid",
    "osc-musical": "hybrid",
    "osc-sequel": "hybrid",

    // Genres & Themes (10)
    "gen-space": "hybrid",
    "gen-ocean": "hybrid",
    "gen-time-travel": "hybrid",
    "gen-heist": "hybrid",
    "gen-superhero": "hybrid",
    "gen-horror": "hybrid",
    "gen-sports": "hybrid",
    "gen-courtroom": "hybrid",
    "gen-bond": "mechanical",
    "gen-videogame": "hybrid",

    // Animation & Star Casts (9) - mechanical
    "ani-pixar": "mechanical",
    "ani-disney": "mechanical",
    "ani-dreamworks": "mechanical",
    "ani-tom-hanks": "mechanical",
    "ani-dicaprio": "mechanical",
    "ani-meryl-streep": "mechanical",
    "ani-keanu": "mechanical",
    "ani-scarlett": "mechanical",
    "ani-john-williams": "mechanical",

    // Decades (5) - hybrid
    "dec-1980s": "hybrid",
    "dec-1990s": "hybrid",
    "dec-2000s": "hybrid",
    "dec-2010s": "hybrid",
    "dec-2020s": "hybrid",

    // Genres & Vibes (12) - hybrid
    "gen-romcom": "hybrid",
    "gen-comedy": "hybrid",
    "gen-holiday": "hybrid",
    "gen-coming-of-age": "hybrid",
    "gen-zombie": "hybrid",
    "gen-western": "hybrid",
    "gen-war": "hybrid",
    "gen-mystery": "hybrid",
    "gen-dystopia": "hybrid",
    "gen-monster": "hybrid",
    "gen-roadtrip": "hybrid",
    "gen-spy": "hybrid",

    // Franchises & Worlds (6)
    "fra-star-wars": "mechanical",
    "fra-harry-potter": "mechanical",
    "fra-mcu": "mechanical",
    "fra-fast-furious": "hybrid",
    "fra-jurassic": "hybrid",
    "fra-tolkien-fantasy": "hybrid",

    // Fun Trivia Hooks & Titles (5)
    "trv-animal-title": "hybrid",
    "trv-city-title": "hybrid",
    "trv-based-on-book": "hybrid",
    "trv-twist-ending": "hybrid",
    "trv-a24": "mechanical",

    // Directors, Stars & Composers (8) - mechanical
    "dir-villeneuve": "mechanical",
    "dir-fincher": "mechanical",
    "dir-ridley-scott": "mechanical",
    "dir-tim-burton": "mechanical",
    "dir-james-cameron": "mechanical",
    "star-tom-cruise": "mechanical",
    "star-denzel": "mechanical",
    "star-hans-zimmer": "mechanical"
  };

  // Fun-Factor "Cult Classic Gem" (+100) registry:
  // 1-3 satisfying, memorable deep cuts per prompt that cinephiles can actually recall.
  // All other obscure entries cap at +85 (DIRECTOR'S CUT).
  const CULT_GEMS = {
    "dir-nolan": [
      {
        canonical: "Following",
        picks: 195,
        fact: "Nolan's 1998 black-and-white debut shot on 16mm weekends for about $6,000."
      }
    ],
    "dir-spielberg": [
      {
        canonical: "Duel",
        picks: 190,
        fact: "Spielberg's 1971 suspense breakthrough about a motorist chased by an unseen tanker truck."
      },
      {
        canonical: "The Sugarland Express",
        picks: 135,
        fact: "His 1974 theatrical feature debut, starring Goldie Hawn."
      },
      {
        canonical: "1941",
        picks: 105,
        fact: "Spielberg's slapstick WWII comedy starring John Belushi and Dan Aykroyd."
      }
    ],
    "dir-tarantino": [
      {
        canonical: "Death Proof",
        picks: 210,
        fact: "Tarantino's half of the 2007 Grindhouse double feature with Kurt Russell."
      }
    ],
    "dir-scorsese": [
      {
        canonical: "After Hours",
        picks: 185,
        fact: "A manic dark comedy following one disastrous night in SoHo, winning Best Director at Cannes."
      },
      {
        canonical: "Mean Streets",
        picks: 155,
        fact: "Scorsese's 1973 Little Italy breakthrough starring Harvey Keitel and Robert De Niro."
      },
      {
        canonical: "New York, New York",
        picks: 110,
        fact: "1977 musical drama starring Liza Minnelli and Robert De Niro."
      }
    ],
    "dir-hitchcock": [
      {
        canonical: "Spellbound",
        picks: 175,
        fact: "Included a surrealist dream sequence designed by Salvador Dali."
      },
      {
        canonical: "Frenzy",
        picks: 140,
        fact: "Hitchcock's penultimate film, returning to London in 1972."
      },
      {
        canonical: "Family Plot",
        picks: 95,
        fact: "Hitchcock's playful final feature released in 1976."
      }
    ],
    "dir-miyazaki": [
      {
        canonical: "The Castle of Cagliostro",
        picks: 195,
        fact: "Miyazaki's 1979 feature directorial debut starring Lupin III."
      }
    ],
    "dir-wes-anderson": [
      {
        canonical: "Bottle Rocket",
        picks: 185,
        fact: "Anderson's 1996 feature debut starring brothers Owen and Luke Wilson."
      }
    ],
    "osc-best-picture": [
      {
        canonical: "Wings",
        picks: 195,
        fact: "The very first Best Picture winner (1927), and the only silent film to win until 'The Artist'."
      },
      {
        canonical: "Marty",
        picks: 140,
        fact: "At 90 minutes, the shortest film ever to win Best Picture."
      },
      {
        canonical: "It Happened One Night",
        picks: 130,
        fact: "The very first film to sweep the 'Big Five' Oscars (1934)."
      }
    ],
    "osc-color-title": [
      {
        canonical: "Deep Blue Sea",
        picks: 195,
        fact: "1999 sci-fi shark thriller featuring genetically engineered mako sharks."
      },
      {
        canonical: "Yellow Submarine",
        picks: 160,
        fact: "1968 psychedelic animated feature starring The Beatles' music."
      },
      {
        canonical: "The Red Shoes",
        picks: 135,
        fact: "1948 Powell & Pressburger Technicolor ballet masterpiece."
      }
    ],
    "osc-number-title": [
      {
        canonical: "The Taking of Pelham One Two Three",
        picks: 175,
        fact: "1974 NYC subway heist thriller starring Walter Matthau."
      },
      {
        canonical: "Five Easy Pieces",
        picks: 145,
        fact: "1970 New Hollywood milestone starring Jack Nicholson."
      },
      {
        canonical: "Fahrenheit 451",
        picks: 125,
        fact: "Francois Truffaut's 1966 adaptation of Ray Bradbury's dystopian novel."
      }
    ],
    "osc-one-word": [
      {
        canonical: "Stalker",
        picks: 190,
        fact: "Andrei Tarkovsky's hypnotic 1979 expedition into the mysterious Zone."
      },
      {
        canonical: "Koyaanisqatsi",
        picks: 130,
        fact: "Wordless 1982 visual symphony scored by Philip Glass."
      }
    ],
    "osc-stephen-king": [
      {
        canonical: "Apt Pupil",
        picks: 165,
        fact: "Adapted from King's 'Different Seasons' novella collection—same book as Shawshank."
      },
      {
        canonical: "Needful Things",
        picks: 120,
        fact: "Max von Sydow plays mysterious Castle Rock shopkeeper Leland Gaunt."
      },
      {
        canonical: "Silver Bullet",
        picks: 110,
        fact: "1985 werewolf thriller adapted from King's 'Cycle of the Werewolf'."
      }
    ],
    "osc-nyc": [
      {
        canonical: "The Warriors",
        picks: 195,
        fact: "Cult 1979 odyssey of a Coney Island gang fighting its way home across the boroughs."
      },
      {
        canonical: "Frances Ha",
        picks: 150,
        fact: "Noah Baumbach and Greta Gerwig's black-and-white love letter to 20s Brooklyn."
      },
      {
        canonical: "Inside Llewyn Davis",
        picks: 130,
        fact: "Follows a struggling folk singer through 1961 Greenwich Village."
      }
    ],
    "osc-biopic": [
      {
        canonical: "Mishima: A Life in Four Chapters",
        picks: 155,
        fact: "Paul Schrader's stylized portrait of Japanese author Yukio Mishima."
      },
      {
        canonical: "Gandhi",
        picks: 180,
        fact: "Ben Kingsley won Best Actor in Richard Attenborough's 1982 Best Picture winner."
      },
      {
        canonical: "Ed Wood",
        picks: 165,
        fact: "Tim Burton's affectionate black-and-white tribute starring Johnny Depp."
      }
    ],
    "osc-musical": [
      {
        canonical: "The Umbrellas of Cherbourg",
        picks: 175,
        fact: "Jacques Demy's 1964 French classic where every single line of dialogue is sung."
      },
      {
        canonical: "All That Jazz",
        picks: 145,
        fact: "Bob Fosse's semi-autobiographical Palme d'Or co-winner."
      },
      {
        canonical: "Newsies",
        picks: 130,
        fact: "1992 Disney musical starring a teenage Christian Bale."
      }
    ],
    "osc-sequel": [
      {
        canonical: "The Bells of St. Mary's",
        picks: 165,
        fact: "1945 follow-up to 'Going My Way'—the first sequel ever nominated for Best Picture."
      },
      {
        canonical: "Broadway Melody of 1936",
        picks: 120,
        fact: "1935 MGM follow-up to 1929's 'The Broadway Melody', nominated for Best Picture."
      }
    ],
    "gen-space": [
      {
        canonical: "Forbidden Planet",
        picks: 195,
        fact: "1956 sci-fi landmark introducing Robby the Robot and an all-electronic score."
      },
      {
        canonical: "Silent Running",
        picks: 140,
        fact: "1972 eco-sci-fi starring Bruce Dern tending Earth's last forests aboard a space freighter."
      },
      {
        canonical: "Barbarella",
        picks: 120,
        fact: "1968 camp space-opera starring Jane Fonda."
      }
    ],
    "gen-ocean": [
      {
        canonical: "20,000 Leagues Under the Sea",
        picks: 195,
        fact: "1954 Disney adventure featuring Captain Nemo's iconic Nautilus."
      },
      {
        canonical: "The Poseidon Adventure",
        picks: 155,
        fact: "1972 disaster classic set inside an overturned ocean liner."
      },
      {
        canonical: "Underwater",
        picks: 135,
        fact: "2020 deep-sea trench survival thriller starring Kristen Stewart."
      }
    ],
    "gen-time-travel": [
      {
        canonical: "Timecrimes",
        picks: 185,
        fact: "Spanish 2007 thriller by Nacho Vigalondo built around a one-hour loop."
      },
      {
        canonical: "La Jetee",
        picks: 145,
        fact: "1962 French sci-fi short told almost entirely in still photographs—inspired '12 Monkeys'."
      },
      {
        canonical: "Somewhere in Time",
        picks: 125,
        fact: "1980 romantic drama starring Christopher Reeve and Jane Seymour."
      }
    ],
    "gen-heist": [
      {
        canonical: "Le Cercle Rouge",
        picks: 175,
        fact: "Jean-Pierre Melville's cool, rain-soaked 1970 Parisian jewel caper."
      },
      {
        canonical: "The Killing",
        picks: 150,
        fact: "Stanley Kubrick's 1956 racetrack robbery told in nonlinear timelines."
      },
      {
        canonical: "The Asphalt Jungle",
        picks: 120,
        fact: "John Huston's 1950 blueprint for the modern caper movie."
      }
    ],
    "gen-superhero": [
      {
        canonical: "The Rocketeer",
        picks: 185,
        fact: "1991 Art Deco adventure about a stunt pilot who finds a jetpack."
      },
      {
        canonical: "Darkman",
        picks: 145,
        fact: "Sam Raimi's 1990 pulp-hero creation starring Liam Neeson."
      },
      {
        canonical: "The Crow",
        picks: 125,
        fact: "1994 gothic cult classic starring Brandon Lee."
      }
    ],
    "gen-horror": [
      {
        canonical: "Nosferatu",
        picks: 195,
        fact: "F.W. Murnau's unauthorized 1922 silent adaptation of 'Dracula'."
      },
      {
        canonical: "The Wicker Man",
        picks: 155,
        fact: "1973 British folk-horror classic set on isolated Summerisle."
      },
      {
        canonical: "Let the Right One In",
        picks: 130,
        fact: "2008 Swedish vampire coming-of-age masterpiece."
      }
    ],
    "gen-sports": [
      {
        canonical: "Slap Shot",
        picks: 185,
        fact: "1977 cult hockey comedy starring Paul Newman as player-coach Reggie Dunlop."
      },
      {
        canonical: "Breaking Away",
        picks: 140,
        fact: "1979 cycling coming-of-age film that won the Oscar for Best Original Screenplay."
      },
      {
        canonical: "The Wrestler",
        picks: 125,
        fact: "Darren Aronofsky's 2008 Golden Lion winner starring Mickey Rourke."
      }
    ],
    "gen-courtroom": [
      {
        canonical: "Judgment at Nuremberg",
        picks: 180,
        fact: "Stanley Kramer's 1961 drama starring Spencer Tracy and Maximilian Schell."
      },
      {
        canonical: "Inherit the Wind",
        picks: 145,
        fact: "1960 dramatization of the 1925 Scopes 'Monkey' Trial."
      },
      {
        canonical: "...And Justice for All",
        picks: 120,
        fact: "Al Pacino shouts 'You're out of order!' in Norman Jewison's 1979 satire."
      }
    ],
    "gen-bond": [
      {
        canonical: "The Living Daylights",
        picks: 185,
        fact: "Introduced Timothy Dalton's 007 in 1987 with an a-ha title song."
      },
      {
        canonical: "For Your Eyes Only",
        picks: 150,
        fact: "Grounded 1981 Roger Moore Cold War entry featuring underwater wreckage recovery."
      },
      {
        canonical: "Never Say Never Again",
        picks: 125,
        fact: "Sean Connery's 1983 unofficial return as Bond in a remake of Thunderball."
      }
    ],
    "gen-videogame": [
      {
        canonical: "Street Fighter",
        picks: 190,
        fact: "1994 camp classic featuring Raul Julia's iconic final screen performance as M. Bison."
      },
      {
        canonical: "Final Fantasy VII: Advent Children",
        picks: 150,
        fact: "2005 CGI sequel to the landmark PlayStation RPG."
      },
      {
        canonical: "Wing Commander",
        picks: 105,
        fact: "1999 space-combat adaptation directed by game creator Chris Roberts."
      }
    ],
    "ani-pixar": [
      {
        canonical: "Lightyear",
        picks: 190,
        fact: "2022 sci-fi spin-off framed as the movie Andy watched before getting his Buzz toy."
      },
      {
        canonical: "Cars 2",
        picks: 160,
        fact: "2011 international espionage caper starring Mater alongside Michael Caine as Finn McMissile."
      }
    ],
    "ani-disney": [
      {
        canonical: "The Great Mouse Detective",
        picks: 190,
        fact: "1986 Sherlock-inspired hit that helped spark the Disney Renaissance."
      },
      {
        canonical: "The Black Cauldron",
        picks: 145,
        fact: "1985 dark fantasy—Disney's first animated feature rated PG."
      },
      {
        canonical: "The Sword in the Stone",
        picks: 130,
        fact: "1963 Arthurian comedy featuring Merlin's wizard duel with Madam Mim."
      }
    ],
    "ani-dreamworks": [
      {
        canonical: "Sinbad: Legend of the Seven Seas",
        picks: 170,
        fact: "2003 traditional-plus-CG swashbuckler starring Brad Pitt."
      },
      {
        canonical: "Antz",
        picks: 145,
        fact: "DreamWorks Animation's very first feature release in 1998."
      },
      {
        canonical: "Flushed Away",
        picks: 130,
        fact: "2006 Aardman-DreamWorks subterranean London sewer adventure."
      }
    ],
    "ani-tom-hanks": [
      {
        canonical: "Joe Versus the Volcano",
        picks: 185,
        fact: "1990 cult romantic fable pairing Hanks and Meg Ryan for the first time."
      },
      {
        canonical: "The Burbs",
        picks: 150,
        fact: "Joe Dante's 1989 suburban paranoia comedy."
      },
      {
        canonical: "Cloud Atlas",
        picks: 130,
        fact: "2012 sci-fi epic where Hanks plays six distinct characters across centuries."
      }
    ],
    "ani-dicaprio": [
      {
        canonical: "Revolutionary Road",
        picks: 185,
        fact: "Reunited DiCaprio and Kate Winslet 11 years after 'Titanic'."
      },
      {
        canonical: "The Basketball Diaries",
        picks: 145,
        fact: "1995 adaptation of Jim Carroll's New York memoir."
      },
      {
        canonical: "This Boy's Life",
        picks: 120,
        fact: "1993 coming-of-age drama co-starring Robert De Niro."
      }
    ],
    "ani-meryl-streep": [
      {
        canonical: "Postcards from the Edge",
        picks: 175,
        fact: "Written by Carrie Fisher from her semi-autobiographical novel."
      },
      {
        canonical: "A Cry in the Dark",
        picks: 135,
        fact: "Earned Streep the Best Actress prize at Cannes in 1989."
      },
      {
        canonical: "Defending Your Life",
        picks: 120,
        fact: "Albert Brooks's 1991 afterlife romantic comedy."
      }
    ],
    "ani-keanu": [
      {
        canonical: "River's Edge",
        picks: 175,
        fact: "1986 indie drama that put young Keanu Reeves on critics' radar."
      },
      {
        canonical: "Johnny Mnemonic",
        picks: 145,
        fact: "1995 cyberpunk adaptation of William Gibson's short story."
      },
      {
        canonical: "The Gift",
        picks: 120,
        fact: "Sam Raimi's 2000 Southern Gothic thriller starring Cate Blanchett."
      }
    ],
    "ani-scarlett": [
      {
        canonical: "The Horse Whisperer",
        picks: 175,
        fact: "1998 drama directed by Robert Redford starring a 13-year-old Johansson."
      },
      {
        canonical: "Manny & Lo",
        picks: 125,
        fact: "1996 indie drama that earned an 11-year-old Johansson an Independent Spirit nod."
      },
      {
        canonical: "Home Alone 3",
        picks: 140,
        fact: "A 12-year-old Johansson played Alex Pruitt's older sister Molly."
      }
    ],
    "ani-john-williams": [
      {
        canonical: "The Long Goodbye",
        picks: 175,
        fact: "Williams composed the endlessly recurring title theme for Robert Altman's 1973 neo-noir."
      },
      {
        canonical: "Black Sunday",
        picks: 130,
        fact: "1977 John Frankenheimer thriller scored right between 'Jaws' and 'Star Wars'."
      },
      {
        canonical: "The Cowboys",
        picks: 115,
        fact: "1972 John Wayne Western that first caught Steven Spielberg's ear."
      }
    ],
    "dec-1980s": [
      { canonical: "Buckaroo Banzai", picks: 185, fact: "1984 cult sci-fi starring Peter Weller as a neurosurgeon rock star." },
      { canonical: "Repo Man", picks: 155, fact: "Alex Cox's 1984 punk sci-fi satire starring Emilio Estevez." },
      { canonical: "Thief", picks: 125, fact: "Michael Mann's 1981 neon-noir feature debut starring James Caan." }
    ],
    "dec-1990s": [
      { canonical: "Tremors", picks: 195, fact: "1990 desert monster comedy starring Kevin Bacon against Graboids." },
      { canonical: "The Hudsucker Proxy", picks: 145, fact: "The Coen brothers' 1994 screwball fable about inventing the hula hoop." },
      { canonical: "Dead Man", picks: 120, fact: "Jim Jarmusch's 1995 monochrome acid Western scored by Neil Young." }
    ],
    "dec-2000s": [
      { canonical: "Speed Racer", picks: 190, fact: "The Wachowskis' 2008 hyper-saturated live-action anime adaptation." },
      { canonical: "The Fall", picks: 150, fact: "Tarsem Singh's 2006 visual odyssey filmed across more than 20 countries." },
      { canonical: "Sunshine", picks: 130, fact: "Danny Boyle's 2007 sci-fi mission to reignite a dying Sun." }
    ],
    "dec-2010s": [
      { canonical: "Popstar: Never Stop Never Stopping", picks: 190, fact: "The Lonely Island's 2016 music-industry mockumentary." },
      { canonical: "Hunt for the Wilderpeople", picks: 155, fact: "Taika Waititi's 2016 New Zealand bush-fugitive comedy." },
      { canonical: "Paddington 2", picks: 175, fact: "Universally beloved 2017 sequel praised alongside Citizen Kane by critics." }
    ],
    "dec-2020s": [
      { canonical: "The Green Knight", picks: 185, fact: "David Lowery's 2021 hallucinatory Arthurian epic starring Dev Patel." },
      { canonical: "Hundreds of Beavers", picks: 145, fact: "Black-and-white slapstick indie hit shot on a micro-budget in Wisconsin." },
      { canonical: "Minari", picks: 160, fact: "Lee Isaac Chung's tender 2020 family farming drama." }
    ],
    "gen-romcom": [
      { canonical: "About Time", picks: 195, fact: "Richard Curtis's heartfelt 2013 time-traveling family and romance story." },
      { canonical: "Punch-Drunk Love", picks: 145, fact: "Paul Thomas Anderson's offbeat 2002 romance starring Adam Sandler." },
      { canonical: "Amelie", picks: 165, fact: "Jean-Pierre Jeunet's whimsical 2001 Parisian tale of quiet kindness." }
    ],
    "gen-comedy": [
      { canonical: "Wet Hot American Summer", picks: 190, fact: "2001 summer-camp parody stacked with future comedy stars." },
      { canonical: "Clue", picks: 170, fact: "1985 board-game whodunit released in theaters with three different endings." },
      { canonical: "Airplane II: The Sequel", picks: 120, fact: "1982 space-shuttle spoof featuring William Shatner." }
    ],
    "gen-holiday": [
      { canonical: "The Ref", picks: 175, fact: "1994 dark comedy with Denis Leary taking a bickering couple hostage on Christmas Eve." },
      { canonical: "Arthur Christmas", picks: 155, fact: "Aardman and Sony's charming 2011 tactical Santa delivery adventure." },
      { canonical: "Rare Exports: A Christmas Tale", picks: 120, fact: "2010 Finnish dark-fantasy thriller set in Lapland." }
    ],
    "gen-coming-of-age": [
      { canonical: "Breaking Away", picks: 175, fact: "1979 Indiana townies-vs-college-riders cycling classic." },
      { canonical: "Election", picks: 155, fact: "Alexander Payne's razor-sharp 1999 student council satire." },
      { canonical: "Whisper of the Heart", picks: 130, fact: "Studio Ghibli's 1995 story of a young writer discovering her voice." }
    ],
    "gen-zombie": [
      { canonical: "One Cut of the Dead", picks: 185, fact: "2017 Japanese zombie comedy built around an unbroken 37-minute opening take." },
      { canonical: "Re-Animator", picks: 150, fact: "Stuart Gordon's 1985 H.P. Lovecraft mad-scientist horror-comedy." },
      { canonical: "Return of the Living Dead", picks: 125, fact: "1985 punk horror comedy that coined the zombie craving for 'brains!'." }
    ],
    "gen-western": [
      { canonical: "Dead Man", picks: 165, fact: "Jim Jarmusch's 1995 monochrome Western starring Johnny Depp." },
      { canonical: "The Ox-Bow Incident", picks: 135, fact: "1943 frontier mob-justice drama nominated for Best Picture." },
      { canonical: "Silverado", picks: 120, fact: "Lawrence Kasdan's 1985 all-star throwback Western." }
    ],
    "gen-war": [
      { canonical: "Kelly's Heroes", picks: 180, fact: "1970 WWII heist comedy starring Clint Eastwood behind enemy lines." },
      { canonical: "Three Kings", picks: 150, fact: "David O. Russell's 1999 Gulf War gold-bullion satire." },
      { canonical: "The Dirty Dozen", picks: 130, fact: "1967 Lee Marvin mission-behind-lines classic." }
    ],
    "gen-mystery": [
      { canonical: "The Last of Sheila", picks: 175, fact: "1973 yacht murder-mystery game co-written by Stephen Sondheim and Anthony Perkins." },
      { canonical: "Deathtrap", picks: 135, fact: "Sidney Lumet's 1982 Broadway-thriller puzzle starring Michael Caine and Christopher Reeve." },
      { canonical: "Who Framed Roger Rabbit", picks: 195, fact: "1988 toon-noir detective mystery starring Bob Hoskins as Eddie Valiant." }
    ],
    "gen-dystopia": [
      { canonical: "Strange Days", picks: 175, fact: "Kathryn Bigelow's 1995 Y2K-eve VR memory black-market thriller." },
      { canonical: "Soylent Green", picks: 155, fact: "1973 Charlton Heston dystopian mystery set in overcrowded 2022 New York." },
      { canonical: "THX 1138", picks: 125, fact: "George Lucas's stark 1971 underground dystopian debut." }
    ],
    "gen-monster": [
      { canonical: "Attack the Block", picks: 185, fact: "2011 South London tower-block siege against glowing-fanged aliens." },
      { canonical: "The Blob", picks: 155, fact: "1958 teen monster classic starring a young Steve McQueen." },
      { canonical: "Lake Placid", picks: 130, fact: "1999 giant-crocodile comedy written by David E. Kelley." }
    ],
    "gen-roadtrip": [
      { canonical: "The Straight Story", picks: 185, fact: "David Lynch's G-rated 1999 true story of a man crossing two states on a lawnmower." },
      { canonical: "Pee-wee's Big Adventure", picks: 165, fact: "Tim Burton's 1985 feature debut hunting for a stolen red bicycle." },
      { canonical: "Tommy Boy", picks: 145, fact: "1995 brake-pad sales road comedy starring Chris Farley and David Spade." }
    ],
    "gen-spy": [
      { canonical: "Sneakers", picks: 185, fact: "1992 hacker-security team caper starring Robert Redford and Sidney Poitier." },
      { canonical: "Ronin", picks: 155, fact: "1998 John Frankenheimer espionage thriller famed for its Parisian car chases." },
      { canonical: "The Ipcress File", picks: 120, fact: "1965 bespectacled Harry Palmer Cold War spy classic starring Michael Caine." }
    ],
    "fra-star-wars": [
      { canonical: "Star Wars: The Clone Wars", picks: 185, fact: "2008 theatrical animated feature introducing Ahsoka Tano." }
    ],
    "fra-harry-potter": [
      { canonical: "Fantastic Beasts: The Secrets of Dumbledore", picks: 185, fact: "2022 third Wizarding World prequel with Mads Mikkelsen as Grindelwald." }
    ],
    "fra-mcu": [
      { canonical: "The Incredible Hulk", picks: 195, fact: "2008 Phase One entry starring Edward Norton as Bruce Banner." },
      { canonical: "The Marvels", picks: 145, fact: "2023 cosmic team-up switching Carol Danvers, Monica Rambeau, and Kamala Khan." }
    ],
    "fra-fast-furious": [
      { canonical: "Two-Lane Blacktop", picks: 175, fact: "1971 minimalist cross-country drag-racing film starring James Taylor." },
      { canonical: "Better Luck Tomorrow", picks: 155, fact: "Justin Lin's 2002 indie debut that first introduced Sung Kang's Han Lue." },
      { canonical: "Redline", picks: 130, fact: "Madhouse's hand-drawn 2009 intergalactic hyper-racing anime." }
    ],
    "fra-jurassic": [
      { canonical: "The Lost World", picks: 185, fact: "1925 silent Arthur Conan Doyle adaptation with Willis O'Brien dinosaurs." },
      { canonical: "We're Back! A Dinosaur's Story", picks: 155, fact: "1993 Amblin animated tale of talking dinosaurs in New York City." },
      { canonical: "Carnosaur", picks: 120, fact: "Roger Corman's 1993 low-budget dino thriller rushed out weeks before Jurassic Park." }
    ],
    "fra-tolkien-fantasy": [
      { canonical: "Dragonslayer", picks: 185, fact: "1981 dark Disney-Paramount fantasy with ILM's Vermithrax Pejorative." },
      { canonical: "Krull", picks: 145, fact: "1983 sword-and-space fantasy built around the five-bladed Glaive." },
      { canonical: "The Last Unicorn", picks: 165, fact: "1982 Rankin/Bass animated classic voiced by Mia Farrow and Jeff Bridges." }
    ],
    "trv-animal-title": [
      { canonical: "Cat People", picks: 175, fact: "Jacques Tourneur's 1942 RKO psychological horror classic." },
      { canonical: "The Day of the Dolphin", picks: 130, fact: "Mike Nichols's 1973 sci-fi thriller starring George C. Scott." },
      { canonical: "A Fish Called Wanda", picks: 165, fact: "1988 London heist caper featuring Jamie Lee Curtis and Kevin Kline." }
    ],
    "trv-city-title": [
      { canonical: "Last Tango in Paris", picks: 145, fact: "Bernardo Bertolucci's 1972 French-Italian drama." },
      { canonical: "Tokyo Story", picks: 185, fact: "Yasujiro Ozu's 1953 masterpiece regularly voted among the greatest films ever made." },
      { canonical: "The Philadelphia Story", picks: 165, fact: "George Cukor's sparkling 1940 high-society screwball comedy." }
    ],
    "trv-based-on-book": [
      { canonical: "High Fidelity", picks: 185, fact: "2000 record-store comedy moving Nick Hornby's novel from London to Chicago." },
      { canonical: "The Manchurian Candidate", picks: 150, fact: "1962 Cold War thriller based on Richard Condon's 1959 novel." },
      { canonical: "Solaris", picks: 130, fact: "1972 Soviet sci-fi meditation adapted from Stanislaw Lem's novel." }
    ],
    "trv-twist-ending": [
      { canonical: "Sleepaway Camp", picks: 180, fact: "1983 summer-camp slasher famous for its jaw-dropping final freeze-frame." },
      { canonical: "Witness for the Prosecution", picks: 150, fact: "Billy Wilder's 1957 Agatha Christie courtroom puzzle with Tyrone Power and Marlene Dietrich." },
      { canonical: "The Game", picks: 170, fact: "David Fincher's 1997 paranoia thriller starring Michael Douglas." }
    ],
    "trv-a24": [
      { canonical: "Swiss Army Man", picks: 185, fact: "The Daniels' 2016 surreal survival buddy film starring Paul Dano and Daniel Radcliffe." },
      { canonical: "Under the Silver Lake", picks: 150, fact: "David Robert Mitchell's 2018 Los Angeles neo-noir conspiracy puzzle." },
      { canonical: "Locke", picks: 130, fact: "2013 single-location car thriller starring Tom Hardy." }
    ],
    "dir-villeneuve": [
      { canonical: "Maelstrom", picks: 165, fact: "2000 Canadian drama narrated by a talking fish." },
      { canonical: "August 32nd on Earth", picks: 125, fact: "Villeneuve's 1998 feature debut selected for Un Certain Regard at Cannes." }
    ],
    "dir-fincher": [
      { canonical: "Alien 3", picks: 175, fact: "Fincher's 1992 feature directorial debut set on prison planet Fiorina 161." }
    ],
    "dir-ridley-scott": [
      { canonical: "Legend", picks: 185, fact: "1985 dark fairy tale starring Tom Cruise and Tim Curry as Darkness." },
      { canonical: "The Duellists", picks: 150, fact: "Scott's 1977 Napoleonic debut feature that won Best Debut at Cannes." }
    ],
    "dir-tim-burton": [
      { canonical: "Vincent", picks: 150, fact: "Burton's 1982 black-and-white stop-motion short narrated by Vincent Price." }
    ],
    "dir-james-cameron": [
      { canonical: "Piranha II: The Spawning", picks: 175, fact: "Cameron's 1982 flying-piranha directorial credit filmed in Jamaica." }
    ],
    "star-tom-cruise": [
      { canonical: "Taps", picks: 175, fact: "1981 military-academy drama featuring Cruise's second screen role alongside Sean Penn." },
      { canonical: "Losin' It", picks: 125, fact: "1983 Tijuana road comedy starring a 20-year-old Tom Cruise." }
    ],
    "star-denzel": [
      { canonical: "Mississippi Masala", picks: 185, fact: "Mira Nair's 1991 cross-cultural romance set in Greenwood, Mississippi." },
      { canonical: "A Soldier's Story", picks: 145, fact: "1984 WWII murder mystery reprising Washington's stage role as PFC Peterson." },
      { canonical: "Virtuosity", picks: 125, fact: "1995 cyber-thriller co-starring Russell Crowe as SID 6.7." }
    ],
    "star-hans-zimmer": [
      { canonical: "True Romance", picks: 185, fact: "1993 marimba-driven theme 'You're So Cool' inspired by Carl Orff." },
      { canonical: "Cool Runnings", picks: 155, fact: "1993 Jamaican bobsled favorite scored by Zimmer." },
      { canonical: "Days of Thunder", picks: 130, fact: "1990 Tony Scott NASCAR drama featuring Zimmer's guitar-synth score." }
    ]
  };

  // Editorial/LLM-curated adjustments for "hybrid" prompts where raw Wikipedia sitelinks
  // over- or under-estimate real-world movie trivia familiarity.
  const HYBRID_ADJUSTMENTS = {
    "osc-color-title": {
      "Blue Ruin": { points: 85, picks: 620 },
      "Green Room": { points: 85, picks: 740 },
      "Red": { points: 30, picks: 13800 }
    },
    "osc-number-title": {
      "2046": { points: 85, picks: 680 },
      "Four Lions": { points: 85, picks: 720 }
    },
    "osc-one-word": {
      "M": { points: 85, picks: 780 },
      "Persona": { points: 85, picks: 740 },
      "Ran": { points: 85, picks: 710 },
      "Climax": { points: 85, picks: 690 }
    },
    "osc-stephen-king": {
      "Maximum Overdrive": { points: 60, picks: 3200 },
      "Creepshow": { points: 60, picks: 3900 },
      "Dolores Claiborne": { points: 85, picks: 680 }
    },
    "osc-nyc": {
      "Cruising": { points: 85, picks: 560 },
      "Kids": { points: 85, picks: 720 },
      "25th Hour": { points: 85, picks: 780 }
    },
    "osc-biopic": {
      "Lawrence of Arabia": { points: 85, picks: 640 },
      "Andrei Rublev": { points: 85, picks: 610 },
      "The Mirror": { points: 85, picks: 540 },
      "Control": { points: 85, picks: 690 },
      "Downfall": { points: 60, picks: 4600 },
      "The Pianist": { points: 30, picks: 16400 }
    },
    "osc-musical": {
      "Dancer in the Dark": { points: 85, picks: 710 },
      "Hedwig and the Angry Inch": { points: 85, picks: 640 },
      "Phantom of the Paradise": { points: 85, picks: 580 }
    },
    "gen-space": {
      "Dark Star": { points: 85, picks: 590 },
      "Aniara": { points: 85, picks: 520 },
      "Europa Report": { points: 85, picks: 640 }
    },
    "gen-ocean": {
      "Sphere": { points: 60, picks: 3200 },
      "Leviathan": { points: 85, picks: 580 },
      "Open Water": { points: 60, picks: 2900 }
    },
    "gen-time-travel": {
      "Coherence": { points: 85, picks: 780 },
      "Triangle": { points: 85, picks: 710 },
      "Safety Not Guaranteed": { points: 85, picks: 660 }
    },
    "gen-heist": {
      "Bob le Flambeur": { points: 85, picks: 540 },
      "Sexy Beast": { points: 85, picks: 690 },
      "Widows": { points: 60, picks: 3400 }
    },
    "gen-superhero": {
      "Dredd": { points: 60, picks: 4400 },
      "Mystery Men": { points: 85, picks: 710 },
      "Super": { points: 85, picks: 580 }
    },
    "gen-horror": {
      "The Lighthouse": { points: 60, picks: 4800 },
      "Possession": { points: 85, picks: 690 },
      "Audition": { points: 85, picks: 640 }
    },
    "gen-sports": {
      "Goon": { points: 85, picks: 710 },
      "Foxcatcher": { points: 60, picks: 3300 },
      "Warrior": { points: 60, picks: 4200 }
    },
    "gen-courtroom": {
      "Paths of Glory": { points: 85, picks: 760 },
      "12 Angry Men": { points: 10, picks: 53400 }
    },
    "gen-videogame": {
      "Postal": { points: 85, picks: 490 },
      "Double Dragon": { points: 85, picks: 540 },
      "Silent Hill": { points: 60, picks: 4800 }
    }
  };

  function normalizeTitle(raw) {
    if (!raw) return "";
    return String(raw)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/['’`]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/\bpt\b/g, "part")
      .replace(/\bvol\b/g, "volume")
      .replace(/\bpart\s+ii\b/g, "2")
      .replace(/\bii\b/g, "2")
      .replace(/\biii\b/g, "3")
      .replace(/\biv\b/g, "4")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^(the|a|an)\s+/, "");
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function getScoringMode(promptId) {
    return SCORING_MODES[promptId] || "hybrid";
  }

  function getGems(promptId) {
    return CULT_GEMS[promptId] || [];
  }

  // Score an entry from its Wikipedia sitelinks familiarity signal + prompt percentile.
  // Never returns +100: per Krillion's Fun-Factor Gem Rule, ultra-obscure
  // 0-to-low-sitelink tail entries are kept at +85 (DIRECTOR'S CUT).
  function scoreBySitelinks(sitelinks, maxSitelinks, percentile) {
    const sl = typeof sitelinks === "number" && isFinite(sitelinks) ? Math.max(0, sitelinks) : 0;
    const top = typeof maxSitelinks === "number" && maxSitelinks > 0 ? maxSitelinks : 70;

    // Low-sitelink floor: 0-to-low-sitelink entries are always deep cuts (+85), never +100
    if (sl <= 12) {
      return {
        points: 85,
        picks: clamp(Math.round(220 + sl * 22), 240, 900)
      };
    }

    if (typeof percentile === "number" && isFinite(percentile)) {
      if (percentile <= 0.15 && sl >= 35) {
        return {
          points: 10,
          picks: clamp(Math.round(22000 + sl * 420), 24000, 58000)
        };
      }
      if (percentile <= 0.35 && sl >= 25) {
        return {
          points: 30,
          picks: clamp(Math.round(7000 + sl * 210), 8500, 21000)
        };
      }
      if (percentile <= 0.60 && sl >= 15) {
        return {
          points: 60,
          picks: clamp(Math.round(1200 + sl * 95), 1400, 6500)
        };
      }
      return {
        points: 85,
        picks: clamp(Math.round(220 + sl * 22), 240, 900)
      };
    }

    const ratio = sl / top;
    if (sl >= 55 || (sl >= 34 && ratio >= 0.72)) {
      return {
        points: 10,
        picks: clamp(Math.round(22000 + sl * 420), 24000, 58000)
      };
    }
    if (sl >= 32 || (sl >= 22 && ratio >= 0.48)) {
      return {
        points: 30,
        picks: clamp(Math.round(7000 + sl * 210), 8500, 21000)
      };
    }
    if (sl >= 14 || (sl >= 12 && ratio >= 0.25)) {
      return {
        points: 60,
        picks: clamp(Math.round(1200 + sl * 95), 1400, 6500)
      };
    }
    return {
      points: 85,
      picks: clamp(Math.round(220 + sl * 22), 240, 900)
    };
  }

  function defaultPicksForTier(pts, existingPicks) {
    if (pts === 10) return clamp(existingPicks || 36000, 24000, 58000);
    if (pts === 30) return clamp(existingPicks || 14000, 8500, 21000);
    if (pts === 60) return clamp(existingPicks || 3600, 1400, 6500);
    if (pts === 85) return clamp(existingPicks || 640, 240, 900);
    return clamp(existingPicks || 150, 95, 210);
  }

  function applyScoring(prompt) {
    if (!prompt || !Array.isArray(prompt.answers)) return prompt;

    const mode = getScoringMode(prompt.id);
    prompt.scoringMode = mode;

    const gemList = getGems(prompt.id);
    const gemByNorm = new Map();
    gemList.forEach(function (g) {
      const n = normalizeTitle(g.canonical);
      if (n) gemByNorm.set(n, g);
    });

    const adjMap = mode === "hybrid" ? (HYBRID_ADJUSTMENTS[prompt.id] || {}) : {};
    const adjByNorm = new Map();
    Object.keys(adjMap).forEach(function (title) {
      const n = normalizeTitle(title);
      if (n) adjByNorm.set(n, adjMap[title]);
    });

    // Determine sitelinks distribution across external entries for familiarity curve calibration
    let maxSitelinks = 0;
    const sitelinkValues = [];
    prompt.answers.forEach(function (ans) {
      if (ans && typeof ans.sitelinks === "number" && isFinite(ans.sitelinks)) {
        if (ans.sitelinks > maxSitelinks) maxSitelinks = ans.sitelinks;
        sitelinkValues.push(ans.sitelinks);
      }
    });
    sitelinkValues.sort(function (a, b) { return b - a; });

    function getSitelinkPercentile(sl) {
      if (sitelinkValues.length === 0) return undefined;
      const idx = sitelinkValues.indexOf(sl);
      const pos = idx >= 0 ? idx : sitelinkValues.length - 1;
      return (pos + 0.5) / sitelinkValues.length;
    }

    // Deduplicate by normalized canonical (prefer curated over external)
    const deduped = [];
    const seenNorm = new Set();

    prompt.answers.forEach(function (ans) {
      if (!ans || !ans.canonical) return;
      const norm = normalizeTitle(ans.canonical);
      if (!norm || seenNorm.has(norm)) return;
      seenNorm.add(norm);

      const isCurated = ans.source !== "wikidata";
      const gemDef = gemByNorm.get(norm);

      if (gemDef) {
        ans.points = 100;
        ans.gem = true;
        ans.picks = clamp(ans.picks || gemDef.picks || 150, 95, 210);
        if (!ans.fact && gemDef.fact) {
          ans.fact = gemDef.fact;
        }
      } else {
        ans.gem = false;

        if (!isCurated && typeof ans.sitelinks === "number") {
          const mech = scoreBySitelinks(ans.sitelinks, maxSitelinks, getSitelinkPercentile(ans.sitelinks));
          ans.points = mech.points;
          ans.picks = mech.picks;
        } else if (ans.points >= 100) {
          // Enforce Fun-Factor Gem Rule: non-gem entries cap at +85
          ans.points = 85;
          ans.picks = defaultPicksForTier(85, ans.picks);
        }

        // Apply editorial/LLM-curated adjustments in hybrid mode
        if (mode === "hybrid") {
          const adj = adjByNorm.get(norm);
          if (adj) {
            const adjPts = Math.min(85, adj.points);
            ans.points = adjPts;
            ans.picks = defaultPicksForTier(adjPts, adj.picks);
            if (adj.fact && !ans.fact) {
              ans.fact = adj.fact;
            }
          }
        }

        // Final safety clamp: never allow +100 on a non-gem entry
        if (ans.points >= 100) {
          ans.points = 85;
          ans.picks = defaultPicksForTier(85, ans.picks);
        }
      }

      deduped.push(ans);
    });

    // Ensure every curated gem for this prompt is present
    gemList.forEach(function (g) {
      const n = normalizeTitle(g.canonical);
      if (n && !seenNorm.has(n)) {
        seenNorm.add(n);
        deduped.push({
          canonical: g.canonical,
          points: 100,
          picks: g.picks,
          aliases: [],
          fact: g.fact,
          gem: true,
          source: "curated"
        });
      }
    });

    prompt.answers = deduped;
    return prompt;
  }

  window.Krillion.Curation = {
    SCORING_MODES: SCORING_MODES,
    CULT_GEMS: CULT_GEMS,
    HYBRID_ADJUSTMENTS: HYBRID_ADJUSTMENTS,
    normalizeTitle: normalizeTitle,
    getScoringMode: getScoringMode,
    getGems: getGems,
    scoreBySitelinks: scoreBySitelinks,
    applyScoring: applyScoring
  };
})();
