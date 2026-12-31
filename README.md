# 🚀 Awesome YouTube AI Agent Skills & MCP Server

[![Awesome](https://awesome.re/badge.svg)](https://awesome.re)
[![Powered by TubeTranscript.io](https://img.shields.io/badge/Powered%20by-TubeTranscript.io-e11d48)](https://tubetranscript.io/?utm_source=github&utm_medium=awesome-youtube-ai-skills)

> AI agent skills and an MCP server for YouTube: get the transcript of a video, summarize it, make subtitles, chapters and Shorts, and audit your own channel, in Claude Code, Cursor, Codex and more. Videos without captions are transcribed with Whisper.

24 agent skills and one MCP server that let coding agents read YouTube videos: fetch the transcript (even when a
video has no captions), save it with timestamps, and turn it into notes, subtitles, clips, chapters, scripts or a
retention report. Built for `agentic-workflows` in `claude-code`, `cursor-ide`, Codex and every agent the
[skills CLI](https://github.com/vercel-labs/skills) supports, on top of the
[TubeTranscript API](https://tubetranscript.io/youtube-transcript-api?utm_source=github&utm_medium=awesome-youtube-ai-skills).

Start with one skill that reads any YouTube video you give your agent:

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill tubetranscript
```

Or take all of them:

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills
```

On OpenClaw, install it from ClawHub: see [Install from ClawHub (OpenClaw)](#install-from-clawhub-openclaw).
Or install everything as one plugin (skills plus the MCP server) in Claude Code, Codex or Antigravity: see
[Install as a plugin](#install-as-a-plugin).

Not affiliated with YouTube or Google. YouTube is a trademark of Google LLC.

## Contents

- [Install as a plugin](#install-as-a-plugin)
- [Install from ClawHub (OpenClaw)](#install-from-clawhub-openclaw)
- [Why this repository is awesome?](#-why-this-repository-is-awesome)
- [MCP Server & Agent Skills Directory](#️-mcp-server--agent-skills-directory)
  - [MCP server](#mcp-server)
  - [Transcripts and subtitles](#transcripts-and-subtitles)
  - [Research and repurposing](#research-and-repurposing)
  - [YouTube channel studio](#youtube-channel-studio)
  - [YouTube creator workflow](#youtube-creator-workflow)
- [Quick Start & API Key](#-quick-start--api-key)
- [FAQ](#faq)
- [Network destinations](#network-destinations)

## Install as a plugin

The plugin `tubetranscript` bundles the 24 skills below and the TubeTranscript MCP server
(`https://tubetranscript.io/api/mcp`, Streamable HTTP). The MCP server signs you in with OAuth in the browser: a free
account with a verified email works, and the plugin asks for no API key. The `npx skills add` install above keeps
working as before.

**Claude Code** (in a session):

```text
/plugin marketplace add TubeTranscript-IO/awesome-youtube-ai-skills
/plugin install tubetranscript@tubetranscript
```

Or from your shell: `claude plugin marketplace add TubeTranscript-IO/awesome-youtube-ai-skills`, then
`claude plugin install tubetranscript@tubetranscript`. Then run `/mcp`, choose the TubeTranscript server and
Authenticate. Skills appear as `/tubetranscript:<skill>`.

**Codex** (and ChatGPT desktop): add the marketplace, then install `tubetranscript` from the Plugins Directory and
sign in when asked.

```bash
codex plugin marketplace add TubeTranscript-IO/awesome-youtube-ai-skills
```

**Antigravity** (App, CLI or IDE):

```bash
agy plugin install https://github.com/TubeTranscript-IO/awesome-youtube-ai-skills
```

Antigravity registers its own OAuth client with TubeTranscript and opens the sign-in when the server is first used.

What the plugin adds: the skills (Markdown instructions plus small Node scripts that run only when a skill tells the
agent to run them) and one MCP server connection. It adds no hooks, no background processes and no settings changes.

## Install from ClawHub (OpenClaw)

The `tubetranscript` skill is also published on [ClawHub](https://clawhub.ai), the OpenClaw skill registry:

```bash
npx clawhub@latest install tubetranscript
```

Then connect the free MCP server to OpenClaw with a sign-in (the skill gives these steps too):

```bash
openclaw mcp set tubetranscript '{"url":"https://tubetranscript.io/api/mcp","transport":"streamable-http","auth":"oauth"}'
openclaw mcp login tubetranscript
```

The skill runs only when you share a YouTube link or video ID, or ask about a specific video; it does not call
TubeTranscript for other questions. It declares what it uses: `node` for its bundled script, and an optional
`TUBETRANSCRIPT_API_KEY` (Pro, for timestamps and SRT/VTT) that it never asks you to paste into the chat. The ClawHub
copy carries ClawHub's license, MIT-0.

## 🌟 Why this repository is awesome?

**Transcripts for videos that have none.** Libraries built on YouTube's caption endpoint, like the popular Python
`youtube-transcript-api`, can only return captions that exist. When a creator disabled subtitles they raise
`TranscriptsDisabled` or `NoTranscriptFound`, and your agent gets nothing. TubeTranscript falls back to speech
recognition: the audio is transcribed with Whisper on TubeTranscript's servers and returned through the same API
call (the `whisper-api` fallback). Your agent waits for the job and gets a timestamped transcript.

**Works from CI runners and cloud sandboxes.** The same libraries often raise `RequestBlocked` / `IpBlocked` on AWS,
GCP, Azure, Vercel and most VPS providers. Your agent calls the TubeTranscript API instead, so it gets the same
transcript from CI runners and cloud sandboxes. Python user? The
[`tubetranscript`](https://pypi.org/project/tubetranscript/) package is a drop-in replacement for
`youtube-transcript-api` that falls back to the API only when YouTube blocks the direct request.

**Built for agents, not for copy-paste.**

- Transcripts are saved to `transcripts/<video_id>.<lang>.md` with `[mm:ss]` lines and read in parts, so a 10,000-word
  transcript never floods the context window.
- Every claim can point to its moment: skills cite `https://youtu.be/<id>?t=<seconds>` links.
- The parts that must be exact are code, not prompts: subtitle files, YouTube chapter rules, cut lists and retention
  math are zero-dependency Node scripts with tests.
- No invented data. Skills say when they cannot know something (search volume, market CPM, what is on screen)
  instead of guessing.
- Each writing skill ships evaluation cases (`evals/`) runnable with `claude plugin eval`.

| | `youtube-transcript-api` | TubeTranscript skills and `mcp-server` |
|---|---|---|
| Video with captions | ✅ | ✅ |
| Captions disabled | ❌ `TranscriptsDisabled` | ✅ Whisper transcription |
| From AWS, GCP, Vercel, CI | ❌ often `RequestBlocked` | ✅ |
| TikTok, Instagram, Facebook links | ❌ | ✅ (speech transcription) |
| SRT / VTT with clean cue times | Formatter for existing captions | ✅ `youtube-to-srt` |
| Summaries, chapters, clips, scripts | ❌ | ✅ 24 skills |

## 🛠️ MCP Server & Agent Skills Directory

Install everything with `npx skills add TubeTranscript-IO/awesome-youtube-ai-skills`, or one skill with `--skill <name>`.
Add `-a claude-code` or `-a cursor` to pick the agent, and `-g` to install for all your projects. Each skill folder
is a standard `SKILL.md` with its scripts, so you can also copy it into your agent's skills directory by hand.

### MCP server

One remote `mcp-server` (Streamable HTTP) at `https://tubetranscript.io/api/mcp` serves every tool. Use it when your
agent cannot run scripts, or alongside the skills. The plugin connects it for you.

| Plan | Tools |
|---|---|
| Free account (OAuth sign-in) | `get_transcript` (YouTube URL or ID), `get_video_comments`, `get_channel_videos` |
| Paid plans | `transcribe_url` (TikTok, Instagram, Facebook) and the AI tools (`extract_hooks`, `create_mindmap`, `generate_brand_voice_blog` and other creator tools, by `job_id`) |

**Free: connect with a sign-in (OAuth).** No key to copy: the first time, your agent opens TubeTranscript in the
browser, where you sign in (or create a free account, verify your email) and click Allow. Daily allowances per plan:
[tubetranscript.io/pricing](https://tubetranscript.io/pricing?utm_source=github&utm_medium=awesome-youtube-ai-skills).

Claude Code (then run `/mcp` in a new session and choose Authenticate):

```bash
claude mcp add --transport http tubetranscript https://tubetranscript.io/api/mcp
```

Cursor (`~/.cursor/mcp.json`, then click Connect in the MCP settings):

```json
{ "mcpServers": { "tubetranscript": { "url": "https://tubetranscript.io/api/mcp" } } }
```

VS Code (`.vscode/mcp.json`, then Start the server and sign in):

```json
{ "servers": { "tubetranscript": { "type": "http", "url": "https://tubetranscript.io/api/mcp" } } }
```

Claude (claude.ai, desktop): Settings > Connectors > Add custom connector, URL `https://tubetranscript.io/api/mcp`.

OpenClaw (then `openclaw mcp login tubetranscript`, or ask the agent to connect in a direct chat):

```bash
openclaw mcp set tubetranscript '{"url":"https://tubetranscript.io/api/mcp","transport":"streamable-http","auth":"oauth"}'
```

**Pro: an API key in a header**, optional, for clients without OAuth (Windsurf, n8n) or to use the AI tools from
scripts. Put your own key in place of the placeholder (see the
[MCP docs](https://tubetranscript.io/docs/mcp?utm_source=github&utm_medium=awesome-youtube-ai-skills)):

```json
{
  "mcpServers": {
    "tubetranscript": {
      "url": "https://tubetranscript.io/api/mcp",
      "headers": { "Authorization": "Bearer tt_live_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX" }
    }
  }
}
```

Guide: [YouTube transcript MCP server](https://tubetranscript.io/youtube-transcript-mcp?utm_source=github&utm_medium=awesome-youtube-ai-skills).

### Transcripts and subtitles

### tubetranscript

The one skill to install first: give your agent a YouTube link and it fetches the transcript (free with the MCP
sign-in, or with timestamps and SRT/VTT through a Pro API key), saves it to `transcripts/`, and answers, quotes or
summarizes from the parts it needs, with `?t=` links to the moments. Videos without captions are transcribed from
audio. It runs only for a specific video and points to the skills below for bigger jobs. Also on ClawHub.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill tubetranscript
```

Ask: *"What does this talk say about cold starts? https://youtu.be/…"*

### youtube-transcript

Fetches the transcript of a YouTube video (also TikTok, Instagram and Facebook) and saves it as Markdown with
`[mm:ss]` timestamps, or as JSON with exact segment timings. Videos without captions are transcribed from audio;
the script waits for the job and resumes it if you run it again. Every other skill builds on it.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-transcript
```

Ask: *"What does this video say about rate limiting? https://youtu.be/…"*

### youtube-to-srt

Exports YouTube captions as `.srt` or `.vtt` subtitle files with non-overlapping cue times, ready for CapCut,
Premiere Pro, DaVinci Resolve, Final Cut or YouTube Studio.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-to-srt
```

Ask: *"Get me an SRT of this video for Premiere."*

### tubetranscript-setup

Connects TubeTranscript to your agent: the free MCP connection with a sign-in (Claude Code, Cursor, VS Code,
Claude), or a Pro API key for the scripts (`--check`, `--save` with hidden input, `--from-env`, checked without
spending a request). The other skills use it when nothing is set up yet.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill tubetranscript-setup
```

Ask: *"Set up TubeTranscript."*

### Research and repurposing

### video-to-notes

Summaries, study notes, key takeaways, quote lists and FAQs from a video, every point linked to the moment it was
said. Quotes are copied word for word and attributed only when the transcript makes the speaker clear.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill video-to-notes
```

Ask: *"Summarize this lecture for my team with timestamps."*

### youtube-to-newsletter

Turns a video, podcast episode or webinar into an email newsletter, blog post, LinkedIn post, X thread or show
notes, faithful to what the speaker said.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-to-newsletter
```

Ask: *"Turn this talk into this week's newsletter for backend devs."*

### youtube-shorts-finder

Finds 3 to 7 moments in a long video to cut into YouTube Shorts, TikToks or Reels: 20 to 60 seconds each, starting
on the speaker's strongest line, with cut times, a verbatim hook and a caption.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-shorts-finder
```

Ask: *"Find Shorts in this podcast episode and give me cut times."*

### youtube-to-mindmap

Builds a mind map of a lecture, course or talk as Mermaid (renders in Obsidian, Notion, GitHub), Markmap or OPML,
with branch start times.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-to-mindmap
```

Ask: *"Make a mind map of this course video, I use Obsidian."*

### youtube-content-gap

Compares your video with competitors' videos on the same topic and lists what they cover that you miss, with
timestamp evidence from each video. It works from transcripts you choose and never invents search data.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-content-gap
```

Ask: *"My video gets fewer views than this one. What am I missing?"*

### YouTube channel studio

### youtube-studio

Runs the whole loop for a channel: numbers, competitors, ideas, script, video, packaging, results. It keeps a `studio/`
folder with the channel profile, idea board and lessons, and stops for your approval before the costly steps.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-studio
```

Ask: *"Help me run my channel. What should I make next?"*

### youtube-channel-numbers

Reads your own numbers from YouTube Studio in your browser, with Claude in Chrome or your agent's built-in browser:
views, impressions, click-through rate, watch time, traffic sources and retention. It only looks, changes nothing, and
needs no Google project or API key. YouTube's terms restrict automated access, so it asks you first; a Studio export
works too.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-channel-numbers
```

Ask: *"Open YouTube Studio in my browser and review my last 90 days."*

### youtube-channel-audit

Finds which topics, formats and lengths work on a channel compared with its own usual result, and gives three actions
with the evidence.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-channel-audit
```

Ask: *"Audit my channel. What should I stop making?"*

### youtube-competitor-review

Breaks down someone else's video: opening, structure, what viewers praise and still ask, and three original openings
for your channel.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-competitor-review
```

Ask: *"Review this competitor video: https://youtu.be/…"*

### youtube-idea-board

Collects video ideas from comments, results and gaps, ranks them with evidence, avoids repeats and recommends one.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-idea-board
```

Ask: *"Give me my next 5 video ideas from what viewers ask."*

### youtube-video-builder

Builds a video from your script, voice recording and screenshots with HyperFrames, rendered on your computer.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-video-builder
```

Ask: *"Turn this script and these screenshots into a tutorial video."*

### youtube-shorts-cutter

Cuts vertical 1080x1920 Shorts with captions out of your original recording with ffmpeg, ready to upload.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-shorts-cutter
```

Ask: *"Cut the 3 best Shorts from raw/episode-12.mp4."*

### youtube-video-review

Finds whether a published video is held back by being shown, clicked or watched, and writes the fix.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-video-review
```

Ask: *"Why did my last video underperform? Here is the Studio export."*

### YouTube creator workflow

### youtube-script-writer

Writes a video script built for retention: 5 hook options for the first 15 seconds, a roadmap, sections with open
loops, pattern interrupts every 45 to 60 seconds, natural calls to action and timing marks. It can research
competitor videos first and rewrites what it learns in your voice.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-script-writer
```

Ask: *"Write an 8-minute script for my beginner running video."*

### youtube-thumbnail-brief

Art-directs thumbnails: 3 distinct concepts with composition, expression, colours and 2 to 4 words of text, plus
text-free prompts for Midjourney, DALL-E, Ideogram, Flux or Stable Diffusion, and a phone-size readability check.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-thumbnail-brief
```

Ask: *"Thumbnail ideas for 'HTTP Caching in 10 Minutes', I use Midjourney."*

### youtube-edit-list

Makes a cut list for a rough edit: silences measured with ffmpeg on the raw footage, filler words ("um", "uh",
"ờ", "ừm") and restarted sentences from the transcript, as a CSV with frame-accurate timecodes for your timeline's
frame rate.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-edit-list
```

Ask: *"Cut the dead air and ums from raw/take1.mp4, 25 fps timeline."*

### youtube-chapters

Writes YouTube chapters for the description and checks them with a script against YouTube's rules (first chapter
at 0:00, at least 3 chapters, each at least 10 seconds), so they show on the progress bar and can appear as Google
Key Moments.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-chapters
```

Ask: *"Add chapters to my description. Last time YouTube didn't show them."*

### youtube-retention-analyzer

Reads the audience retention CSV exported from YouTube Studio, finds the steepest drop-offs and rewatch spikes, and
shows what was being said at each moment, with specific fixes for the next video.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-retention-analyzer
```

Ask: *"Why do viewers leave my video around 3 minutes? The export is in analytics/retention.csv."*

### youtube-community-posts

Plans a week of YouTube Community tab posts around a video: teaser, poll, quiz with the answer from the video,
behind-the-scenes post and a follow-up with a timestamp link.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-community-posts
```

Ask: *"My video goes live Friday. Plan my community tab for the week."*

### youtube-sponsor-kit

Builds a media kit from your own channel stats, a rate card with the pricing formula shown (CPM from your past deals,
not made-up market rates), a short pitch email and an ad read in your voice with a disclosure reminder.

```bash
npx skills add TubeTranscript-IO/awesome-youtube-ai-skills --skill youtube-sponsor-kit
```

Ask: *"Help me pitch an app-monitoring sponsor: 48k subs, 21k average views."*

## 🚀 Quick Start & API Key

1. **Install the skills** in your project:

   ```bash
   npx skills add TubeTranscript-IO/awesome-youtube-ai-skills
   ```

2. **Connect TubeTranscript**, one of:
   - **Free:** connect the MCP server with a sign-in (see [MCP server](#mcp-server)), for example in Claude Code
     `claude mcp add --transport http tubetranscript https://tubetranscript.io/api/mcp`. The skills then save
     transcripts from the `get_transcript` tool. You get plain text, without timestamps.
   - **Pro:** an API key for the scripts, which add timestamps, SRT/VTT, chapters and clip lists. Create it at
     [tubetranscript.io](https://tubetranscript.io/dashboard/api?utm_source=github&utm_medium=awesome-youtube-ai-skills)
     (Dashboard > API, part of the
     [Pro plan](https://tubetranscript.io/pricing?utm_source=github&utm_medium=awesome-youtube-ai-skills); keys look
     like `tt_live_…`) and set it in a `.env` file at the root of the project your agent works in:

     ```bash
     # .env
     TUBETRANSCRIPT_API_KEY=tt_live_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
     ```

     Keep it out of git with `echo ".env" >> .gitignore`. The scripts read the key from the
     `TUBETRANSCRIPT_API_KEY` environment variable first, then from `./.env`, then from
     `$XDG_CONFIG_HOME/tubetranscript/credentials` (default `~/.config/tubetranscript/credentials`). To set it once for every project, run the setup script in your own
     terminal (input is hidden and never shown to the agent):

     ```bash
     node .claude/skills/tubetranscript-setup/scripts/setup.mjs --save
     ```

     The path depends on your agent and on whether you installed with `-g`.
3. **Ask your agent** about a video: *"Summarize https://www.youtube.com/watch?v=jNQXAC9IVRw."*

The scripts need Node 18+ (you already have it if `npx` works) and have no dependencies. `youtube-edit-list` and
`youtube-shorts-cutter` use [ffmpeg](https://ffmpeg.org) on your media files.

Plans and daily allowances (free account with a verified email, and the paid plans):
[tubetranscript.io/pricing](https://tubetranscript.io/pricing?utm_source=github&utm_medium=awesome-youtube-ai-skills).
Fetching a video your team already has costs nothing, and all the writing (summaries, scripts, clips, chapters) is
done by your agent's own model from the saved transcript, so one video is one request.

## FAQ

**How do I get the transcript of a YouTube video that has no captions?**
Use the `youtube-transcript` skill or the `get_transcript` MCP tool. When a video has no captions, TubeTranscript
transcribes the audio with Whisper and returns a timestamped transcript once the job finishes (usually a few minutes).

**Why does `youtube-transcript-api` fail on AWS, Vercel or GitHub Actions?**
YouTube blocks many cloud IP ranges, so the direct request raises `RequestBlocked` or `IpBlocked`. The TubeTranscript
API makes the request for you; the Python package `tubetranscript` keeps the `youtube-transcript-api` interface and
falls back to it only when YouTube blocks you.

**Do these skills work in Cursor, Codex and other agents, not only Claude Code?**
Yes. They are plain `SKILL.md` files installed by the skills CLI for the agent you choose (`-a`). Agents that use
MCP instead can connect to the MCP server above, free with a sign-in.

**Does the agent see my API key?**
The scripts never print it (only its last 4 characters), and `setup.mjs --save` takes it as hidden input in your own
terminal, so it never enters the chat. An agent with file access can still open `.env` or the credentials file, so
don't ask it to show them, and revoke the key in the dashboard if it ever ends up in a transcript or a commit.

**Which credentials do the plugin and skills use?**
The plugin and the MCP server use only the OAuth sign-in; no key is needed. `youtube-channel-numbers` uses the
YouTube Studio session in your browser and never sees your password. An API key is optional (Pro) and is read
only by three scripts, `youtube-transcript/scripts/transcript.mjs`, its copy in `tubetranscript/scripts/transcript.mjs`
and `tubetranscript-setup/scripts/setup.mjs`: from
the `TUBETRANSCRIPT_API_KEY` environment variable, else `./.env`, else
`$XDG_CONFIG_HOME/tubetranscript/credentials` (default `~/.config/tubetranscript/credentials`). It is sent only to
`tubetranscript.io` and never printed in full.

**What data leaves my machine?**
The video link and your API key go to `tubetranscript.io`. Numbers read from YouTube Studio in your browser go to your AI provider, not to TubeTranscript. Requests carry an `X-TubeTranscript-Client` header with
the skill name and version so usage of these skills can be counted. See the
[privacy policy](https://tubetranscript.io/privacy).

## Network destinations

Every host the plugin, the skills and their scripts contact:

| Host | Who connects | What is sent |
|---|---|---|
| `tubetranscript.io` (`/api/mcp`) | The MCP server connection of the plugin, through your agent | MCP tool calls (video link or ID, `job_id`, tool inputs) with the OAuth access token from your sign-in |
| `tubetranscript.io` (`/api/auth`, `/.well-known/…`) | Your agent and your browser, once, for the OAuth sign-in | OAuth discovery, client registration, sign-in and token requests |
| `tubetranscript.io` (`/api/mcp/transcript`, `/api/mcp`) | `youtube-transcript/scripts/transcript.mjs` (and its copy `tubetranscript/scripts/transcript.mjs`) and `tubetranscript-setup/scripts/setup.mjs`, only with a Pro API key | The video link, the API key from `TUBETRANSCRIPT_API_KEY`, `./.env` or `$XDG_CONFIG_HOME/tubetranscript/credentials` (default `~/.config/tubetranscript/credentials`), and an `X-TubeTranscript-Client` header with the skill name and version |
| `studio.youtube.com` | Your own browser, driven by your agent, only when `youtube-channel-numbers` is used and you agree | Ordinary page visits in your signed-in session. TubeTranscript receives none of it |
| `registry.npmjs.org` and hosts HyperFrames uses (browser download, `cdn.jsdelivr.net`, its usage reports) | `npx hyperframes`, only when `youtube-video-builder` is used | The package request, and HyperFrames' own usage reports unless you turn them off with `npx hyperframes telemetry disable` |

Our scripts contact no other host and send no analytics or telemetry. The transcript scripts never contact YouTube, TikTok, Instagram or
Facebook; the TubeTranscript service fetches the video on its servers. `youtube-edit-list` and `youtube-shorts-cutter` run `ffmpeg` on a
local media file, and `youtube-chapters` and `youtube-retention-analyzer` read local files only. The environment variable
`TUBETRANSCRIPT_BASE_URL` (for tests) points the TubeTranscript scripts at a server on your own machine instead of
`https://tubetranscript.io`; they refuse any other host, so the API key only goes to `tubetranscript.io`. Links in this README and in the skills (for example the pricing or dashboard pages) are
only opened if you open them.

## License

MIT. Skills published on ClawHub are distributed there under MIT-0, the license ClawHub applies to every skill.
