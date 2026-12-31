---
name: youtube-video-review
description: Review one of your own YouTube videos and improve it - read impressions, click-through rate, watch time and retention, find the weakest step (being shown, being clicked, being watched), and write the fix for the title, thumbnail, description or next video. Use whenever a creator asks why a video underperformed, wants a published video improved, or wants a check some days after upload.
---

# YouTube video review

Find the one step that holds the video back and fix that first.

## 1. Collect

- Numbers: views, impressions, click-through rate, average view duration and traffic sources, read from YouTube Studio
  in the user's browser with `youtube-channel-numbers`, or from an export or screenshot. If that skill is not
  installed, do not open Studio: ask for an export or a screenshot.
- Retention: the value at 0:30 and the marked dips and spikes from the same page. For an exact curve, run
  `youtube-retention-analyzer` on the exported CSV.
- The transcript, title, description and thumbnail image.
- The channel's usual numbers for videos of the same type and similar age.

## 2. Decide where it breaks

| Step | Sign | Fix now | Fix next time |
|---|---|---|---|
| Shown | Few impressions, normal clicks | Title and description say plainly what it covers; related videos, playlist | Topic and audience |
| Clicked | Enough impressions, click-through rate below usual | New title and thumbnail | Design both before filming |
| Watched | Normal clicks, early or steep drop | Trim in Studio's editor, chapters, pinned comment | Opening, order, length |
| Continued | Good watch time, few further views | End screen, related video, pinned comment | A clear next video |

Click-through rate falls when YouTube shows a video to wider audiences, so read it by traffic source. With fewer than
about 1,000 impressions or 100 views, call the result too early, and review only the content itself.

## 3. Write the fix

Write `studio/videos/<slug>/REVIEW-<date>.md`: the weakest step with its number against usual, the evidence from the
transcript, and at most three changes. Write out the actual new title, description or opening, ready to paste. Change
title and thumbnail one at a time, or with Studio's own test feature, so the effect can be read. Set the date and the
number to look at next. The user makes the changes in YouTube Studio.

Do not advise deleting and uploading again to reset the numbers. Say which causes are measured and which are guesses.
Then add the lesson to `studio/LESSONS.md`.
