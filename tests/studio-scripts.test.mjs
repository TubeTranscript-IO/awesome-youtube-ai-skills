// Channel studio scripts: clips are cut from a generated video.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAss, clipLines, readCues, run as cut, toSeconds, videoFilter } from '../skills/youtube-shorts-cutter/scripts/cut.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dir = () => mkdtempSync(join(tmpdir(), 'tt-studio-'));

test('times', () => {
  assert.equal(toSeconds('12:04.5'), 724.5); assert.equal(toSeconds('1:00:01,5'), 3601.5); assert.throws(() => toSeconds('12m'), { code: 'BAD_TIME' });
});

test('captions: split for a phone, cut to the clip, and never read as commands', () => {
  const lines = clipLines([{ start: 8, end: 9, text: 'before' }, { start: 10, end: 14, text: 'this sentence is far too long for one line on a phone' }], 10, 13);
  assert.ok(lines.length >= 2 && lines.every(l => l.text.length <= 26 && l.start >= 0 && l.end <= 3 && l.end > l.start));
  assert.ok(!lines.some(l => l.text === 'before'));
  const ass = buildAss([{ start: 0, end: 1, text: '{\\pos(0,0)}hi\nthere' }], 'Hook', 5);
  assert.match(ass, /,,\(\/pos\(0,0\)\)hi there$/m);
  assert.match(videoFilter({ frame: 'crop', focus: 0.25 }, true), /\(iw-ow\)\*0\.25.*ass=captions\.ass/);
});

test('captions: text without spaces is split, speakers who start together are kept, subtitle markup is dropped', () => {
  const lines = clipLines([{ start: 0, end: 6, text: '私たちは去年価格を二倍にしましたがお客様は減りませんでしたむしろ増えました' }], 0, 6);
  assert.ok(lines.length >= 3 && lines.every(l => [...l.text].length <= 13), JSON.stringify(lines));
  assert.equal(clipLines([{ start: 1, end: 3, text: 'two' }, { start: 1, end: 3, text: 'three' }, { start: 0, end: 1, text: 'one' }], 0, 3).map(l => l.text).join(' '), 'one two three');
  const file = join(dir(), 'a.srt');
  writeFileSync(file, '1\n00:00:01,000 --> 00:00:02,000\n{\\an8}<i>Q&amp;A</i>\n');
  assert.equal(readCues(file)[0].text, 'Q&A');
});

test('captions: a sentence starts on its own line and does not leave one word alone', () => {
  const lines = text => clipLines([{ start: 0, end: 4, text }], 0, 4).map(l => l.text);
  assert.deepEqual(lines('Bằng một tay. Tay kia bạn gãi bụng.'), ['Bằng một tay.', 'Tay kia bạn gãi bụng.']);
  assert.deepEqual(lines('Chuyện này phải có bằng chứng.'), ['Chuyện này phải có', 'bằng chứng.']);
  assert.deepEqual(lines('Dr. Lan is here. Hi.'), ['Dr. Lan is here.', 'Hi.']);
});

test('every script runs through a symlinked skill folder', { skip: process.platform === 'win32' }, () => {
  const link = join(dir(), 'skills');
  symlinkSync(join(root, 'skills'), link);
  for (const name of readdirSync(link)) {
    if (!existsSync(join(link, name, 'scripts'))) continue;
    for (const file of readdirSync(join(link, name, 'scripts'))) {
      const { stdout, stderr } = spawnSync(process.execPath, [join(link, name, 'scripts', file), '--nope'], { encoding: 'utf8', env: { PATH: process.env.PATH, HOME: link } });
      assert.ok((stdout + stderr).trim(), `${name}/${file} printed nothing`);
    }
  }
});

test('plan errors: links, unsafe names and bad lengths are refused before ffmpeg runs', () => {
  const cwd = dir();
  writeFileSync(join(cwd, 'v.mp4'), '');
  const plan = value => { const path = join(cwd, 'plan.json'); writeFileSync(path, JSON.stringify(value)); return [path]; };
  const clip = { name: 'a', start: 0, end: 20 };
  assert.throws(() => cut(plan({ source: 'https://youtu.be/x', clips: [clip] })), { code: 'SOURCE_NOT_LOCAL' });
  assert.throws(() => cut(plan({ source: 'v.mp4', clips: [{ ...clip, name: '../a' }] })), { code: 'BAD_NAME' });
  assert.throws(() => cut(plan({ source: 'v.mp4', clips: [{ ...clip, end: 200 }] })), { code: 'BAD_LENGTH' });
  assert.throws(() => cut(plan({ source: 'v.mp4', clips: [{ ...clip, focus: '0;x' }] })), { code: 'BAD_PLAN' });
});

const filters = spawnSync('ffmpeg', ['-hide_banner', '-filters'], { encoding: 'utf8' });
test('cuts a vertical clip with captions from a landscape file', { skip: !/\sass\s/.test(filters.stdout ?? '') && 'needs ffmpeg with libass' }, () => {
  const cwd = dir();
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=s=480x360:r=25:d=8,setsar=4/3', '-f', 'lavfi', '-i', 'sine=440:d=8', '-shortest', join(cwd, 'talk.mp4')]);
  writeFileSync(join(cwd, 'talk.srt'), '1\r\n00:00:02,000 --> 00:00:05,000\r\nChúng tôi đã tăng giá gấp đôi\r\n');
  assert.equal(readCues(join(cwd, 'talk.srt')).length, 1);
  const plan = join(cwd, 'plan.json');
  writeFileSync(plan, JSON.stringify({ source: 'talk.mp4', captions: 'talk.srt', clips: [{ name: 'one', start: 2, end: 6, frame: 'crop', hook: 'Giá gấp đôi' }, { name: 'two', start: '0:01', end: '0:05', frame: 'fit' }] }));
  const { clips } = cut([plan, '--out', join(cwd, 'out'), '--draft']);
  for (const made of clips) {
    assert.equal(made.size, '1080x1920'); assert.ok(Math.abs(made.seconds - 4) < 0.15, `length ${made.seconds}`);
    assert.ok(existsSync(made.sheet) && existsSync(made.srt));
  }
  if (process.env.KEEP_SHEETS) console.log(clips.map(c => c.sheet).join('\n'));
  assert.throws(() => cut([plan, '--only', 'none']), { code: 'USAGE' });
  writeFileSync(plan, JSON.stringify({ source: 'talk.mp4', captions: 'talk.srt', clips: [{ name: 'Talk', start: 2, end: 6 }] }));
  assert.throws(() => cut([plan, '--out', cwd]), { code: 'WOULD_OVERWRITE' });
});
