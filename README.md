# README

muar generates instrumental electronic music in your browser. Choose a [mood](#moods), press **Play** and adjust the tempo and mix as you listen.

Open a local copy of [index.html](index.html) in a browser. The file includes the HTML, CSS, JavaScript, audio samples and fonts. Playback works offline without a build step or a local server. The interface supports [English and Russian](#localization).

## Moods

Each time you open the page, muar picks a random mood and waits for you to press **Play**. Select the mood name to open the list. The dice button (**Surprise me**) picks a different mood at random.

| English | Russian | Genre | Default BPM |
| --- | --- | --- | --- |
| Focus | Фокус | Deep House | 118 |
| Relax | Релакс | Organic House | 104 |
| Flow | Поток | House | 124 |
| Energy | Энергия | Melodic Techno | 128 |
| Night | Ночь | Dub Techno | 112 |

## Controls

- **Mixer → Tempo** changes the tempo in steps of 1 BPM, from 85 to 145 BPM.
- **Mixer → More sounds** opens the controls for **Bass**, **Chords** and **Extra beats**. Each part has five levels and an **Off** setting.
- **Reset settings** restores the default tempo and levels for the current mood.

Each mood keeps its own tempo and mix until you reload the page. During playback, the music switches to the new mood on the next beat.

| Key | Action |
| --- | --- |
| Space | Play or pause when no button has focus. |
| ← / → | Switch to the previous or next mood. |
| F | Enter or leave full screen where supported. |
| Esc | Close the mood list or mixer. |

The arrow keys and F work when both the mood list and mixer are closed. On devices with Media Session support, the previous and next track controls switch moods.

## Structure

The first script in [index.html](index.html) applies the language and theme before the page appears. The second defines `MuarStage`, the Three.js renderer. The last script contains the sample bank, moods, audio engine and controls.

On the first press of **Play**, `unpack` decodes the 19 samples in `BANK`. The `Muar` class sequences them in eight-bar phrases and mixes six parts in stereo. `initialize` connects the engine to Web Audio through an `AudioWorkletNode`. If the worklet cannot start, it calls `createScriptProcessor` instead.

`createMotion` uses the output levels of the six parts to animate the cover. If WebGL 2 is unavailable, `createArt` draws the cover with Canvas 2D.

Keep the Three.js MIT license and the Manrope SIL Open Font License with the embedded code and fonts.

## Localization

The interface opens in Russian for `ru` locales and in English for all others. **EN** and **RU** switch languages immediately. The theme follows the system until you select light or dark mode.

When browser storage is available, muar saves manual choices in `localStorage` under `muar-language` and `muar-theme`. Keep the English names in `words.en.names` in the same order as the Russian names in `moods`.

## Verification

Open [index.html](index.html) and play **Focus**. Set the tempo to 120 BPM and turn **Bass** off. Switch to **Night** and back to **Focus**. Reopen the mixer and check that the tempo is still 120 BPM and the bass is off. Press **Reset settings** and check that the tempo returns to 118 BPM and the bass returns to level 4.

Change the tempo again, switch the language and theme, then reload. The language and theme should persist. Select **Focus** again and check that the tempo is back at 118 BPM.
