# BoomTak Guitar

Percussive guitar from zero: 44 lessons in 9 units, 14 songs, play-along player, tuner, metronome, chord library, groove library, chord-change trainer.

## Where to use it

- **Claude app (PC + iPhone):** https://claude.ai/artifact/66nqEhWbtmCULCDhcVCsXo — private to your account. Progress syncs between devices.
  On the PC you can install it as its own Windows app: open it in the Claude desktop app → Me → Settings → "Windows app: Install" (or "Install as app" in the artifact menu).
  The Claude app blocks the microphone, so the tuner there uses reference tones (tune by ear) and timing checks use tapping.
- **PC file version (with microphone):** double-click `index.html` in this folder. It opens in Edge/Chrome and adds the microphone tuner and the "Listen" timing check (the app hears you hit the guitar). Progress there is stored in that browser; move it with Me → "Copy progress code" / "Merge pasted code".

## Files

- `index.html` – shell; `css/app.css` – all styles
- `js/util.js` helpers + state · `js/music.js` chords, tunings, pattern compiler · `js/audio.js` guitar synth + transport
- `js/mic.js` tuner pitch + hit detection · `js/draw.js` guitar/chord/hands/posture/TAB drawings · `js/player.js` play-along player
- `js/content-lessons.js` the course · `js/content-songs.js` songs + grooves · `js/views.js` Learn/Lesson/Songs · `js/tools.js` tools + Me · `js/app.js` routing, sync, boot

Pattern language (one token per step): `K` kick, `S` snare slap, `H` tick, `B` thumb slap, `D`/`U` strums, `X` slap strum, `T`/`t` bass/alternate bass, `1`–`6` pluck a string, `*12` harmonics, `s@f` explicit note (suffix `*` harmonic, `h` hammer-on, `p` pull-off, `^` tap), `a+b` together, `.` rest.
