# README

muar generates instrumental music in your browser. Choose a [mood](#moods), combine genres and influences, then press **Play**. The beat and melody gradually change as you listen. Choose **New track** in the mixer to hear another piece with the same settings.

Keep [index.html](index.html), [samples](samples/) and [artwork](artwork/) together, both locally and when publishing the site. Open `index.html` in a browser to play offline without a build step or a local server. The interface uses English and a dark theme on every device.

The controls appear as the gradient deepens into the colors of your chosen mood. With reduced motion enabled, the gradient stays still. The player loads recordings for your selection in the background. If you press **Play** early, the button shows a loading ring until the instruments are ready. Press it again to cancel the start.

When you add a genre or influence, the current music continues while any missing recordings load. The latest selection takes effect on the next beat after the instruments are ready. Returning to an instrument in the same session reuses its decoded audio.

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

With evolution on, the theme develops in eight-bar phrases. The player remembers the opening intervals and adapts them to the chords that follow. In later phrases, a chord in the middle can give way to a different chord that shares two of its notes. The third phrase shifts the harmony and turns the melody in the opposite direction. The fourth brings the theme and its original chords back. In a mix of genres, the bass player can change every two phrases and the drum kit every four. With **Normal**, the lead and backing instruments within a genre change every 10 to 15 minutes.

Between changes of theme, soloists pick up short fragments from the previous bar. A player can answer with the same spacing, turn the intervals upside down or start a beat later. A shared chord tone can ring across the bar line, delaying the next entrance. When the soloist leaves an opening, a guest, the returning lead or the accompanist can answer with one or two notes from the chord. In the contrasting phrase the lead steps back for a bar to bring out a guest or the accompaniment. The returning melody keeps its opening shape while the rest of the phrase develops.

## Controls

- **New track** generates another arrangement without changing the selections, tempo or levels. During playback it starts on the next beat. While paused it waits for **Play**.
- **Tempo** changes the tempo in steps of 1 BPM, from 60 to 180 BPM.
- **Bass**, **Chords**, **Melody** and **Drums** each have five levels and an **Off** setting. **Drums** controls the kit and extra percussion together. It starts off for Classical, Ambient and their combination.
- **Reset settings** restores the default tempo and levels for the current mood and genre selection.

muar saves your mood, genres, influences and evolution speed in the browser’s `localStorage`. Each combination of mood and genres keeps its own tempo and mixer levels. **Reset settings** clears the saved mix for that combination only.

Opening a new page or reloading restores your settings, generates a fresh track and waits for you to press **Play**. If the browser blocks storage, your changes still work for the current page session.

| Key | Action |
| --- | --- |
| Space | Play or pause when no button has focus. |
| N | Generate a new track from the player or mixer. |
| ← / → | Switch moods when the menu is closed. |
| Arrow keys | Move between options in an open list. |
| F | Enter or leave full screen where supported when the menu is closed. |
| Esc | Close the open list first, then the menu. |

On devices with Media Session support, muar registers only **Play** and **Pause**. Switch moods in the player menu or with the arrow keys. The operating system decides which controls appear on the lock screen.

### Mobile playback

Each mood has a square 1024 × 1024 JPEG cover rendered from the player's gradient. The lock screen receives the current mood's artwork without any text or logo on the image.

Start playing before switching apps or locking the screen. Keep the tab open. Background playback depends on the browser and operating system. Closing the tab or having the phone unload it stops the music.

When you return to the same tab, muar checks whether audio is running and tries to continue an interrupted performance. If the browser requires a tap to resume, the button shows **Play**. A pause from the player or system controls stays in effect until you press **Play**.

## Structure

`index.html` contains the interface, fonts and audio engine. After the first frame, `requiredPacks` selects the shared rhythm and surf recordings plus the instrument families for the current genres and influences. Each script in `samples/` supplies a group of recordings, including alternate takes and articulations. The loader shares concurrent requests and retries missing files on the next selection or play attempt. On a web server, enable compression and HTTP caching for these scripts.

When available, a Web Worker runs `buildInstruments` once for synthesized voices and `unpack` for each group of recordings. The electric guitar pack also produces the overdriven guitar. The sampler chooses the articulation from the phrase dynamics and note length, then transposes the nearest recording using its measured tuning.

The grand piano has soft, accented and unpedalled recordings. The violin alternates two recordings of short strokes. When it returns to a pitch at a moderate volume, it can change bow pressure for the next slur. A long double bass note can use a take with natural vibrato. Long string chords use sustained recordings that can span two slow bars without looping.

Saxophone and flute favor a straight tone in the middle of a run and recorded vibrato on longer notes and phrase endings. Detached notes on clarinet, saxophone, flute and horn can use staccato recordings. The horn also uses muted notes in the middle register.

`Arrangement` writes eight-bar phrases and keeps a short history of motifs and chord progressions. It chooses chords that fit the scale and moves individual notes as little as possible between chords. When the bass changes instruments, the incoming player can start on an inversion near the last note and move back into its usual register. Classical and Cinematic switch between bowed and plucked bass phrases. Jazz alternates two takes of a plucked double bass and walks into the next chord by step.

The acoustic kit cycles through separate recordings of the same strokes. The players push and relax the beat together inside each bar, returning to the selected tempo on the next downbeat. As a solo develops, the bass and kick can pick out a syncopated note together. They ease off when another instrument answers. Electronic, House and Techno keep a straight clock when they lead the rhythm section.

Adding a genre keeps the current drummer and bassist when their roles are still available. With evolution on, each selected influence takes a two-bar solo before the rotation repeats. Adding an influence during a solo lets the current guest finish if still selected, then gives the newcomer the next solo.

When the solo changes hands, the next player eases into the phrase. After a scale change, the lead favors a starting note shared by both scales. When a new accompanist comes in, a string note that still fits the chord can fade out more slowly.

Strings and winds can join nearby notes in a single bow or breath. The length of the run and the time to the following note help place bow changes and breaths. Inside a slur, the player keeps the pressure up, starts the next recording inside the sustained sound and times an equal-power crossfade to its actual entrance, including swing. As the phrase ends, volume and brightness ease off together. A wind note can also settle a few cents in pitch.

When the tempo changes, held bows and breaths adjust their remaining duration within the available recording. They keep their pitch and continue from the current pressure. After a rest or a change from plucked to bowed bass, the player uses a fresh attack.

The accompaniment follows the soloist's phrasing. Classical piano can fill a rest with a different arpeggio on each return. Jazz piano leaves more space in its voicings when the lead comes in. Rock guitar alternates full downstrokes with lighter upstrokes and lets a chord ring at the end of a phrase. Electric guitar solos connect nearby notes with hammer-ons or pull-offs and introduce vibrato partway into a held note.

`Muar` sequences the notes on the audio clock and mixes six parts in stereo. Cubic interpolation resamples each recording. Short reflections arrive from both sides of the room before the longer reverberation builds up. Low frequencies stay near the center. A linked compressor and peak limiter apply the same gain to both channels to preserve the stereo image. When a scale changes, notes shared by both scales can keep ringing. Starting a new piece fades the previous notes and echoes while the room sound decays naturally.

`initialize` resumes Web Audio during the play gesture. Once the recordings are ready, `connectPlayer` connects the engine through an `AudioWorkletNode` or falls back to `createScriptProcessor`. New recordings reach the same player before it receives the updated settings.

On browsers with the Audio Session API, the first play gesture requests the `playback` session type. On Android, a media element plays the live stereo stream where supported, with direct Web Audio output as a fallback. While the page is hidden, the worklet stops sending visual meter updates. On return, the player checks the audio clock and attempts a single restart if the clock has stalled.

`createMesh` blends seven moving colors into a single full-screen gradient with Canvas 2D. Each mood has its own palette and motion pattern. During playback, `createMotion` uses the selected genres, tempo and audio levels to adjust the speed and spread of the colors. Kick, bass and percussion add a short pulse. The gradient drifts while paused and stops when the page is hidden or the system requests reduced motion.

Keep the SIL Open Font License with the embedded Manrope fonts.

## Instrument recordings

The following recordings are dedicated to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The player includes individual notes and percussion hits, trimmed, levelled and resampled for offline playback. Pitched recordings are stored as pairs of MIDI pitch and base64-encoded audio. The sampler supports both 8-bit logarithmic amplitude encoding and blocks of 64 signed differences with a shared scale. The latter reduces noise in sustained notes.

- [Versilian Studios Chamber Orchestra 2 Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/52ceb8232052f43e60090dbdccc6eff7d0252ac2) provides upright piano, harp, solo violin, violin, viola and cello sections, bowed and plucked double bass, clarinet, flute, horn and percussion.
- [Versilian Community Sample Library](https://github.com/sgossner/VCSL/tree/7f9e4b50cf48d03092cbcb8091c77bc67cd81409) provides Steinway B grand piano, tenor saxophone, folk harp, strumstick, đàn tranh, balafon, cajón, darbuka, bongo, bass drum, snare, cymbal, hi-hat and shaker recordings.
- [FreePats Button Accordion HN](https://github.com/freepats/button-accordion-HN/tree/d70d16456fd99305d1c24c612b205ab38846eb0f) provides Jeff Stauffer's Hohner accordion recordings. Matching sections of each note were crossfaded to extend the sustain without repeating the attack.
- [Dr. Narayan Bhagawan Raikar's sitar](https://github.com/sfzinstruments/Discord-SFZ-GM-Bank/blob/7a9c478fe331f94f246d33332f0adedb25bbbe27/Discord%20GM/Melodic/105-Sitar/Sitar.sfz) supplies the Indian lead notes.
- [FreePats Spanish classical guitar](https://freepats.zenvoid.org/Guitar/acoustic-guitar.html), [FSBS Clean Electric Guitar](https://freepats.zenvoid.org/ElectricGuitar/clean-electric-guitar.html) and [Andrea Biasior’s YR Finger Bass](https://freepats.zenvoid.org/ElectricGuitar/clean-electric-bass.html) provide the guitar and electric bass notes.

## Verification

Run `node tests/music.js` to check background loading, retries, simulated mobile interruptions and recovery, the audio engine, melodic phrasing, stereo width, sample selection and tuning, combinations, transitions, saved settings, evolution timing and mesh response without a browser or external packages.

On an iPhone in Safari and an Android phone in Chrome, start playback, switch apps, lock the screen and return to the same tab. Check that the music continues where supported and that the button shows **Pause** while playing. Switch from **Focus** to **Night** and check that the lock screen cover changes from amber to violet. Repeat after pausing from the lock screen where controls are available. The page should remain silent and show **Play**.

Run `node tests/music.js --sweep` for a longer check of all 5,237,760 combinations of mood, genres and influences. It checks the notes and instrument assignments in one eight-bar phrase per selection. The regular run samples 5,120 selections for this check.

Open [index.html](index.html) and play **Focus** with only **House** selected. Set the tempo to 120 BPM and turn **Bass** off. Press **New track** and check that the music changes with the tempo still at 120 BPM and bass still off. Add **Jazz**, select two influences and set **Evolution** to **Fast**. Switch to **Night** and reload. Check that playback is paused and all four selections are restored.

Switch back to **Focus** and remove **Jazz**. Check that the tempo returns to 120 BPM and the bass is off. Press **Reset settings** and reload. Check that the player keeps 118 BPM and bass level 4 while retaining the two influences and **Fast**.
