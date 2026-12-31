---
name: youtube-channel-audit
description: Audit a YouTube channel - which topics, formats, lengths and titles work, what underperforms, and the three changes to make next - from the channel's own numbers and transcripts. Use whenever a creator asks for a channel review, "why is my channel not growing", what to make more or less of, or a monthly check of their videos.
---

# YouTube channel audit

Compare the channel with itself. A video is good or weak against this channel's usual result, not against a benchmark
you remember.

## 1. Get the evidence

- Own channel: the newest `studio/channel/videos-<date>.csv`. If it is missing or old, read YouTube Studio in the user's
  browser with `youtube-channel-numbers`. If that skill is not
  installed, do not open Studio: ask for an export or a screenshot.
- Any public channel, or no numbers yet: the free TubeTranscript MCP tool `get_channel_videos` gives titles, dates and
  lengths, without views. Then report only on topics, titles and rhythm, and say performance is unknown.
- Transcripts of up to 3 strong and 3 weak videos with the `youtube-transcript` skill (`--via youtube-channel-audit`).
  Say how many you will fetch: each uses one request.

## 2. Compare fairly

- Separate Shorts, long videos and live streams. Their views do not mean the same thing.
- Compare videos of similar age, or use the same number of days since upload. Leave out videos younger than 7 days.
- Use the median as "usual", since one hit distorts an average. Give the number of videos behind every pattern. Fewer
  than 5 is a hint, not a finding.
- Read click-through rate together with impressions, and watch percentage together with length.
- If most videos have under about 100 views, say the numbers cannot explain performance yet, and review the promise,
  opening and topic focus instead.

## 3. Look for causes in the videos

Group videos by topic, format and title shape. For the strong and weak ones, compare the first 30 seconds, when the
promise is kept, and what viewers ask in comments. A pattern across videos is a possible cause, not proof.

## 4. Report

Write `studio/AUDIT-<date>.md`, one page: the answer in two sentences; a table of patterns (pattern, videos,
number against usual, confidence); then three actions, each with the evidence and how to check it on the next video.
Name the data source, period and what was missing.
