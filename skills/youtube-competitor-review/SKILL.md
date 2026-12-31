---
name: youtube-competitor-review
description: Review a competitor's YouTube video or channel - how it opens, how it is built, what viewers praise, complain about and still ask - and turn it into original openings for your own channel, with timestamps and comment quotes as evidence. Use whenever a creator wants to break down, analyse, review or learn from someone else's video, or to see why a rival video works.
---

# YouTube competitor review

The aim is to find what viewers were given and what they still want, not to remake the video.

## 1. Collect

Take 1 to 5 video links, or a channel link and pick recent videos on the user's topic with `get_channel_videos`.
For each video get:

- the transcript, with the `youtube-transcript` skill (`--via youtube-competitor-review`);
- up to 100 top comments with the free MCP tool `get_video_comments`, when connected.

You cannot see the picture, cuts or thumbnail. If the user pastes a screenshot, describe only what is in it.

## 2. Break down each video

| Part | Note |
|---|---|
| Promise | What the title offers, and when the video first delivers it |
| Opening | First 30 seconds: exact words, and the device used (question, result first, conflict, claim) |
| Structure | Sections in order with length; where a new question or payoff arrives |
| Proof | Demonstrations, numbers, examples, stories |
| Close | What the viewer is asked to do |

Sort comments into: praise, unanswered questions, disagreements and corrections, requests. Count them, and say how
many comments you read. Top comments are not a sample of all viewers.

## 3. Report

Write `studio/reviews/<video-id>.md`: a three-sentence verdict, the breakdown, then three openings for the user's
channel. Each opening names the viewer need, the evidence (a `?t=` link, or a short comment quote without the
author's name), and what the user can add that this video does not have. Without timestamps in the transcript, quote
the words and give no times.

Do not explain view counts you do not have, and do not guess the competitor's revenue or retention. Do not reuse
their sentences, examples or running order. To compare against the user's own video, use `youtube-content-gap`.
