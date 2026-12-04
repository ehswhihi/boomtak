/* BoomTak – the course. 9 units, from "what is a fret" to harmonics and tapping.
   Step types: read, anatomy, strings, listen, play, quiz, check, chord, tuner, changes, legend, song. */
(function () {
  'use strict';
  const BT = window.BT;
  const X = BT.ex;
  const k = (t, cls) => '<span class="k g ' + cls + ' small">' + t + '</span>';
  const K = k('K', 'K'), S = k('S', 'S'), TK = k('·', 'H'), DN = k('↓', 'D'), UP = k('↑', 'U'), SL = k('✕', 'X'), TH = k('T', 'T');

  BT.UNITS = [
    {
      id: 'u0', title: 'Start here', sub: 'Your guitar, your hands, your plan', lessons: [
        { id: 'l01', title: 'The guitar is a drum kit', min: 4, steps: [
          { t: 'read', title: 'Welcome to percussive guitar', pic: 'zones',
            body: '<p>You are going to play <b>drums and chords on one acoustic guitar</b> at the same time. That is percussive guitar.</p><p>The wooden body is your drum kit: a deep <b>boom</b> (the kick drum), a sharp <b>tak</b> (the snare) and soft <b>ticks</b> (like a hi-hat). The strings play chords and bass notes.</p><p>You need no sheet music. This app teaches you simple symbols, then TAB, step by step.</p>' },
          { t: 'listen', title: 'Hear where you are heading', bigGuitar: true,
            body: '<p>Press Play and watch the guitar. Orange = kick, yellow = snare, green = thumb on a bass string, purple = fingers. In a few weeks you will play exactly this.</p>',
            ex: { pat: { A: 'K+T 3 S 2 K+T 1 S 2', B: 'K+T 3 S 2 K+T K S S' }, bars: 'Em:A Em:B Cadd9:A Dsus4:B', bpm: 88, loop: true } },
          { t: 'read', title: 'How this course works',
            body: '<ul><li><b>Short lessons, in order.</b> Each one teaches one skill: read it, watch it, hear it, play along.</li><li><b>Songs from week one.</b> The Songs tab has real music for every level.</li><li><b>15–20 minutes every day</b> beats two hours on Sunday. Your hands keep learning while you sleep.</li><li><b>Slow it down.</b> Every player has a tempo control. Slow and correct is the fastest way to learn.</li></ul>',
            tip: 'Your progress saves automatically and follows you between your PC and your phone.' },
          { t: 'read', title: 'What you need',
            body: '<ul><li>An <b>acoustic guitar with steel strings</b>. A nylon-string classical guitar works too, it just sounds softer.</li><li>A <b>chair without armrests</b>.</li><li>Optional: headphones, and a clip-on tuner or a free tuner app on your phone.</li></ul><p>Keep the nails of your fretting hand short. Take off rings and your watch: they scratch the guitar and hurt when you hit it.</p>' },
        ] },
        { id: 'l02', title: 'Meet your guitar', min: 4, steps: [
          { t: 'anatomy', title: 'Tap the parts', body: '<p>Tap a name below (or a spot on the guitar) to learn what it does.</p>' },
          { t: 'read', title: 'Frets in one minute', pic: 'neck-fret',
            body: '<p>The metal bars across the neck are <b>frets</b>. Fret numbers count from the headstock: fret 1 is the space between the nut and the first bar, fret 2 is the next space, and so on.</p><p>“String 5, fret 2” means: press string 5 in the 2nd space, just behind the 2nd bar. An <b>open string</b> (fret 0) means: press nothing.</p>' },
          { t: 'quiz', q: 'Where do you press for “fret 3”?', opts: ['Right on top of the 3rd metal bar', 'In the 3rd space, just behind the 3rd bar', 'Three centimetres from the soundhole'], a: 1,
            why: 'In the space, close to the bar. On top of the bar the note sounds muted.' },
          { t: 'quiz', q: 'Which part should you never hit?', opts: ['The lower bout', 'The bridge', 'The strings at the end of the neck'], a: 1,
            why: 'The bridge holds six strings under high tension. A hit can crack it.' },
        ] },
        { id: 'l03', title: 'Hold it right', min: 4, steps: [
          { t: 'read', title: 'Your playing position', pic: 'posture', lefty: true,
            body: '<ol><li><b>Sit tall</b> at the front of a chair, shoulders relaxed.</li><li>Rest the guitar’s waist on your <b>right leg</b> (left leg if you play left-handed).</li><li>Lay your strumming <b>forearm over the edge of the big curve</b>, so your hand hangs over the strings just behind the soundhole.</li><li>Let the <b>neck point slightly up</b>, never down.</li><li>Fretting-hand <b>thumb behind the neck</b>, fingers curved as if holding a ball.</li></ol>',
            tip: 'Don’t tilt the guitar top toward you to look at it. Lean your head a little instead; a tilted guitar bends your wrist.' },
          { t: 'read', title: 'Which hand does what?', pic: 'hands', lefty: true,
            body: '<p>Your <b>fretting hand</b> presses strings on the neck (the left hand for right-handers). Your <b>strumming hand</b> strums, plucks and drums (the right hand for right-handers).</p><p>Playing left-handed? Switch it on above: every picture in the app flips for you.</p>' },
          { t: 'check', title: 'Check your position', items: ['Back straight, shoulders loose', 'Guitar top faces forward, not up at me', 'Forearm rests on the edge of the body', 'My strumming hand swings freely over the strings', 'The neck points slightly upward'] },
        ] },
        { id: 'l04', title: 'Strings: names and numbers', min: 5, steps: [
          { t: 'read', title: 'Six strings', pic: 'zones-plain',
            body: '<p>Strings are numbered from the floor up: <b>string 1 is the thinnest</b> (closest to the floor), <b>string 6 the thickest</b> (closest to your face).</p><p>Their names, from thick to thin: <b>E A D G B E</b>. Remember them with <i>Eddie Ate Dynamite, Good Bye Eddie</i>.</p>' },
          { t: 'strings', title: 'Hear every string', body: '<p>Tap a string to hear it. Then pluck the same string on your guitar and compare.</p>' },
          { t: 'quiz', q: 'Which string is the thickest?', opts: ['String 1', 'String 6'], a: 1, why: 'String 6, the low E, is the thickest and closest to your face.' },
          { t: 'quiz', q: 'What is the name of string 5?', opts: ['E', 'A', 'D', 'G'], a: 1, why: 'E A D G B E from thick to thin: string 6 is E, string 5 is A.' },
          { t: 'quiz', q: 'Listen. Which string is this?', sound: { s: 6 }, opts: ['String 6, low E', 'String 3, G', 'String 1, high E'], a: 0, why: 'Thick strings sound low. This deep note is string 6.' },
          { t: 'quiz', q: 'And this one?', sound: { s: 1 }, opts: ['String 6', 'String 4', 'String 1'], a: 2, why: 'The highest, brightest note is the thinnest string: string 1.' },
        ] },
        { id: 'l05', title: 'Tune your guitar', min: 5, steps: [
          { t: 'read', title: 'Why you tune first',
            body: '<p>Strings stretch and go out of tune, every day. An out-of-tune guitar sounds wrong even when you play everything right. Tune <b>every time</b> you pick it up.</p><p>Turning a tuning peg tightens or loosens its string. <b>Tighter = higher. Looser = lower.</b></p>' },
          { t: 'tuner', title: 'Tune all six strings' },
          { t: 'read', title: 'Tuning tips',
            body: '<ul><li>Pluck the string, then turn the peg slowly while it rings.</li><li>Not sure which way to turn? Turn a little and listen. If it gets further away, go the other way.</li><li>Finish by tuning <b>up</b> to the note. Too high? Go below, then come back up: it holds better.</li></ul>',
            warn: 'If a string sounds far above its note, stop: you may be turning the wrong peg. Over-tightened strings snap.' },
        ] },
        { id: 'l06', title: 'Finger names and how to practise', min: 4, steps: [
          { t: 'read', title: 'Finger names', pic: 'hands',
            body: '<p><b>Fretting hand:</b> 1 = index, 2 = middle, 3 = ring, 4 = pinky. T = thumb behind the neck.</p><p><b>Strumming hand:</b> <b>p</b> = thumb, plays the bass strings 6, 5 and 4. <b>i</b>, <b>m</b>, <b>a</b> = index, middle, ring, they pluck strings 3, 2 and 1. The letters come from Spanish and every guitar book uses them.</p>' },
          { t: 'read', title: 'How to learn fast',
            body: '<ol><li>Every day, 15–20 minutes. Short and often wins.</li><li><b>Slow is fast:</b> play so slowly that it’s correct, then add 5 BPM.</li><li><b>Count out loud.</b> Your voice keeps your hands in time.</li><li>Loop the hardest bar, not the whole song.</li><li>Sore fingertips in weeks 1–2 are normal: calluses are growing. Stop if anything hurts sharply.</li><li>Stay loose. Shake out your hands between exercises; tension kills rhythm.</li></ol>' },
          { t: 'check', title: 'Ready for unit 1?', items: ['My guitar is tuned', 'I can name the strings: E A D G B E', 'I know which hand frets and which strums'] },
        ] },
      ],
    },
    {
      id: 'u1', title: 'Rhythm first', sub: 'Count, tap and feel the beat — no guitar needed yet', lessons: [
        { id: 'l11', title: 'Feel the beat', min: 5, steps: [
          { t: 'read', title: 'The beat',
            body: '<p>Music has a steady pulse called the <b>beat</b>, the thing you tap your foot to. We count beats in groups of four: <b>1 2 3 4, 1 2 3 4</b>. One group of four is a <b>bar</b>.</p><p>Speed is measured in <b>BPM</b>, beats per minute. 60 BPM is one beat per second.</p>' },
          { t: 'play', title: 'Tap on every beat', check: 'tap', goal: { bpm: 70, acc: 0.8 },
            body: '<p>Press Play. You hear four clicks (the count-in), then a kick on every beat. Tap the pad, or press Space, exactly with each kick.</p>',
            ex: X('K . K . K . K .', 'N', 70, { min: 50, max: 120 }) },
          { t: 'read', title: 'Count out loud', body: '<p>Say “<b>ONE</b> two three four” while you tap. Make ONE a bit louder: it is the start of every bar. Counting out loud feels silly for a week and then it makes you solid for life.</p>' },
        ] },
        { id: 'l12', title: 'Counting 1 & 2 &', min: 6, steps: [
          { t: 'read', title: 'Half beats', pic: 'grid-demo',
            body: '<p>Every beat splits into two halves. Count them as “<b>1 & 2 & 3 & 4 &</b>” (say “and” for &). The numbers are <b>downbeats</b>, the &s are <b>upbeats</b>.</p><p>In this app one bar has 8 boxes: 1 & 2 & 3 & 4 &. A symbol in a box tells you what to play there.</p>' },
          { t: 'play', title: 'Tap every half beat', check: 'tap', goal: { bpm: 60, acc: 0.8 }, ex: X('K K K K K K K K', 'N', 55, { min: 40, max: 100 }) },
          { t: 'play', title: 'Only the &s', check: 'tap', goal: { bpm: 60, acc: 0.7 },
            body: '<p>Now tap only on the &s. Keep counting the numbers in your head. This off-beat feel is the secret of groove.</p>', ex: X('. K . K . K . K', 'N', 55, { min: 40, max: 100 }) },
        ] },
        { id: 'l13', title: 'Reading the symbols', min: 5, steps: [
          { t: 'legend', title: 'Every symbol in this course', kinds: ['K', 'S', 'H', 'D', 'U', 'X', 'T', 'F', 'HM', 'B'] },
          { t: 'read', title: 'The note highway',
            body: '<p>In the player, notes slide from right to left. <b>Play each one the moment it touches the line.</b></p><p>The top lane is your drum: kick, snare, tick. The six lines below are the strings, with string 1 on top (like TAB, you will see why later). A number on a string = the fret to press. Under the highway runs the count: 1 & 2 & …</p>' },
          { t: 'play', title: 'Watch it once', body: '<p>Just press Play, watch and listen. See how K and S reach the line exactly with the sound?</p>', ex: X('K . S . K K S .', 'N', 72) },
          { t: 'quiz', q: 'What does ✕ mean?', opts: ['A wrong note', 'Slap strum: the hand lands flat on the strings', 'Skip this beat'], a: 1, why: 'The ✕ is the slap strum, the snare drum of strumming. You learn it in unit 4.' },
          { t: 'quiz', q: 'A symbol in the box under “&” is played…', opts: ['exactly on the beat', 'halfway between two beats'], a: 1, why: 'The & is the second half of a beat.' },
        ] },
        { id: 'l14', title: 'Two-pad drum game', min: 6, steps: [
          { t: 'read', title: 'Kick on 1 and 3, snare on 2 and 4',
            body: '<p>This is the most important beat in pop music: ' + K + ' on 1 and 3, ' + S + ' on 2 and 4. Train it on two pads first: the left pad is the kick (key F), the right pad is the snare (key J).</p>' },
          { t: 'play', title: 'Boom-tak on the pads', check: 'tap', goal: { bpm: 80, acc: 0.8 }, ex: X('K . S . K . S .', 'N', 70, { max: 130 }) },
          { t: 'play', title: 'Double kick', check: 'tap', goal: { bpm: 80, acc: 0.8 }, body: '<p>Two kicks: on 3 and on the & after it.</p>', ex: X('K . S . K K S .', 'N', 70, { max: 130 }) },
          { t: 'play', title: 'Push kick', check: 'tap', goal: { bpm: 75, acc: 0.75 }, body: '<p>The kick jumps forward to the & of 2. Count out loud!</p>', ex: X('K . S K . K S .', 'N', 66, { max: 130 }) },
        ] },
      ],
    },
    {
      id: 'u2', title: 'The guitar is a drum', sub: 'Kick, snare and ticks on the body', lessons: [
        { id: 'l21', title: 'The kick', min: 7, steps: [
          { t: 'read', title: 'Your bass drum', pic: 'zone:K',
            body: '<p><b>Where:</b> the top of the guitar on the bass side (the side near your face), between the soundhole and the bridge, close to where your forearm rests. The orange zone.</p><p><b>How:</b> hit with the fleshy <b>heel of your hand</b> (the pad under your thumb) or the side of your thumb. Let it bounce straight back, like touching a hot pan.</p><p><b>Sound:</b> a deep, round “boom”.</p>',
            tip: 'Mute the strings first: lay your fretting hand lightly across all strings near the nut, so they don’t ring.',
            warn: 'Never hit the bridge. Start soft: loudness comes from speed, not force.' },
          { t: 'listen', title: 'Hear the kick', ex: X('K . . . K . . .', 'N', 70) },
          { t: 'read', title: 'Find your spot', body: '<p>Every guitar has a sweet spot. Tap around the orange zone for 30 seconds and pick the spot with the deepest boom. Sounds clicky? You are hitting with bone; use the softer part of your hand.</p>' },
          { t: 'play', title: 'Kick on 1 and 3', goal: { bpm: 70, acc: 0.8 }, ex: X('K . . . K . . .', 'N', 60, { min: 40, max: 120 }) },
          { t: 'play', title: 'Kick on every beat', goal: { bpm: 80, acc: 0.8 }, ex: X('K . K . K . K .', 'N', 70, { max: 130 }) },
          { t: 'check', title: 'Self-check', items: ['A deep boom, not a click', 'My hand bounces off', 'The strings stay quiet'] },
        ] },
        { id: 'l22', title: 'The snare', min: 7, steps: [
          { t: 'read', title: 'The sharp “tak”', pic: 'zone:S',
            body: '<p><b>Where:</b> the strings right at the end of the neck, where the fretboard lies on the body. The yellow zone.</p><p><b>How:</b> index, middle and ring finger together, slightly relaxed, slap down <b>flat</b> on all the strings. The strings smack against the frets: that is the crack. Leave the fingers there for a split second so the strings go quiet.</p>',
            tip: 'Your fretting hand keeps muting the strings near the nut.' },
          { t: 'listen', title: 'Hear the snare', ex: X('. . S . . . S .', 'N', 70) },
          { t: 'play', title: 'Snare on 2 and 4', goal: { bpm: 70, acc: 0.8 }, ex: X('. . S . . . S .', 'N', 60, { min: 40, max: 120 }) },
          { t: 'read', title: 'Troubleshooting',
            body: '<ul><li><b>Too quiet:</b> slap from a little higher with a loose wrist.</li><li><b>Notes keep ringing:</b> mute better with the fretting hand.</li><li><b>It hurts:</b> you are hitting with the fingertips; use the flat inside of the fingers.</li><li><b>Dull thud:</b> hit closer to the end of the fretboard, not over the soundhole.</li></ul>' },
        ] },
        { id: 'l23', title: 'Boom-tak: your first beat', min: 8, steps: [
          { t: 'read', title: 'Kick and snare together', pic: 'zones',
            body: '<p>' + K + ' on 1 and 3, ' + S + ' on 2 and 4: the backbone of pop, rock and hip-hop. Your hand rocks between two spots: heel down for the kick, fingers forward for the snare. Small movement, loose wrist.</p><p>Say it while you play: <b>BOOM tak BOOM tak</b>.</p>' },
          { t: 'listen', title: 'Watch the hand', bigGuitar: true, ex: X('K . S . K . S .', 'N', 80) },
          { t: 'play', title: 'Boom-tak', goal: { bpm: 90, acc: 0.85 },
            body: '<p>Start at 60. When a loop scores 90%, add 10 BPM. The speed trainer does that for you. Goal: 90 BPM.</p>', ex: X('K . S . K . S .', 'N', 60, { max: 150 }) },
          { t: 'song', id: 'first-boom' },
        ] },
        { id: 'l24', title: 'Ticks between the hits', min: 5, steps: [
          { t: 'read', title: 'Soft taps make it flow', pic: 'zone:H',
            body: '<p>Soft taps between the big hits make a groove flow, like a drummer’s hi-hat. Tap the muted strings over the soundhole lightly with your index fingernail: ' + TK + '. Keep them quiet, they are background.</p>' },
          { t: 'play', title: 'Boom-tak with ticks', goal: { bpm: 80, acc: 0.8 }, body: '<p>Ticks don’t count in the score; kick and snare do.</p>', ex: X('K H S H K H S H', 'N', 66, { max: 140 }) },
        ] },
        { id: 'l25', title: 'Groove variations', min: 8, steps: [
          { t: 'play', title: 'Double kick', goal: { bpm: 85, acc: 0.8 }, ex: X('K . S . K K S .', 'N', 70, { max: 150 }) },
          { t: 'play', title: 'Push kick', goal: { bpm: 80, acc: 0.75 }, ex: X('K . S K . K S .', 'N', 66, { max: 150 }) },
          { t: 'play', title: 'Groove with a fill', goal: { bpm: 80, acc: 0.75 }, body: '<p>Three bars of groove, then a fill: three snares in a row.</p>',
            ex: { pat: { A: 'K H S H K H S H', B: 'K . S . K S S S' }, bars: 'N:A*3 N:B', bpm: 70, max: 150, loop: true } },
          { t: 'song', id: 'first-boom' },
        ] },
      ],
    },
    {
      id: 'u3', title: 'First sounds from the strings', sub: 'Open strings, thumb, fingers and TAB', lessons: [
        { id: 'l31', title: 'The thumb on open strings', min: 6, steps: [
          { t: 'read', title: 'Open strings and the thumb',
            body: '<p>An <b>open string</b> is played without pressing any fret. Your thumb (p) owns the three thick strings: <b>6, 5 and 4</b>.</p><p>Rest your fingers lightly on the top below the strings. Push the thumb down through the string so it lands on the next string. Big, round notes.</p>' },
          { t: 'strings', title: 'The bass strings', focus: [6, 5, 4], body: '<p>Tap to hear strings 6, 5 and 4.</p>' },
          { t: 'play', title: 'Thumb on string 6', goal: { bpm: 80, acc: 0.8 }, ex: X('6 . 6 . 6 . 6 .', 'Open', 70, { max: 130 }) },
          { t: 'play', title: 'Walk the bass', goal: { bpm: 80, acc: 0.8 }, ex: X('6 . 5 . 4 . 5 .', 'Open', 66, { max: 130 }) },
        ] },
        { id: 'l32', title: 'Fingers i, m, a', min: 6, steps: [
          { t: 'read', title: 'One finger per string', pic: 'hands',
            body: '<p><b>i</b> (index) plays string 3, <b>m</b> (middle) string 2, <b>a</b> (ring) string 1. Pluck upward into your palm with the fingertip. Each finger keeps its own string, no jumping.</p>' },
          { t: 'play', title: 'Your first arpeggio', goal: { bpm: 75, acc: 0.8 }, body: '<p>Thumb, then i, m, a. Open strings sound like an E minor chord.</p>', ex: X('6 3 2 1 6 3 2 1', 'Open', 58, { max: 120 }) },
          { t: 'play', title: 'Pinch', goal: { bpm: 70, acc: 0.75 }, body: '<p>Thumb and ring finger together on 1 (a “pinch”), then fill in.</p>', ex: X('6+1 . 3 . 5+2 . 3 .', 'Open', 58, { max: 120 }) },
        ] },
        { id: 'l33', title: 'Reading TAB', min: 6, steps: [
          { t: 'read', title: 'TAB in one picture', pic: 'tab',
            body: '<p><b>TAB</b> (tablature) is how guitarists write music. Six lines = six strings. <b>The top line is string 1</b>, the thinnest. Yes, that is upside down from what you see when you look down at your guitar; imagine the guitar lying on its back in front of you.</p><p>A number on a line = the fret to press on that string. <b>0 = open string.</b> Read left to right; stacked numbers are played together.</p>' },
          { t: 'quiz', q: 'In TAB, the top line is…', opts: ['String 6, the thickest', 'String 1, the thinnest'], a: 1, why: 'Top line = string 1. Bottom line = string 6.' },
          { t: 'quiz', q: 'A “3” on the second line from the top means…', opts: ['String 2, fret 3', 'String 3, fret 2', 'Play three times'], a: 0, why: 'Second line from the top = string 2. The number = fret 3.' },
          { t: 'play', title: 'Read and play', goal: { bpm: 70, acc: 0.8 }, body: '<p>All zeros: open strings. Follow the lines.</p>', ex: X('6 . 4 . 3 2 1 2', 'Open', 60, { max: 120 }) },
        ] },
        { id: 'l34', title: 'Bass and snare: the heartbeat', min: 7, steps: [
          { t: 'read', title: 'Drum and bass from one hand',
            body: '<p>The thumb plays the open low E (' + TH + ') on 1 and 3, the fingers slap the snare (' + S + ') on 2 and 4. This is the core move of percussive fingerstyle.</p>' },
          { t: 'listen', title: 'Watch it', bigGuitar: true, ex: X('T . S . T . S .', 'Open', 76) },
          { t: 'play', title: 'Heartbeat', goal: { bpm: 80, acc: 0.8 }, ex: X('T . S . T . S .', 'Open', 60, { max: 140 }) },
          { t: 'play', title: 'Add a pickup note', goal: { bpm: 85, acc: 0.8 }, ex: X('T . S . T T S .', 'Open', 66, { max: 140 }) },
          { t: 'song', id: 'heartbeat' },
        ] },
      ],
    },
    {
      id: 'u4', title: 'First chords and the slap strum', sub: 'E minor, Asus2, D and the sound of acoustic pop', lessons: [
        { id: 'l41', title: 'How to press a string', min: 6, steps: [
          { t: 'read', title: 'Fingertip, behind the fret', pic: 'neck-press',
            body: '<p>Press with the <b>very tip</b> of your finger, <b>just behind the fret bar</b>: not on it, not in the middle of the space. Thumb behind the neck, roughly behind your middle finger. Fingers curved like holding a tennis ball.</p><p>Press only as hard as needed: start light and add pressure until the buzz disappears.</p>' },
          { t: 'play', title: 'Your first fretted note', goal: { bpm: 70, acc: 0.8 }, body: '<p>String 1, fret 3 (a G note) with finger 3, then the open string.</p>', ex: X('1@3 . 1@3 . 1@0 . 1@0 .', 'N', 60, { max: 120 }) },
          { t: 'read', title: 'Buzz fixer', body: '<ul><li><b>Buzz:</b> move closer to the fret bar.</li><li><b>Muffled:</b> press with the tip, not the soft pad.</li><li><b>It hurts:</b> press lighter. Short daily sessions build calluses fast.</li></ul>' },
        ] },
        { id: 'l42', title: 'Reading chord diagrams', min: 4, steps: [
          { t: 'read', title: 'The chord box', pic: 'chordbox',
            body: '<p>A chord diagram is the neck standing up, facing you. <b>Vertical lines = strings</b>, thickest on the left. <b>Horizontal lines = frets</b>; the thick line on top is the nut. <b>Dots</b> = where to press, the number = which finger. <b>○</b> = play the string open. <b>×</b> = don’t play it. The green dot is the bass note your thumb plays.</p>' },
          { t: 'quiz', q: 'A × above a string means…', opts: ['Press it hard', 'Don’t play this string', 'Play it twice'], a: 1, why: '× = skip that string when you strum.' },
          { t: 'quiz', q: 'The number in a dot tells you…', opts: ['The fret', 'Which finger to use', 'How often to strum'], a: 1, why: 'The dot’s position shows string and fret; the number is your finger.' },
        ] },
        { id: 'l43', title: 'E minor', min: 7, steps: [
          { t: 'chord', chord: 'Em', body: '<p>Your first chord, two fingers. Place them, then pluck all six strings one by one: each should ring clearly.</p>' },
          { t: 'read', title: 'The down strum', body: '<p>Strum with the back of your index fingernail (or with the thumb) from string 6 down to string 1. It is a flick of the wrist, not a swing of the arm. Aim for one even, full sound.</p>' },
          { t: 'play', title: 'Strum on 1 and 3', goal: { bpm: 70, acc: 0.8 }, body: '<p>Let each strum ring for two beats.</p>', ex: X('D . . . D . . .', 'Em', 60, { max: 120 }) },
          { t: 'play', title: 'Strum every beat', goal: { bpm: 80, acc: 0.8 }, ex: X('D . D . D . D .', 'Em', 66, { max: 130 }) },
        ] },
        { id: 'l44', title: 'The slap strum', min: 8, steps: [
          { t: 'read', title: 'The snare of strumming', pic: 'zone:R',
            body: '<p>The slap strum (' + SL + ') is the sound of countless acoustic covers. Bring your strumming hand down onto the strings with a <b>flat, open hand</b>, just behind the soundhole. Fingers and the side of the palm land on all strings at once: they crack against the frets and go silent. “Chk.” Then lift off for the next strum.</p>',
            tip: 'Think “strum, slap, strum, slap”: the slap replaces the strum on 2 and 4.' },
          { t: 'listen', title: 'Watch it', bigGuitar: true, ex: X('D . X . D . X .', 'Em', 80) },
          { t: 'play', title: 'Strum and slap', goal: { bpm: 90, acc: 0.85 }, ex: X('D . X . D . X .', 'Em', 60, { max: 140 }) },
          { t: 'check', title: 'Self-check', items: ['The ✕ stops the ringing completely', 'I hear a crack, not a thud', 'My wrist stays loose'] },
        ] },
        { id: 'l45', title: 'Up strums and the pendulum', min: 8, steps: [
          { t: 'read', title: 'Never stop moving',
            body: '<p>Your strumming hand moves like a pendulum: <b>down on every number, up on every &</b>, all the time, even when it misses the strings on purpose. That steady motion keeps you in time.</p><p>Up strums (' + UP + ') only catch the thin strings and are a bit lighter.</p>' },
          { t: 'play', title: 'Down, up, down, up', goal: { bpm: 80, acc: 0.8 }, ex: X('D U D U D U D U', 'Em', 60, { max: 130 }) },
          { t: 'play', title: 'The pop slap', goal: { bpm: 90, acc: 0.8 },
            body: '<p>The most useful strum in this course. The hand keeps moving down and up; the slap lands on 2 and 4.</p>', ex: X('D . X U D U X U', 'Em', 64, { max: 140 }) },
          { t: 'song', id: 'campfire-stomp' },
        ] },
        { id: 'l46', title: 'Asus2: the two-finger switch', min: 7, steps: [
          { t: 'chord', chord: 'Asus2', body: '<p>Move <b>both</b> E minor fingers one string toward the floor. That’s it. Skip string 6.</p>' },
          { t: 'changes', a: 'Em', b: 'Asus2' },
          { t: 'play', title: 'Em to Asus2', goal: { bpm: 80, acc: 0.8 }, ex: X('D . X U D U X U', ['Em', 'Asus2'], 64, { max: 140 }) },
          { t: 'song', id: 'morning-swing' },
        ] },
        { id: 'l47', title: 'D major', min: 8, steps: [
          { t: 'chord', chord: 'D', body: '<p>A triangle on the thin strings. Strum only strings 4 to 1: start your strum at the D string.</p>' },
          { t: 'changes', a: 'Em', b: 'D' },
          { t: 'play', title: 'Em to D', goal: { bpm: 90, acc: 0.8 }, ex: X('D . X . D . X .', ['Em', 'D'], 66, { max: 140 }) },
          { t: 'song', id: 'drunken-sailor' },
        ] },
        { id: 'l48', title: 'Changing chords smoothly', min: 8, steps: [
          { t: 'read', title: 'Five tricks for fast changes',
            body: '<ol><li><b>Look ahead.</b> The player shows the next chord; think of it early.</li><li><b>Move as one shape.</b> Lift all fingers together and land them together.</li><li><b>Keep anchors.</b> A finger that stays on the same spot never lifts.</li><li><b>Cheat the last &.</b> Strum open strings while your fingers travel. Nobody hears it.</li><li><b>Practise the change alone,</b> back and forth for one minute.</li></ol>' },
          { t: 'changes', a: 'Asus2', b: 'D' },
          { t: 'play', title: 'Three chords', goal: { bpm: 85, acc: 0.8 }, ex: X('D . X U D U X U', ['Em', 'D', 'Asus2', 'Em'], 66, { max: 140 }) },
        ] },
      ],
    },
    {
      id: 'u5', title: 'The anchor family', sub: 'Four chords, two fingers never move', lessons: [
        { id: 'l51', title: 'Em7: plant the anchor', min: 6, steps: [
          { t: 'chord', chord: 'Em7', body: '<p>Four fingers, one new idea: fingers 3 and 4 sit on fret 3 of strings 2 and 1. That is your <b>anchor</b>. It stays down for the next four chords.</p>' },
          { t: 'play', title: 'Strum Em7', goal: { bpm: 85, acc: 0.8 }, ex: X('D . X U D U X U', 'Em7', 66, { max: 140 }) },
        ] },
        { id: 'l52', title: 'G: the first move', min: 7, steps: [
          { t: 'chord', chord: 'G', body: '<p>From Em7: finger 2 jumps up to string 6, fret 3. Finger 1 stays on string 5. The anchor never moves.</p>' },
          { t: 'changes', a: 'Em7', b: 'G' },
          { t: 'play', title: 'Em7 to G', goal: { bpm: 85, acc: 0.8 }, ex: X('D . X U D U X U', ['Em7', 'G'], 66, { max: 140 }) },
        ] },
        { id: 'l53', title: 'Cadd9 and Dsus4', min: 9, steps: [
          { t: 'chord', chord: 'Cadd9', body: '<p>From G: fingers 1 and 2 each move one string toward the floor. Anchor stays. Skip string 6.</p>' },
          { t: 'changes', a: 'G', b: 'Cadd9' },
          { t: 'chord', chord: 'Dsus4', body: '<p>From Cadd9: lift finger 2, move finger 1 to string 3, fret 2. Strum strings 4 to 1.</p>' },
          { t: 'changes', a: 'Cadd9', b: 'Dsus4' },
        ] },
        { id: 'l54', title: 'The anchor progression', min: 9, steps: [
          { t: 'read', title: 'Four chords, one hand shape',
            body: '<p><b>Em7 → G → Dsus4 → Cadd9.</b> Four chords where only two fingers move. With the pop slap on top it already sounds like a record.</p><p>New pattern: ' + DN + ' . ' + SL + ' ' + UP + ' . ' + UP + ' ' + SL + ' ' + UP + '. On beat 3 your hand swings down but <b>misses</b> the strings on purpose, then catches the up strum.</p>' },
          { t: 'play', title: 'The anchor progression', goal: { bpm: 90, acc: 0.8 }, ex: X('D . X U . U X U', ['Em7', 'G', 'Dsus4', 'Cadd9'], 68, { max: 140 }) },
          { t: 'song', id: 'anchor-groove' },
          { t: 'song', id: 'amazing-grace' },
        ] },
      ],
    },
    {
      id: 'u6', title: 'The A minor family', sub: 'Am, E, C, Dm, Fmaj7 and songs in 6/8', lessons: [
        { id: 'l61', title: 'Am and E: one shape, two chords', min: 8, steps: [
          { t: 'chord', chord: 'Am', body: '<p>Three fingers. Skip string 6.</p>' },
          { t: 'chord', chord: 'E', body: '<p>The same shape as A minor, moved one string toward your face. All six strings ring.</p>' },
          { t: 'changes', a: 'Am', b: 'E' },
          { t: 'play', title: 'Am to E', goal: { bpm: 85, acc: 0.8 }, ex: X('D . X U D U X U', ['Am', 'E'], 64, { max: 140 }) },
        ] },
        { id: 'l62', title: 'C major', min: 7, steps: [
          { t: 'chord', chord: 'C', body: '<p>From Am: fingers 1 and 2 stay put, finger 3 jumps to string 5, fret 3.</p>' },
          { t: 'changes', a: 'Am', b: 'C' },
          { t: 'play', title: 'Am, C, E', goal: { bpm: 85, acc: 0.8 }, ex: X('D . X U D U X U', ['Am', 'C', 'E', 'Am'], 64, { max: 140 }) },
        ] },
        { id: 'l63', title: 'Dm and Fmaj7', min: 9, steps: [
          { t: 'chord', chord: 'Dm', body: '<p>A small shape on strings 3, 2 and 1. Strum strings 4 to 1.</p>' },
          { t: 'chord', chord: 'Fmaj7', body: '<p>The easy F. From C: fingers 3 and 2 move one string toward the floor, finger 1 stays.</p>' },
          { t: 'changes', a: 'C', b: 'Fmaj7' },
          { t: 'play', title: 'Four chords', goal: { bpm: 85, acc: 0.8 }, ex: X('D . X U D U X U', ['Am', 'Dm', 'Fmaj7', 'E'], 62, { max: 140 }) },
        ] },
        { id: 'l64', title: 'Shanties and 6/8 time', min: 8, steps: [
          { t: 'read', title: 'Counting in six',
            body: '<p>Some songs count in six: <b>1 2 3 4 5 6</b>, with weight on 1 and 4. It feels like a rocking boat. This is called 6/8 time.</p><p>The pattern below is a <b>fingerpicked arpeggio</b>: thumb on the bass note, then fingers 3, 2, 1, 2, 3.</p>' },
          { t: 'play', title: 'Arpeggio in 6', goal: { bpm: 140, acc: 0.8 }, ex: { pat: { A: 'T 3 2 1 2 3' }, bars: 'Am:A C:A', beats: 6, grid: 1, accents: [0, 3], bpm: 110, min: 70, max: 200, loop: true } },
          { t: 'song', id: 'wellerman' },
          { t: 'song', id: 'rising-sun' },
        ] },
      ],
    },
    {
      id: 'u7', title: 'Percussive fingerstyle', sub: 'Bass, kick, snare and melody from one hand', lessons: [
        { id: 'l71', title: 'Thumb and slap with chords', min: 8, steps: [
          { t: 'read', title: 'Hold a chord, drum on top',
            body: '<p>Hold a chord with your fretting hand. The thumb plays the chord’s bass note (' + TH + ', the green dot in the chord box) on 1 and 3; the fingers slap the snare on 2 and 4. The fretting hand keeps holding the chord through the slap.</p>' },
          { t: 'play', title: 'Em heartbeat', goal: { bpm: 80, acc: 0.8 }, ex: X('T . S . T . S .', 'Em', 64, { max: 140 }) },
          { t: 'play', title: 'Through the anchor chords', goal: { bpm: 80, acc: 0.8 }, ex: X('T . S . T . S .', ['Em7', 'Cadd9', 'G', 'Dsus4'], 64, { max: 140 }) },
        ] },
        { id: 'l72', title: 'Kick and bass in one motion', min: 8, steps: [
          { t: 'read', title: 'The signature sound', pic: 'zone:K',
            body: '<p>The thumb plucks the bass string while the heel of your hand lands on the top: <b>one motion</b>. Push the thumb down through the bass string and let your hand follow, so its heel drops onto the kick zone at the same moment.</p>',
            tip: 'Slow-motion first: thumb and heel landing together, ten times, no tempo. Then add the click.' },
          { t: 'listen', title: 'Watch it', bigGuitar: true, ex: X('K+T . S . K+T . S .', 'Em', 72) },
          { t: 'play', title: 'Kick-bass and snare', goal: { bpm: 80, acc: 0.8 }, ex: X('K+T . S . K+T . S .', ['Em', 'D'], 60, { max: 140 }) },
        ] },
        { id: 'l73', title: 'Fill the gaps with fingers', min: 9, steps: [
          { t: 'read', title: 'The groove from lesson 1',
            body: '<p>Add finger plucks on the &s: i on string 3, m on string 2, a on string 1. This is the groove you heard in the very first lesson.</p>' },
          { t: 'play', title: 'Fingerstyle groove', goal: { bpm: 80, acc: 0.8 }, ex: X('K+T 3 S 2 K+T 1 S 2', 'Em', 58, { max: 130 }) },
          { t: 'play', title: 'With chord changes', goal: { bpm: 80, acc: 0.8 }, ex: X('K+T 3 S 2 K+T 1 S 2', ['Em', 'C', 'G', 'D'], 58, { max: 130 }) },
          { t: 'song', id: 'desert-road' },
        ] },
        { id: 'l74', title: 'Alternating bass', min: 8, steps: [
          { t: 'read', title: 'Thumb like a clock',
            body: '<p>The thumb alternates between the root (T) and a second bass string (t), steady like a clock, while the fingers add notes in between. Guitarists call this Travis picking.</p>' },
          { t: 'play', title: 'Alternating bass on G', goal: { bpm: 80, acc: 0.8 }, ex: X('T 3 t 2 T 3 t 2', 'G', 60, { max: 130 }) },
          { t: 'play', title: 'Through the anchor chords', goal: { bpm: 80, acc: 0.8 }, ex: X('T 3 t 2 T 3 t+S 2', ['G', 'Cadd9', 'Em7', 'Dsus4'], 58, { max: 130 }) },
        ] },
        { id: 'l75', title: 'The thumb slap', min: 7, steps: [
          { t: 'read', title: 'Bass and snare in one hit',
            body: '<p>Turn your forearm like turning a door handle and strike strings 6 and 5 with the bony side of your thumb near the end of the neck, so they bounce off the frets. A punchy, bassy slap (' + k('B', 'B') + ').</p>' },
          { t: 'listen', title: 'Hear it', ex: X('B . S . B B S .', 'Em', 76) },
          { t: 'play', title: 'Thumb-slap groove', goal: { bpm: 80, acc: 0.75 }, ex: X('B . S . B B S .', 'Em', 64, { max: 140 }) },
        ] },
      ],
    },
    {
      id: 'u8', title: 'Show-off techniques', sub: 'Harmonics, hammer-ons, tapping', lessons: [
        { id: 'l81', title: 'Harmonics: bell tones', min: 7, steps: [
          { t: 'read', title: 'Touch, don’t press', pic: 'neck-harm',
            body: '<p>Touch a string <b>very lightly exactly above the 12th fret wire</b>, not behind it, and don’t press. Pluck, then lift the touching finger. You get a clear bell tone. Frets 12, 7 and 5 all work.</p><p>Lay one finger across strings 4 to 1 to ring four at once.</p>' },
          { t: 'play', title: 'Bells and snare', goal: { bpm: 70, acc: 0.75 }, ex: X('*12 . S . *7 . S .', 'N', 60, { max: 120 }) },
          { t: 'song', id: 'bell-tower' },
        ] },
        { id: 'l82', title: 'Hammer-ons and pull-offs', min: 7, steps: [
          { t: 'read', title: 'Notes without plucking',
            body: '<p><b>Hammer-on (h):</b> pluck a string, then slam a fingertip onto a fret: the higher note sounds without plucking again.</p><p><b>Pull-off (p):</b> with a finger on a fret, pluck, then flick the finger off sideways so the lower note sounds.</p>' },
          { t: 'play', title: 'Hammer and pull', goal: { bpm: 70, acc: 0.7 }, ex: X('3@0 3@2h . . 3@2 3@0p . .', 'N', 56, { max: 120 }) },
          { t: 'play', title: 'With the groove', goal: { bpm: 75, acc: 0.7 }, ex: X('K+T 3@0 3@2h S K+T 3@2 3@0p S', 'Em', 56, { max: 120 }) },
        ] },
        { id: 'l83', title: 'Tapping', min: 7, steps: [
          { t: 'read', title: 'A drumstick finger', pic: 'neck-tap',
            body: '<p>Tap fret 12 of string 1 with the middle finger of your strumming hand, hard and fast like a drumstick. The note sounds without plucking. Then pull the finger off slightly sideways: the fret held by your other hand (fret 7) sounds. Hammer fret 8 with your fretting hand. Repeat.</p>' },
          { t: 'play', title: 'Tapping lick', goal: { bpm: 70, acc: 0.7 }, ex: X('1@12^ 1@7p 1@8h 1@12^ 1@7p 1@8h S .', 'N', 54, { max: 120 }) },
        ] },
        { id: 'l84', title: 'Your percussive toolkit', min: 5, steps: [
          { t: 'read', title: 'Look what you can do',
            body: '<p>Kick, snare, ticks, slap strums, bass notes, kick-bass, finger plucks, harmonics, hammer-ons and tapping. That is the full toolkit of percussive guitar.</p><p><b>What next:</b></p><ul><li>Loop every song at 100% tempo until it feels easy.</li><li>Record yourself on your phone once a week and listen back.</li><li>Try the DADGAD tuning in the tuner: many percussive pieces use it.</li><li>Listen to players like Andy McKee, Mike Dawes, Jon Gomm, Thomas Leeb, Kaki King or Antoine Dufour, and spot the techniques you know.</li></ul>' },
          { t: 'check', title: 'Final check', items: ['I can play boom-tak at 90 BPM', 'I can slap-strum while changing chords', 'I can play kick-bass and snare together', 'I can play a harmonic'] },
        ] },
      ],
    },
  ];

  BT.LESSONS = BT.UNITS.flatMap(u => u.lessons.map(l => Object.assign(l, { unit: u.id })));
  BT.lessonById = id => BT.LESSONS.find(l => l.id === id);
  BT.lessonNumber = function (id) {
    for (let u = 0; u < BT.UNITS.length; u++) {
      const i = BT.UNITS[u].lessons.findIndex(l => l.id === id);
      if (i >= 0) return u + '.' + (i + 1);
    }
    return '';
  };
})();
