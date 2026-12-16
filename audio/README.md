# Pixel Pizza audio

> **16 Dec 2026:** the two music loops were removed (Carl: replace the music with ambience). The background is now
> real CC0 restaurant ambience in `miljo/`, see `KALLOR.md`. Everything below about music is history.

All sound effects and both music loops were made on our own machine with local AI models. Nothing is bought, stock or
cloud-generated, and no API keys were used. They were made on 2026-12-13 with these scripts in
`D:\GamesProjects\ai-ljud\`:

- `gen_pizza_sfx.py` generates the effects (Stable Audio Open 1.0).
- `gen_pizza_musik.py` generates the music (ACE-Step v1 3.5B).
- `pizza_valj.py` trims, analyses, sets loop points and encodes.
- `pizza_kedja.sh` runs music and then effects, waits for our turn in `_lock/KO.md`, and takes `heavy.lock` per sound.
  `pizza_kor.py` adds BelowNormal priority and the 6 GB RAM guard.
- `pizza_readme.py` writes this file.

Raw takes, spectrogram sheets and measurements are in `ai-ljud\ut-pizza\`.

**Total size:** 1.92 MB (25 effects + 2 music loops).

## How the takes were chosen (honest note)

Nobody has listened to these files yet. The session that made them cannot hear audio. Each take was chosen from:

- spectrograms of the raw take and the trimmed take (`ut-pizza/sfx/raw_*.png`, `ark*.png`),
- measurements: length after trimming, spectral centroid, onsets, share of near-silence, and level spread for loops
  (`ut-pizza/sfx/matt.json`),
- the prompt, for example whether a bell strikes once or three times, or whether a "pour" is continuous.

Carl should listen before release, especially to the sounds listed under **Listen first** below. A take is easy to
swap with `pizza_valj.py koda <name>=<take>`; all takes are kept as raw files.

## Licences

- **Effects** were made with **Stable Audio Open 1.0** (`stabilityai/stable-audio-open-1.0`) under the Stability AI
  Community License. Commercial use is free below USD 1 M annual revenue, and the generated audio is ours.
- **Music** was made with **ACE-Step v1 3.5B** under Apache 2.0. The prompts ask for an original melody in a general
  style (mandolin, accordion, acoustic guitar). They name no song, composer, artist or brand.

## Effects (`sfx/`)

- **Model settings:** Stable Audio Open 1.0, 120 steps, fp16, three takes per sound, one take per pass with a CPU
  generator. Take *k* uses seed + (*k* − 1); the seed is `5000 + 7 × (sum of the name's character codes)`.
- **Negative prompts** (per sound in `gen_pizza_sfx.py`):
  - `low quality, music, melody, speech, voice, talking, singing, distorted, muffled`: `krita`, `deg`, `sas`, `ost`, `palagg`, `lucka`, `spade_in`, `spade_ut`, `slang`, `kartong`, `tallrik`, `dorr`, `mynt`
  - `low quality, music, melody, speech, voice, talking, singing, distorted, muffled, noise hiss, reverb tail`: `klick`, `tick`, `fel`, `fras`, `brand`, `lysror`, `kassa`
  - `low quality, speech, voice, talking, singing, vocals, choir, distorted, muffled, out of tune`: `klar`, `pass`, `glad`, `sur`, `niva`
- **Processing:** mono, trimmed so the sound starts immediately (or just before the peak for the peel swoosh), cut at
  the first silence after the main event, faded out, and normalised to −1 dBFS peak.
- **Encoding:** AAC `.m4a`, 72 kbps; 96 kbps for the loop and `niva`.
- **Loop:** `fras` takes a 3 s segment 1.5 s in, with a 0.4 s equal-power crossfade, so it loops without a seam.
- **In the game:** `js/sound.js` maps the game's names to the files (column 2). Composite sounds: `ovenin` is
  `lucka` + `spade_in` 70 ms later, `ovenout` is `lucka` + `spade_ut`, and `buy` is `mynt` + `kassa`.

| File | Game name | Take | Seed | Prompt | Why this take |
|---|---|---|---|---|---|
| klick | `click` | 1 | 8682 | Single short soft wooden click, tiny tap on a wooden button, close up, isolated | all three are near-identical 80 ms clicks; take 1 has the most low body under the click |
| tick | `tap` | 2 | 7990 | Single tiny light tick, a fingernail tapping once on a wooden menu board, very short, close up, isolated | shortest and brightest (50 ms), so it reads as a light tick next to `klick` |
| krita | `chalk` | 3 | 8775 | Short piece of chalk writing a quick stroke on a slate blackboard, scratchy chalk tap and scrape, close up foley | one tap followed by a high scratchy band (chalk stroke); take 1 was three separate taps |
| fel | `fel` | 1 | 7177 | Soft muted wooden bonk, single dull low knock on a wooden counter, short | clean single low knock; take 2 had a second hit at the end |
| deg | `dough` | 1 | 7128 | Ball of soft pizza dough slapped down hard onto a floured wooden kitchen counter, wet heavy slap thud, close up foley | cleanest slap: broadband hit with a low decay and nothing after it; take 3 had a hum after the slap |
| sas | `sauce` | 1 | 7289 | Ladle of thick tomato sauce poured and spread onto pizza dough, wet squelchy pour and smear, close up kitchen foley | about 1 s of continuous wet, crackly pour; takes 2–3 were a short splat after a build-up |
| ost | `cheese` | 3 | 7396 | Handful of grated cheese sprinkled onto a pizza, soft light dry rustle and patter, close up kitchen foley | even light patter over ~0.6 s; take 1 was too sparse and long |
| palagg | `sprinkle` | 1 | 9340 | Handful of sliced vegetables and pepperoni dropped onto a pizza, soft quick patter of small food pieces landing, close up kitchen foley | several separate pieces landing over 0.8 s, which fits a handful of toppings |
| lucka | `ovenin/ovenout` | 3 | 8698 | Heavy cast iron oven door opening with a metallic creak and clank, pizza oven hatch, close up foley | single metallic clank with a ringing tail, 0.4 s; it plays with every oven move, so the shortest door won. Take 2 has a nicer creak but lasts 1 s |
| spade_in | `ovenin (after the door)` | 2 | 10846 | Wooden pizza peel sliding a pizza onto a hot stone oven floor, quick dry scrape and swoosh, close up kitchen foley | rising scrape that ends in a soft thud, like a pizza landing on stone |
| spade_ut | `ovenout (after the door)` | 2 | 10972 | Metal pizza peel scooping a pizza off a stone oven floor and pulling it out, quick scrape then a swoosh, close up kitchen foley | short scrape and then a swoosh; take 3 had metallic ringing in it |
| fras (loop) | `loop('fras')` | 2 | 7997 | Pizza baking inside a hot wood fired oven, crackling fire and gentle sizzling of cheese, steady, continuous | steady noise bed with crackles and the warmest tone (centroid 4.9 kHz against 7–8 kHz); take 1 had long gaps, take 3 was a bright hiss that tires the ear as a loop |
| klar | `ok` | 1 | 7982 | Single bright ding of a small mechanical kitchen timer bell, one clear ring, short, isolated | one clean ding with pure partials; takes 2–3 strike twice |
| brand | `burnt` | 1 | 8633 | Sharp sizzle and hiss of food burning in a hot oven, burst of steam and smoke, crackling, then a short sad fizzle, close up | burst of hiss with the longest crackling tail (0.5 s) |
| slang | `trash` | 1 | 8731 | Food scraped off a plate and dumped into a metal kitchen trash bin, soft heavy thud and lid clank, close up foley | scrape, heavy thud and a metallic bin ring |
| kartong | `box` | 1 | 10306 | Cardboard pizza box folded shut, flap closing with a soft papery thump, close up foley | one clean papery thump; take 3 had noise before the hit |
| tallrik | `plate` | 1 | 10285 | Ceramic dinner plate set down on a wooden counter, short clear clink and knock, close up foley | clink with clear ceramic ringing partials |
| pass | `bell` | 2 | 8074 | Single ding of a chrome service desk bell, restaurant kitchen order up bell, one clear ring, isolated | one strike and a clean ring-out; take 1 struck three times |
| lysror | `buzz` | 2 | 9782 | Old fluorescent tube light flickering, short electric buzz and crackle, ballast hum stutter, close up | two crackling bursts 0.22 s apart, like a tube flickering; take 3 was mostly a 16 kHz whine |
| dorr | `door` | 3 | 8075 | Small brass bell on a restaurant door jingling as a customer enters, door opening, short | bell jingle for 0.6 s and then a decay; take 1 was brighter and harsher |
| kassa | `cash` | 1 | 8717 | Old mechanical cash register cha-ching with a bright bell and the drawer sliding open, short | mechanical clicks and then a bell with clear partials (cha-ching); takes 2–3 had no bell |
| mynt | `coin, buy` | 3 | 8194 | A few coins dropped onto a wooden counter, bright metallic clinks and a short jingle, close up foley | shortest (0.4 s) with clear metal ringing; tips come often, so short won |
| glad | `happy` | 1 | 7856 | Short happy positive game chime, two quick rising bright mandolin notes, satisfied customer, cheerful, isolated | five quick plucked notes in a bright register (centroid 1.85 kHz); take 3 was a held low chord |
| sur | `sad, miss` | 3 | 7424 | Short grumpy negative game sound, descending muffled tuba blat, unhappy customer, comedic, short | a clear low blat that swells and dies (0.6 s); take 2 was only 0.27 s. It sits around 240 Hz, which can be weak on a phone speaker |
| niva | `fanfare` | 2 | 8011 | Short happy video game level up fanfare, quick ascending mandolin and accordion notes ending on a bright major chord, cheerful Italian flavour | the most note movement at the start before the final chord; takes 1 and 3 were mostly one held chord |

## Music (`music/`)

Both songs were made with ACE-Step v1 3.5B: 60 steps, guidance 15, APG, euler, lyrics `[instrumental]`, bf16, two
seeds per song. The seed for take *f* is `(31 × sum of the name's character codes + 1009 × f) mod 100000`.

| File | Take | Seed | Length | Prompt |
|---|---|---|---|---|
| dag (kitchen, day) | 1 | 10309 | 70.94 s | instrumental, original melody, video game soundtrack for a cozy pixel art pizzeria tycoon game, traditional Italian restaurant folk style, high quality, seamless loop, cheerful relaxed daytime music in a busy little pizza kitchen, mandolin lead melody with tremolo, accordion chords, nylon string acoustic guitar strumming, upright bass, light tambourine and soft hand percussion, warm and sunny, steady gentle groove, not distracting, C major, 112 bpm |
| kvall (evening menu, start screen, designer) | 2 | 18696 | 55.36 s | instrumental, original melody, video game soundtrack for a cozy pixel art pizzeria tycoon game, traditional Italian restaurant folk style, high quality, seamless loop, calm warm evening music, candlelit trattoria after closing, slow accordion melody with soft mandolin tremolo, gentle fingerpicked acoustic guitar, soft upright bass, no drums, cosy and peaceful, waltz feel, F major, 84 bpm |

**Why these takes:**

- `dag` take 1 is even and bright, with a steady pulse and no gaps. Take 2 was bass-heavy (centroid 265 Hz) and had a
  dropout at 88 s.
- `kvall` take 2 is the most even (level spread 1.1 dB). Take 1 had the bass drop out four times.

**Loops:** the loop end was chosen where the next 4 s match the start best in both harmony (12-tone chroma) and
rhythm (onset envelope), followed by a 0.6 s equal-power crossfade into the start. `dag` starts 8 s in, after the
intro, and is cut at 78.94 s (chroma match 0.78; the median across the song is 0.56). `kvall` starts at
0 s and is cut at 55.36 s (chroma 0.79, above the song's 95th percentile). The game loops the decoded
buffer with `AudioBufferSourceNode.loop` and skips AAC's priming silence, so there is no gap. `tools/ljud-test.mjs`
checks the step at the seam. Encoding: AAC stereo, 112 kbps.

## Listen first

- **`glad` / `sur`** (happy and grumpy guest): short musical stingers chosen from measurements only.
- **`sas`** (sauce): a "pour" is hard to judge from a spectrogram. It might sound more like crackle than liquid.
- **`fras`** (oven loop): it runs the whole time a pizza is baking, so it must not tire the ear.
- **The music:** neither song has been heard. Check that the melody sounds original and that there are no
  vocal-like artefacts (ACE-Step sometimes adds a hum even with `[instrumental]`). Also check the `dag` loop seam at
  about 70 s.
