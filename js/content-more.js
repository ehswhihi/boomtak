/* BoomTak – v2 lessons (rhythm theory, notes, chords & keys, more techniques, a "Make it your own" unit),
   v2 songs, and their deeper explanations. Inserted into the course at the right places. */
(function () {
  'use strict';
  const BT = window.BT;
  const X = BT.ex;
  const add = (unitId, afterId, lesson) => {
    const u = BT.UNITS.find(x => x.id === unitId);
    const i = u.lessons.findIndex(l => l.id === afterId);
    u.lessons.splice(i < 0 ? u.lessons.length : i + 1, 0, lesson);
  };
  const deep = (id, d) => { BT.DEEP[id] = d; };

  /* ---------- Unit 1: rhythm theory ---------- */
  add('u1', 'l12', { id: 'l15', title: 'Note lengths and rests', min: 7, steps: [
    { t: 'read', title: 'How long is a note?', pic: 'ladder',
      body: '<p>Notes differ in pitch <b>and</b> in length. In 4/4 time one bar has four beats:</p><ul><li><b>Whole note</b> = 4 beats, the whole bar</li><li><b>Half note</b> = 2 beats</li><li><b>Quarter note</b> = 1 beat</li><li><b>Eighth note</b> = ½ beat (1 &)</li><li><b>Sixteenth note</b> = ¼ beat (1 e & a)</li></ul><p>A <b>rest</b> is a silence of the same lengths. In this app an empty box is a rest: you keep counting, you just don’t play.</p>' },
    { t: 'play', title: 'Half and quarter notes', check: 'tap', goal: { bpm: 70, acc: 0.8 },
      body: '<p>Kick on 1 and let it last two beats (a half note), then 3 and 4.</p>', ex: X('K . . . K . K .', 'N', 66, { max: 120 }) },
    { t: 'play', title: 'Mixed lengths', check: 'tap', goal: { bpm: 70, acc: 0.8 },
      body: '<p>Half note, quarter, two eighths. Say it: “one – two, three, four-and”.</p>', ex: X('K . . . K . K K', 'N', 66, { max: 120 }) },
    { t: 'quiz', q: 'How many eighth notes fit in one bar of 4/4?', opts: ['4', '8', '16'], a: 1, why: 'Two per beat, four beats: 8. That is why the grid has 8 boxes.' },
    { t: 'quiz', q: 'A half note lasts…', opts: ['1 beat', '2 beats', '4 beats'], a: 1, why: 'Half of a whole note (4 beats) = 2 beats.' },
  ] });
  deep('l15', {
    why: '<p>Note lengths are relative, not fixed in seconds. A quarter note lasts one second at 60 BPM and half a second at 120 BPM. That is why any pattern works at any tempo.</p><p>A <b>dot</b> after a note adds half its length: a dotted quarter lasts 1½ beats. In 6/8 time the dotted quarter is the main beat, which you will meet in House of the Rising Sun.</p>',
    mistakes: [['Cutting long notes short', 'Count through them: a half note on 1 lasts through beat 2.'], ['Stopping the count on rests', 'Rests are counted exactly like notes. Keep the click in your head.']],
    practice: 'Tap each exercise for 2 minutes while counting out loud.', ready: 'Move on when you score 80% on “Mixed lengths”.',
  });

  add('u1', 'l15', { id: 'l16', title: 'Time signatures: 4/4, 3/4, 6/8', min: 7, steps: [
    { t: 'read', title: 'The two numbers at the start',
      body: '<p>A time signature looks like a fraction: <b>4/4</b>, <b>3/4</b>, <b>6/8</b>. The top number is how many beats are in a bar. The bottom number is which note counts as one beat (4 = quarter, 8 = eighth).</p><ul><li><b>4/4</b>: four beats. Most pop, rock and hip-hop.</li><li><b>3/4</b>: three beats, ONE two three. Waltzes, Amazing Grace, Happy Birthday.</li><li><b>6/8</b>: six eighths in two groups, ONE two three FOUR five six. Ballads and sea songs.</li></ul>' },
    { t: 'play', title: 'Waltz in 3/4', check: 'tap', goal: { bpm: 90, acc: 0.8 }, body: '<p>Boom on 1, tak on 2 and 3.</p>',
      ex: { pat: { A: 'K . S . S .' }, bars: 'N:A', beats: 3, grid: 2, bpm: 84, max: 150, loop: true } },
    { t: 'play', title: 'Rocking in 6/8', check: 'tap', goal: { bpm: 140, acc: 0.8 }, body: '<p>Kick on 1, snare on 4, soft ticks between.</p>',
      ex: { pat: { A: 'K H H S H H' }, bars: 'N:A', beats: 6, grid: 1, accents: [0, 3], bpm: 126, min: 90, max: 200, loop: true } },
    { t: 'quiz', q: 'How many beats does a bar of 3/4 have?', opts: ['2', '3', '4'], a: 1, why: 'The top number: 3 beats per bar.' },
    { t: 'quiz', q: 'In 6/8, where are the strong beats?', opts: ['On 1 and 4', 'On every beat', 'On 2 and 6'], a: 0, why: 'Two groups of three: ONE two three FOUR five six.' },
  ] });
  deep('l16', {
    why: '<p>Meter is how we group pulses. Your ear groups beats into twos or threes by finding the strong ones: 3/4 goes strong–weak–weak, 6/8 has two strong beats each followed by two light ones, which feels like a slow two with a sway.</p><p>The same six eighth notes can be 3/4 (three groups of two) or 6/8 (two groups of three). Only the accents decide.</p>',
    mistakes: [['Playing a 4/4 groove over a 3/4 song', 'Count the song first: find ONE and count to the next ONE.'], ['6/8 feeling stiff', 'Lean on 1 and 4, let the others fall lightly.']],
    practice: 'Two minutes in each meter, counting out loud.', ready: 'Move on when you can tell whether a song you know is in 3 or in 4.',
  });

  /* ---------- Unit 2: dynamics and the knock ---------- */
  add('u2', 'l25', { id: 'l26', title: 'Loud and soft: accents and ghost notes', min: 7, steps: [
    { t: 'read', title: 'Dynamics make it groove',
      body: '<p>Music breathes with loud and soft. An <b>accent</b> is a stronger hit; the player shows it with a ring around the symbol. A <b>ghost note</b> is a barely-there hit you feel more than hear. Your soft ticks are ghost notes.</p><p>Volume comes from the <b>height</b> your hand falls from and its speed, never from tension. Loud: start higher. Soft: start just above the guitar.</p>' },
    { t: 'play', title: 'Accent the backbeat', goal: { bpm: 85, acc: 0.8 }, ex: X('K H S! H K H S! H', 'N', 70, { max: 150 }) },
    { t: 'play', title: 'Ghosts in the gaps', goal: { bpm: 80, acc: 0.75 }, body: '<p>Big kick and snare, whisper-quiet ticks.</p>', ex: X('K H H S H H K S', 'N', 66, { max: 150 }) },
  ] });
  deep('l26', {
    why: '<p>Accents build a hierarchy, so the ear knows what matters. In most pop grooves the snare on 2 and 4 is loudest, the kick a little softer, ghost notes very soft: drummers often play ghosts at a fifth of the backbeat’s volume. Without dynamics even perfect timing sounds like a machine.</p>',
    mistakes: [['Everything at one volume', 'Exaggerate first: huge accents, tiny ghosts. Then tone it down.'], ['Accents rushing ahead', 'Loud does not mean early. Stay on the click.'], ['Tensing up for loud hits', 'Lift the hand higher instead of squeezing.']],
    practice: '3 minutes on each exercise, exaggerating the contrast.', ready: 'Move on when a listener could clearly hear loud and soft.',
  });

  add('u2', 'l26', { id: 'l27', title: 'The side knock and a full kit', min: 7, steps: [
    { t: 'read', title: 'A woodblock on the edge', pic: 'zone:N',
      body: '<p>Knock on the edge of the guitar body with your <b>knuckles</b> (or fingertips), right where your forearm rests on the big curve. You get a hollow, woody click, like a rim-click or a woodblock: the <b>N</b> symbol.</p><p>That gives you a third drum voice: kick (low), snare (bright), knock (woody, in between).</p>',
      warn: 'Take off rings and never knock with a hard object: the edge finish can chip.' },
    { t: 'listen', title: 'Hear it', ex: X('K . N . K K N .', 'N', 80) },
    { t: 'play', title: 'Knock as a backbeat', goal: { bpm: 80, acc: 0.8 }, ex: X('K . N . K K N .', 'N', 66, { max: 150 }) },
    { t: 'play', title: 'Full kit', goal: { bpm: 80, acc: 0.75 }, body: '<p>Kick, tick, snare, knock: a complete drum kit on one guitar.</p>', ex: X('K H S N K K S H', 'N', 64, { max: 150 }) },
    { t: 'song', id: 'knock-knock' },
  ] });
  deep('l27', {
    why: '<p>Different parts of the body ring differently. The top is a flexible plate: a low boom. The sides are stiff and curved, so a knock there makes short, high vibrations with little bass: a click. Mixing three voices is what makes a groove sound like a drummer instead of a metronome.</p>',
    mistakes: [['Knock too quiet', 'Use the middle finger’s knuckle with a quick wrist flick.'], ['Hand travelling too far', 'The knock spot is right under your forearm: a tiny motion.']],
    practice: '3 minutes of the full kit at 64–70 BPM.', ready: 'Move on when you play the full kit at 80 BPM.',
  });

  /* ---------- Unit 3: notes on the neck ---------- */
  add('u3', 'l34', { id: 'l35', title: 'The musical alphabet', min: 8, steps: [
    { t: 'read', title: 'Twelve notes, that’s all', pic: 'alphabet',
      body: '<p>Western music uses only <b>12 different notes</b>. Seven have letter names: A B C D E F G. The five in between are sharps (♯, a half step higher) or flats (♭, a half step lower): C♯ is the same note as D♭.</p><p>After G♯ it starts again at A, just higher. Remember the two places with no ♯ note: <b>B–C</b> and <b>E–F</b>.</p>' },
    { t: 'read', title: 'One fret = one note',
      body: '<p>On the guitar each fret moves one step along this list: a <b>half step</b>. Two frets are a <b>whole step</b>.</p><p>String 6 open is E, so: fret 1 = F (no E♯!), fret 2 = F♯, fret 3 = G, fret 5 = A, fret 7 = B, fret 8 = C, fret 10 = D, fret 12 = E again.</p>' },
    { t: 'fretmap', title: 'Explore string 6', strings: [6], frets: 12, quiz: true, body: '<p>Tap a fret to hear it and see its name. Then try “Find the note”.</p>' },
    { t: 'quiz', q: 'Which note comes right after E?', opts: ['F', 'F♯', 'G'], a: 0, why: 'E–F is one of the two places with no ♯ note in between.' },
    { t: 'quiz', q: 'String 6, fret 3 is…', opts: ['F', 'G', 'A'], a: 1, why: 'E (open) → F (1) → F♯ (2) → G (3).' },
  ] });
  deep('l35', {
    why: '<p>Why 12? An octave doubles the frequency, and Western tuning splits every octave into 12 equal steps. Each half step multiplies the frequency by about 1.0595, the 12th root of 2. The 7 letter names come from the major scale, which has two half steps in it: that is where the B–C and E–F gaps come from.</p>',
    mistakes: [['Forgetting that E–F and B–C are neighbours', 'Say the full list out loud: A, A♯, B, C, C♯, D …'], ['Thinking C♯ and D♭ are different keys to press', 'On the guitar they are the same fret.']],
    practice: 'Find all natural notes (no ♯) on string 6 and say each name. Then string 5.', ready: 'Move on when you find G, A, C and D on string 6 instantly.',
  });

  add('u3', 'l35', { id: 'l36', title: 'Octaves and bass notes', min: 7, steps: [
    { t: 'read', title: 'The same note, higher',
      body: '<p>An <b>octave</b> is the same note one level higher: its frequency exactly doubles. Fret 12 is one octave above the open string.</p><p>Shortcut shape: from a note on string 6 or 5, go <b>two strings toward the floor and two frets up</b>: the same note, one octave higher. String 6 fret 3 (G) → string 4 fret 5 (G).</p>' },
    { t: 'fretmap', title: 'Find octaves', strings: [6, 5, 4], frets: 12, body: '<p>Tap string 6 fret 3, then string 4 fret 5. Same note? Try string 5 fret 3 and string 3 fret 5 too.</p>' },
    { t: 'read', title: 'Your chords’ bass notes',
      body: '<p>Every chord is named after its <b>root</b>, usually the lowest note. That is the note your thumb plays:</p><ul><li>Em, E, Em7: E, string 6 open</li><li>G: G, string 6 fret 3</li><li>Am, Asus2: A, string 5 open</li><li>C, Cadd9: C, string 5 fret 3</li><li>D, Dm, Dsus4: D, string 4 open</li></ul>' },
    { t: 'quiz', q: 'Fret 12 on string 5 is…', opts: ['A', 'B', 'E'], a: 0, why: 'Fret 12 = the open note an octave higher. String 5 is A.' },
    { t: 'quiz', q: 'Which string carries the bass note of a C chord?', opts: ['String 6', 'String 5', 'String 4'], a: 1, why: 'C is at string 5, fret 3.' },
  ] });
  deep('l36', {
    why: '<p>The lowest note of a chord shapes how we hear it. Put a G in the bass under a C chord and it sounds unstable, as if it wants to move on. That is why percussive players care so much about the thumb: the bass line is half the music.</p><p>The octave shape works because strings 6→4 and 5→3 are each two fourths apart (10 half steps): two frets up adds the missing 2 half steps to make 12.</p>',
    mistakes: [['Octave shape on strings 3→1', 'From string 3 to 1 it is three frets up, because of the odd G–B tuning gap.'], ['Thumb on the wrong bass after a chord change', 'Look for the green dot in the chord box.']],
    practice: 'Play each chord you know, pluck only its bass note, and say the note name.', ready: 'Move on when you can name the bass note of every chord you know.',
  });

  /* ---------- Unit 4: chord theory ---------- */
  add('u4', 'l48', { id: 'l49', title: 'What is a chord? Major and minor', min: 8, steps: [
    { t: 'read', title: 'Three notes stacked',
      body: '<p>A chord is three or more notes ringing together. The basic chord, a <b>triad</b>, is a <b>root</b> (the name), a <b>third</b> and a <b>fifth</b>.</p><p>E minor = E + G + B. E major = E + G♯ + B. The only difference is the third, one fret apart. That one note decides the mood: minor sounds darker, major brighter.</p>' },
    { t: 'sounds', title: 'Hear the difference', sounds: [{ label: 'E minor notes: E G B', notes: [52, 55, 59] }, { label: 'E major notes: E G♯ B', notes: [52, 56, 59] }, { label: 'Em chord', chord: 'Em' }, { label: 'E chord', chord: 'E' }, { label: 'Am, then C', chords: ['Am', 'C'] }],
      body: '<p>Play each pair and listen to the mood change.</p>' },
    { t: 'quiz', q: 'Listen: major or minor?', sound: { chord: 'Am' }, opts: ['Major (bright)', 'Minor (dark)'], a: 1, why: 'A minor: A, C, E. The C is a minor third above A.' },
    { t: 'quiz', q: 'And this one?', sound: { chord: 'G' }, opts: ['Major (bright)', 'Minor (dark)'], a: 0, why: 'G major: G, B, D. Bright and stable.' },
    { t: 'read', title: 'Chord names decoded',
      body: '<ul><li><b>m</b> = minor: Em, Am, Dm.</li><li><b>No letter</b> = major: G, C, D, E.</li><li><b>7</b> = an added 7th, softer and bluesier: Em7.</li><li><b>maj7</b> = a dreamy major 7th: Fmaj7.</li><li><b>sus2 / sus4</b> = the third is swapped for the 2nd or 4th: open, floating: Asus2, Dsus4.</li><li><b>add9</b> = an extra note on top, shimmering: Cadd9.</li><li><b>5</b> = power chord, root and fifth only, neither major nor minor: E5.</li></ul>',
      tip: 'Train this in Practice → Ear training → Major or minor.' },
  ] });
  deep('l49', {
    why: '<p>Distances between notes are called intervals and are counted in half steps: minor third = 3, major third = 4, perfect fifth = 7. A major triad stacks a major third, then a minor third; a minor triad the other way round.</p><p>In a major chord the frequencies are close to the simple ratio 4:5:6, which the ear hears as stable and bright. The minor chord’s ratios are more complex, which we hear as darker.</p>',
    mistakes: [['Thinking minor means “wrong”', 'Minor is a color. Many of the most beautiful songs are minor.'], ['Mixing up the E and Em shapes', 'E has one extra finger: finger 1 on string 3, fret 1 (the G♯).']],
    practice: 'Strum E, Em, Am, C, D, Dm and say “major” or “minor” for each by ear.', ready: 'Move on when you get 8 of 10 right in the Major or minor game.',
  });

  /* ---------- Unit 5: keys and sixteenths ---------- */
  add('u5', 'l54', { id: 'l55', title: 'Keys: why these chords belong together', min: 8, steps: [
    { t: 'read', title: 'Chord families',
      body: '<p>Most songs live in a <b>key</b>: a family of seven notes and the chords built on them. In <b>G major</b> the notes are G A B C D E F♯, and the main chords are:</p><ul><li><b>I</b> = G, home</li><li><b>IV</b> = C (Cadd9)</li><li><b>V</b> = D (Dsus4), wants to go home</li><li><b>vi</b> = Em (Em7), home’s darker twin</li></ul><p>That is why the anchor chords sound right in any order: they are one family. Roman numerals name a progression in any key: G–C–D is I–IV–V.</p>' },
    { t: 'sounds', title: 'Famous progressions', body: '<p>These orders appear in thousands of songs.</p>',
      sounds: [{ label: 'I – IV – V – I', chords: ['G', 'C', 'D', 'G'] }, { label: 'I – V – vi – IV', chords: ['G', 'D', 'Em', 'C'] }, { label: 'vi – IV – I – V', chords: ['Em', 'C', 'G', 'D'] }] },
    { t: 'quiz', q: 'In the key of G, which chord is V?', opts: ['C', 'D', 'Em'], a: 1, why: 'Count up the scale: G (1), A, B, C, D (5).' },
    { t: 'quiz', q: 'Which chord feels like home in the key of G?', opts: ['G', 'D', 'C'], a: 0, why: 'The I chord, named after the key.' },
  ] });
  deep('l55', {
    why: '<p>Keys exist because some notes sound stable together and others pull. The V chord (D) contains F♯, a half step below the home note G, and that note pulls strongly back home. The vi chord (Em) shares two of its three notes with I (G), which is why it feels like the I chord’s darker twin. Em is called the <b>relative minor</b> of G.</p>',
    mistakes: [['Memorising every song separately', 'Learn the families. Most songs use 3–4 chords of one key.'], ['Ending on V', 'Songs usually end on I. End on D and feel the tension.']],
    practice: 'Play the three progressions with the pop slap, then invent your own order of G, C, D, Em.', ready: 'Move on when you can name I, IV, V and vi in G without looking.',
  });

  add('u5', 'l55', { id: 'l56', title: 'Sixteenth-note strumming', min: 9, steps: [
    { t: 'read', title: 'Four per beat',
      body: '<p>Split each beat into four: <b>1 e & a</b> (say “one-ee-and-uh”). The strumming hand moves twice as fast: down on 1 and &, up on e and a.</p><p>Most modern pop strumming lives here. Start slow: at 50 BPM sixteenths are as fast as eighths at 100.</p>' },
    { t: 'play', title: 'The sixteenth motor', goal: { bpm: 60, acc: 0.75 }, ex: { pat: { A: 'D U D U X U D U D U D U X U D U' }, bars: 'G:A', grid: 4, bpm: 48, min: 36, max: 110, loop: true } },
    { t: 'play', title: 'Syncopated pop strum', goal: { bpm: 66, acc: 0.75 }, body: '<p>Some downs and ups miss the strings on purpose. The hand never stops.</p>',
      ex: { pat: { A: 'D . D U X . . U . U D U X . D U' }, bars: 'G:A D:A Em:A Cadd9:A', grid: 4, bpm: 48, min: 36, max: 110, loop: true } },
    { t: 'song', id: 'sixteen-steps' },
  ] });
  deep('l56', {
    why: '<p>The hand is still a pendulum, just faster: every down stroke lands on a number or an &, every up stroke on an e or an a. Missing the strings on purpose (ghost strums) creates syncopation without breaking the motion, which is why the pattern stays in time even when it sounds complicated.</p>',
    mistakes: [['Hand stopping on gaps', 'Keep the pendulum; just miss the strings.'], ['Arm doing the work', 'Faster strumming needs a looser wrist and a smaller motion.'], ['Up strums too loud', 'Ups are lighter than downs.']],
    practice: '5 minutes of the motor at 48–50 BPM, then the pop strum.', ready: 'Move on when the pop strum flows at 66 BPM.',
  });

  /* ---------- Unit 6: palm mute and swing ---------- */
  add('u6', 'l64', { id: 'l65', title: 'Palm muting', min: 8, steps: [
    { t: 'read', title: 'The chunky strum', pic: 'zone:P',
      body: '<p>Rest the edge of your strumming hand (the karate-chop edge, below the little finger) lightly on the strings <b>right where they leave the bridge</b>. Strum down: you get a short, thick “chug” (pm).</p><p>Too far toward the soundhole and the notes die completely. On top of the bridge nothing is muted. The sweet spot is the edge of the saddle.</p>' },
    { t: 'listen', title: 'Hear it', ex: X('M . M M X . M .', 'E5', 84) },
    { t: 'play', title: 'Palm-mute groove', goal: { bpm: 85, acc: 0.8 }, ex: X('M . M M X . M M', 'Em', 68, { max: 150 }) },
    { t: 'play', title: 'Muted and open', goal: { bpm: 80, acc: 0.75 }, body: '<p>Four muted strums, then a full ringing strum before the slap.</p>', ex: X('M M M M D . X .', 'Em', 66, { max: 150 }) },
  ] });
  deep('l65', {
    why: '<p>Near the bridge the strings move only a little. A palm resting there drains their energy quickly (short sustain) but is too light to stop the pitch, so the chord is still there, just short and punchy. Rock and pop guitarists use it all the time to make verses tight and choruses open.</p>',
    mistakes: [['Notes completely dead', 'Move the palm back toward the bridge.'], ['No mute at all', 'Let the palm rest with a little weight.'], ['Palm lifting between strums', 'The hand pivots on the palm; only thumb or fingers move.']],
    practice: '3 minutes of the palm-mute groove, then Midnight Shuffle.', ready: 'Move on when muted notes are short but still clearly pitched.',
  });

  add('u6', 'l65', { id: 'l66', title: 'Swing and shuffle', min: 8, steps: [
    { t: 'read', title: 'Long–short, long–short',
      body: '<p>In <b>swing</b> the & comes a little late, so pairs of eighth notes go long–short, long–short, like saying “HUMP-ty DUMP-ty”. Blues, jazz, old shanties and rock’n’roll swing. A swung drum groove is a <b>shuffle</b>.</p><p>Technically the & moves from halfway to two thirds of the beat (a triplet feel). You don’t need the math, you need the bounce.</p>' },
    { t: 'play', title: 'Straight eighths', ex: X('D U D U D U D U', 'E', 80, { max: 140 }) },
    { t: 'play', title: 'Now swing them', body: '<p>The same strums, with every & delayed. Hear the bounce?</p>', ex: X('D U D U D U D U', 'E', 80, { swing: 0.17, max: 140 }) },
    { t: 'play', title: 'Shuffle groove', goal: { bpm: 90, acc: 0.75 }, ex: X('K H S H K H S H', 'N', 78, { swing: 0.17, max: 150 }) },
    { t: 'song', id: 'midnight-shuffle' },
  ] });
  deep('l66', {
    why: '<p>Swing is a feel, not a fixed rhythm: players swing harder at slow tempos and lighter at fast ones. The late & creates a tiny tension and release inside every beat, which is why swing makes people move. Sheet music often writes plain eighth notes with the word “swing” on top and expects you to feel it.</p>',
    mistakes: [['Swinging the beats too', 'Only the & moves. The numbers stay on the click.'], ['Swing turning into a gallop', 'Long–short, not long–very short. Relax.']],
    practice: 'Alternate 1 minute straight and 1 minute swung with the same pattern.', ready: 'Move on when you can switch between straight and swing at will.',
  });

  /* ---------- Unit 7: ghosts and syncopation ---------- */
  add('u7', 'l75', { id: 'l76', title: 'Ghost notes in fingerstyle', min: 7, steps: [
    { t: 'read', title: 'Fill the space quietly',
      body: '<p>Between the main hits, add <b>ghost notes</b>: soft ticks or a light thumb tap on a muted bass string. They fill the space so the groove never stops moving, but they stay so quiet that kick, bass and snare still lead.</p>' },
    { t: 'play', title: 'Ghost ticks', goal: { bpm: 80, acc: 0.75 }, ex: X('K+T H S H K+T H S H', 'Em', 64, { max: 130 }) },
    { t: 'play', title: 'Ghosts and fingers', goal: { bpm: 80, acc: 0.75 }, ex: X('K+T H S 2 K+T H S 1', 'Em', 60, { max: 130 }) },
  ] });
  deep('l76', {
    why: '<p>Ghost notes are why great drummers sound smooth: listeners barely notice them, but take them away and the groove feels empty. In percussive guitar they also keep your hand moving in a steady motion, which tightens your timing.</p>',
    mistakes: [['Ghosts too loud', 'Touch, don’t hit.'], ['Main hits getting softer too', 'Keep the contrast: a strong backbone, whispered ghosts.']],
    practice: '5 minutes with ghosts on Em, then over the anchor chords.', ready: 'Move on when ghosts are clearly quieter than the main hits at 80 BPM.',
  });

  add('u7', 'l76', { id: 'l77', title: 'Syncopated bass', min: 8, steps: [
    { t: 'read', title: 'Push the groove',
      body: '<p><b>Syncopation</b> means an accent where you don’t expect it: on an & instead of a number. Move one bass note from beat 3 to the & of 2 and the groove pushes forward.</p><p>Count it: 1 (kick + bass), 2 (snare), & (bass!), 3 (nothing), & (kick + bass), 4 (snare).</p>' },
    { t: 'listen', title: 'Hear it', ex: X('K+T . S T . K+T S .', 'Em', 72) },
    { t: 'play', title: 'Pushed bass on Em', goal: { bpm: 80, acc: 0.75 }, ex: X('K+T . S T . K+T S .', 'Em', 58, { max: 130 }) },
    { t: 'play', title: 'Through four chords', goal: { bpm: 80, acc: 0.75 }, ex: X('K+T . S T . K+T S .', ['Em', 'C', 'G', 'D'], 58, { max: 130 }) },
  ] });
  deep('l77', {
    why: '<p>The brain constantly predicts the next beat. A strong note that arrives just before an expected beat is a small, pleasant surprise and feels like forward motion. That is the engine of funk, reggaeton and much of pop. Keeping kick and bass together makes the push sound tight instead of messy.</p>',
    mistakes: [['Sliding the push onto the beat', 'Count out loud: two-AND. The bass lands on AND.'], ['Losing beat 3', 'Feel beat 3 as a silent pulse even when nothing plays there.']],
    practice: '5 minutes on Em, then through the four chords.', ready: 'Move on when the pushed bass feels natural at 80 BPM.',
  });

  /* ---------- Unit 8: slap harmonics, DADGAD ---------- */
  add('u8', 'l83', { id: 'l85', title: 'Slap harmonics', min: 7, steps: [
    { t: 'read', title: 'Bells on top of a chord',
      body: '<p>Hold a chord with your fretting hand. With the index or middle finger of your strumming hand, <b>slap the strings exactly 12 frets above</b> the fretted notes and bounce off at once. Bells ring out over the chord.</p><p>For open strings slap right on the fret-12 wire. For a chord at fret 2, slap on fret 14. Fast in, fast out: the finger must not stay on the strings.</p>' },
    { t: 'play', title: 'Bells over Em', goal: { bpm: 75, acc: 0.7 }, ex: X('K+T . *12 . K+T S *12 .', 'Em', 58, { max: 120 }) },
  ] });
  deep('l85', {
    why: '<p>A slap harmonic uses the same physics as a natural harmonic: touching the string at half of its vibrating length forces a still point (a node) there, and the string rings an octave higher. Fretting shortens the string, so “half” moves up the neck by the same number of frets: 12 above the fretted note.</p>',
    mistakes: [['A dull thud', 'Bounce off faster and aim exactly over the fret wire.'], ['Wrong spot after fretting', 'Always add 12 to the fretted fret.']],
    practice: '3 minutes on open strings, then over Em.', ready: 'Move on when most of your slaps ring like bells.',
  });

  add('u8', 'l85', { id: 'l86', title: 'DADGAD: the percussive tuning', min: 9, steps: [
    { t: 'read', title: 'An open, ringing tuning',
      body: '<p>Many percussive players use <b>alternate tunings</b>. The most famous is <b>DADGAD</b>: strings 6, 2 and 1 are tuned down a whole step (two frets), giving D A D G A D. Strum the open strings and a rich chord rings out.</p><p>Open strings resonate with each other, so even simple fingering sounds huge, perfect for grooves.</p>',
      warn: 'Tune back to standard afterwards: every other lesson and song uses standard tuning.' },
    { t: 'tuner', title: 'Tune to DADGAD', tuning: 'dadgad' },
    { t: 'play', title: 'Open DADGAD groove', goal: { bpm: 80, acc: 0.75 }, ex: { pat: { A: 'K+T 3 S 2 K+T 1 S 2' }, bars: 'Open:A', bpm: 64, max: 120, loop: true, tuning: 'dadgad' } },
    { t: 'play', title: 'Bells in DADGAD', goal: { bpm: 75, acc: 0.7 }, ex: { pat: { A: '*12 . K . S . *12 S' }, bars: 'N:A', bpm: 64, max: 120, loop: true, tuning: 'dadgad' } },
    { t: 'song', id: 'open-road' },
  ] });
  deep('l86', {
    why: '<p>In DADGAD the open strings form a Dsus4 chord (D, G, A): neither major nor minor, so it fits both moods. Many notes repeat in different octaves, so the strings vibrate in sympathy with each other and give that long, shimmering sustain. Celtic players and percussive guitarists made it famous.</p>',
    mistakes: [['Tuning the wrong strings', 'Only strings 6, 2 and 1 go down, each by two frets.'], ['Forgetting to tune back', 'Before other lessons, tune back to standard.']],
    practice: 'Tune to DADGAD, play the groove, tune back. Repeat another day.', ready: 'Move on when you can switch tunings in under three minutes.',
  });

  /* ---------- Unit 9: make it your own ---------- */
  BT.UNITS.push({ id: 'u9', title: 'Make it your own', sub: 'Capo, power chords, your own grooves, songs by ear, arranging, performing', lessons: [
    { id: 'l91', title: 'Use a capo', min: 6, steps: [
      { t: 'read', title: 'A movable nut',
        body: '<p>A <b>capo</b> is a clamp that presses all strings at one fret, like a movable nut. With the capo on fret 2 every shape you know sounds two half steps higher: your G shape becomes an A, Em becomes F♯m.</p><p>Why? To fit a song to your voice, to match a recording, or for a brighter sound, while keeping your easy open shapes.</p>' },
      { t: 'read', title: 'How to put it on', body: '<p>Clamp it just behind the fret, like a finger, straight across and not too tight. Check the tuning. Songbooks that say “capo 2” mean: play these shapes with the capo on fret 2.</p>' },
      { t: 'quiz', q: 'Capo on fret 2, you play a G shape. Which chord sounds?', opts: ['G', 'A', 'B'], a: 1, why: 'G plus two half steps is A.' },
      { t: 'quiz', q: 'Capo on fret 5, Em shape. Which chord sounds?', opts: ['Am', 'G', 'C'], a: 0, why: 'E plus five half steps is A, so Em becomes Am.' },
    ] },
    { id: 'l92', title: 'Power chords that move', min: 8, steps: [
      { t: 'chord', chord: 'E5', body: '<p>Only root and fifth on the three thick strings. Power chords are neither major nor minor, so they fit everywhere, and they sound great palm-muted.</p>' },
      { t: 'chord', chord: 'G5', body: '<p>The movable shape: finger 1 on string 6, fingers 3 and 4 two frets higher on strings 5 and 4. Slide it anywhere; the note under finger 1 names the chord (fret 5 = A5, fret 7 = B5).</p>' },
      { t: 'play', title: 'Power groove', goal: { bpm: 80, acc: 0.75 }, ex: X('M . M M X . M .', ['E5', 'G5', 'A5', 'G5'], 66, { max: 140 }) },
      { t: 'song', id: 'midnight-shuffle' },
    ] },
    { id: 'l93', title: 'Build your own groove', min: 10, steps: [
      { t: 'read', title: 'The recipe',
        body: '<ol><li><b>Kick</b> on 1 (maybe 3): the foundation.</li><li><b>Snare</b> or slap on 2 and 4: the backbeat.</li><li><b>Bass notes</b> with the kicks: the harmony.</li><li>One or two <b>finger notes or ticks</b> in the gaps: the color.</li><li><b>Leave space.</b> Fewer hits played perfectly beat many played sloppily.</li></ol>' },
      { t: 'builder', title: 'Your groove builder', body: '<p>Tap boxes to place hits, press Play, then save it. Saved grooves appear in the Groove library.</p>' },
    ] },
    { id: 'l94', title: 'Learn songs by ear', min: 8, steps: [
      { t: 'read', title: 'Five steps to any song',
        body: '<ol><li><b>Find home:</b> hum the last note of the song and find it on string 6 or 5. That is usually the key.</li><li><b>Try the family:</b> in G try G, C, D, Em. In A minor try Am, Dm, E, Fmaj7, C, G.</li><li><b>Listen for changes:</b> chords usually change every 1, 2 or 4 bars, often on beat 1.</li><li><b>Find the tempo</b> with tap tempo in the Metronome.</li><li><b>Pick a groove</b> from the library that fits the feel.</li></ol>' },
      { t: 'read', title: 'Bright or dark?', body: '<p>Bright, happy songs usually sit in a major key; dark, sad songs in a minor key. Ear training in the Practice tab trains exactly this.</p>' },
      { t: 'fretmap', title: 'Find the home note', strings: [6, 5], frets: 12, body: '<p>Hum a song’s last note and search for it here.</p>' },
    ] },
    { id: 'l95', title: 'Arrange a song percussively', min: 8, steps: [
      { t: 'read', title: 'Your version of a song',
        body: '<p>An <b>arrangement</b> is your version of a song. A simple recipe:</p><ul><li><b>Intro:</b> 2–4 bars of harmonics or the bare groove.</li><li><b>Verse:</b> softer: fingerstyle groove or palm muting.</li><li><b>Chorus:</b> bigger: pop slap, accents.</li><li><b>Ending:</b> one big strum and let it ring, or one final kick.</li></ul><p>Contrast is everything: a quiet verse makes the chorus feel huge.</p>' },
      { t: 'read', title: 'Example: Wellerman', body: '<p>Intro: harmonics at fret 12. Verse: kick-bass groove on Am and Dm. Chorus: pop slap on Fmaj7, C, Dm, Am, E. End: one ringing Am.</p>' },
      { t: 'song', id: 'wellerman' },
    ] },
    { id: 'l96', title: 'Record yourself and perform', min: 6, steps: [
      { t: 'read', title: 'Your best teacher: a recording',
        body: '<ul><li>Record with your phone about one metre from the guitar.</li><li>Play with the click, then listen back: are the snares exactly on 2 and 4?</li><li>Film your hands: is the strumming hand relaxed, is your posture like lesson 0.3?</li><li><b>Three clean takes:</b> a part is learned when you play it three times in a row without a mistake.</li></ul>' },
      { t: 'read', title: 'Playing for others', body: '<p>Start with one person and something easy. Keep going through mistakes: nobody notices them if you don’t stop. Nerves make you rush, so start 10 BPM slower than at home.</p>' },
      { t: 'check', title: 'This week', items: ['I recorded myself once', 'I found one thing to improve in the recording', 'I played a song for someone'] },
    ] },
  ] });
  deep('l91', {
    why: '<p>A capo transposes: it shifts every note by the same number of half steps, so the relationships between the chords stay identical. A progression written in Roman numerals (I–V–vi–IV) doesn’t change at all; only the key does.</p>',
    mistakes: [['Buzzing with the capo on', 'Place it closer to the fret wire.'], ['Strings sharp after clamping', 'Too much pressure bends the strings. Loosen it a little.']],
    practice: 'Pick a capo fret, play the anchor progression and name the new chords.', ready: 'Move on when you can work out any capo chord name.',
  });
  deep('l92', {
    why: '<p>A power chord is just the root and the fifth (seven half steps higher), often with the root doubled an octave up. With no third there is no major or minor color: pure strength, which stays clear even when palm-muted or distorted.</p>',
    mistakes: [['Other strings ringing', 'Strum only the low three strings and let the underside of your fingers mute the rest.'], ['The shape collapsing when sliding', 'Freeze the hand shape and move the whole arm.']],
    practice: '3 minutes sliding the G5 shape to fret 5 (A5) and fret 7 (B5).', ready: 'Move on when the power groove runs at 80 BPM.',
  });
  deep('l93', {
    why: '<p>Grooves are layers with jobs: low sounds on the strong beats, bright sounds on the backbeat, light sounds in the subdivisions. Thinking in jobs lets you invent endless patterns that still feel good to play and to hear.</p>',
    mistakes: [['Filling every box', 'Empty boxes are part of the groove.'], ['Bass and kick in different places', 'Start with them together; split them later on purpose.']],
    practice: 'Build three grooves: a simple one, one with a pushed note, one in 3/4.', ready: 'Move on when you have saved a groove you enjoy playing.',
  });
  deep('l94', {
    why: '<p>Songs end on their home chord because that is where the music feels resolved. Finding the home note gives you the key; the key gives you a short list of likely chords. Working songs out by ear trains your ear far faster than reading chord sheets.</p>',
    mistakes: [['Searching the whole neck', 'Stay inside one key family first.'], ['Giving up after a wrong chord', 'Wrong chords help: they tell you what it isn’t.']],
    practice: 'Pick one simple song you know and find its chords this week.', ready: 'Move on when you have worked out one song on your own.',
  });
  deep('l95', {
    why: '<p>Listeners follow changes, not individual notes. An arrangement guides them with contrast in volume, texture and density: the same four chords can sound like a lullaby or a stadium anthem depending on how you play them.</p>',
    practice: 'Arrange one song from the Songs tab with an intro, a soft verse, a loud chorus and an ending.', ready: 'Move on when you can play your arrangement through without stopping.',
  });
  deep('l96', {
    why: '<p>While playing, your brain is busy controlling your hands, so it hears less than you think. A recording lets you listen like an audience. Most players are surprised how much they rush and how good the parts they worried about actually sound.</p>',
    practice: 'Once a week: record one song, listen once, note one improvement.', ready: 'Repeat every week. This is how good players keep improving.',
  });

  /* ---------- v2 songs ---------- */
  const rep = (s, n) => Array(n).fill(s).join(' ');
  BT.SONGS.push(
    {
      id: 'knock-knock', title: 'Knock Knock', by: 'Original groove', level: 1, needs: 'l27',
      about: 'Body percussion with three voices: kick, snare and the woody side knock.',
      bpm: 78, min: 50, max: 140,
      pat: { A: 'K . N . K K N .', B: 'K H S N K K S H', F: 'K N S N K S S S' },
      bars: 'N:A*3 N:F N:B*3 N:F N:A*3 N:F N:B*3 N:F',
      sections: { 0: 'Knocks', 4: 'Full kit', 8: 'Knocks again', 12: 'Full kit again' },
    },
    {
      id: 'sixteen-steps', title: 'Sixteen Steps', by: 'Original groove', level: 3, needs: 'l56',
      about: 'Sixteenth-note pop strumming over G, D, Em and Cadd9.',
      bpm: 58, min: 40, max: 100, grid: 4,
      pat: { A: 'D . D U X . . U . U D U X . D U', B: 'D U D U X U D U D U D U X U D U', E: 'D . . . . . . . . . . . . . . .' },
      bars: rep('G:A D:A Em:A Cadd9:A', 2) + ' ' + rep('G:B D:B Em:B Cadd9:B', 2) + ' G:E',
      sections: { 0: 'Verse', 8: 'Chorus', 16: 'End' },
    },
    {
      id: 'midnight-shuffle', title: 'Midnight Shuffle', by: 'Original 12-bar blues', level: 4, needs: 'l92',
      about: 'A swung 12-bar blues in E with palm-muted power chords.',
      bpm: 96, min: 60, max: 140, swing: 0.17,
      pat: { A: 'M . M M X . M .', E: 'D . . . . . . .' },
      bars: 'E5:A*4 A5:A*2 E5:A*2 B5:A A5:A E5:A B5:A E5:A*4 A5:A*2 E5:A*2 B5:A A5:A E5:A E5:E',
      sections: { 0: 'Chorus 1', 12: 'Chorus 2' },
    },
    {
      id: 'open-road', title: 'Open Road', by: 'Original groove in DADGAD', level: 5, needs: 'l86', tuning: 'dadgad',
      about: 'Percussive fingerstyle and harmonics in the open DADGAD tuning. Tune first!',
      bpm: 70, min: 46, max: 110,
      pat: { A: 'K+T 3 S 2 K+T 1 S 2', B: '*12 . K . S . *12 S', C: 'K+T 3 S 3 K+T K S S' },
      bars: 'Open:A*3 Open:C N:B*2 Open:A*2 Open:A*3 Open:C N:B*2 Open:A Open:C',
      sections: { 0: 'Groove', 4: 'Bells', 6: 'Groove again', 12: 'Bells and out' },
    }
  );
  BT.GROOVES.push(
    { id: 'fullkit', name: 'Full kit with knock', pat: 'K H S N K K S H', chord: 'N', bpm: 76, needs: 'l27' },
    { id: 'palmmute', name: 'Palm-mute chug', pat: 'M . M M X . M M', chord: 'Em', bpm: 84, needs: 'l65' },
    { id: 'shuffle', name: 'Shuffle (swing)', pat: 'K H S H K H S H', chord: 'N', bpm: 84, swing: 0.17, needs: 'l66' },
    { id: 'pushbass', name: 'Pushed bass', pat: 'K+T . S T . K+T S .', chord: 'Em', bpm: 70, needs: 'l77' },
    { id: 'sixteenth', name: 'Sixteenth pop strum', pat: 'D . D U X . . U . U D U X . D U', chord: 'G', bpm: 56, grid: 4, needs: 'l56' }
  );

  /* Rebuild the flat lesson list after the insertions. */
  BT.LESSONS = BT.UNITS.flatMap(u => u.lessons.map(l => Object.assign(l, { unit: u.id })));
})();
