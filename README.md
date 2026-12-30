# README

muar generates instrumental music in your browser. Choose a [mood](#moods), combine genres and influences, then press **Play**. The beat and melody gradually change as you listen. Choose **New track** in the mixer to hear another piece with the same settings.

Open a local copy of [index.html](index.html) in a browser. The file includes the HTML, CSS, JavaScript, audio samples and fonts. Playback works offline without a build step or a local server. The interface uses English and a dark theme on every device.

The mesh starts moving on a white background. A soft wave of color deepens into the palette of your chosen mood. As it settles, the logo and menu fade in and the mood, genre and Play button rise gently into place. With reduced motion enabled, the page shows the controls and a still gradient immediately.

## Moods

On your first visit, the player opens on **Focus** with **Classical**, **Neutral** and **Normal** selected. The music starts with piano and strings at 84 BPM. Open the menu in the top right corner and choose **Mood**. Exactly one mood is active at a time. It sets a family of related keys, density of the arrangement, room sound and background.

| Mood | Classical BPM | Main color | Motion |
| --- | --- | --- | --- |
| Focus | 84 | Amber | Colors expand and contract around a steady center. |
| Relax | 75 | Emerald green | Broad waves roll gently from left to right. |
| Flow | 88 | Azure blue | Diagonal ribbons sweep upward. |
| Energy | 90 | Scarlet | Two moving swirls spin in opposite directions. |
| Night | 80 | Deep violet | Pools of light slowly orbit a dark center. |

## Genres and influences

**Genre** sets the groove and instruments. Choose one or more of Electronic, House, Techno, Hip-Hop, Lo-Fi, Jazz, Classical, Rock, Ambient and Cinematic. The selected genres share one tempo. The drums and bass keep a steady groove while other instruments take turns playing the chords and melody. Even the Electronic and Techno leads blend recorded instruments with synthesized tones. The last genre stays checked until you add another.

**Influence** changes the scale, instrumental colors, ornaments and rhythmic accents. Combine Italian, Greek, Spanish, French, Japanese, Brazilian, Arabic, Indian, Nordic and West African influences. The player chooses a scale from the selection that fits the others most closely. All parts use that scale. A newly added influence gets the next guest part. Larger selections also share the accompaniment so you can hear them with **Evolution** off. Choose **Neutral** to clear the influences and let the player choose between major, natural minor and Dorian.

The influences are musical interpretations. Some sounds, including the accordion and sitar, use recordings of those instruments. Others combine a related instrument with synthesized resonances. For example, the Japanese plucked sound uses a recording of a Vietnamese đàn tranh as its starting point.

Both lists stay open while you mix. Tap a checked option to remove it. Tap the same menu row again to return to the mixer. During playback, edits keep the beat, tonal center and current theme. The tempo eases toward the new setting from the next beat. When the band has time to prepare, it eases off on the last beat before changing instruments, mixer levels or scale at the bar line. A new kit, bass or backing instrument builds up over its first bar. Switching moods starts a new piece with your chosen genres and influences.

Try **Hip-Hop** with **Jazz** and uncheck **Classical**. Add **Italian** and **Greek** to hear mandolin and bouzouki phrases over the shared groove.

## Evolution

**Evolution** sets how often a new motif, chord progression and beat begin. Changes fall on eight-bar phrase boundaries, so the exact timing depends on the tempo.

| Setting | Time between changes |
| --- | --- |
| Off | Keep the current arrangement. |
| Slow | About 10 minutes |
| Normal | About 5 minutes |
| Fast | About 2½ minutes |

With **Off**, the written notes and rhythm repeat. The soloist can still move the emphasis, lean into a note or ease back on the next answer. The bass player can let a note ring or damp it early. The drummer varies the weight of the strokes and how far the snare sits behind the beat. These small differences in performance also apply to returning motifs when evolution is on.

The bassist remembers the opening note of the loop and chooses the last few notes so the return stays within a fifth. A live edit lets the bassist choose a new opening in the updated harmony.

With evolution on, the theme develops in eight-bar phrases. The player remembers the opening intervals and adapts them to the chords that follow. In later phrases, a chord in the middle can give way to a different chord that shares two of its notes. The third phrase shifts the harmony and turns the melody in the opposite direction. The fourth brings the theme and its original chords back. In a mix of genres, the bass player can change every two phrases and the drum kit every four. With **Normal**, the lead and backing instruments within a genre change every 10 to 15 minutes.

Between changes of theme, soloists pick up short fragments from the previous bar. A player can answer with the same spacing, turn the intervals upside down or start a beat later. A shared chord tone can ring across the bar line, delaying the next entrance. When the soloist leaves an opening, a guest, the returning lead or the accompanist can answer with one or two notes from the chord. In the contrasting phrase the lead steps back for a bar to bring out a guest or the accompaniment. The returning melody keeps its opening shape while the rest of the phrase develops.

## Controls

- **New track** generates another arrangement without changing the selections, tempo or levels. During playback it starts on the next beat. While paused it waits for **Play**.
- **Tempo** changes the tempo in steps of 1 BPM, from 60 to 180 BPM.
- **Bass**, **Chords**, **Melody** and **Drums** each have five levels and an **Off** setting. **Drums** controls the kit and extra percussion together. It starts off for Classical, Ambient and their combination.
- **Reset settings** restores the default tempo and levels for the current mood and genre selection.

muar saves your mood, genres, influences and evolution speed in the browser’s `localStorage`. Each combination of mood and genres keeps its own tempo and mixer levels. **Reset settings** clears the saved mix for that combination only.

When you return, the player restores your settings and waits for you to press **Play**. Reloading the page generates a fresh track. If the browser blocks storage, your changes still work for the current page session.

| Key | Action |
| --- | --- |
| Space | Play or pause when no button has focus. |
| N | Generate a new track from the player or mixer. |
| ← / → | Switch moods when the menu is closed. |
| Arrow keys | Move between options in an open list. |
| F | Enter or leave full screen where supported when the menu is closed. |
| Esc | Close the open list first, then the menu. |

On devices with Media Session support, the previous and next track controls switch moods.

## Structure

On the first press of **Play**, `unpack` decodes the samples in `BANK` and `buildInstruments` creates the synthesized voices and guitar overdrive. The sampler chooses the articulation from the phrase dynamics and note length, then transposes the nearest recording using its measured tuning.

The grand piano has soft, accented and unpedalled recordings. The violin alternates two recordings of short strokes. When it returns to a pitch at a moderate volume, it can change bow pressure for the next slur. A long double bass note can use a take with natural vibrato. Long string chords use sustained recordings that can span two slow bars without looping.

Saxophone and flute favor a straight tone in the middle of a run and recorded vibrato on longer notes and phrase endings. Detached notes on clarinet, saxophone, flute and horn can use staccato recordings. The horn also uses muted notes in the middle register.

On a return to the same pitch, the soloist can use another recording of the note. These takes cover upright piano, concert and folk harps, classical and electric guitars, strumstick, saxophone, clarinet, horn and flute. The player checks the recording length at the performed pitch, including the release. A connected flute note can use expressive vibrato without starting a new breath.

The accompanist tracks repeated pitches separately so a chord cannot use up the soloist's next attack. The bowed bass can change vibrato on a new stroke and keep it through a slur when the recording is long enough.

`Arrangement` writes eight-bar phrases and keeps a short history of motifs and chord progressions. It chooses chords that fit the scale and moves individual notes as little as possible between chords. When the bass changes instruments, the incoming player can start on an inversion near the last note and move back into its usual register. Classical and Cinematic switch between bowed and plucked bass phrases. Jazz alternates two takes of a plucked double bass and walks into the next chord by step.

The acoustic kit cycles through separate recordings of the same strokes. The players push and relax the beat together inside each bar, returning to the selected tempo on the next downbeat. As a solo develops, the bass and kick can pick out a syncopated note together. They ease off when another instrument answers. Electronic, House and Techno keep a straight clock when they lead the rhythm section.

The drummer can play a lighter kick between accents, put quiet snare notes around the backbeat and move from the tip of the stick to the bell of the ride. The next hi-hat stroke damps the open cymbal. The kick briefly lowers the other parts when the strike sounds, including on swung beats.

The bass player and drummer share a two-bar gesture. Both listen for the soloist's accent, ease off under a busy run and come forward in the gaps. A separate seeded sequence varies their touch without changing the melody.

The double bass can dig in on an accent. Rock bass keeps a pick or fingerstyle sound for the whole eight-bar phrase. On repeated notes the player favors a different pluck and can damp a weak upbeat early. An alternate recording must cover the note and its release at the requested pitch.

With evolution on, the bassist or drummer can answer the last two notes of a solo line in the space before the next bar. They keep the spacing or halve a longer interval. The bass can turn in the opposite direction and lead into the next chord. The drummer can follow the contour across two toms. They avoid repeating the same answer and sit out when a partner is already answering.

Each soloist remembers recent rhythms, including phrases that return on another beat. Longer notes, accents from the selected influence and cues from the rhythm section help shape the next emphasis. Timing and intensity move together across the line. A two-note answer can keep its accent and change the touch, avoiding a predictable alternation. A separate seeded sequence keeps these performance choices independent of the composition.

Guests can lean into a grace note, shift the emphasis between two quick strokes or change the depth of a bend. Once the theme starts developing, a turn can use the scale step above or below the main note. The answering player leaves more space after an emphatic attack and comes in sooner after a gentle one.

Adding a genre keeps the current drummer and bassist when their roles are still available. With evolution on, each selected influence takes a two-bar solo before the rotation repeats. Adding an influence during a solo lets the current guest finish if still selected, then gives the newcomer the next solo.

When the solo changes hands, the next player eases into the phrase. After a scale change, the lead favors a starting note shared by both scales. When a new accompanist comes in, a string note that still fits the chord can fade out more slowly.

Strings and winds can join nearby notes in a single bow or breath. The length of the run and the time to the following note help place bow changes and breaths. On a return, a player can change bow direction or tongue a note near the new accent. Rapid runs stay connected.

Inside a slur, the player keeps the pressure up, starts the next recording inside the sustained sound and times an equal-power crossfade to its actual entrance, including swing. The same phrase can swell earlier or later, with a corresponding change in the overlap between notes. As the phrase ends, volume and brightness ease off together. A wind note can also settle a few cents in pitch.

When the tempo changes, held bows and breaths adjust their remaining duration within the available recording. They keep their pitch and continue from the current pressure. After a rest or a change from plucked to bowed bass, the player uses a fresh attack.

On plucked strings and piano, a firmer touch brings out the attack and damps the ringing sooner. When a guitar phrase returns, the player can pick a note that was previously played with a hammer-on or pull-off. On a held electric guitar note, the onset, width and speed of vibrato follow the same gesture.

The accompaniment follows the soloist's phrasing. Classical piano can fill a rest with a different arpeggio on each return. Jazz piano leaves more space in its voicings when the lead comes in. Rock guitar alternates full downstrokes with lighter upstrokes and lets a chord ring at the end of a phrase. Chords soften on a solo accent or a reply and spread out as the band relaxes. As the theme develops, the bass can break a long run of repeated notes by moving to another chord tone in a gap.

`Muar` sequences the notes on the audio clock and mixes six parts in stereo. Cubic interpolation resamples each recording. Short reflections arrive from both sides of the room before the longer reverberation builds up. Low frequencies stay near the center. A linked compressor and peak limiter apply the same gain to both channels to preserve the stereo image. When a scale changes, notes shared by both scales can keep ringing. Starting a new piece fades the previous notes and echoes while the room sound decays naturally.

`initialize` connects the engine to Web Audio through an `AudioWorkletNode`. If the worklet cannot start, it calls `createScriptProcessor` instead.

`createMesh` blends seven moving colors into a single full-screen gradient with Canvas 2D. Each mood has its own palette and motion pattern. During playback, `createMotion` uses the selected genres, tempo and audio levels to adjust the speed and spread of the colors. Kick, bass and percussion add a short pulse. The gradient drifts while paused and stops when the page is hidden or the system requests reduced motion.

Keep the SIL Open Font License with the embedded Manrope fonts.

## Instrument recordings

The following recordings are dedicated to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The player includes individual notes and percussion hits, trimmed, levelled and resampled for offline playback. Pitched recordings are stored as pairs of MIDI pitch and base64-encoded audio. The sampler supports both 8-bit logarithmic amplitude encoding and blocks of 64 signed differences with a shared scale. The latter reduces noise in sustained notes.

- [Versilian Studios Chamber Orchestra 2 Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/52ceb8232052f43e60090dbdccc6eff7d0252ac2) provides upright piano, harp, solo violin, violin, viola and cello sections, bowed and plucked double bass, clarinet, flute, horn and percussion.
- [Versilian Community Sample Library](https://github.com/sgossner/VCSL/tree/7f9e4b50cf48d03092cbcb8091c77bc67cd81409) provides Steinway B grand piano, tenor saxophone, concert and folk harps, strumstick, đàn tranh, balafon, cajón, darbuka, bongo, bass drum, snare, toms, cymbal, hi-hat and shaker recordings.
- [FreePats Button Accordion HN](https://github.com/freepats/button-accordion-HN/tree/d70d16456fd99305d1c24c612b205ab38846eb0f) provides Jeff Stauffer's Hohner accordion recordings. Matching sections of each note were crossfaded to extend the sustain without repeating the attack.
- [Dr. Narayan Bhagawan Raikar's sitar](https://github.com/sfzinstruments/Discord-SFZ-GM-Bank/blob/7a9c478fe331f94f246d33332f0adedb25bbbe27/Discord%20GM/Melodic/105-Sitar/Sitar.sfz) supplies the Indian lead notes.
- [FreePats Spanish classical guitar](https://freepats.zenvoid.org/Guitar/acoustic-guitar.html), [FSBS Clean Electric Guitar](https://freepats.zenvoid.org/ElectricGuitar/clean-electric-guitar.html) and [Andrea Biasior’s YR bass](https://freepats.zenvoid.org/ElectricGuitar/clean-electric-bass.html) provide the guitar notes and fingered and picked electric bass.

## Verification

Run `node tests/music.js` to check the audio engine, melodic phrasing, stereo width, sample selection and tuning, combinations, transitions, saved settings, evolution timing and mesh response without a browser or external packages.

Run `node tests/music.js --sweep` for a longer check of all 5,237,760 combinations of mood, genres and influences. It checks the notes and instrument assignments in one eight-bar phrase per selection. The regular run samples 5,120 selections for this check.

Open [index.html](index.html) and play **Focus** with only **House** selected. Set the tempo to 120 BPM and turn **Bass** off. Press **New track** and check that the music changes with the tempo still at 120 BPM and bass still off. Add **Jazz**, select two influences and set **Evolution** to **Fast**. Switch to **Night** and reload. Check that playback is paused and all four selections are restored.

Switch back to **Focus** and remove **Jazz**. Check that the tempo returns to 120 BPM and the bass is off. Press **Reset settings** and reload. Check that the player keeps 118 BPM and bass level 4 while retaining the two influences and **Fast**.
