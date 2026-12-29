# README

muar generates instrumental music in your browser. Choose a [mood](#moods), combine genres and influences, then press **Play**. The beat and melody gradually change as you listen.

Open a local copy of [index.html](index.html) in a browser. The file includes the HTML, CSS, JavaScript, audio samples and fonts. Playback works offline without a build step or a local server. The interface uses English and a dark theme on every device.

The mesh starts moving on a white background. A soft wave of color deepens into the palette of your chosen mood. As it settles, the logo and menu fade in and the mood, genre and Play button rise gently into place. With reduced motion enabled, the page shows the controls and a still gradient immediately.

## Moods

On your first visit, the player opens on **Focus** with **House**, **Neutral** and **Normal** selected. Open the menu in the top right corner and choose **Mood**. Exactly one mood is active at a time. It sets the tonal center, density of the arrangement, room sound and background.

| Mood | House BPM | Main color | Motion |
| --- | --- | --- | --- |
| Focus | 118 | Amber | Colors expand and contract around a steady center. |
| Relax | 104 | Emerald green | Broad waves roll gently from left to right. |
| Flow | 124 | Azure blue | Diagonal ribbons sweep upward. |
| Energy | 128 | Scarlet | Two moving swirls spin in opposite directions. |
| Night | 112 | Deep violet | Pools of light slowly orbit a dark center. |

## Genres and influences

**Genre** sets the groove and instruments. Choose one or more of Electronic, House, Techno, Hip-Hop, Lo-Fi, Jazz, Classical, Rock, Ambient and Cinematic. The selected genres share a tempo and trade parts every two bars. The last genre stays checked until you add another.

**Influence** changes the scale, instrumental colors, ornaments and rhythmic accents. Combine Italian, Greek, Spanish, French, Japanese, Brazilian, Arabic, Indian, Nordic and West African influences. Choose **Neutral** to clear them. These are musical interpretations that combine recorded instruments with synthesized sounds.

Both lists stay open while you mix. Tap a checked option to remove it. Tap the same menu row again to return to the mixer. Changes take effect on the next beat during playback. Switching moods keeps your genres and influences.

Try **Hip-Hop** with **Jazz** and uncheck **House**. Add **Italian** and **Greek** to hear mandolin and bouzouki phrases over the shared groove.

## Evolution

**Evolution** sets how often a new motif, chord progression and beat begin. Changes fall on eight-bar phrase boundaries, so the exact timing depends on the tempo.

| Setting | Time between changes |
| --- | --- |
| Off | Keep the current arrangement. |
| Slow | About 10 minutes |
| Normal | About 5 minutes |
| Fast | About 2½ minutes |

With **Normal**, small rhythmic and melodic variations appear every eight bars. The bass and backing parts change about every minute or two. Instrument choices change every 10 to 15 minutes, with a larger change in the arrangement about every 25 minutes.

## Controls

- **Tempo** changes the tempo in steps of 1 BPM, from 60 to 180 BPM.
- **Bass**, **Chords**, **Melody** and **Drums** each have five levels and an **Off** setting. **Drums** controls the kit and extra percussion together. It starts off for Classical, Ambient and their combination.
- **Reset settings** restores the default tempo and levels for the current mood and genre selection.

muar saves your mood, genres, influences and evolution speed in the browser’s `localStorage`. Each combination of mood and genres keeps its own tempo and mixer levels. **Reset settings** clears the saved mix for that combination only.

When you return, the player restores your settings and waits for you to press **Play**. If the browser blocks storage, your changes still work for the current page session.

| Key | Action |
| --- | --- |
| Space | Play or pause when no button has focus. |
| ← / → | Switch moods when the menu is closed. |
| Arrow keys | Move between options in an open list. |
| F | Enter or leave full screen where supported when the menu is closed. |
| Esc | Close the open list first, then the menu. |

On devices with Media Session support, the previous and next track controls switch moods.

## Structure

On the first press of **Play**, `unpack` decodes the samples in `BANK` and `buildInstruments` creates the synthesized voices and guitar overdrive. For instruments with several recorded notes, the sampler picks the closest pitch and transposes it using the measured tuning of that recording.

`Arrangement` writes eight-bar phrases, keeps a short history of motifs and chord progressions and assigns instruments to each part. It plans rests before setting note lengths and chooses nearby pitches so the melody can move smoothly between chords.

`Muar` sequences the notes on the audio clock and mixes six parts in stereo. `initialize` connects the engine to Web Audio through an `AudioWorkletNode`. If the worklet cannot start, it calls `createScriptProcessor` instead.

`createMesh` blends seven moving colors into a single full-screen gradient with Canvas 2D. Each mood has its own palette and motion pattern. During playback, `createMotion` uses the selected genres, tempo and audio levels to adjust the speed and spread of the colors. Kick, bass and percussion add a short pulse. The gradient drifts while paused and stops when the page is hidden or the system requests reduced motion.

Keep the SIL Open Font License with the embedded Manrope fonts.

## Instrument recordings

The following recordings are dedicated to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The player includes individual notes and percussion hits, trimmed, levelled and resampled for offline playback. Pitched recordings are stored as pairs of MIDI pitch and base64-encoded audio with 8-bit logarithmic amplitude encoding.

- [Versilian Studios Chamber Orchestra 2 Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/52ceb8232052f43e60090dbdccc6eff7d0252ac2) provides upright piano, harp, solo violin, string sections, pizzicato double bass, clarinet, flute, horn and percussion.
- [FreePats Spanish classical guitar](https://freepats.zenvoid.org/Guitar/acoustic-guitar.html), [FSBS Clean Electric Guitar](https://freepats.zenvoid.org/ElectricGuitar/clean-electric-guitar.html) and [Andrea Biasior’s YR Finger Bass](https://freepats.zenvoid.org/ElectricGuitar/clean-electric-bass.html) provide the guitar and electric bass notes.

## Verification

Run `node tests/music.js` to check the audio engine, melodic phrasing, stereo width, sample selection and tuning, combinations, transitions, saved settings, evolution timing and mesh response without a browser or external packages.

Open [index.html](index.html) and play **Focus** with only **House** selected. Set the tempo to 120 BPM and turn **Bass** off. Add **Jazz**, select two influences and set **Evolution** to **Fast**. Switch to **Night** and reload. Check that playback is paused and all four selections are restored.

Switch back to **Focus** and remove **Jazz**. Check that the tempo returns to 120 BPM and the bass is off. Press **Reset settings** and reload. Check that the player keeps 118 BPM and bass level 4 while retaining the two influences and **Fast**.
