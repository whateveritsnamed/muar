# README

muar generates instrumental electronic music in your browser. Choose a [mood](#moods), press **Play** and adjust the tempo and mix as you listen.

Open a local copy of [index.html](index.html) in a browser. The file includes the HTML, CSS, JavaScript, audio samples and fonts. Playback works offline without a build step or a local server. The interface uses English and a dark theme on every device.

## Moods

The player opens on **Focus** and waits for you to press **Play**. Open the menu in the top right corner and select **Mood** to see all five moods. A checkmark shows the current selection. Choose a mood to return to its mixer.

| Mood | Genre | Default BPM | Main color | Motion |
| --- | --- | --- | --- | --- |
| Focus | Deep House | 118 | Amber | Colors expand and contract around a steady center. |
| Relax | Organic House | 104 | Emerald green | Broad waves roll gently from left to right. |
| Flow | House | 124 | Azure blue | Diagonal ribbons sweep upward. |
| Energy | Melodic Techno | 128 | Scarlet | Two moving swirls spin in opposite directions. |
| Night | Dub Techno | 112 | Deep violet | Pools of light slowly orbit a dark center. |

## Controls

The mixer sits below **Mood** in the menu. The two lines of the menu button rotate into a cross. Press it again or tap outside the menu to close it.

- **Tempo** changes the tempo in steps of 1 BPM, from 85 to 145 BPM.
- **Bass**, **Chords** and **Extra beats** each have five levels and an **Off** setting.
- **Reset settings** restores the default tempo and levels for the current mood.

Each mood keeps its own tempo and mix until you reload the page. During playback, the music switches to the new mood on the next beat.

| Key | Action |
| --- | --- |
| Space | Play or pause when no button has focus. |
| ← / → | Switch to the previous or next mood. |
| F | Enter or leave full screen where supported. |
| Esc | Close the mood list first, then the menu. |

The arrow keys and F work when the menu is closed. On devices with Media Session support, the previous and next track controls switch moods.

## Structure

The script in [index.html](index.html) contains the sample bank, moods, audio engine, animated background and controls.

On the first press of **Play**, `unpack` decodes the 19 samples in `BANK`. The `Muar` class sequences them in eight-bar phrases and mixes six parts in stereo. `initialize` connects the engine to Web Audio through an `AudioWorkletNode`. If the worklet cannot start, it calls `createScriptProcessor` instead.

`createMesh` blends seven moving colors into a single full-screen gradient with Canvas 2D. Each mood has its own palette and motion pattern. When you change moods, the colors and their paths blend smoothly into the new pattern.

The gradient drifts while the player is paused. During playback, `createMotion` uses the tempo and the output levels of the six parts to adjust the speed and spread of the colors. The kick drum, bass and percussion add a short pulse to the movement. The background stops moving when the page is hidden or the system requests reduced motion.

Keep the SIL Open Font License with the embedded Manrope fonts.

## Verification

Open [index.html](index.html) and play **Focus**. Open the menu, set the tempo to 120 BPM and turn **Bass** off. Use **Mood** to switch to **Night** and back to **Focus**. Check that the tempo is still 120 BPM and the bass is off. Press **Reset settings** and check that the tempo returns to 118 BPM and the bass returns to level 4.

Close the menu and use the arrow keys to cycle through the five moods. Check that both the colors and motion change smoothly, even when switching quickly. With reduced motion enabled, each mood should show a still gradient.

Change the tempo again and reload. Check that the player opens on **Focus** at 118 BPM with playback paused. The interface should stay in English with a dark background regardless of the browser language or system appearance.
