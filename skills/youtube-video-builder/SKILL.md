---
name: youtube-video-builder
description: Build a new YouTube video or Short on the user's computer from a script, their own voice recording and their screenshots, images or footage - titles, captions and motion written as code and rendered to MP4 with HyperFrames. Use whenever a creator wants a tutorial, explainer, product walkthrough or list video made from a script or files, without filming. It assembles the user's material; it does not generate footage or voices.
---

# YouTube video builder

[HyperFrames](https://github.com/heygen-com/hyperframes) (open source, Apache 2.0) turns HTML into video on the user's machine. It
needs Node 22.19+, ffmpeg and Chrome, which it downloads if missing. The version is pinned: do not change it to `latest`. Tell the user before the first run that `npx`
downloads the package, and that it reports usage unless turned off with `npx hyperframes@0.10.58 telemetry disable`.

If HyperFrames' own skills are installed, follow them for composition details. This skill covers what to build and
when to stop for approval.

## 1. Agree on the brief

In `studio/videos/<slug>/brief.md`: the viewer, the one promise, length, landscape or portrait, language, and the files
the user has. Use `youtube-script-writer` if there is no script. Get a yes on the first 60 seconds of the script first.

**Voice:** ask for one recording by the user, WAV or M4A. Its real length sets the timing, not the word count. If they
want a synthetic voice, that is their choice of tool; note it in `publish.md` for YouTube's disclosure.

## 2. Plan the scenes

Write `storyboard.md`: start and end time from the recording, spoken line, what is on screen, file used, source and
licence. Change the picture when the idea changes. Show the real product, page or result while it is described.
If a scene has no material, ask for a screenshot instead of filling it with decoration.

## 3. Build

```bash
cd studio/videos/<slug>
npx hyperframes@0.10.58 init edit --example blank --resolution landscape --non-interactive --skip-skills
```

Copy media into `edit/assets/`. Start from [references/starter.html](references/starter.html), a tested composition with
a title, a screenshot, captions and a voice track. Rules that break renders when missed:

- one paused GSAP timeline, registered as `window.__timelines["<data-composition-id>"]`;
- every timed element has `data-start` and `data-duration`, and visible ones have `class="clip"`;
- no `Date.now()`, `Math.random()` or data fetched while rendering;
- body text at least 40 px at 1920x1080, and captions clear of the bottom 10%.

## 4. Preview, then export

```bash
cd edit
npx hyperframes@0.10.58 check
npx hyperframes@0.10.58 render --quality draft --output ../out/draft.mp4
ffmpeg -v error -y -i ../out/draft.mp4 -vf "fps=1/5,scale=480:-2,tile=4x4" ../out/sheet-%02d.jpg
```

Each sheet covers 80 seconds. Look at all of them and fix overlaps, cut-off text and empty scenes. For a video over a minute, preview the first 30
seconds before building the rest. You cannot hear it: ask the user to watch the draft with sound. After their yes,
render with `--quality high`, compare its length with the recording, and write `publish.md`.

Use only material the user owns or may use, with credits. Do not copy another creator's look, script or voice.
