// One file drives the whole film: the recorder, the stream builder's defaults, the film page and the renderer.
// This one films the demo prototype in example/. Copy it next to your prototype and change everything below.

export default {
  name: 'explorations',                    // → out/explorations.mp4, -story.mp4, -tv.mp4
  out: 'out',

  // The prototype. Every state must be reachable from URL params; a shot appends its own.
  prototype: 'http://localhost:4800/example/prototype.html?',
  film: 'http://localhost:4800/film.html',   // this folder, served by the same server
  viewport: { w: 900, h: 1000 },           // the recorder's window: big enough to show the whole device
  // The filmed element is the SCREEN: its CSS size and corner radius. The film draws the phone around it.
  // frame: 'iphone' (titanium rim + bezel, iPhone Pro proportions) or 'none'. island: draw the Dynamic Island
  // (off if the screen already has one). With frame 'none', edge: true draws a hairline instead.
  // If the prototype already draws its own phone, film that element instead and set frame: 'none'.
  device: { selector: '.phone', w: 402, h: 874, radius: 62, frame: 'iphone', island: true },
  hide: ['.controls'],                     // anything around the device that must not show (control panels, nav)
  stage: '#f2f2f2',                        // film grey; the prototype's page background is set to it while recording
  font: { family: '-apple-system, "SF Pro Display", "Helvetica Neue", sans-serif', url: '' },  // url: a .ttf/.woff2 next to film.html, optional

  // Shots. dur in seconds (1/30 = a still). start: JS run once the clock is under control, to replay intros.
  // acts: interactions, played on the shot's clock: { tap, at } or { drag, from: [x,y], to: [x,y], at, dur }.
  // Drag coordinates are px from the dragged element's centre (or from the device's top-left if relative: 'device').
  shots: [
    { id: 'a1', params: 'look=ring&bill=due', dur: 4.0, start: '__demo.replay()', acts: [{ tap: '.pay', at: 1.6 }] },
    { id: 'a2', params: 'look=ring&elev=flat', dur: 1.6, start: '__demo.replay()' },
    { id: 'a3', params: 'look=ring&elev=tint', dur: 1.6, start: '__demo.replay()' },
    { id: 'b1', params: 'look=cards', dur: 2.6, start: '__demo.replay()' },
    { id: 'b2', params: 'look=cards', dur: 3.0, acts: [{ drag: '.track', from: [120, 0], to: [-120, 0], at: 0.4, dur: 0.5 }] },
    { id: 'b3', params: 'look=cards&tone=mono', dur: 1.8, start: '__demo.replay()' },
    { id: 'p1', params: 'look=bars', dur: 2.6, start: '__demo.replay()' },
    { id: 'p2', params: 'look=bars&mode=dark', dur: 2.6, start: '__demo.replay()' },
    // stills for the stream: variants that were tried but didn't make the shortlist
    ...['look=ring&mode=dark', 'look=cards&mode=dark', 'look=ring&tone=mono', 'look=bars&tone=mono', 'look=cards&elev=flat',
        'look=ring&bill=due&mode=dark', 'look=bars&elev=tint', 'look=cards&tone=mono&mode=dark', 'look=bars&bill=due',
        'look=ring&elev=tint&mode=dark', 'look=bars&mode=dark&tone=mono', 'look=cards&bill=due']
      .map((params, i) => ({ id: 's' + String(i + 1).padStart(2, '0'), params, dur: 1 / 30 })),
  ],

  // The stream that opens the film: built by build-stream.py into stream.json.
  // mood: folder (relative to film.html) of past rounds' images; first: the tile the film opens on (a mood name or shot id).
  stream: { mood: '', first: 's01', rows: 3 },

  copy: {
    title: ['Visual direction', 'explorations'],
    stream: [['3 rounds'], [' of exploration', 'g']],   // [text, 'g'] = grey
    shortlist: ['2 directions', 'made the shortlist'],
    pick: 'The pick',
  },

  // The argument, in order. The pick comes last. steps: [shot, control, option, extra].
  // The first step plays out; the rest crossfade in and hold. extra: { at, to } switches the lit option mid-shot,
  // { still: s } holds the shot's last frame for s, { cut: true } continues an interaction, { dark: true } turns the stage dark.
  // zoom: [when, how much]: once per direction, gently (1.3–1.45×).
  directions: [
    { name: 'Ring', sub: 'Familiar. One number leads.', zoom: [4.2, 1.35],
      opts: { Bill: ['Due', 'Paid'], Elevation: ['Raised', 'Flat', 'Tint'] },
      steps: [['a1', 'Bill', 'Due', { at: 1.75, to: 'Paid' }], ['a1', 'Elevation', 'Raised', { still: 1.4 }], ['a2', 'Elevation', 'Flat'], ['a3', 'Elevation', 'Tint']] },
    { name: 'Cards', sub: 'One at a time.', zoom: [1.5, 1.3],
      opts: { Tone: ['Colour', 'Mono'] },
      steps: [['b1', 'Tone', 'Colour'], ['b2', 'Tone', 'Colour', { cut: true }], ['b3', 'Tone', 'Mono']] },
    { name: 'Bars', sub: 'Everything at a glance.', pick: true,
      opts: { Mode: ['Light', 'Dark'] },
      steps: [['p1', 'Mode', 'Light'], ['p2', 'Mode', 'Dark', { dark: true, end: 2.0 }]] },
  ],
};
