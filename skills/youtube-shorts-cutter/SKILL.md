---
name: youtube-shorts-cutter
description: Turn a long video into vertical YouTube Shorts, Reels or TikToks - finished 1080x1920 MP4 clips with burned-in captions, an on-screen hook and even loudness, cut with ffmpeg on the user's computer. Use whenever a creator wants Shorts made or exported from their own podcast, interview, talk or tutorial recording, not only a list of moments. Needs the original video file; it does not download from YouTube.
---

# YouTube Shorts cutter

Needs Node 18+ and ffmpeg with libass. Works only on a file the user has the right to use. If they have only a
YouTube link to their own video, ask for the original, or have them download it from YouTube Studio.

## 1. Get captions with exact times

Use the first that is available, for the same cut as the video file:

1. an `.srt` the user already has, or downloads from YouTube Studio > Subtitles for their own video;
2. `transcripts/<id>.<lang>.json` from the `youtube-transcript` script with `--format json` (API key, Pro);
3. a local speech recognition tool the user has, exported as `.srt`.

Compare one spoken line with the file before cutting. An intro added for YouTube shifts every time.

## 2. Choose the moments

Follow `youtube-shorts-finder` if installed. Otherwise read the captions and pick 3 to 5 spans of 20 to 60 seconds that
open on a strong line, make sense alone and end on the payoff. Show the user the list with times and first words, and
let them choose before you render.

## 3. Write the plan and cut a draft

`studio/shorts/plan.json`, with paths relative to it:

```json
{
  "source": "../../raw/episode-12.mp4",
  "captions": "../../raw/episode-12.srt",
  "clips": [
    { "name": "01-price-doubled", "start": "12:04.2", "end": "12:51", "frame": "crop", "focus": 0.35, "hook": "We doubled the price" }
  ]
}
```

- `frame`: `crop` fills the screen, for one speaker who stays in place; `fit` keeps the whole picture over a blurred
  background, for slides, screen recordings, two people apart, and animation or scenes where people move or the shot
  changes. A crop loses anyone who walks out of it. When unsure, use `fit`.
- `focus`: the part a crop keeps, from 0 (left) to 1 (right). It stays fixed for the clip.
- `hook`: optional, shown for the first 3 seconds. Up to 6 words, and true to the clip.

```bash
node <this-skill-dir>/scripts/cut.mjs studio/shorts/plan.json --draft
```

It prints the MP4, `.srt` and a `.jpg` with four frames for each clip.

## 4. Check, then export

Open every `.jpg` (four frames can miss a bad moment, so for a `crop` clip also pull a frame every 5 seconds): the face is inside the frame, text is readable and covers nothing important. Fix `focus` or
`frame`, and re-cut one clip with `--only <name>`. Read the first and last caption for cut-off sentences and correct
misheard names in the caption file. You cannot hear the clip, so ask the user to play the drafts. After their yes,
run again without `--draft`.

Give the user the files with a title, description and the long video to set as Related video for each. They upload.

| Exit | Meaning |
|---|---|
| 1 | Plan, time or file problem: the message says which |
| 3 | ffmpeg is missing or cannot draw text. On macOS: `brew install ffmpeg-full`, then put it first in `PATH` as Homebrew prints |
