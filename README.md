# ANIME RIG STUDIO v0.2

A static browser-based 2D animation workspace. No build step or server required.

## Run
Open `index.html` or publish the **contents** of this folder at the root of a GitHub Pages branch.

## Included
- Responsive dark editor UI for desktop, tablet and mobile.
- Import PNG, WebP and JPEG assets; add image layers to the stage.
- Stage ratios 16:9, 9:16 and 1:1; move, rotate, scale, flip and set pivot.
- Basic transform keyframes and playback timeline.
- Audio import, audio player and waveform preview.
- PNG export and WebM canvas recording where supported by the browser.
- Automatic local project backup using IndexedDB, plus JSON save/open.

## Browser notes
WebM export depends on MediaRecorder/WebM support. Some iPhone Safari versions do not expose WebM recording; use Chrome/Edge on desktop or a compatible browser if the app reports that WebM is unavailable. Audio is included in the recording only where the browser exposes an audio capture stream for the audio element.

Autosave is stored in the current browser on the current device. JSON Save is still recommended for backups and moving projects between devices.
