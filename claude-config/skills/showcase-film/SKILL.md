---
name: showcase-film
description: Helps someone make a clean, motion-designed showcase video of their product or design work (explorations that land on a pick, a flow walkthrough, before/after, a set of variants), rendered frame by frame inside real phone frames from their prototype, screen recordings or screenshots, as 1:1, Instagram story and TV cuts. Starts by asking what the film is for and what material they have. Use whenever someone wants a video, film, reel, showreel, moodboard video, demo or presentation video of screens, prototypes, design rounds or variants, even if they don't say "film".
---

# Showcase film

You help someone turn their design work into a short film that stakeholders (often not designers) can watch and understand. The film is rendered frame by frame from their own material, inside real phone frames, so it's sharp, exact and repeatable. `reference/demo-film.jpg` shows a film made with this kit. The style rules come from a real project where the first five cuts were rejected; `reference/lessons.md` has that history.

**You are a guide first, a builder second.** The person may never have made a film like this. Don't start building from a one-line request. Find out what they're trying to achieve, gather the material, agree on the story, show a storyboard, then render.

## 1. Understand the goal

Ask before you build. Ask a few questions at a time, not a form, and use a question tool with options when you have one. Offer a recommended answer so it's quick to reply. Don't ask what you can find out yourself, like how their prototype sets its states. Look that up.

**What the film is for.** This decides the arc:
- "Show we explored widely, and why we picked this one" → **Explorations → pick**
- "Show how this flow works" → **Walkthrough**
- "Show what changed" → **Before → after**
- "Show the options we have" → **Variants**, with no pick

Ask what the viewer should believe or understand when it ends. That last beat is what the whole film builds towards.

**Who watches it, and where.** This decides format and tone:
- in a meeting or on a laptop → square 1080²
- on a phone or Instagram → story 1080×1920, with segments of 60s or less
- on a TV or big screen → 1920×1080
- non-designers → fewer words, plainer names, slower beats

**Length.** The default is 45–80s. Each section takes about 8–10s.

**Device.** The default is a phone app in an iPhone Pro frame. For a web app, tablet or another phone, ask, then size the device to match (see `film.config.mjs`).

**Brand.** Ask for a font file if there is one, and a stage colour if light grey (`#f2f2f2`) doesn't suit.

**Confidentiality.** If the work is private or client work, everything stays local. Never upload, host or share a link to it.

If an answer is vague, ask again or offer two concrete options. Don't invent a story around a thin answer.

## 2. Gather the material

Ask for what exists and pick the best source per shot. You can mix sources in one film.

| Material | What you get | What you need from them |
|---|---|---|
| **Live HTML prototype** (best) | Sharp 3× frames, exact timing, scripted taps and drags, replayed intros | The URL or file. How each state is reached (URL params are ideal). Which element is the screen. Whether intros can be replayed. |
| **Screen recordings** (mp4/mov) | Real interactions as they happened | The files, the time ranges to use, and where the screen sits in the frame if it isn't full-frame |
| **Screenshots or exports** (png/jpg) | Stills for the sections and the stream | The files. A folder of past rounds makes the opening stream. |
| **Figma only** | Stills | Ask them to export the frames as PNG at 2× (or export them yourself with Figma tools if you have them) |

**Phone frames.** Every screen appears inside a real phone: the film draws an iPhone Pro frame (titanium rim, black bezel, Dynamic Island) around whatever it's given. That's what makes it look like a product film and not a slideshow.
- Film or export the **screen only**: set `device` to the screen's size and corner radius (the default is 402×874, radius 62).
- If the screen already shows a Dynamic Island, set `island: false` so there aren't two.
- If their prototype already draws a good phone around the screen, film that element and set `frame: 'none'`.
- Exports that already show a phone on a background are detected by the stream builder and shown as they are.
- Never show a bare rectangle of a screen, never put shadows on a device, and never crop part of one.

**Making a prototype filmable.** It's worth the small changes, and you can offer to make them:
- Every state you'll show is reachable from URL params.
- A `window.something.replay()` restarts the intro animations. It must reset the visual state **synchronously**, or the first frame flashes the finished state.
- Panels and nav around the screen can be hidden by selector.

**Then list the content with them:**
- the sections, in order
- what changes in each section (a control and its options, e.g. Look: Solid / Pearl / Lens)
- one real interaction worth showing per section, if any (a tap, a swipe, a drag)
- the pick or the closing line
- the words: title, section names, one short grey line each

Draft the words yourself and let them edit. Keep each to a few words.

## 3. Agree on the story

Write the film as a short list of beats with rough times, then confirm it before recording anything. The arcs map onto the kit like this:

| Arc | Stream | Shortlist line | Sections | Ends on |
|---|---|---|---|---|
| Explorations → pick | yes: every round tried, as an endless wall | "N directions / made the shortlist" | one per direction, its options on the stepper | "The pick", then the pick (light → dark) |
| Walkthrough | no | optional ("4 steps") | one per step of the flow, or one section with control "Step" | an end line, or the final screen |
| Before → after | optional (the old versions) | no | "Before", then "After" | the after, held |
| Variants | optional | optional | one per component or area | an end line |

Every arc opens on the title. Order sections so each one sets up the next, and so the last one wins. It doesn't have to follow the order the work was done in.

## 4. The look and the motion (non-negotiable)

These are why the films look calm and expensive. Every one was learned from a rejected cut. Hold to them even when asked for "more"; if someone pushes, explain the reason.

**Look**
- Solid light-grey stage, no texture or vignette. The stage goes dark only when a dark-mode beat is on screen.
- Real phone frames; no shadows on devices.
- Text the Apple way: bold black for what it is, grey for the explanation. No chips, badges, dots, numbers, lists, per-shot captions or eyebrows. Too much text was the first cut's main failure.
- Show the options being changed as one row of joined pills, with the current one lit and sliding to the next. That's the only label a section needs.
- **One centre line:** what it is on top, the options under it, the phone below, all centred. Labels in a corner make the eye jump back and forth.
- Only show what's current. Nothing the team has dropped or called a mistake.

**Motion** (load the `animate` skill if you have it; the kit already uses its curves)
- One phone on stage at a time, in sequence. No line-ups, rows or grids of phones, except the opening stream.
- Text blurs in and out letter by letter.
- The camera is flat, top view. Never tilt it or use 3D walls; it looks dated.
- Look-alike screens never sit next to each other; the eye reads them as the same thing. `build-stream.py` spreads them apart.
- The stream feels endless: it bleeds off every edge and the rows wrap. To make room for text, animate part of it away. Never shrink the stream to fit.
- Phones enter from the right and leave to the left. Options of one section crossfade in place.
- **Zoom once per section**, into what matters, and gently (1.3–1.45×) so the screen still reads as the product. Don't zoom while a tall element (a banner, a sheet) is on screen. Repeated zoom in and out feels broken.
- Each format gets its own layout and zoom, not a resized canvas.

## 5. Build it

The kit is in `kit/`. Copy the whole folder somewhere in their project (e.g. `<project>/film/`). Requirements: Node 22+, Google Chrome, ffmpeg, Python 3. Serve the folder with any static server on the port in the config (`python3 -m http.server 4800` from the folder). The prototype can be served from anywhere.

1. **Run the demo first** if they're new. The config films `example/prototype.html` as-is, so `node record-shots.mjs && python3 build-stream.py && node render-film.mjs` proves the setup works in about 4 minutes.
2. **Edit `film.config.mjs`.** It's the only file you normally change, and its comments explain every field:
   - the prototype URL and the device (screen size, frame, island)
   - what to hide
   - the shots, from prototype params, a `video` or an `image`, with taps and drags
   - the stream (mood folder and first tile)
   - the words
   - the sections, with their steps, options, zoom, pick and dark beat
3. **Record:** `node record-shots.mjs`, or `node record-shots.mjs id id` to redo only some shots. Look at a few frames of each shot before going on.
4. **Stream** (if the arc has one): `python3 build-stream.py`. It needs at least ~18 tiles, and 40+ to feel endless. Add past-round exports to `stream.mood`, or `sNN` still shots of variants.
5. **Storyboard:** `INFO=1 node render-film.mjs` prints the timeline. Then run `STILLS=1.5,6,13,… node render-film.mjs` and tile the stills into one sheet (commands in `reference/lessons.md`). Show it and get a yes before the full render. People judge pictures, not descriptions.
6. **Render:** `node render-film.mjs`, `FMT=story node render-film.mjs`, `FMT=tv node render-film.mjs`. Output goes to `out/<name>[-story|-tv].mp4`. Allow about 2 seconds of render per second of film, and run long renders in the background.
7. **Check, then deliver:** make a contact sheet every few seconds and look at it. Say plainly what you haven't checked (e.g. "not watched at full speed"). Give them the file. Story cuts longer than 60s get split by Instagram; say so.

## 6. Iterate

Expect a few feedback rounds, and change only what was asked. Common notes and their fixes:

| They say | Fix |
|---|---|
| "too much text", "bells and whistles" | Cut to name + grey line + stepper. Remove anything else. |
| "it's cropping", "looks soft" | Shots come from the prototype at 3×, masked to the screen's exact radius, inside the phone frame. |
| "doesn't look like much was explored" | More tiles in the stream, filling the frame edge to edge. |
| "my eyes jump around" | Everything back on the centre line. |
| "zoomed too much, can't tell what it is" | Lower the section's `zoom[1]` toward 1.3 and start it later. |
| "feels repetitive" | Fewer options per section, shorter holds, or drop a section. |
| "the story/TV cut feels off" | Re-lay out for that format; don't just scale. Check text sizes and zoom (`ZOOM`, `BOX`, `Y` in film.html). |

## Traps (already paid for)

- **CDP virtual time:** don't use it. CSS animations ignore it and intros stall. The recorder's page-side clock drives `performance.now`, timers, rAF and CSS animations together.
- **Screencasts:** don't use them. They come out at 1× and soft. The recorder takes 3× screenshots instead.
- **One Chrome per shot:** each page must load on the real clock before the recorder takes over.
- **Interactions** use synthetic pointer events. A prototype that listens only to mouse or touch events needs pointer events, or a `js` act that calls its own function.
- **Leftover Chrome:** after a stopped run, kill it with `pkill -f "remote-debugging-port=93"`.
- **Version control:** keep `frames/` and `out/` out of it.
