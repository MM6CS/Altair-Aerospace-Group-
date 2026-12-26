---
title: Orbit Planner
division: astrosoft
status: Live
order: 4
tool: orbit
image: cover.webp
summary: Work out the speed, fuel and time a spacecraft needs to move from one orbit to another.
skills: [Orbital mechanics, Mission design, Software]
---

## What it does

A spacecraft can change orbit with two engine burns. The first stretches its path into a long loop that just touches the new orbit. The second, on the far side, makes it stay there. This is called a Hohmann transfer.

Choose the start and the finish, and the tool gives you the size of each burn, the travel time and how much of the spacecraft has to be fuel.

## How we know it is right

- From 300 km up to the height of TV satellites it gives 2.426 and 1.467 km/s, which matches the textbook.
- A satellite at that height takes exactly one turn of the Earth to go round.
- Going up and coming back down cost the same.

These checks run by themselves every time the site is published.

## What it leaves out

It treats the Earth as perfectly round and the burns as instant, and it ignores the Moon and the last traces of air. That is fine for a first estimate, but not for flying a real mission.

## Next

- Split the change of tilt between the two burns, which saves a little fuel.
- Add the slow drift caused by the bulge around the Earth's middle.
