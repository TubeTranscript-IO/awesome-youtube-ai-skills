# Releasing the agent skills

Developed in the main repository under `sdk/agent-skills/` (source of truth, reviewed with the API changes it
depends on) and published from `TubeTranscript-IO/awesome-youtube-ai-skills`, a separate checkout next to the main
repository. `npx skills add TubeTranscript-IO/awesome-youtube-ai-skills` installs from that repository's default
branch (`main`), so every push to `main` there is a release to users, tagged or not.

## Setup (once, per machine)

```bash
git clone https://github.com/TubeTranscript-IO/awesome-youtube-ai-skills.git ../awesome-youtube-ai-skills
```

Commits to the public repository use the GitHub noreply address, not a personal email:

```bash
git -C ../awesome-youtube-ai-skills config user.email "<id>+<login>@users.noreply.github.com"
```

Repository secret `TUBETRANSCRIPT_TEST_KEY` (once, on GitHub): a Pro key of an internal team. Each tagged release
spends one request, or none when the video is already cached for that team.

## Each release

1. In the main repository: bump `version` in `package.json`, `const VERSION` in every `skills/*/scripts/*.mjs`,
   `version` in the three plugin manifests (`.claude-plugin/plugin.json`, `plugin.json`,
   `.antigravity-plugin/plugin.json`) and `version` in the frontmatter of `skills/tubetranscript/SKILL.md` (`npm test`
   fails if they disagree). Run `npm run sync` so the copied scripts (`scripts/sync-shared.mjs` lists them) match their
   source, add a CHANGELOG entry with the release date, and run `npm test` in `sdk/agent-skills`. Claude Code users with the plugin only get a release when that version changes.
   If the `claude` CLI is installed, also run `claude plugin validate --strict --profile directory .` there.
2. Merge and deploy the main repository first when the skills rely on a new API behaviour (the scripts call
   production). Publishing before the deploy ships skills that fail for every user.
3. Optional live check with your own key: `node skills/youtube-transcript/scripts/transcript.mjs jNQXAC9IVRw --out /tmp/t`.
4. Claude directory, **before** `main`, only once the plugin itself is submitted there (on 2026-12-31 only the MCP
   server was; skip this step until then): the directory follows its own branch, `claude-directory`, which has the same plugin
   name and version but not the skills in `EXCLUDED` of `scripts/build-claude-directory.mjs` (each with its reason). It
   lives in a separate worktree, so the two branches cannot be mixed up. From the main repository:

   ```bash
   # once: git -C ../awesome-youtube-ai-skills worktree add -b claude-directory ../awesome-youtube-ai-skills-directory
   rm -rf /tmp/claude-directory && node sdk/agent-skills/scripts/build-claude-directory.mjs /tmp/claude-directory
   claude plugin validate --strict --profile directory /tmp/claude-directory
   rsync -a --delete --exclude .git /tmp/claude-directory/ ../awesome-youtube-ai-skills-directory/
   cd ../awesome-youtube-ai-skills-directory && git add -A && git diff --cached --stat
   git commit -m "<version>: <summary>" && git push -u origin claude-directory
   ```

   The first time only, the owner then sets **Tracked branch or tag** to `claude-directory` on the plugin's **Settings**
   tab in the [developer portal](https://claude.ai/directory/manage). Until that is done, do not push `main`: the
   directory would scan the full package.
5. In the public checkout run `git switch main && git pull --ff-only`. Then sync and push (`--delete` removes files deleted in the main repository; `.git` is kept; local eval results, which
   `.gitignore` keeps out of git, are not copied):

   ```bash
   rsync -a --delete --exclude .git --exclude node_modules --exclude .DS_Store --exclude 'skills/*/evals/results/' sdk/agent-skills/ ../awesome-youtube-ai-skills/
   cd ../awesome-youtube-ai-skills && npm test && git add -A && git diff --cached --stat
   ```

   Read the `--stat` output: it must list only the files this release changes (no whole-tree line-ending or
   file-mode churn). Then commit and push:

   ```bash
   git commit -m "<version>: <summary>" && git push
   ```

   Git Bash on Windows has no `rsync`: run only the `rsync` line in WSL or a Linux container with both checkouts
   mounted, and run `npm test` and every `git` command with Git for Windows (WSL git on `/mnt/...` can flag file modes).

6. Tag `v<version>` and push the tag. CI runs the tests on Node 18-24 and, on tags, one live call against production.
7. ClawHub (owner, every release, since the skill's frontmatter and script carry the version): from the public
   checkout, which has LF endings, signed in with `clawhub login` as the `TubeTranscript-IO` account (CLI:
   `npm i -g clawhub`):

   ```bash
   clawhub skill publish skills/tubetranscript --slug tubetranscript --name "YouTube Transcript & Video Summarizer - TubeTranscript" --categories research,knowledge --topics "youtube summary,transcribe video to text,subtitles srt captions,youtube notes,youtube mcp" --version <version> --changelog "<summary>" --dry-run --json
   clawhub skill publish skills/tubetranscript --slug tubetranscript --name "YouTube Transcript & Video Summarizer - TubeTranscript" --categories research,knowledge --topics "youtube summary,transcribe video to text,subtitles srt captions,youtube notes,youtube mcp" --version <version> --changelog "<summary>"
   ```

   ClawHub search ranks the slug and `--name` first, then topics and category, then the description, so keep the words
   people search for ("youtube transcript", "video summarizer") in the name. Do not rename the slug: installs use it.

   The dry run worked without a login with CLI 0.27.0 and lists `fileCount` (4: `SKILL.md`, two `references/` files
   and the script; `.clawhubignore` leaves `evals/` out). ClawHub distributes every skill under MIT-0. Check the security scan on the
   skill's ClawHub page afterwards (`clawhub inspect @<owner>/tubetranscript --versions`).

`.gitattributes` (`* text=auto eol=lf`) is synced too, so the public repository stays LF even when the commit
is made from a checkout with `core.autocrlf=true` or from WSL/a container. Before submitting the plugin to the Claude
directory, run **Validate** on the portal: its checklist stops on root `.gitattributes` attributes that rewrite file
contents; if it reports "Couldn't validate", add `--exclude .gitattributes` to the rsync and remove the file from the
public repository.

`.gitignore` of the public repository lives in `sdk/agent-skills/.gitignore` and is synced like any other file.
So do the plugin files (`.claude-plugin/`, `.agents/plugins/`, `.antigravity-plugin/`, `plugin.json`, `mcp.json`,
`mcp_config.json`, `assets/logo.svg`): the public repository root is the plugin root, so a push to its `main` is
also a plugin release for users of the Claude, Codex and Antigravity marketplaces that point at it.
`assets/logo.svg` is a copy of `app/icon.svg` in the main repository; update both together.

## Compatibility rules

- The scripts follow the public contract of `GET /api/mcp/transcript` (`?chunks=1`: `chunks`, `language`,
  `video_title`) and the MCP `transcribe_url` / `tools/list` methods. Server changes to them must be additive.
- The `X-TubeTranscript-Client` value must keep the form the API accepts: `skills/<x.y.z>/<skill-folder>`, with folder
  names of up to 32 lowercase letters, digits or hyphens. Other values are ignored by the API.
- The key format check (`tt_live_` + 32 characters) mirrors the API, as in the Python SDK.
