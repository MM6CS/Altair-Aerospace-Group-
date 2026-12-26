---
title: "Airflow Explorer: method and checks"
division: aerosoft
type: Technical note
number: ALT-TN-001
date: 2026-12-26
order: 2
project: airflow-explorer
math: true
summary: "The mathematics behind the wing tool, how it is checked, and where it stops being true."
---

## Summary

The tool uses the Joukowski transformation to turn the known flow around a circle into the flow around a wing section. Lift found from circulation and lift found by adding up surface pressure agree to four decimal places. The drag from the same pressure sum is zero to within rounding, as it must be without friction.

## Method

A circle of radius $R$, centred at $\zeta_0 = -\varepsilon + i\kappa$, passes through the point $\zeta = 1$. The transformation

$$ z = \zeta + \frac{1}{\zeta} $$

maps it to a wing section with a sharp trailing edge at $z = 2$. The offset $\varepsilon$ sets thickness and $\kappa$ sets camber. In a stream of unit speed at angle of attack $\alpha$, the complex potential around the circle is

$$ W(\zeta) = (\zeta-\zeta_0)\,e^{-i\alpha} + \frac{R^2 e^{i\alpha}}{\zeta-\zeta_0} + \frac{i\Gamma}{2\pi}\ln(\zeta-\zeta_0) $$

The Kutta condition asks the flow to leave the trailing edge smoothly, which fixes the circulation:

$$ \Gamma = 4\pi R \sin(\alpha + \beta), \qquad \beta = \arcsin\frac{\kappa}{R} $$

Lift follows from the Kutta–Joukowski theorem. With chord $c$ measured from the outline,

$$ C_L = \frac{2\Gamma}{c} $$

Speed on the surface is $V = |dW/d\zeta| \,/\, |dz/d\zeta|$, and the pressure coefficient is $C_p = 1 - V^2$.

## The moving puffs

Each puff follows a streamline, a line along which the imaginary part of $W$ is constant. We step along it at the true local speed, using the midpoint rule with a time step of 0.03 (the stream covers one unit of length in one unit of time). Puffs on every streamline are released together, so any difference in arrival time is real.

![Air flowing past a tilted wing section, brightest above the front of the wing](airflow.webp "Figure 1. A wing section 13% thick with 3% camber, tilted by 6°. Brighter air is moving faster.")

We measured that difference for a section 12% thick with 2% camber. Air is released together one and a half chords ahead of the wing, and passes just above and just below it. The gap is how far the free stream travels while the lower air is still catching up, as a share of the chord.

| Angle | $C_L$ | Lower air arrives behind by |
|---|---|---|
| −2.3° | 0.00 | less than 1% |
| 0° | 0.27 | 10% |
| 5° | 0.87 | 32% |
| 10° | 1.46 | 53% |

With no lift the two arrive together. The more the wing lifts, the wider the gap.

## Checks

The table compares two separate routes to lift: the circulation formula, and a sum of surface pressure over 20,000 panels.

| Thickness | Camber | Angle | $C_L$ from circulation | $C_L$ from pressure |
|---|---|---|---|---|
| 12% | 0% | 4° | 0.4789 | 0.4789 |
| 12% | 0% | 8° | 0.9554 | 0.9554 |
| 12% | 2% | 0° | 0.2746 | 0.2746 |
| 12% | 2% | 4° | 0.7527 | 0.7527 |
| 15% | 4% | 4° | 1.0481 | 1.0481 |
| 15% | 4% | 8° | 1.5304 | 1.5304 |

Two more checks run with them:

- With no thickness or camber, the result matches the exact flat plate, $C_L = 2\pi\sin\alpha$.
- Drag from the pressure sum is below $10^{-8}$ in every case. Anything larger would be an error.

## Limits

The flow has no viscosity. There is no friction drag, no boundary layer, no separation and no stall. Lift slopes come out between 6.8 and 7.1 per radian for these shapes, higher than a real wing section achieves. The method also covers only Joukowski shapes, whose trailing edges are thinner than anything that can be built.

## Reproduce it

The solver is `static/js/joukowski.js` in the site's source, and the checks are in `tests/tools.test.mjs`. Run them with `node --test "tests/*.test.mjs"`.
