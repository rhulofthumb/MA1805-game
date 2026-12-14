# The Naughty Professor

## Description of the project

For this project, I chose **Option 2** from the brief.

> A game that subverts / extends established game mechanics and also explores a theme

The game will explore the misuse of academic status and the erosion of accountability. I will use satire to examine how a professor can treat a PhD as a claim to special treatment, dismiss criticism from students and colleagues, and get away with it when the university values his reputation over their concerns.

The Naughty Professor is a single player, top down action-adventure game I have bult using p5.js. Set in a fictional university town, it follows Professor Victor von Ego. When the university introduces a policy to hold staff accountable for how they treat students and colleagues, Victor sets out to prove that the rules still don’t apply to him.

I have designed the game to take players through eight playable scenes across the campus. Players will navigate each location, interact with its characters, complete a mission and try to avoid getting caught. I have replaced the familiar lives system by giving Victor three PhD certificates that serve as his lifelines/currency. Each time he’s caught, one certificate is revoked. Losing all three ends the game. Staying in the game will depend on the same credentials Victor counts on to shield him from consequences.

The story will begin with petty demands for special treatment and escalate into abuses of power, such as taking credit for a student’s research. I want players to laugh at Victor’s sense of entitlement and then reckon with the harm he causes, especially when advancing through the game means helping him get his way.

I have aimed to deliver a compact, full-screen desktop browser game with a retro look and an overhead viewpoint.

## Inspirations and research

- The original *Grand Theft Auto* (1997) was my starting point for the overhead view and mission structure. I wanted to use that setup to make the campus a playable space where students, staff and investigators can respond to what Victor does. [GamesRadar+ interview with Brian Baglow](https://www.gamesradar.com/the-secret-to-grand-theft-autos-success-the-point-was-not-the-controversy-it-was-the-empowerment/)
- Pierre Bourdieu describes academic qualifications as a form of cultural capital that institutions formally recognise. This gave me a way to frame Victor’s authority as something the university helps confer and can call into question. [Pierre Bourdieu, *The Forms of Capital* (1986)](https://jan.ucc.nau.edu/~sj6/Bourdieu%2C%20The%20Forms%20of%20Capital.pdf#page=3)
- Ian Bogost uses the term *procedural rhetoric* to explain how a game can make an argument through its rules. I wanted the player to experience the protection Victor gets from his academic status by relying on his certificates and losing one when he’s caught. [Ian Bogost, *Persuasive Games* (2007)](https://ianbogost.com/books/persuasive-games/)

## Process

I have outlined the eight scenes by identifying what Victor wants, whose interests he ignores and how that person might respond. I prototyped one campus scene in p5.js with simple shapes. It covers movement, collisions, a mission objective and a complete retry. If Victor is caught, the scene restarts with one fewer certificate. Losing the last one brings up the game over screen.

Once that loop worked, I reused the movement, interaction and retry logic across the other scenes. Each scene gets its own layout, characters, objective and dialogue. I also prototyped an ethics alert so that complaints can lead to more scrutiny in later scenes. That makes an apparently successful mission create problems for the player to deal with later.

I have built the menus, mission prompts and certificate display into the full screen layout. Before adding visual and audio detail, I tested a complete run in a desktop browser, including retries, scene transitions and restarting after game over. I also checked whether players can read the objectives and see their remaining certificates at different window sizes.

Total project size is 848 lines of code excluding comments.

## Critical reflection

One risk is that players read the certificate mechanic as a joke about losing a life and come away thinking Victor’s mistake was getting caught.

The question I should ask players is if they thought the game was satirising, what losing a certificate meant to them and where they noticed consequences beyond Victor’s own losses. Their answers will help me judge whether the dialogue and mechanics communicate the university’s role in protecting his status.

## Assets

### Visuals and typography

I created the title artwork as a static image at `assets/title.png` using Pricedown Black by Raymond Larabie of Typodermic Fonts. The rest of the interface will use the browser’s system monospace font. [Pricedown typeface](https://typodermicfonts.com/pricedown/)

I drew the campus maps, rooms, characters, vehicles, PhD certificates, radar and interface icons directly in `sketch.js` using p5.js shapes.

### Sound effects and music

The five Freesound effects carry a CC0 1.0 licence, and Kevin MacLeod’s soundtrack carries a CC BY 4.0 licence. I use the original recordings and adjust their playback levels in the game. [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

| Asset | Creator | Project file | Planned use | Source |
| --- | --- | --- | --- | --- |
| Retro video game sfx - Collect 4 | OwlStorm (Ashe Kirk / Owlish Media) | `assets/audio/collect.wav` | Item collection, objective progress, escaping pursuit and minor chapter completion | [Freesound](https://freesound.org/people/OwlStorm/sounds/404778/) |
| “Alert” Video Game Sound | EVRetro | `assets/audio/alert.wav` | Starting pursuit, being spotted again and rising ethics levels | [Freesound](https://freesound.org/people/EVRetro/sounds/495004/) |
| Retro video game sfx - Fail | OwlStorm (Ashe Kirk / Owlish Media) | `assets/audio/fail.wav` | PhD revocation, a failed hearing and the deadline expiring | [Freesound](https://freesound.org/people/OwlStorm/sounds/404743/) |
| Fanfare - Rpg | colorsCrimsonTears | `assets/audio/fanfare.wav` | Securing board support and earning the promotion | [Freesound](https://freesound.org/people/colorsCrimsonTears/sounds/566203/) |
| UI Hover Digital Blip | Qvantor | `assets/audio/blip.wav` | Menu selections and confirming dialogue or narrative screens | [Freesound](https://freesound.org/people/Qvantor/sounds/878246/) |
| Spy Glass | Kevin MacLeod (incompetech.com) | `assets/audio/theme.mp3` | Looping background music during chapters and dialogue | [Incompetech](https://www.incompetech.com/music/royalty-free/index.html?isrc=USUAN1500058) |
