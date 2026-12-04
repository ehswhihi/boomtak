/* BoomTak – songs (traditional / public-domain tunes and original grooves) and the groove library. */
(function () {
  'use strict';
  const BT = window.BT;
  const rep = (s, n) => Array(n).fill(s).join(' ');

  BT.SONGS = [
    {
      id: 'first-boom', title: 'First Boom', by: 'Original groove', level: 1, needs: 'l23',
      about: 'Body percussion only: kick and snare on the guitar top. No chords, no fretting.',
      bpm: 76, min: 50, max: 140,
      pat: { A: 'K . S . K . S .', B: 'K . S . K K S .', C: 'K H S H K H S H', F: 'K . S . K S S S' },
      bars: 'N:A*3 N:F N:B*3 N:F N:C*3 N:F N:A*2 N:B N:F',
      sections: { 0: 'Groove', 4: 'Double kick', 8: 'Ticks', 12: 'Finale' },
    },
    {
      id: 'heartbeat', title: 'Heartbeat', by: 'Original groove', level: 1, needs: 'l34',
      about: 'Open low E with the thumb, snare slaps with the fingers. Then your fingers join in.',
      bpm: 74, min: 50, max: 130,
      pat: { A: 'T . S . T . S .', B: 'T . S . T T S .', C: '6+1 3 S 2 6 3 S 2', E: 'T . . . . . . .' },
      bars: 'Open:A*4 Open:B*4 Open:C*4 Open:A*3 Open:E',
      sections: { 0: 'Pulse', 4: 'Pickup', 8: 'Fingers', 12: 'Outro' },
    },
    {
      id: 'campfire-stomp', title: 'Campfire Stomp', by: 'Original groove', level: 2, needs: 'l45',
      about: 'One chord, three strumming patterns. The perfect first song for the slap strum.',
      bpm: 84, min: 50, max: 140,
      pat: { A: 'D . X . D . X .', B: 'D . X U D U X U', C: 'D . X U . U X U', E: 'D . . . . . . .' },
      bars: 'Em:A*4 Em:B*4 Em:C*4 Em:B*3 Em:E',
      sections: { 0: 'Stomp', 4: 'Pop slap', 8: 'Island slap', 12: 'Out' },
    },
    {
      id: 'morning-swing', title: 'Morning Swing', by: 'Original groove', level: 2, needs: 'l46',
      about: 'The easiest chord change on the guitar, Em to Asus2, with the pop slap.',
      bpm: 80, min: 50, max: 140,
      pat: { A: 'D . X U D U X U', E: 'D . . . . . . .' },
      bars: rep('Em:A Asus2:A', 7) + ' Em:A Em:E',
      sections: { 0: 'A', 8: 'A again' },
    },
    {
      id: 'drunken-sailor', title: 'Drunken Sailor', by: 'Traditional sea shanty', level: 2, needs: 'l47',
      about: 'Two chords, stomping rhythm. Sing along if you like: the chord changes follow the words.',
      bpm: 100, min: 56, max: 150,
      pat: { A: 'D . X . D . X .', B: 'D . X U D U X U' },
      bars: 'Em:A D:A Em:A D,Em:A Em:B D:B Em:B D,Em:B Em:A D:A Em:A D,Em:A Em:B D:B Em:B D,Em:B',
      sections: { 0: 'Verse 1', 4: 'Chorus', 8: 'Verse 2', 12: 'Chorus' },
      lyrics: [
        'What shall we do with a drunken sailor?', 'What shall we do with a drunken sailor?', 'What shall we do with a drunken sailor?', 'Early in the morning!',
        'Way hay and up she rises', 'Way hay and up she rises', 'Way hay and up she rises', 'Early in the morning!',
        'Put him in the longboat till he’s sober', 'Put him in the longboat till he’s sober', 'Put him in the longboat till he’s sober', 'Early in the morning!',
        'Way hay and up she rises', 'Way hay and up she rises', 'Way hay and up she rises', 'Early in the morning!',
      ],
    },
    {
      id: 'anchor-groove', title: 'Anchor Groove', by: 'Original groove', level: 3, needs: 'l54',
      about: 'Em7, G, Dsus4, Cadd9: four chords, and two fingers never move.',
      bpm: 80, min: 50, max: 140,
      pat: { A: 'D . X . D . X .', B: 'D . X U . U X U', E: 'D . . . . . . .' },
      bars: 'Em7:A G:A Dsus4:A Cadd9:A ' + rep('Em7:B G:B Dsus4:B Cadd9:B', 3) + ' Em7:E',
      sections: { 0: 'Intro', 4: 'Groove', 16: 'End' },
    },
    {
      id: 'amazing-grace', title: 'Amazing Grace', by: 'Traditional hymn (1779)', level: 3, needs: 'l54',
      about: 'A slow song in 3/4 time: count 1 2 3. Strum on 1, slap on 2 and 3.',
      bpm: 88, min: 56, max: 130, beats: 3, grid: 2,
      pat: { A: 'D . X . X .', B: 'D . X U X U' },
      bars: 'G:A G:A Cadd9:A G:A G:A G:A Dsus4:A Dsus4:A G:B G:B Cadd9:B G:B G:B Dsus4:B G:B G:B',
      sections: { 0: 'First half', 8: 'Second half' },
      lyrics: { 0: 'Amazing grace! How sweet the sound', 4: 'That saved a wretch like me!', 8: 'I once was lost, but now am found;', 12: 'Was blind, but now I see.' },
    },
    {
      id: 'saints', title: 'When the Saints Go Marching In', by: 'Traditional', level: 3, needs: 'l54',
      about: 'A marching classic with G, D and Cadd9 and the pop slap.',
      bpm: 108, min: 60, max: 160,
      pat: { A: 'D . X U D U X U' },
      bars: 'G:A G:A G:A G:A G:A G:A D:A D:A G:A G:A Cadd9:A Cadd9:A G:A D:A G:A G:A',
      sections: { 0: 'Line 1–2', 8: 'Line 3–4' },
      lyrics: { 0: 'Oh when the saints go marching in', 4: 'Oh when the saints go marching in', 8: 'Oh Lord, I want to be in that number', 12: 'When the saints go marching in' },
    },
    {
      id: 'happy-birthday', title: 'Happy Birthday', by: 'Traditional', level: 3, needs: 'l54',
      about: 'The song you will be asked to play. 3/4 time; start singing on “Hap-py” just before bar 1.',
      bpm: 100, min: 60, max: 140, beats: 3, grid: 2,
      pat: { A: 'D . X . X .' },
      bars: 'G:A D:A D:A G:A G:A Cadd9:A G,D:A G:A',
      lyrics: { 0: 'Happy birthday to you', 2: 'Happy birthday to you', 4: 'Happy birthday, dear friend', 6: 'Happy birthday to you!' },
    },
    {
      id: 'four-chord-pop', title: 'Four-Chord Pop', by: 'Original groove', level: 3, needs: 'l54',
      about: 'G, D, Em, Cadd9: the progression behind hundreds of pop hits, with a busier chorus strum.',
      bpm: 92, min: 56, max: 150,
      pat: { A: 'D . X U . U X U', B: 'D U X U D U X U', E: 'D . . . . . . .' },
      bars: rep('G:A D:A Em:A Cadd9:A', 2) + ' ' + rep('G:B D:B Em:B Cadd9:B', 2) + ' G:E',
      sections: { 0: 'Verse', 8: 'Chorus', 16: 'End' },
    },
    {
      id: 'wellerman', title: 'Wellerman', by: 'Traditional New Zealand shanty', level: 4, needs: 'l64',
      about: 'Stomp in the verse, pop slap in the chorus. Five chords from the A minor family.',
      bpm: 96, min: 56, max: 140,
      pat: { A: 'D . X . D . X .', B: 'D . X U D U X U' },
      bars: 'Am:A Am:A Dm:A Am:A Am:A Am:A E:A Am:A Fmaj7:B C:B Dm:B Am:B Fmaj7:B C:B E:B Am:B',
      sections: { 0: 'Verse', 8: 'Chorus' },
      lyrics: {
        0: 'There once was a ship that put to sea', 2: 'The name of the ship was the Billy of Tea', 4: 'The winds blew up, her bow dipped down', 6: 'Oh blow, my bully boys, blow (huh!)',
        8: 'Soon may the Wellerman come', 10: 'To bring us sugar and tea and rum', 12: 'One day, when the tonguin’ is done', 14: 'We’ll take our leave and go',
      },
    },
    {
      id: 'rising-sun', title: 'House of the Rising Sun', by: 'Traditional', level: 4, needs: 'l64',
      about: 'A fingerpicked arpeggio in 6/8, first pure, then with kick-bass and snare.',
      bpm: 140, min: 80, max: 200, beats: 6, grid: 1, accents: [0, 3],
      pat: { A: 'T 3 2 1 2 3', B: 'K+T 3 2 S 2 3' },
      bars: 'Am:A C:A D:A Fmaj7:A Am:A C:A E:A E:A Am:B C:B D:B Fmaj7:B Am:B E:B Am:B E:B',
      sections: { 0: 'Arpeggio', 8: 'Percussive' },
    },
    {
      id: 'desert-road', title: 'Desert Road', by: 'Original groove', level: 4, needs: 'l73',
      about: 'Real percussive fingerstyle: kick-bass, snare and finger plucks over Em, D and C.',
      bpm: 72, min: 46, max: 120,
      pat: { A: 'K+T 3 S 2 K+T 1 S 2', F: 'K+T 3 S 2 K+T K S S' },
      bars: rep('Em:A Em:A D:A D:A C:A C:A D:A D:F', 2),
      sections: { 0: 'A', 8: 'A again' },
    },
    {
      id: 'bell-tower', title: 'Bell Tower', by: 'Original groove', level: 5, needs: 'l81',
      about: 'Harmonics ring like bells over a kick-snare beat.',
      bpm: 70, min: 46, max: 110,
      pat: { A: '*12 . . K S . K .', B: '*7 . . K S . K .', C: '*5 . . K S K S .' },
      bars: rep('N:A N:A N:B N:B N:A N:A N:C N:C', 2),
      sections: { 0: 'Bells', 8: 'Bells again' },
    },
  ];
  BT.songById = id => BT.SONGS.find(s => s.id === id);

  /* Groove library for free practice: any groove over any chord. */
  BT.GROOVES = [
    { id: 'boomtak', name: 'Boom-tak', pat: 'K . S . K . S .', chord: 'N', bpm: 80, needs: 'l23' },
    { id: 'doublekick', name: 'Double kick', pat: 'K . S . K K S .', chord: 'N', bpm: 80, needs: 'l25' },
    { id: 'ticks', name: 'Boom-tak with ticks', pat: 'K H S H K H S H', chord: 'N', bpm: 80, needs: 'l24' },
    { id: 'heartbeat', name: 'Heartbeat: bass and snare', pat: 'T . S . T . S .', chord: 'Em', bpm: 76, needs: 'l34' },
    { id: 'basic-slap', name: 'Strum and slap', pat: 'D . X . D . X .', chord: 'Em', bpm: 84, needs: 'l44' },
    { id: 'pop-slap', name: 'Pop slap', pat: 'D . X U D U X U', chord: 'Em', bpm: 84, needs: 'l45' },
    { id: 'island-slap', name: 'Island slap', pat: 'D . X U . U X U', chord: 'Em', bpm: 84, needs: 'l54' },
    { id: 'waltz', name: 'Waltz slap (3/4)', pat: 'D . X . X .', chord: 'G', bpm: 90, beats: 3, needs: 'l54' },
    { id: 'kickbass', name: 'Kick-bass and snare', pat: 'K+T . S . K+T . S .', chord: 'Em', bpm: 76, needs: 'l72' },
    { id: 'desert', name: 'Fingerstyle groove', pat: 'K+T 3 S 2 K+T 1 S 2', chord: 'Em', bpm: 70, needs: 'l73' },
    { id: 'travis', name: 'Alternating bass', pat: 'T 3 t 2 T 3 t 2', chord: 'G', bpm: 72, needs: 'l74' },
    { id: 'thumbslap', name: 'Thumb slap', pat: 'B . S . B B S .', chord: 'Em', bpm: 76, needs: 'l75' },
    { id: 'six-eight', name: '6/8 arpeggio', pat: 'T 3 2 1 2 3', chord: 'Am', bpm: 130, beats: 6, grid: 1, accents: [0, 3], needs: 'l64' },
  ];
})();
