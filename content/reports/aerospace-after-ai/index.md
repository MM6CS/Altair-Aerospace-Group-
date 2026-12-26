---
title: "Aerospace after AI"
division: aerosoft
type: Article
date: 2026-12-26
order: 1
summary: "How much engineering AI will do, what will be left for people, and what a small aerospace company should do now."
---

## The short answer

AI will do most of the hours. People will still carry the responsibility.

Drawing, calculating, running simulations and writing reports are getting cheap. Deciding what to build, testing real hardware and signing to say it is safe are not.

Aerospace companies used to be limited by how much analysis they could afford. Soon they will be limited by how much they can prove. Altair is being built around proof.

## What has already happened

**AI can improve an aircraft from a written request.** In a November 2026 paper, Ping He and colleagues at Iowa State University describe [AI agents that improve wings and whole aircraft](https://arxiv.org/abs/2612.39850) for a few cents a task. They keep the AI on a short lead, with narrow jobs and reviews at each step.

**Software can design a rocket engine from a list of requirements.** In December 2025, LEAP 71 [said it had test-fired two engines](https://3dprintingindustry.com/news/leap-71-tests-ai-generated-20-kn-methalox-rocket-engines-247520/) less than three weeks after setting the requirements. These are the company's own figures. The software follows written engineering rules. It is not a chatbot.

**Most companies are still at the start.** In a [2026 survey of 200 aerospace and defence organisations](https://www.sogeti.com/wp-content/uploads/sites/3/2026/08/Final-Web-Version-Report-Aerospace-Defense.pdf), only 8% were using AI agents on a large scale.

## The catch: who checks?

The most useful result of the year for us is a failure. The authors of [CFD Forge](https://arxiv.org/abs/2610.14104) gave an AI 13 airflow simulations that had faults which could be caught. Judging on its own, it accepted 12 of them. When fixed checks made the decision, none got through.

The two set-ups also used different prompts, so this is one study, not a law. But we agree with its lesson. Let AI do the open-ended work, and let something that can't be talked round decide what passes.

## How much of the work will AI do?

These are our own estimates of the share of engineering hours that AI could do. Nobody has measured this well, so allow 15 points either way.

<div class="key"><span class="now">Today</span><span>2035</span></div>
<table class="stages">
<thead><tr><th>Stage</th><th>Share of hours, 0 to 100%</th><th>Today to 2035</th><th>What stays with people</th></tr></thead>
<tbody>
<tr><td><b>Deciding what to build</b></td><td><div class="span" aria-hidden="true"><i style="left: 10%; width: 20%"></i><b class="now" style="left: 10%"></b><b style="left: 30%"></b></div></td><td class="num">10% to 30%</td><td>Choosing what is worth building, and for whom</td></tr>
<tr><td><b>First sketches and sizing</b></td><td><div class="span" aria-hidden="true"><i style="left: 25%; width: 55%"></i><b class="now" style="left: 25%"></b><b style="left: 80%"></b></div></td><td class="num">25% to 80%</td><td>Choosing the compromise and defending it</td></tr>
<tr><td><b>Airflow and strength calculations</b></td><td><div class="span" aria-hidden="true"><i style="left: 20%; width: 65%"></i><b class="now" style="left: 20%"></b><b style="left: 85%"></b></div></td><td class="num">20% to 85%</td><td>Knowing when the computer model doesn't apply</td></tr>
<tr><td><b>Detailed design and drawings</b></td><td><div class="span" aria-hidden="true"><i style="left: 15%; width: 60%"></i><b class="now" style="left: 15%"></b><b style="left: 75%"></b></div></td><td class="num">15% to 75%</td><td>Odd cases, and anything new</td></tr>
<tr><td><b>Planning how to make it</b></td><td><div class="span" aria-hidden="true"><i style="left: 15%; width: 45%"></i><b class="now" style="left: 15%"></b><b style="left: 60%"></b></div></td><td class="num">15% to 60%</td><td>What the machine and the material will really do</td></tr>
<tr><td><b>Testing</b></td><td><div class="span" aria-hidden="true"><i style="left: 10%; width: 25%"></i><b class="now" style="left: 10%"></b><b style="left: 35%"></b></div></td><td class="num">10% to 35%</td><td>Building, measuring and breaking real hardware</td></tr>
<tr><td><b>Proving it is safe</b></td><td><div class="span" aria-hidden="true"><i style="left: 10%; width: 35%"></i><b class="now" style="left: 10%"></b><b style="left: 45%"></b></div></td><td class="num">10% to 45%</td><td>Making the case, and answering for it</td></tr>
<tr><td><b>Flying and maintaining it</b></td><td><div class="span" aria-hidden="true"><i style="left: 20%; width: 45%"></i><b class="now" style="left: 20%"></b><b style="left: 65%"></b></div></td><td class="num">20% to 65%</td><td>The decision to fly</td></tr>
</tbody>
</table>

The middle moves most, because that work is done on a computer and can be checked by one. The two ends move least. One is a judgement about people, and the other is contact with the real world.

## What will engineers do?

- **Ask the right question.** A perfect answer to the wrong question is still a bad aircraft.
- **Decide what counts as proof.** Which tests, how much margin, and what would show we were wrong.
- **Work with real hardware.** AI learns from data, and new data comes from wind tunnels, test stands and flights.
- **Answer for the result.** When something fails, a person has to explain what was known and why it was accepted.

The same survey points this way. 65% of organisations expect engineers to spend more time defining what AI should do, and 63% expect more time checking its work.

## What should a start-up do now?

1. **Build the checker first.** Design software will soon be everywhere. Trusted, automatic checking will not.
2. **Own some real data.** A small wind tunnel or a model aircraft with sensors gives you measurements nobody else has.
3. **Write requirements as numbers.** Then every answer can be traced back to what was asked for.
4. **Start where the rules are lighter.** Drones, light aircraft and engineering software come before airliners.
5. **Stay small and spend the savings on tests.**
6. **Publish what went wrong.** Anyone can show a good result. An honest record is much harder to copy.

## What we are doing about it

[Altair Aerosoft](../../projects/altair-aerosoft/) designs whole aircraft and compares its answers with known ones. [Airflow Explorer](../../projects/airflow-explorer/) solves one problem exactly, so other tools can be marked against it. Our [competition aircraft](../../projects/light-aircraft-competition/) is the first full test of both.

## What would change our minds

- An AI that catches faults it has never seen as reliably as fixed checks do.
- A regulator that accepts a safety case with no person's name on it.
- AI models that stay accurate on aircraft unlike the ones they learned from. The authors of [HiLiftAeroML](https://arxiv.org/abs/2605.19565), a set of 1,800 detailed simulations, say this is still much harder.
