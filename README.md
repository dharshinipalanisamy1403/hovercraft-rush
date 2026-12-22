# Hovercraft Rush

A polished 2D HTML5 Canvas arcade racing game where you pilot a futuristic hovercraft through narrow neon obstacle lanes toward the finish gate.

## Features
- **Two Playable Levels:**
  - **Level 1 — Training Sector:** Beginner-friendly course with no time pressure (stopwatch counts up), static narrow gates, chicanes, split lanes, and plasma slalom pylons.
  - **Level 2 — Velocity Gauntlet:** High-speed timed challenge (55s countdown) featuring moving horizontal barrier drones on laser rails and oscillating pinch gates.
- **Hovercraft Physics & Polish:** Smooth lateral steering, drift damping, banking tilt, thruster particle flames, guardrail sparks, screen shake, and Web Audio API synth sound effects.
- **Scoring & Hazards:** 3 Hull Shield pips with brief recovery invulnerability, Energy Orbs, Turbo Boost Pads, clean-pass combos (up to x5), and localStorage best score tracking.
- **Responsive Controls:** Works seamlessly on desktop and mobile with keyboard, multi-touch on-screen buttons, and direct canvas touch-drag steering.

## Controls
| Action | Keyboard | Mobile / Touch |
| --- | --- | --- |
| Steer Left / Right | ArrowLeft / ArrowRight or A / D | LEFT / RIGHT buttons or drag on track |
| Boost / Accelerate | ArrowUp or W | BOOST button |
| Brake / Slow | ArrowDown or S | BRAKE button |
| Pause / Resume | P or Escape | Pause (\|\|) button |

## Project Files
- index.html — Game frame, HUD, Start/Pause/Win/Lose overlays, and touch control dock
- style.css — Neon theme, HUD styling, glassmorphic cards, and responsive layout
- script.js — Canvas game engine, physics, level generator, collision detection, and audio synthesizer

## Run Locally
Open index.html in any modern browser or serve the folder with a static HTTP server.