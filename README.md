# For-Desi

Make an anime-style "carry" video from screenshots of your game characters, right in the browser. Your friend keeps getting wiped, calls for help, and the hero turns up, tucks them under one arm and flattens the boss. You choose the segments, rewrite every line and export a vertical MP4.

**Live:** https://josephsnell95.github.io/for-desi/

It started as a one-off Christmas video for a Sword X Staff guild leader ([the original](https://github.com/Josephsnell95/the-carry), made in Python). This is the same idea, rebuilt so anyone can make their own.

## Using it

1. **Cast.** Upload a screenshot for each role. Character profile or wardrobe screens with a plain background work best. The background is removed automatically, then you tidy it with the erase and restore brushes (pets, health bars and UI usually need erasing). For the heart-eyes segment, tap the carried character's eyes.
2. **Story.** Reorder, remove or add segments, and edit any text. Names are templated, so `{hero}`, `{me}`, `{jester}` and `{boss}` fill in automatically.
3. **Export.** "Make the video" renders every frame and gives you an MP4 to download or share.

Nothing you upload leaves your device. There's no server, only static files on GitHub Pages.

## How the story stays coherent

Each segment declares:

- **roles:** the cast it draws, so the Cast panel only asks for images the story uses;
- **requires:** the story state it needs, for example *The pickup* needs the hero present and the friend on the floor;
- **apply:** how it changes the state for later segments, for example *Jester attempt* leaves the jester down too.

`analyse()` walks the story from the start, carrying that state forward. A segment that doesn't fit at its point is skipped and the editor shows why. The "Add segment" picker only enables segments that fit at the chosen position.

| State | Set by | Needed by |
| --- | --- | --- |
| `meDown` | Wipe montage, Victory (dropped) | Rock bottom, Call for help, Jester attempt, Hero entrance, Pickup |
| `jesterDown` | Jester attempt | (the jester stays on the floor in later scenes) |
| `heroHere` | Hero entrance | Hero intro, Pickup, Finishing blow, Victory, Heart eyes |
| `carrying` | Pickup | Carry run (Finishing blow and Victory change if it's set) |
| `bossBeaten` | Finishing blow | Victory; blocks a second boss intro |

## How it renders

| Job | Done with |
| --- | --- |
| Drawing frames | Canvas 2D. Every scene is a pure function of time `draw(ctx, t, assets, text, state)`, so preview scrubbing and export draw the same frames. |
| Background removal | [@imgly/background-removal](https://github.com/imgly/background-removal-js) (ONNX in the browser, loaded on first use) plus a brush editor |
| Video encoding | WebCodecs via [Mediabunny](https://mediabunny.dev) (H.264 MP4); browsers without WebCodecs fall back to real-time MediaRecorder |
| Music and sound | Synthesised sample by sample in `audio.js`: chiptune moods per segment, effects such as thuds, booms, swishes and a sad trombone. Jingle Bells (1857) is public domain. |

```
index.html
css/style.css
js/main.js          UI: cast, story editor, preview, export
js/segments.js      every segment: roles, rules, text fields, sound cues, drawing
js/engine.js        canvas helpers and effects (puppets, speed lines, impact frames, shake…)
js/audio.js         score + sound effects
js/cutout.js        background removal + brush editor
js/export.js        MP4 encoding
js/placeholders.js  original stand-in cast drawn in code
vendor/             Mediabunny (MPL-2.0)
```

## Adding a segment

Add an entry to `SEGMENTS` in `js/segments.js` with `name`, `blurb`, `roles`, `dur`, `mood`, `fields`, `requires`, `apply`, `sfx` and `draw`. It then shows up in the picker automatically. `jester_attempt` is a compact example of a segment that branches the story.

## Running locally

It's static files, but ES modules need a web server:

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```

## Licence and art

AGPL-3.0, because the background-removal library is AGPL. Mediabunny is MPL-2.0. The placeholder characters are original and drawn in code. This is a fan tool, not affiliated with any game publisher; users supply their own screenshots.
