# showcase-film

A Claude Code skill that helps you make a calm, motion-designed showcase video of your design work: explorations that land on a pick, a flow walkthrough, before/after, or a set of variants. Every screen sits in a real phone frame. The film renders frame by frame from your own prototype, screen recordings or screenshots, as 1:1, Instagram story and TV cuts.

## Install

Copy this folder to `~/.claude/skills/showcase-film/` (for all your projects) or to `<project>/.claude/skills/showcase-film/` (for one project). Then ask Claude for a video of your work. It will ask what the film is for and what material you have.

## You need

- Node 22 or newer
- Google Chrome (set `CHROME=/path/to/chrome` if it isn't in the usual place)
- ffmpeg
- Python 3

## Try it

```bash
cp -R ~/.claude/skills/showcase-film/kit ./film && cd film
python3 -m http.server 4800 &
node record-shots.mjs && python3 build-stream.py && node render-film.mjs
```

This films the demo prototype in `example/` and writes `out/explorations.mp4` in about 4 minutes.

## What's inside

- **`SKILL.md`**: how Claude runs it. Questions first, then material, story, storyboard, render.
- **`kit/`**: the recorder, the film page, the renderer, the stream builder, one config file and a demo prototype.
- **`reference/`**: lessons from the first film, and frames from the demo.
