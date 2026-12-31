#!/usr/bin/env node
// Cuts vertical 1080x1920 clips with burned-in captions out of a LOCAL video file with ffmpeg. Zero dependencies.
// Usage: node cut.mjs plan.json [--out DIR] [--only NAME] [--draft]
// plan.json: { "source": "raw/talk.mp4", "captions": "talk.srt" | "transcripts/<id>.<lang>.json",
//   "clips": [{ "name": "01-hook", "start": "12:04", "end": "12:51.5", "frame": "crop" | "fit", "focus": 0.5, "hook": "text" }] }
// Paths are relative to plan.json. Prints ONE JSON line. Exit 0 ok, 1 usage or input error, 3 ffmpeg missing or without libass.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = '0.5.0';
const MIN_SECONDS = 3, MAX_SECONDS = 180;
const LINE_WIDTH = 26;
// Chinese, Japanese and Korean characters take about two Latin letters of width.
const WIDE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303F\uFF00-\uFF60]/u;
const width = text => [...text].reduce((n, c) => n + (WIDE.test(c) ? 2 : 1), 0);

class Stop extends Error { constructor(exit, code, message) { super(message); this.exit = exit; this.code = code; } }

export function toSeconds(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return value;
  if (!/^(\d+:){0,2}\d+([.,]\d+)?$/.test(String(value))) throw new Stop(1, 'BAD_TIME', `Not a time: ${value}. Use seconds, mm:ss or h:mm:ss.`);
  return String(value).replace(',', '.').split(':').map(Number).reduce((t, p) => t * 60 + p, 0);
}

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
const plain = text => text.replace(/<[^>]*>/g, '').replace(/\{\\[^}]*\}/g, '').replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, e => ENTITIES[e]).replace(/\s+/g, ' ').trim();

/** Cues { start, end, text } from an .srt/.vtt file or the youtube-transcript skill's .json file. */
export function readCues(path) {
  const text = readFileSync(path, 'utf8');
  if (path.endsWith('.json')) return (JSON.parse(text).chunks ?? []).map(c => ({ start: Number(c.start), end: Number(c.start) + Number(c.duration || 0), text: String(c.text).trim() }));
  if (!/\.(srt|vtt)$/i.test(path)) throw new Stop(1, 'BAD_CAPTIONS', 'captions must be an .srt, .vtt or transcript .json file with exact times.');
  return text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split(/\n{2,}/).flatMap(block => {
    const m = block.match(/((?:\d+:)?\d+:\d+[.,]\d+)\s*-->\s*((?:\d+:)?\d+:\d+[.,]\d+)[^\n]*\n([\s\S]+)/);
    return m ? [{ start: toSeconds(m[1]), end: toSeconds(m[2]), text: plain(m[3]) }] : [];
  });
}

/** Sorted by time; cues that start together (two speakers) become one. */
function orderCues(cues) {
  const out = [];
  for (const cue of [...cues].filter(c => c.text && c.end > c.start).sort((a, b) => a.start - b.start)) {
    const last = out.at(-1);
    if (last && cue.start - last.start < 0.05) { last.text += ` ${cue.text}`; last.end = Math.max(last.end, cue.end); } else out.push({ ...cue });
  }
  return out;
}

/** Words with the space before them; text written without spaces is split where a reader would. */
function pieces(text) {
  return text.split(/\s+/).filter(Boolean).flatMap(word => {
    if (width(word) <= LINE_WIDTH) return [{ text: word, space: ' ' }];
    const parts = [];
    for (const { segment } of new Intl.Segmenter(undefined, { granularity: 'word' }).segment(word)) {
      // A single unbroken run (a long link) is cut by letters.
      for (const part of width(segment) <= LINE_WIDTH ? [segment] : segment.match(/.{1,13}/gsu)) parts.push({ text: part, space: parts.length ? '' : ' ' });
    }
    return parts;
  });
}

const SENTENCE_END = /[.!?…。！？]["'”’»)\]]*$/u;

/** Short lines for a phone screen, in clip time. Inside a cue, time is shared out by text length. */
export function clipLines(cues, start, end) {
  const out = [];
  orderCues(cues).forEach((cue, i, ordered) => {
    const cueEnd = Math.min(cue.end, ordered[i + 1]?.start ?? cue.end);
    const lines = [];
    for (const { text, space } of pieces(cue.text)) {
      const last = lines.at(-1);
      // A new sentence starts a new line, unless the last one is so short that it would only flash by.
      if (last && !(SENTENCE_END.test(last) && width(last) >= 8) && width(last + space + text) <= LINE_WIDTH) { lines[lines.length - 1] += space + text; continue; }
      lines.push(text);
    }
    // A sentence that spills one word onto its own line takes a word back from the line before.
    for (let j = 1; j < lines.length; j++) {
      const before = lines[j - 1].split(' ');
      if (before.length < 3 || SENTENCE_END.test(lines[j - 1]) || lines[j].includes(' ') || width(`${before.at(-1)} ${lines[j]}`) > LINE_WIDTH) continue;
      lines[j] = `${before.pop()} ${lines[j]}`;
      lines[j - 1] = before.join(' ');
    }
    const total = lines.reduce((n, l) => n + l.length, 0);
    let at = cue.start;
    for (const text of lines) {
      const next = at + ((cueEnd - cue.start) * text.length) / total;
      // Keep a line when most of it is inside the clip, so words from before the cut do not flash up.
      if (Math.min(next, end) - Math.max(at, start) > (next - at) / 2) out.push({ start: Math.max(at, start) - start, end: Math.min(next, end) - start, text });
      at = next;
    }
  });
  return out;
}

const two = n => String(n).padStart(2, '0');
const assTime = s => { const c = Math.round(s * 100); return `${Math.floor(c / 360000)}:${two(Math.floor(c / 6000) % 60)}:${two(Math.floor(c / 100) % 60)}.${two(c % 100)}`; };
const srtTime = s => { const m = Math.round(s * 1000); return `${two(Math.floor(m / 3600000))}:${two(Math.floor(m / 60000) % 60)}:${two(Math.floor(m / 1000) % 60)},${String(m % 1000).padStart(3, '0')}`; };
// Braces start style overrides and a backslash starts an escape in ASS: captions are text, never commands.
const assText = text => String(text).replace(/\\/g, '/').replace(/\{/g, '(').replace(/\}/g, ')').replace(/\s+/g, ' ').trim();

export function buildAss(lines, hook, length) {
  const style = (name, size, align, margin, border) => `Style: ${name},Arial,${size},&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,-1,0,0,0,100,100,0,0,${border},6,0,${align},90,90,${margin},1`;
  const event = (name, start, end, text) => `Dialogue: 0,${assTime(start)},${assTime(end)},${name},,0,0,0,,${assText(text)}`;
  return ['[Script Info]', 'ScriptType: v4.00+', 'PlayResX: 1080', 'PlayResY: 1920', 'WrapStyle: 0', '', '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    // Captions sit above the area that the Shorts title and buttons cover; the hook sits below the top bar.
    style('Caption', 72, 2, 560, 1), style('Hook', 76, 8, 260, 3), '', '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
    ...(hook ? [event('Hook', 0, Math.min(3, length), hook)] : []), ...lines.map(l => event('Caption', l.start, l.end, l.text)), ''].join('\n');
}

function readPlan(path) {
  let plan;
  try { plan = JSON.parse(readFileSync(path, 'utf8')); } catch { throw new Stop(1, 'BAD_PLAN', 'Could not read the plan as JSON.'); }
  const base = dirname(resolve(path));
  if (typeof plan.source !== 'string' || /^[a-z]+:\/\//i.test(plan.source)) throw new Stop(1, 'SOURCE_NOT_LOCAL', 'source must be a video file on this machine that the user owns. Links are not downloaded.');
  const source = resolve(base, plan.source);
  if (!existsSync(source)) throw new Stop(1, 'SOURCE_NOT_FOUND', `No file at ${source}.`);
  if (!Array.isArray(plan.clips) || !plan.clips.length) throw new Stop(1, 'BAD_PLAN', 'clips must list at least one clip.');
  const names = new Set();
  const clips = plan.clips.map(clip => {
    if (!/^[\p{L}\p{N}][\p{L}\p{N}_-]{0,79}$/u.test(clip.name ?? '')) throw new Stop(1, 'BAD_NAME', `Clip name "${clip.name}" may use letters, digits, - and _ only.`);
    if (names.has(clip.name.toLowerCase())) throw new Stop(1, 'BAD_NAME', `Two clips are named "${clip.name}".`);
    names.add(clip.name.toLowerCase());
    const start = toSeconds(clip.start), end = toSeconds(clip.end), frame = clip.frame ?? 'crop', focus = clip.focus ?? 0.5;
    if (end - start < MIN_SECONDS || end - start > MAX_SECONDS) throw new Stop(1, 'BAD_LENGTH', `${clip.name} lasts ${(end - start).toFixed(1)} s. Shorts run ${MIN_SECONDS} to ${MAX_SECONDS} s.`);
    if (!['crop', 'fit'].includes(frame) || typeof focus !== 'number' || focus < 0 || focus > 1) throw new Stop(1, 'BAD_PLAN', `${clip.name}: frame is "crop" or "fit", focus is 0 (left) to 1 (right).`);
    return { name: clip.name, start, end, frame, focus, hook: clip.hook };
  });
  const cues = plan.captions ? readCues(resolve(base, plan.captions)) : [];
  if (plan.captions && !cues.length) throw new Stop(1, 'BAD_CAPTIONS', 'No timed captions were found in the captions file.');
  return { source, captions: plan.captions && resolve(base, plan.captions), cues, clips };
}

function tool(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...options });
  if (result.error?.code === 'ENOENT') throw new Stop(3, 'FFMPEG_MISSING', `${command} is not installed. macOS: brew install ffmpeg-full, Ubuntu: sudo apt install ffmpeg, Windows: winget install ffmpeg.`);
  if (result.status !== 0) throw new Stop(1, 'FFMPEG_FAILED', `${command} failed: ${(result.stderr || '').trim().split('\n').slice(-3).join(' | ')}`);
  return result.stdout;
}

const probe = path => JSON.parse(tool('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height', '-of', 'json', path]));

export function videoFilter(clip, burn) {
  const last = `${burn ? 'ass=captions.ass,' : ''}setsar=1,format=yuv420p[v]`;
  // Square the pixels first: some cameras store 16:9 as 1440x1080.
  const square = '[0:v]scale=trunc(iw*sar/2)*2:ih,setsar=1,';
  if (clip.frame === 'fit') return `${square}split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=30:2[bg];[b]scale=1080:1920:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,${last}`;
  return `${square}scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920:(iw-ow)*${clip.focus}:(ih-oh)/2,${last}`;
}

export function run(argv) {
  const args = { out: 'studio/shorts' };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--draft') args.draft = true;
    else if (['--out', '--only'].includes(argv[i]) && argv[i + 1] !== undefined) args[argv[i].slice(2)] = argv[++i];
    else if (!args.plan && !argv[i].startsWith('--')) args.plan = argv[i];
    else throw new Stop(1, 'USAGE', `Unknown or incomplete argument: ${argv[i]}`);
  }
  if (!args.plan) throw new Stop(1, 'USAGE', 'Pass the plan: cut.mjs plan.json [--out DIR] [--only NAME] [--draft]');
  const plan = readPlan(args.plan);
  const clips = args.only ? plan.clips.filter(c => c.name === args.only) : plan.clips;
  if (!clips.length) throw new Stop(1, 'USAGE', `No clip is named "${args.only}".`);
  const info = probe(plan.source);
  if (!info.streams.some(s => s.codec_type === 'video')) throw new Stop(1, 'NO_VIDEO', 'The source has no video track.');
  const audio = info.streams.some(s => s.codec_type === 'audio');
  const length = Number(info.format.duration);
  const late = clips.find(c => c.end > length + 0.05);
  if (late) throw new Stop(1, 'PAST_END', `${late.name} ends after the video (${length.toFixed(1)} s). Are the captions from this same cut?`);
  const needsText = clips.some(c => c.hook) || plan.cues.length > 0;
  if (needsText && !/^\s*\S+\s+ass\s/m.test(tool('ffmpeg', ['-hide_banner', '-filters']))) throw new Stop(3, 'NO_LIBASS', 'This ffmpeg cannot draw captions (built without libass). Install a full build (macOS: brew install ffmpeg-full), or remove captions and hook from the plan.');
  const out = resolve(args.out);
  const outputs = clips.flatMap(c => ['mp4', 'jpg', 'srt'].map(ext => join(out, `${c.name}${args.draft ? '.draft' : ''}.${ext}`).toLowerCase()));
  if ([plan.source, plan.captions].some(path => path && outputs.includes(path.toLowerCase()))) throw new Stop(1, 'WOULD_OVERWRITE', 'A clip would replace the source video or its captions. Change the clip name or --out.');
  mkdirSync(out, { recursive: true });
  const done = clips.map(clip => {
    const work = mkdtempSync(join(tmpdir(), 'tt-cut-'));
    const seconds = clip.end - clip.start;
    try {
      const lines = clipLines(plan.cues, clip.start, clip.end);
      const burn = lines.length > 0 || Boolean(clip.hook);
      if (burn) writeFileSync(join(work, 'captions.ass'), buildAss(lines, clip.hook, seconds));
      const path = join(out, `${clip.name}${args.draft ? '.draft' : ''}.mp4`);
      tool('ffmpeg', ['-y', '-v', 'error', '-nostdin', '-ss', String(clip.start), '-t', String(seconds), '-i', plan.source, '-filter_complex', videoFilter(clip, burn), '-map', '[v]',
        ...(audio ? ['-map', '0:a:0', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k'] : []),
        '-c:v', 'libx264', '-preset', args.draft ? 'ultrafast' : 'medium', '-crf', args.draft ? '30' : '18', '-movflags', '+faststart', path], { cwd: work });
      const sheet = path.replace(/\.mp4$/, '.jpg');
      tool('ffmpeg', ['-y', '-v', 'error', '-nostdin', '-i', path, '-vf', `fps=${4 / seconds},scale=270:-2,tile=4x1`, '-frames:v', '1', '-update', '1', sheet]);
      const srt = path.replace(/\.mp4$/, '.srt');
      if (lines.length) writeFileSync(srt, lines.map((l, i) => `${i + 1}\n${srtTime(l.start)} --> ${srtTime(l.end)}\n${l.text}\n`).join('\n'));
      const made = probe(path);
      const video = made.streams.find(s => s.codec_type === 'video');
      return { name: clip.name, path, sheet, srt: lines.length ? srt : null, seconds: Number(Number(made.format.duration).toFixed(2)), size: `${video.width}x${video.height}`, caption_lines: lines.length };
    } finally { rmSync(work, { recursive: true, force: true }); }
  });
  return { draft: Boolean(args.draft), audio, clips: done };
}

const isMain = process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
if (isMain) {
  try { process.stdout.write(`${JSON.stringify({ ok: true, version: VERSION, ...run(process.argv.slice(2)) })}\n`); } catch (error) {
    process.stdout.write(`${JSON.stringify({ ok: false, code: error.code || 'ERROR', message: error.message })}\n`);
    process.exitCode = error.exit || 1;
  }
}
