---
title: Altair Aerosoft
division: aerosoft
status: Live
order: 1
version: 1.0.2
summary: An app that designs aircraft. Tell it what the aircraft must do, and it works out the size, weight, wings, structure and engine, then draws it in 3D.
image: app.webp
image_alt: The Altair Aerosoft app showing a light aircraft design in 3D
role: Set the requirements, made the design decisions and tested the results
launch: { label: Open the app, url: aerosoft/ }
skills: [Aircraft design, Aerodynamics, Structures, Stability and control, Propulsion, Software]
---

## What it does

You type in the job: how much to carry, how fast, how far and for how long. The app suggests a type of aircraft, from a hand-launched drone to an airliner, and produces a first design. Change any number and everything else updates.

It covers the main steps of early aircraft design:

- **Size and weight.** How big the aircraft must be, and what it will weigh.
- **Wings.** A library of wing sections, plus a designer you can shape by hand.
- **Stability.** Whether it flies straight and settles after a bump.
- **Structure.** Where the spars, ribs and frames go, and whether they are strong enough.
- **Power.** An engine, or a motor, propeller and battery that suit the job.
- **Output.** A full design report, and 3D files that CAD software can open.

It runs in your browser. There is no account, and your designs never leave your computer.

## How it was made

Muhtasim set out what the app should do, decided how it should work and tested it on real design problems. An AI coding assistant wrote the code. That is how Altair works: people decide and check, and AI does the heavy lifting.

## How we know it works

- Its answers match textbook solutions for bending beams, vibrating plates, wing flutter and propellers.
- It reproduces worked examples from university aircraft design lectures.
- We compared its empty weights with 12 real aircraft, from a 21 kg drone to a C-17. It was 6% out on average and 17% at worst. The reference weights still need checking against published sources.

## What it cannot do

It is for early design. It gives a well-reasoned starting point, not proof that an aircraft is safe. Joints, landing loads and fatigue are not covered in detail, and every result needs testing and closer analysis before anyone builds or flies it.

## Next

- A cockpit layout tool, with seats, sightlines and controls.
- A wider choice of materials.
- Fuel use taken from real engines and propellers.
