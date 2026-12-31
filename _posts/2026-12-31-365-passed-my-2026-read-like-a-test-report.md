---
layout: post-light-feature
title: "365 passed: my 2026, read like a test report"
description: "This December, hundreds of thousands of videos start with the same sentence: “I feel like I haven’t done much this year.” A software tester has an answer for that, and it fits in a dot."
categories: articles
date: 2026-12-31 12:00:00
image:
        feature: 365-passed-cover.jpg
        alt: "Portrait of Lourdes Castillo made of points of light, rising from a field of green dots. The text says: pytest 2026, 365 passed in 31536000.00s"
---
One sentence is everywhere on Instagram this month: *I feel like I haven't done much this year.* By December 22, its audio was on about [303,000 Reels](https://chatfuel.com/blog/instagram-reels-trends-2026-12-15). After the sentence, each video shows small moments that prove the opposite.

I test software for a living, so I hear that sentence differently. In my work, having nothing to show is often the best possible result.

One thing first. As I write this, on December 31, Paraguay, my country, is living through record floods. This report counts my days, not what is happening there. If you only have a minute, use it on [two ways to help from abroad](/articles/paraguay-count-on-me-two-ways-to-help).

And here is my answer to that sentence, in 36 seconds. Below it there is a longer one, with a year you can touch.

<figure class="film">
<div class="film-wide"><video controls playsinline preload="none" width="1280" height="720" poster="/images/365-passed-film.jpg" src="/assets/365-passed-2026.mp4" aria-label="Animated film, 36 seconds, with music. The words on the screen are written below."></video></div>
<div class="film-tall"><video controls playsinline preload="none" width="720" height="1280" poster="/images/365-passed-film-tall.jpg" src="/assets/365-passed-2026-tall.mp4" aria-label="Animated film, 36 seconds, with music. The words on the screen are written below."></video></div>
<figcaption>Better with sound. Every dot is a plucked string, a nod to the Paraguayan harp.</figcaption>
</figure>

<details>
<summary>Read the words in the film</summary>
<p>I feel like I haven't done much this year. I test software. When something works, all you see is a dot. My year printed 365. So I looked inside.</p>
<p>Paraguay knocked Germany out of the World Cup. At home, a Chilean wore our shirt. Almost six months walking beside another woman in tech. This website, back after four years of silence. A grocery app, guided by an avocado in a hat. A website that hands you the camera, in 15 languages. 25 changes in one day.</p>
<p>Quiet doesn't mean nothing happened. It means nothing broke. 365 passed in 31536000.00s.</p>
</details>

## What a dot means

Testers write small programs that check other programs. When a check fails, the screen fills with explanations. When it passes, [pytest](https://docs.pytest.org/), a popular testing tool, prints this:

```
.
```

That's all. One dot. Nobody celebrates a dot, and nobody takes a screenshot of it.

I think we remember a year in the same way. The failures come with a long explanation. The good days are only punctuation.

So I ran my 2026 as a test: one day, one dot.

<figure class="yr" id="yr" data-photo="/images/365-passed-face.jpg" data-depth="/images/365-passed-depth.png">
<img src="/images/365-passed-year.jpg" width="1600" height="874" alt="The year 2026 as the output of a test run: twelve rows, from January to December, with one green dot for each of the 365 days. Fifteen dots are brighter than the rest, and most of those are in December.">
<figcaption>My portrait and my year, made of the same 146,000 points of light. The brighter dots are days with a public story.</figcaption>
</figure>

## What the public record says

I started with evidence that anyone can check: the [history of this website](https://github.com/lourcastillo/lourcastillo.github.io/commits/main). From January 1 to December 30, there was activity on 12 days. On the other 352, there is nothing.

It gets worse. Until December 21, all of that activity was security updates suggested by a robot. I only approved them.

Then comes December 29: 25 changes merged in one day, the first at 11:33 in the morning and the last at 11:37 at night.

If you judged my year by that page, you would say that I woke up nine days ago. The page isn't wrong. It is only measuring one thing.

**Takeaway:** a public record shows what was published, not what was done. Don't grade your year with a dashboard that was built for something else.

## Inside the quiet dots

**June 29.** Paraguay [knocked Germany out of the World Cup](https://www.emol.com/noticias/Deportes/2026/06/29/1204220/alemania-paraguay-mundial-dieciseisavos-victoria.html) on penalties, 4–3. I'm Paraguayan and I live in Santiago. That day, in my house, a Chilean put on our shirt. If you ask me for the most important dot of the year, it's that one.

**The second half of the year.** For almost six months, I was a mentor in a program for women in tech. It was one of the most rewarding things I did in 2026, and it left no mark on that page. What she achieved is hers to tell.

**The ordinary days.** My job, which I can't show you here. And an English course, where I moved up from level C1 to C2.

**Takeaway:** quiet doesn't mean nothing happened. It means nothing broke.

## The loud ones

In December, three things arrived almost at the same time:

- **This website** came back [after more than four years](/articles/hello-again-world-redesigning-my-website) without a new article.
- **Lista Súper** is [a grocery list app](/articles/designing-lista-super-a-grocery-list-app) guided by an avocado in a hat. It is a collaboration with [psep.cl](https://www.psep.cl/), and my part was the design.
- **A fashion model's website** [hands you the camera](/articles/the-camera-is-yours-designing-a-fashion-model-website), in 15 languages.

From the outside, it looks like a sprint. From the inside, it was a long line of dots that finally reached the end of the row.

**Takeaway:** the loud week is what people see. The quiet months are what made it possible.

## The ones I had to run again

A report without a single problem makes a tester suspicious. These are three of mine, and all of them are public:

- **The wrong folder.** On December 22, I uploaded the new design of this website as a zip file at 16:02. At 16:19, I tried again with a folder called `site-redesign (1)`. It reached the right place at 16:34, on the fourth try. The name of that folder is still in the history.
- **The word "null".** It appeared above my shopping lists. The fix was published and I still saw it, because my device was opening an old copy.
- **The paint.** I gave this whole website new colors. A few days later I had a new logo that didn't match them, so I painted it again.

In testing, this is called a *rerun*. It counts as passed, and the report says how many there were.

**Takeaway:** a rerun isn't a stain on the report. It shows that someone tried again.

## Skipped, on purpose

Test reports have one more word: *skipped*. It means that something exists and we decided not to run it here. A good tester writes down the reason:

```
SKIPPED  my employer (confidential)
SKIPPED  other people (not my story)
SKIPPED  my family (private)
SKIPPED  personal dates (security)
```

That's why there are no clients, no names and no screenshots here.

Chile's new personal data law was going to start on December 1, 2026. It was [postponed to October 15, 2027](https://www.cuatrecasas.com/es/latam/propiedad-intelectual/art/ley-posterga-proteccion-datos-personales). Good habits don't need to wait for it. Every line of this article had to answer three questions: Is it mine to tell? Is it already public? Could it hurt someone?

**Takeaway:** what you leave out is part of the work too.

## How the portrait was made

My face, the goal, the avocado and the camera are made of the same points of light. The film has 730,000 of them: 2,000 for each day of the year. The version on this page has 146,000, which is 400 per day, so that a phone can draw it.

1. **It starts with one photo,** the same one that is on my home page.
2. **An AI model estimates the depth:** how far each part of the picture is from the camera. It is an estimate from a photo that was already public, not a scan of my face.
3. **Each point gets a position and a color.** The points are soft at the edges, so together they look like a surface. The technique is called [Gaussian splatting](https://www.thefuture3d.com/blog/state-of-gaussian-splatting-2026/), and in 2026 it became one of the main ways to bring real things to 3D on the web.
4. **One rule: no point is added and none is removed.** What you see in December is made with light from January, February and March.

The two images that hold the portrait on this page weigh about 136 KB together. The rest is calculated by your own device, and nothing you do there is sent anywhere.

**Takeaway:** choose the idea first. Then look for the technology that only makes sense for that idea.

## Run your own year

You don't need 3D for this. A sheet of paper is enough:

- **Passed:** choose an ordinary week in your calendar and write down what *didn't* break.
- **Rerun:** find three things that needed another try, and what changed the second time.
- **Skipped:** decide what you won't share, and write the reason.

Then read the last line. Mine says:

```
365 passed, 3 rerun in 31536000.00s
```

That is the number of seconds in 2026. I wrote this on December 31, while the last dot was still running. If you get here after midnight in Santiago, it has passed.

Which of your quiet days would you open first?

## Credits

Idea and direction: Lourdes Castillo. The film, its music and the 3D portrait were made with Claude, an AI assistant. Depth estimated with [Depth Anything V2](https://github.com/DepthAnything/Depth-Anything-V2). The portrait is mine, and no other person appears in the images.

<script src="/assets/js/year-2026.js" defer></script>
