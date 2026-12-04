/* BoomTak – popular songs as percussive covers.
   Chord shapes, song structure, tempo and the original key via capo; the grooves are
   BoomTak's own percussive arrangements. No lyrics are included (they are copyrighted). */
(function () {
  'use strict';
  const BT = window.BT;
  const rep = (s, n) => Array(n).fill(s).join(' ');
  const loop = (chords, p) => chords.map(c => c + ':' + p).join(' ');
  const GROOVE = 'K+T 3 S 2 K+T 1 S 2';   // kick-bass, snare, finger notes
  const PUSH = 'K+T . S T . K+T S .';      // syncopated kick-bass
  const POP = 'D . X U D U X U';           // pop slap strum
  const ISLAND = 'D . X U . U X U';        // island slap strum
  const CHUG = 'M . M M X . M M';          // palm-muted chug with slaps
  const END = 'D . . . . . . .';

  const covers = [
    {
      id: 'im-yours', title: 'I’m Yours', artist: 'Jason Mraz', year: 2008, level: 3, needs: 'l54', capo: 4, key: 'B major',
      about: 'One loop carries the whole song: G, D, Em, Cadd9, two chords per bar. Verses get a fingerstyle kick-bass groove, choruses the reggae-style slap strum. Counted in half time.',
      bpm: 76, min: 46, max: 90,
      pat: { I: 'K . N . K . N .', V: GROOVE, C: 'D . X U D . X U', E: END },
      bars: 'N:I*2 ' + rep('G,D:V Em,Cadd9:V', 4) + ' ' + rep('G,D:C Em,Cadd9:C', 4) + ' ' + rep('G,D:V Em,Cadd9:V', 4) + ' ' + rep('G,D:C Em,Cadd9:C', 4) + ' G:E',
      sections: { 0: 'Intro', 2: 'Verse', 10: 'Chorus', 18: 'Verse 2', 26: 'Chorus 2' },
    },
    {
      id: 'heavens-door', title: 'Knockin’ on Heaven’s Door', artist: 'Bob Dylan', year: 1973, level: 2, needs: 'l62', capo: 0, key: 'G major',
      about: 'Two four-bar lines: G, D, Am, Am and G, D, C, C. Harmonics for the intro, a gentle kick-bass groove for the verses and an island slap strum for the chorus.',
      bpm: 69, min: 46, max: 90,
      pat: { I: '*12 . . . S . . .', V: GROOVE, C: ISLAND, E: END },
      bars: 'N:I*2 ' + loop(['G', 'D', 'Am', 'Am', 'G', 'D', 'C', 'C'], 'V') + ' ' + loop(['G', 'D', 'Am', 'Am', 'G', 'D', 'C', 'C'], 'C') + ' ' +
        loop(['G', 'D', 'Am', 'Am', 'G', 'D', 'C', 'C'], 'V') + ' ' + loop(['G', 'D', 'Am', 'Am', 'G', 'D', 'C', 'C'], 'C') + ' G:E',
      sections: { 0: 'Intro', 2: 'Verse', 10: 'Chorus', 18: 'Verse 2', 26: 'Chorus 2' },
    },
    {
      id: 'zombie', title: 'Zombie', artist: 'The Cranberries', year: 1994, level: 2, needs: 'l53', capo: 0, key: 'E minor',
      about: 'Em, Cmaj7, G, D all the way through. Palm-muted chugs for the verses, then big accented slap strums for the chorus: the loud-quiet contrast makes this song.',
      bpm: 84, min: 50, max: 100,
      pat: { I: CHUG, C: 'D! . X U D U X! U', E: END },
      bars: loop(['Em', 'Cmaj7', 'G', 'D'], 'I') + ' ' + rep(loop(['Em', 'Cmaj7', 'G', 'D'], 'I'), 2) + ' ' + rep(loop(['Em', 'Cmaj7', 'G', 'D'], 'C'), 2) + ' ' +
        rep(loop(['Em', 'Cmaj7', 'G', 'D'], 'I'), 2) + ' ' + rep(loop(['Em', 'Cmaj7', 'G', 'D'], 'C'), 2) + ' Em:E',
      sections: { 0: 'Intro', 4: 'Verse', 12: 'Chorus', 20: 'Verse 2', 28: 'Chorus 2' },
    },
    {
      id: 'stand-by-me', title: 'Stand By Me', artist: 'Ben E. King', year: 1961, level: 2, needs: 'l53', capo: 2, key: 'A major',
      about: 'The classic eight-bar loop: G, G, Em, Em, Cadd9, D, G, G. A syncopated kick-bass groove gives it that walking-bass bounce; the chorus switches to the pop slap.',
      bpm: 118, min: 60, max: 130,
      pat: { V: PUSH, C: POP, E: END },
      bars: rep(loop(['G', 'G', 'Em', 'Em', 'Cadd9', 'D', 'G', 'G'], 'V'), 2) + ' ' + loop(['G', 'G', 'Em', 'Em', 'Cadd9', 'D', 'G', 'G'], 'C') + ' ' +
        loop(['G', 'G', 'Em', 'Em', 'Cadd9', 'D', 'G', 'G'], 'V') + ' ' + loop(['G', 'G', 'Em', 'Em', 'Cadd9', 'D', 'G', 'G'], 'C') + ' G:E',
      sections: { 0: 'Intro', 8: 'Verse', 16: 'Chorus', 24: 'Verse 2', 32: 'Chorus 2' },
    },
    {
      id: 'let-it-be', title: 'Let It Be', artist: 'The Beatles', year: 1970, level: 3, needs: 'l63', capo: 0, key: 'C major',
      about: 'Two chords per bar: C, G, Am, F, then C, G, F, C. The verse is a soft kick-bass arpeggio, the chorus (Am, G, F, C) a two-chord slap strum. Fmaj7 stands in for the F barre chord.',
      bpm: 72, min: 46, max: 90,
      pat: { V: 'K+T 3 S 2 K+T 3 S 2', C: 'D . X U D . X U', E: END },
      bars: 'C,G:V Am,Fmaj7:V C,G:V Fmaj7,C:V ' + rep('C,G:V Am,Fmaj7:V C,G:V Fmaj7,C:V', 2) + ' Am,G:C Fmaj7,C:C C,G:C Fmaj7,C:C ' +
        rep('C,G:V Am,Fmaj7:V C,G:V Fmaj7,C:V', 2) + ' Am,G:C Fmaj7,C:C C,G:C Fmaj7,C:C C:E',
      sections: { 0: 'Intro', 4: 'Verse', 12: 'Chorus', 16: 'Verse 2', 24: 'Chorus 2' },
    },
    {
      id: 'shape-of-you', title: 'Shape of You', artist: 'Ed Sheeran', year: 2017, level: 3, needs: 'l63', capo: 4, key: 'C♯ minor',
      about: 'The famous percussive cover song: Am, Dm, Fmaj7, G with a capo on 4, all song long. Body-drum intro, syncopated kick-bass verse, palm-muted build-up and an island slap chorus.',
      bpm: 96, min: 56, max: 110,
      pat: { I: 'K . S K . K S .', V: PUSH, P: CHUG, C: ISLAND, E: END },
      bars: 'N:I*4 ' + rep(loop(['Am', 'Dm', 'Fmaj7', 'G'], 'V'), 2) + ' ' + loop(['Am', 'Dm', 'Fmaj7', 'G'], 'P') + ' ' + rep(loop(['Am', 'Dm', 'Fmaj7', 'G'], 'C'), 2) + ' ' +
        rep(loop(['Am', 'Dm', 'Fmaj7', 'G'], 'V'), 2) + ' ' + rep(loop(['Am', 'Dm', 'Fmaj7', 'G'], 'C'), 2) + ' Am:E',
      sections: { 0: 'Intro', 4: 'Verse', 12: 'Pre-chorus', 16: 'Chorus', 24: 'Verse 2', 32: 'Chorus 2' },
    },
    {
      id: 'wonderwall', title: 'Wonderwall', artist: 'Oasis', year: 1995, level: 3, needs: 'l53', capo: 2, key: 'F♯ minor',
      about: 'Built on the anchor family: Em7, G, Dsus4, A7sus4, with fingers 3 and 4 never moving. A sixteenth-note slap strum in the verse, a sparser one in the pre-chorus, everything in the chorus.',
      bpm: 87, min: 46, max: 100, grid: 4,
      pat: { V: 'D . D U X U D U D . D U X U D U', P: 'D . . U X . . U D . . U X . D U', C: 'D U D U X U D U D U D U X U D U', E: 'D . . . . . . . . . . . . . . .' },
      bars: rep(loop(['Em7', 'G', 'Dsus4', 'A7sus4'], 'V'), 3) + ' ' + rep(loop(['Cadd9', 'Dsus4', 'Em7', 'Em7'], 'P'), 3) + ' ' + loop(['G', 'Dsus4', 'A7sus4', 'A7sus4'], 'P') + ' ' +
        rep(loop(['Cadd9', 'Em7', 'G', 'Em7'], 'C'), 3) + ' ' + loop(['Cadd9', 'Em7', 'G', 'G'], 'C') + ' Em7:E',
      sections: { 0: 'Intro', 4: 'Verse', 12: 'Pre-chorus', 28: 'Chorus' },
    },
    {
      id: 'counting-stars', title: 'Counting Stars', artist: 'OneRepublic', year: 2013, level: 3, needs: 'l63', capo: 4, key: 'C♯ minor',
      about: 'Am, C, G, Fmaj7 with a capo on 4. Tight palm-muted chugs drive the verse; the chorus opens up into the pop slap. Keep the muted part quiet so the chorus explodes.',
      bpm: 122, min: 70, max: 130,
      pat: { V: CHUG, C: POP, E: END },
      bars: rep(loop(['Am', 'C', 'G', 'Fmaj7'], 'V'), 3) + ' ' + rep(loop(['Am', 'C', 'G', 'Fmaj7'], 'C'), 2) + ' ' + rep(loop(['Am', 'C', 'G', 'Fmaj7'], 'V'), 2) + ' ' +
        rep(loop(['Am', 'C', 'G', 'Fmaj7'], 'C'), 2) + ' Am:E',
      sections: { 0: 'Intro', 4: 'Verse', 12: 'Chorus', 20: 'Verse 2', 28: 'Chorus 2' },
    },
    {
      id: 'viva-la-vida', title: 'Viva la Vida', artist: 'Coldplay', year: 2008, level: 3, needs: 'l53', capo: 1, key: 'A♭ major',
      about: 'Cadd9, D, G, Em, one chord per bar, with a capo on 1. Driving quarter-note slap strums for the intro, a heartbeat kick-bass verse, and a full down-up chorus.',
      bpm: 138, min: 70, max: 140,
      pat: { I: 'D . X . D . X .', V: 'K+T . S . K+T . S .', C: 'D U X U D U X U', E: END },
      bars: loop(['Cadd9', 'D', 'G', 'Em'], 'I') + ' ' + rep(loop(['Cadd9', 'D', 'G', 'Em'], 'V'), 2) + ' ' + rep(loop(['Cadd9', 'D', 'G', 'Em'], 'C'), 2) + ' ' +
        rep(loop(['Cadd9', 'D', 'G', 'Em'], 'V'), 2) + ' ' + rep(loop(['Cadd9', 'D', 'G', 'Em'], 'C'), 2) + ' Cadd9:E',
      sections: { 0: 'Intro', 4: 'Verse', 12: 'Chorus', 20: 'Verse 2', 28: 'Chorus 2' },
    },
    {
      id: 'aint-no-sunshine', title: 'Ain’t No Sunshine', artist: 'Bill Withers', year: 1971, level: 2, needs: 'l61', capo: 0, key: 'A minor',
      about: 'Am, then Em and G sharing a bar, back to Am. A dark, simple kick-bass groove, plus the long section that stays on A minor with a pushed bass.',
      bpm: 78, min: 50, max: 100,
      pat: { V: GROOVE, K: PUSH, E: END },
      bars: rep('Am:V Em,G:V Am:V Am:V', 4) + ' Am:K*8 ' + rep('Am:V Em,G:V Am:V Am:V', 2) + ' Am:E',
      sections: { 0: 'Verse', 8: 'Verse 2', 16: 'The long A minor part', 24: 'Verse 3' },
    },
    {
      id: 'perfect', title: 'Perfect', artist: 'Ed Sheeran', year: 2017, level: 3, needs: 'l53', capo: 1, key: 'A♭ major',
      about: 'A slow ballad in 12/8: count 1-trip-let 2-trip-let. G, Em, Cadd9, D in the verse, Em, Cadd9, G, D in the chorus, with a capo on 1. Fingerpicked verse, gentle slap strum in the chorus.',
      bpm: 63, min: 40, max: 70, grid: 3,
      pat: { V: 'K+T 3 2 S 3 2 K+T 3 2 S 3 2', C: 'D . U X . U D . U X . U', E: 'D . . . . . . . . . . .' },
      bars: loop(['G', 'Em', 'Cadd9', 'D'], 'V') + ' ' + rep(loop(['G', 'Em', 'Cadd9', 'D'], 'V'), 2) + ' ' + rep(loop(['Em', 'Cadd9', 'G', 'D'], 'C'), 2) + ' ' +
        rep(loop(['G', 'Em', 'Cadd9', 'D'], 'V'), 2) + ' ' + rep(loop(['Em', 'Cadd9', 'G', 'D'], 'C'), 2) + ' G:E',
      sections: { 0: 'Intro', 4: 'Verse', 12: 'Chorus', 20: 'Verse 2', 28: 'Chorus 2' },
    },
    {
      id: 'fast-car', title: 'Fast Car', artist: 'Tracy Chapman', year: 1988, level: 3, needs: 'l62', capo: 2, key: 'D major',
      about: 'Cmaj7, G, Em, D on a loop with a capo on 2. A flowing kick-bass and finger-pluck groove for the verse, island slap strum for the chorus.',
      bpm: 103, min: 60, max: 110,
      pat: { V: GROOVE, C: ISLAND, E: END },
      bars: loop(['Cmaj7', 'G', 'Em', 'D'], 'V') + ' ' + rep(loop(['Cmaj7', 'G', 'Em', 'D'], 'V'), 2) + ' ' + rep(loop(['Cmaj7', 'G', 'Em', 'D'], 'C'), 2) + ' ' +
        rep(loop(['Cmaj7', 'G', 'Em', 'D'], 'V'), 2) + ' ' + rep(loop(['Cmaj7', 'G', 'Em', 'D'], 'C'), 2) + ' Cmaj7:E',
      sections: { 0: 'Intro', 4: 'Verse', 12: 'Chorus', 20: 'Verse 2', 28: 'Chorus 2' },
    },
    {
      id: 'hallelujah', title: 'Hallelujah', artist: 'Leonard Cohen', year: 1984, level: 3, needs: 'l63', capo: 0, key: 'C major',
      about: 'A 12/8 ballad: C and Am rocking back and forth, the famous climb C, F, G, Am, F, G, E7, Am, and the F, Am, F, C chorus. Rolling arpeggios with a soft snare on 3.',
      bpm: 56, min: 38, max: 66, grid: 3,
      pat: { V: 'K+T 3 2 1 2 3 S 3 2 1 2 3', C: 'D . U X . U D . U X . U', E: 'D . . . . . . . . . . .' },
      bars: loop(['C', 'Am', 'C', 'Am'], 'V') + ' ' + loop(['C', 'Am', 'C', 'Am', 'Fmaj7', 'G', 'C', 'G'], 'V') + ' ' + loop(['C', 'Fmaj7', 'G', 'Am', 'Fmaj7', 'G', 'E7', 'Am'], 'V') + ' ' +
        'Fmaj7:C Am:C Fmaj7:C C,G:C C:C C:C Fmaj7:C Am:C Fmaj7:C C,G:C C:C C:C C:E',
      sections: { 0: 'Intro', 4: 'Verse', 12: 'Verse, second half', 20: 'Chorus', 26: 'Chorus 2' },
    },
  ];
  for (const c of covers) {
    c.cover = true;
    c.by = c.artist + ' (' + c.year + ')';
  }
  BT.SONGS.unshift(...covers);
})();
