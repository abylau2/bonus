# Orbitone — an orbital synthesizer

**Live demo:** _add your Vercel link here_

Orbitone turns a solar system into a musical instrument. Drop planets onto eight orbits around a glowing star. Every time a planet crosses the beam of light at the top, it sings a note. Inner orbits move faster and sing higher, outer orbits move slower and sing lower. Because each orbit has its own period (1, 1.5, 2, 3, 4, 6, 8 and 12 beats), a handful of planets quickly weaves into polyrhythms that keep shifting against each other, like a generative music box you build by hand.

## What you can do

- **Tap an orbit** to drop a planet of the selected type. **Drag** a planet to move it to another orbit or position, and **right-click** (or use the eraser) to remove it.
- **Five planet voices**, all synthesized live with the Web Audio API: Pluck, Bell (FM synthesis), Nebula pad, Deep bass and Comet drum. Everything runs through a space echo and a generated reverb.
- **Scales and keys:** pentatonic, minor pentatonic, dorian, hirajoshi, whole tone and lydian, in any of the 12 keys. Every note stays in tune however you place the planets.
- **Tempo** from 50 to 160 BPM, and **Space** toggles play and pause.
- **Presets:** Lullaby, Polyrhythm 3:4:6, Kyoto rain and Nebula drift.
- **Big Bang** generates a random new system.
- **Share:** the whole system lives in the URL, so copying the link lets anyone hear exactly what you made.
- **Record** captures the audio and downloads it as `orbitone.webm`.
- **Visuals:** a twinkling starfield, a pulsing star that beats with the tempo, comet trails, orbits that glow when they ring, and ripples and sparks on every note.
- **Responsive:** works with mouse or touch, on desktop and phones.

## Tech

React 18 + Vite, Canvas 2D for the animation, Web Audio API for sound (oscillators, FM, filters, a feedback delay, a convolver reverb, a compressor) and MediaRecorder for export. No backend and no audio files: every sound is generated in the browser.

```
src/
  App.jsx                    controls, presets, share link, recording
  components/OrbitCanvas.jsx animation loop, orbit physics, hit detection, drag and drop
  engine/audio.js            the synthesizer (5 voices, echo, reverb)
  engine/music.js            scales, orbit periods, presets, URL encoding
```

## Run locally

```bash
npm install
npm run dev
```

Deploy: import the repository on Vercel (framework preset Vite, no settings needed).

## The exact prompt

The app was generated with AI (Claude). This is the exact prompt I gave it:

> Generate completely new React application with AI.
> Requirements: Project idea has to be original, fun and as non-basic as possible. The application must be fully functional, interactive, visually appealing, responsive and deployed.
> Submission:
> Deployed application link
> Github link with
> your project code
> Readme file with your project idea description and your exact prompt
> You don't have to defend this task, you will receive your point if all requirements are met.
> However I may grade +1 bonus point to selected projects that are particularly creative, fun, or impressive.
>
> https://github.com/abylau2/bonus
> Лютой проект сюда сдела очень быстро и потом версаль закинь
>
> Очень быстро сделай
