# Lessons from the first film

The kit comes from a real film about a Home screen redesign: about 12 rounds of exploration, four shortlisted directions and one pick. It was made for a mixed audience of designers and non-designers, in 1:1, then as story and TV cuts. Six renders were rejected before one was approved. Each round below became a rule in SKILL.md.

| Cut | The feedback | What changed |
|---|---|---|
| 1 | Too many labels, captions, numbers and dots: "bells and whistles that don't look clean and solid". It also included a background the team had already dropped. | Text cut to a title and a few words. Only current work shown. They asked to see a storyboard before any more mp4s. |
| 2 | Mediocre motion, cropped screens, soft output. | 1× screencast replaced by 3× frame-exact captures. Masks fitted to the phone's exact shape. Motion rebuilt. |
| 3 | Cropped screens again, ugly shadows, phones grouped in rows, plain text fades, look-alike screens side by side, a tilted 3D camera. Also: "labels the Apple way", "dead simple", and "carry me in an arc, so at the end I'm convinced the last thing is the best". | No shadows, grey stage. One phone at a time. Letter-by-letter blur. Look-alikes spread apart. Flat camera. Grey and bold labels. The arc ends on the pick. |
| 4 | "Looks like only a few explorations". Eyes jumped between a label at the bottom-left and the phone on the right. They wanted all the options laid out, like a stepper. | An endless stream of every round. Everything on one centre line. The option stepper. |
| 5 | "Don't fit it, it should feel endless; animate it to make room for the text." | The stream bleeds off every edge and the rows wrap. The bottom rows blur away to make room for the line. |
| 6 | Zoom the whole phone into the area that matters, but not over and over. Then: too much zoom on a screen with a tall banner, so it was no longer clear what it was. | One gentle zoom per section (1.3–1.45×), after the banner is gone. **Approved.** |
| Story | The zooms and the text weren't adapted to the tall format. | The title, options and phone sit as one group in Instagram's safe band. Zooms ×0.72. |
| TV | "Review the layout, zooming and sizes so it's very clean." | Title-safe margins, text a size up, TV-safe encode with a silent audio track. |

## Numbers that worked

- **Timeline (square):**
  - title 0.25–2.2s
  - first screen alone at 2.55s
  - camera pull 3.4–7.8s, from phone scale to 0.22
  - stream line 8.9–11.4s
  - shortlist 12.2–14s
  - sections from 14.5s
- **Sections:** enter 0.9s, exit 0.45s, crossfade 0.45s, hold 1.6s per option. Zoom 1.1s long, 1.3–1.45×.
- **Text:** in 0.7s with 0.02s per letter, out 0.3s with 0.01s per letter, 9px blur, 6px rise.
- **Curves:** ease-out-expo `(.19,1,.22,1)` in, `(.25,.46,.45,.94)` out, ease-in-out-cubic `(.645,.045,.355,1)` for moves, `(.7,0,.2,1)` for the camera.
- **Stream:** about 90 tiles in 6 rows. Rows flow at 200–250 px/s in alternating directions, easing up over 2.4s.
- **Device:** a 402×874 screen, radius 62, inside a 7px bezel and a 9px titanium rim (434×906 overall).
- **Approved film:** 80s, 4 directions plus the pick.

## Commands

Storyboard sheet from stills (tiles 4 across):

```bash
STILLS=1.5,6,9.5,13,16,21,28,36 node render-film.mjs
cd frames/_film && bash -c 'args=(); for t in 1.5 6 9.5 13 16 21 28 36; do args+=(-i still-$t.jpg); done; ffmpeg -v error -y "${args[@]}" -filter_complex "[0][1][2][3]hstack=4[a];[4][5][6][7]hstack=4[b];[a][b]vstack" ../../storyboard.jpg'
```

Contact sheet of a finished cut (one frame every 4s):

```bash
bash -c "ffmpeg -v error -y -i out/explorations.mp4 -vf \"select='isnan(prev_selected_t)+gte(t-prev_selected_t\,4)',scale=360:-1,tile=5x4:padding=6:color=white\" -frames:v 1 -fps_mode vfr contact.jpg"
```
