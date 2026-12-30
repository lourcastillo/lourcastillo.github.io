---
layout: post-light-feature
title: "Hello again, world: redesigning my website after a long pause"
description: "Four years without a new article, one old theme and a game about bugs: how I brought this website back, explained in plain words."
categories: articles
date: 2026-12-30
image:
        feature: hello-again-cover.jpg
---
In July 2020, I opened this website with a post called [Hello testing world!](/articles/hello-testing-world) Its first line was: "I didn't know if I'd ever write on a website again."

I wrote a few articles. The last one was from August 2022. Then the site went quiet for more than four years.

This month I came back and redesigned it. This article is about what I found, what I changed and what I kept. If you have a blog, a portfolio or a project that you haven't opened in years, it is for you.

## Read it like a stranger

I work in software quality, so I know this exercise: before you change something, look at what is really there. I opened my own site as if I had never met its owner.

- **The home page was a list titled "Recent Posts".** The most recent one was four years old.
- **It didn't say who I was.** You had to open another page to find out.
- **The About page had stopped in time.** It said I had more than 5 years of experience. Today I have more than 11.
- **A sample page from the original theme was still public.** I never wrote it, but it was on my site.

Nothing looked broken. The pages opened and the articles could be read. The site was simply introducing someone from years ago.

**Takeaway:** a page can work perfectly and still be out of date. Check what it says, not only whether it loads.

## One question for the first screen

The old home page answered "What did I publish lately?" That is a fair question for a blog that publishes often. After a long pause, it is the worst one to put first, because the dates speak louder than the words.

So I changed the question to "Who is this, and what does she do?" Now the first screen has my profession in large letters, a short introduction and two buttons: one for the portfolio and one for the articles. The articles are still on the home page, just below.

![Three simplified sketches of the home page: a pale list of posts, a dark plum page with coral details and a game, and today's version in ink and lime with a portrait](/images/hello-again-versions.jpg)

**Takeaway:** don't build your home page around something you can't promise to do every week.

## Show the work, don't only describe it

Anyone can write "I find bugs" on a website. I wanted visitors to feel what that is like, so the home page has a small game: *Find the bug*. You read a few lines of code and pick the faulty one.

There are three rounds, and each one hides a mistake that is easy to miss:

1. **A loop that goes one step too far,** so an average comes out as "not a number".
2. **A test that forgets to wait** for the answer it is supposed to check.
3. **A list of prices sorted as text,** where 10 comes before 2.

If you choose the wrong line, the game says "That line is fine. Keep looking." If you choose the right one, it explains why. You learn something either way.

The [portfolio](/portafolio/) follows the same idea. My profile appears as a list of tests, and you can run them again.

**Takeaway:** look for one small thing your visitor can *do* that explains your work better than a paragraph.

## The first redesign was not the last

The new structure came with a dark plum background and three accent colors: coral, cyan and yellow. It was lively, and a big change from the pale page before it.

A few days later I got a new logo, and the two didn't match.

The first logo ideas were very literal. *Castillo* means castle in Spanish, so there were towers. There was also *ñandutí*, the lace from Paraguay, and the flower of the *lapacho* tree. I wanted something more modern and professional, so I chose a different path: two letters L, for Lourdes Lorena, form a frame, and the C of Castillo sits in the center. It looks like the marks that a camera or a program draws around something it has detected. For someone who looks for bugs, that felt right.

![The logo built in three steps, two letters L, a letter C and both together, next to the three colors of the site: ink, lime and white](/images/hello-again-logo.jpg)

The logo has three colors: ink, lime and white. I changed the whole site to use them, together with some softer tones of the same colors. Then I put the same portrait on the home page, on the About page and in the image that appears when someone shares a link.

**Takeaway:** if you can, decide your logo and colors before you design the pages. I did it the other way around and painted the house twice.

## What visitors don't see

Some of the work after a long pause is invisible:

- **Old parts.** A website is built with pieces made by other people, and those pieces get security fixes. Mine had 23 open alerts. Updating them closed all 23.
- **Unused code.** The old theme had left behind a set of scripts that no page was using. I removed them.
- **A check before every change.** Each time I save a change, a small program looks for passwords, very large files and common errors. It isn't perfect, but it catches problems before they are published.

I also paid attention to how the page behaves for different people. You can use the game and the menu with a keyboard. If your device is set to reduce motion, the animations stop. And the lime text on the dark background has a contrast of about 15 to 1, when the usual recommendation for normal text is at least 4.5 to 1.

**Takeaway:** start with the updates. A new design on top of old parts is only a new coat of paint.

## What I kept

It is tempting to come back and delete everything. I didn't.

**The old articles are still here.** They were written by a younger version of me, and it shows. They are part of the story.

**Their addresses didn't change.** If someone saved a link in 2020, it still opens the same article today. A new design should not break the links that other people kept.

**The foundation is the same.** The site still uses [Jekyll](https://jekyllrb.com/), a tool that turns text files into web pages, and GitHub Pages, which publishes them. Because the articles are plain text files, they moved to the new design without being written again.

**Takeaway:** keep your words separate from your design. Designs get old faster.

## If you are coming back too

- **You don't owe anyone a long explanation.** Say hello and continue.
- **Fix what is wrong before what is ugly:** outdated facts first, then security, then colors.
- **Publish before it is perfect.** This site changed several times in one week, in public.
- **Then write something new.** The redesign opened the door, but the new articles are what brought the site back.

I started with two: [one about a grocery list app](/articles/designing-lista-super-a-grocery-list-app) and [one about a fashion model's website](/articles/the-camera-is-yours-designing-a-fashion-model-website). This is the third.

In 2020, I also wrote that the whole page was "in beta phase and constant development". That is still true, and I hope it stays that way.

Hello again, world. Can you [find the bug](/)?

## Credits

Website design: Lourdes Castillo, based on a Jekyll theme by François Monniot, under the [MIT License](https://github.com/lourcastillo/lourcastillo.github.io/blob/main/LICENSE). The illustrations of earlier versions are simplified drawings, not screenshots.
