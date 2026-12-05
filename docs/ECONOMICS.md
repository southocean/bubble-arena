# Bubble Arena — economics

Big-picture notes on whether Bubble Arena can make money and what it takes. Written 5 Dec 2026 from web research + a look at the repo. Not legal advice.

## 1. Vietnam rules: what triggers them is who you serve, not the game's style

Vietnam's online-game law (Decree 147/2024, in force 25 Dec 2024) applies to **who you serve**, not to what the game looks like:

- Foreign companies can't offer online games to players in Vietnam from abroad. Serving Vietnam needs a Vietnamese company, a licence for multiplayer server games (G1), and approval for each game before release.
- **Casino-style games and games showing playing cards can no longer get a licence at all**: Tá Lả, Sâm, Tiến Lên, Poker and Bầu Cua can never be legal there.

So Vietnam as a market is mostly closed. Selling to everyone else from Sweden, Vietnamese flavour is legal; it's just a niche (Vietnamese abroad + Westerners curious about Asian games).

Two risks that matter more:

- **Gambling.** No real money or purchasable coins near Bầu Cua or Poker. Swish between friends is fine; commercial betting brings in Spelinspektionen, and app stores restrict simulated gambling.
- **Copying famous games.** Copyright doesn't protect rules; it protects the name, art and rules text, and trademark law protects the name (US: *DaVinci v. Ziko* — a full Bang! rules copy was fine). Our house rule already fits: own names, rules text and art. Once money is involved, also keep publishers' trademarks (Codenames, Dixit, Catan…) out of marketing.

## 2. Reworking art and adding languages

Repo check (5 Dec): about **4,000 lines of Vietnamese text hard-coded** across 26 games (Ma Sói 427, Chém Gió 351, Khẩn Hoang 273, Giang Hồ 247…). No translation layer: only `games/cards/ui.js` (vi/en WORDS) and Ma Sói (VI/EN) have a small switch.

| Layer | Effort | Notes |
|---|---|---|
| Translation system + English for all games | ~1–2 weeks of sessions | Mostly mechanical. After that each language = machine translation + native check. |
| Word/content games (Mật Mã's 397 words, Spy locations, Chém Gió) | Medium, per language | Need a new word list per language, not a translation. |
| Art and theme | ~1 day per game with the art pipeline | Theme packs = art + names + flavour text. |

Advice: **don't strip out the Asian look** — Hanamikoji and Tokaido sell in the West because of it. Translate everything, then:

- **Universal games** (Uno-like, Poker, werewolf, Codenames-like, Spy, Catan-like, Ticket-to-Ride-like): neutral or European theme by default.
- **Vietnamese card games**: stay Vietnamese as a cultural feature.
- Only the flagships (Pháo Nổ, Ma Sói) might be worth two looks.

Languages, roughly by board-game market: English → German → French → Spanish → Portuguese (BR) → Swedish; Asian languages later.

## 3. Board Game Arena (BGA)

- **Owner:** Asmodee since 2021; in Nov 2026 Asmodee said it will invest more in BGA. Founder Grégory Isabelli.
- **Size:** claims ~10.9 M players and ~1,470 games (600+ a few years ago) — adding games quickly.
- **Official names, licensed:** real names and original art. Publishers grant a non-exclusive licence; coding is mostly volunteers or paid freelancers via BGA Studio; BGA checks quality, publisher signs off after a test.
- **Money:** Premium **€42/year or €5/month**. Premium revenue split by **play time** (5% of premium hours → 5% of that month's pool). Publishers get roughly 33–50% of what their game earns. Total revenue not published.
- **What's premium:** the publisher decides; usually newer hits (7 Wonders, Splendor). About **28%** of the catalogue (377 of 1,342 in one 2026 count). Premium also gets early access to games in testing + extra features.
- **Free tier:** worth it. ~70% of games free to start, and **anyone can join a premium game free if one premium member creates the table** → in practice BGA charges one person per group. The key lesson for us.
- **What BGA doesn't cover:** same-room party play with a TV + phones, and Vietnamese card games.

## 4. Other online versions — do they make money?

- **Jackbox** (TV + phones, closest to us): ~$30 party packs; private, no revenue published; pandemic boom then slump.
- **Wolvesville** (werewolf app): free, purchases + ads; tracker estimates low and conflicting.
- **Tabletop Simulator, Tabletopia, official Catan / Ticket to Ride apps:** paid per game or in-app purchases.
- **Free browser games** (skribbl, Gartic Phone): ads only, small unless viral.

Pattern: platforms and party packs make money; single free clones mostly don't.

## 5. One arena or separate games?

**Both: one arena as the product, separate games as the marketing.** People search "werewolf online with friends", not "Bubble Arena". Each game gets its own landing page (`yourdomain.com/werewolf`); every room runs on the arena.

**How to charge** (BGA/Jackbox model): **the host pays, everyone joins free on their phone.**

- €2 party pass for one evening
- €4/month or €30/year
- cosmetic packs (exclusive painted emoji, card backs, tables)

No ads — they ruin a TV party.

**Honest maths:** 1,000 paying hosts × €30 ≈ €30k/year. At a 2–5% paying rate that needs 20–50k groups playing monthly. Cloudflare costs stay tiny. **Building isn't the bottleneck; getting found is.**

**Apps: not yet.** No-install web is an advantage (Jackbox players join through a website too). Stores take 15–30% and Apple requires its own payments. Apps mainly help discovery; a TV app could help later; wrapping the site as an app is cheap then.

**New work:**

- domain + login + payments — a seller-of-record (Paddle / Lemon Squeezy) handles EU VAT
- privacy policy (GDPR)
- support
- marketing — by far the biggest job

Keep rooms private by code, no public lobby or chat, so there's never strangers to moderate.

## 6. An original narrative game

More work, no proven demand — but it's the only thing we fully **own** (Steam, sales, licensing, zero copyright risk) and what makes the arena unique. Ma Sói's narrator + comic strips and Tranh Kể are already narrative party games.

Order:

1. Versions of proven games bring players in.
2. An original story-driven party game launches *inside* the arena to people already there (how Jackbox launches originals).

## Next steps

1. Market: global, English first, sold from Sweden. Vietnam: no marketing, no Vietnamese payments.
2. Domain, translation system, polish the 8–10 strongest games in English.
3. Test the host-pays pass on friends of friends — who actually pays.
4. Short TikTok-style clips of real TV + phone moments from the recording pipeline — cheapest marketing.
5. Design the original narrative game alongside.

Our own pain point ("we can never find an online version") is a real signal; next, check whether groups beyond ours feel it too.

## Decisions (Nam, 5 Dec 2026)

- **No Vietnam focus at all.** The commercial version targets the international market. Nothing explicitly Vietnamese: no Vietnamese game names, text, places or characters.
- **Asian flavour is fine** (e.g. Dixit-like paintings), but **mix in European flavour** to keep the roster neutral: swap *some* characters in some games to European ones rather than redrawing whole rosters.
- **Vietnamese card games are hidden** in the commercial version (Tá Lả, Sâm, Tiến Lên…).
- **No gambling** in the commercial version (Bầu Cua, Poker with stakes, Swish settling: out).
- **Focus: party games** — simple, intuitive, playable drunk. Some strategy games on the side; scale towards whatever demand shows.
- Agrees with the 5 next steps above. Original narrative game: Nam has ideas, thinking about it.

## Part 2 — licensing, free-to-play, marketing, party-game gaps

### How BGA gets licences

- **Both sides start it.** A developer picks a game from BGA's licensing page; if the game isn't licensed yet, the page generates a template email the developer sends to the publisher. Publishers can also approach BGA themselves (a form on the publisher page grants a licence to the volunteer developers).
- **BGA asks for one game at a time**: a developer should finish a game before requesting another, because publishers expect each licence to end in a live game.
- After a playtest the publisher signs off and asks for the official release.
- At ~1,400 games BGA is now the default online destination, so many publishers come to it.
- **History:** founded 2010 by Grégory Isabelli and Emmanuel Colin, started as an amateur service. At the Asmodee deal (Feb 2021): 250+ games, 5 M+ members. No public figures on whether it was profitable before. Isabelli later said earlier prices had been too low.

**For us:** we have to initiate, and nobody owes an unknown platform a licence. Asmodee owns BGA, so Asmodee's studios (Catan, Ticket to Ride, Dixit, 7 Wonders, Just One…) are unlikely to license a competitor. Realistic targets: independent party-game publishers and designers whose games are *not* on BGA (BGA is weak on party games), approached once we show traction. Offer the BGA-style revenue share (a pool split by play hours). Our edge over BGA's volunteer model: one in-house team, consistent quality and speed.

### Free-to-play against BGA

BGA's free tier is generous, so ours has to be too: **every game free to play**. Money then comes from a hybrid:

- **cosmetics**: emoji sets, card backs, table surfaces, avatars, narrator voices
- **content packs**: themed word/prompt packs (holiday, adult — Jackbox's Naughty Pack model)
- **host perks**: bigger rooms, early access to new games, custom word lists, saved groups

Cosmetics alone are usually weak among board-game players, so keep the host pass in the mix. If licensed games are included, the publisher pool can be split by play hours whatever the revenue source.

### Jackbox

- A **party pack** = 5 games sold as one purchase (~$25–30) on Steam, consoles, phones and TV boxes. Only the host buys; players join free at jackbox.tv on their phones. Up to 8 players + a large audience that votes.
- One new pack a year (Pack 11 in Oct 2025, Pack 12 in Oct 2026) plus standalones (Naughty Pack, Survey Scramble, Drawful 2, Quiplash 2 InterLASHional…). Roughly 70 titles in all, many of them sequels (Fibbage, Quiplash, Drawful, Trivia Murder Party).
- **Can we cover them?** The rules are free: many Jackbox games are digital versions of old parlour games (Balderdash → Fibbage, telephone pictionary → Drawful). Their names, prompts, characters, art and jokes are protected. So: same genres, our own names, prompts, art and twist.

### Party games to look at first

The gap is less "not online at all" than **"no good same-room version on a TV + phones"**. To verify title by title before building:

| Game (genre) | Online today, as far as found |
|---|---|
| Herd Mentality (match the majority answer) | No official online version found |
| Hues and Cues (colour-grid clue guessing) | Top Amazon party seller; no strong online version found |
| Monikers / Time's Up (celebrity charades rounds) | Weak online |
| Just One (co-op one-word clues) | Not found online in this search |
| The Chameleon / A Fake Artist (find the one who doesn't know) | Fan sites |
| Wavelength (guess on a spectrum) | Free mobile app exists |
| Decrypto (team codes) | Fan browser helper |
| Telestrations (draw/guess chains) | Gartic Phone dominates |
| Secret Hitler / Avalon (hidden roles) | Fan sites; Secret Hitler is CC BY-NC-SA — commercial use needs a licence |
| Taboo / Articulate, Wits & Wagers, Blank Slate | Unchecked |

### Marketing

- **Built-in virality:** every guest phone sees the brand on join; give guests an easy "host your own" path afterwards.
- **Short video:** TV + phone party moments for TikTok/Reels/Shorts (the recording pipeline already exists).
- **Discord Activities:** social games run inside Discord voice calls — a large ready-made audience.
- **Streamers:** Jackbox grew through Twitch; an audience/stream mode helps.
- **Search + AI answers:** "how to play" and "games like X" pages for each genre. Writing about real games (rules explainers, reviews, comparisons) needs no licence as long as it uses no publisher art or rulebook text and implies no endorsement. Be careful with "play [trademark] online" wording for our own versions.
- **Seasonal pushes:** Christmas, New Year, Halloween packs.

### Domain

- `bubblearena.com` is taken (it serves a site). `.party`, `.games`, `.app` were unregistered on 5 Dec; `.gg`, `.io`, `.tv` couldn't be checked automatically.
- **Problem with the name:** "bubble" collides with endless bubble-shooter games (Bubble Shooter Arena etc.), so search results are crowded. Ranking matters more than the domain for search traffic, but a short, spellable, distinctive name matters for word of mouth (someone shouting it across a room). Worth brainstorming before buying.

## Sources

- [BGA premium page](https://boardgamearena.com/offer?WELC0MEDE=)
- [BGA price change July 2025](https://forum.boardgamearena.com/viewtopic.php?p=215419)
- [BGA for publishers deck](https://www.slideshare.net/boardgamearena/your-games-on-board-game-arena-bga-for-publishers-255756100)
- [BGA publisher page](https://en.boardgamearena.com/gamepublishers)
- [How a game gets on BGA](https://boardgamegeek.com/thread/3138589/how-a-game-gets-on-board-game-arena)
- [What's free on BGA](https://www.curiorank.com/blog/board-game-arena-beginners-guide)
- [Asmodee to invest in BGA, Nov 2026](https://boardgamewire.com/index.php/2026/11/16/asmodee-eyes-fresh-publishing-board-game-arena-investment-as-board-game-sales-jump-18-tcg-boom-fuels-profit-surge/)
- [Tilleke: Decree 147](https://www.tilleke.com/insights/a-closer-look-at-vietnams-decree-147-on-internet-services-and-online-information/8/)
- [VietnamNet: casino and card games banned](https://vietnamnet.vn/en/vietnam-tightens-online-gaming-rules-bans-casino-style-and-card-based-games-2346909.html)
- [ABA: board games and IP law](https://www.americanbar.org/groups/intellectual_property_law/publications/landslide/2014-15/march-april/not-playing-around-board-games-intellectual-property-law/)
- [Bang! clone ruling](https://gamedeveloper.com/business/texas-court-affirms-game-mechanics-not-protected-under-copyright-law)
- [Jackbox after the pandemic](https://www.gamedeveloper.com/business/how-jackbox-games-navigated-the-post-pandemic-sales-slump-ft-mike-bilder)
- [Wolvesville estimates (AppGoblin)](https://appgoblin.info/apps/org.faudroids.werewolf)
- [BGA game licences (developer docs)](https://be.doc.boardgamearena.com/BGA_Game_licences)
- [BGA available licences](https://da.boardgamearena.com/licensing)
- [Asmodee acquires BGA (press release)](https://www.gamespress.com/ASMODEE-ACQUIRES-THE-DIGITAL-PLATFORM-BOARD-GAME-ARENA-TO-PURSUE-INNOV)
- [BGA acquisition notes](https://mjtsai.com/blog/2023/06/19/board-game-arena-acquisition/)
- [Jackbox Party Pack 12 games](https://www.jackboxgames.com/blog/here-are-all-5-games-in-the-jackbox-party-pack-12)
- [Jackbox catalogue (Backloggd)](https://backloggd.com/company/jackbox-games/)
- [Wavelength (Wikipedia)](https://en.wikipedia.org/wiki/Wavelength_(game))
- [Fan list of online party games](https://alinachin.github.io/onlineboardgames.html)
- [Amazon party-game sales estimates](https://www.asinsight.com/report/US/fun-party-games-for-adults)
