# BoomTak Guitar

Percussive guitar from zero: 65 lessons in 10 units (each with a "go deeper" explanation, common mistakes and a practice plan), 39 songs (21 real covers: chords and grooves, no lyrics), play-along player, tuner, metronome, guided practice sessions, ear training, fretboard explorer, groove builder, rhythm reading drill, chord and groove libraries, chord-change trainer, glossary and achievements. Works offline and installs to the home screen.

## Where to use it

- **Website (any browser, phone or PC):** https://ehswhihi.github.io/boomtak/ — add it to your home screen; works offline; microphone tuner works here. Progress is stored per browser (move it with Me → progress code).
- **Claude app (PC + iPhone):** https://claude.ai/artifact/66nqEhWbtmCULCDhcVCsXo — private to your account. Progress syncs between devices.
  On the PC you can install it as its own Windows app: open it in the Claude desktop app → Me → Settings → "Windows app: Install" (or "Install as app" in the artifact menu).
  The Claude app blocks the microphone, so the tuner there uses reference tones (tune by ear) and timing checks use tapping.
- **PC file version (with microphone):** double-click `index.html` in this folder. It opens in Edge/Chrome and adds the microphone tuner and the "Listen" timing check (the app hears you hit the guitar). Progress there is stored in that browser; move it with Me → "Copy progress code" / "Merge pasted code".

## Files

- `index.html` – shell; `css/app.css` – all styles
- `js/util.js` helpers + state · `js/music.js` chords, tunings, pattern compiler · `js/audio.js` guitar synth + transport
- `js/mic.js` tuner pitch + hit detection · `js/draw.js` guitar/chord/hands/posture/TAB drawings · `js/player.js` play-along player
- `img/hands/` photo-real hand pictures (rendered 3D hands: every chord, every strumming-hand move, single notes, finger names; WebP + small PNG for old phones) · `js/hands-data.js` where each picture sits on the guitar
- `tools/hands/` the Blender scripts that build, pose and render those hands (see `make_jobs.py` for how to run them)
- `js/content-lessons.js` the course · `js/content-more.js` v2 lessons + songs · `js/content-deep.js` deeper explanations · `js/content-songs.js` songs + grooves
- `js/views.js` Learn/Lesson/Songs · `js/tools.js` tools + Me · `js/features.js` ear training, fretboard, builder, glossary, session, reading, achievements · `js/app.js` routing, sync, boot
- `sw.js` offline cache · `manifest.webmanifest` + `icons/` home-screen app

Pattern language (one token per step): `K` kick, `S` snare slap, `H` tick, `B` thumb slap, `D`/`U` strums, `X` slap strum, `T`/`t` bass/alternate bass, `1`–`6` pluck a string, `*12` harmonics, `s@f` explicit note (suffix `*` harmonic, `h` hammer-on, `p` pull-off, `^` tap), `a+b` together, `.` rest.
