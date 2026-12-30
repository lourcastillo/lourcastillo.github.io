---
layout: post-light-feature
title: "Designing Lista Súper: what a grocery list taught me about building software"
description: "Offline mode, sync, encryption and an avocado in a hat: the design and technical decisions behind a small web app, explained in plain words."
categories: articles
date: 2026-12-29
image:
        feature: lista-super-cover.jpg
---
At home we always forget something at the supermarket. That is how Lista Súper started: a grocery list with a budget, in Spanish, that now runs on a phone, a tablet or a computer.

A shopping list sounds like a beginner's exercise. Then you ask what happens when the supermarket has no signal, when two devices change the same list, or when someone types "1.500". This article walks through those questions and the decisions behind each answer. You don't need to be a developer to follow it.

## How it began

Lista Súper is a collaboration with [psep.cl](https://www.psep.cl/). It began as an Android app. I wanted it on my iPhone and iPad, and an Android app can't be installed there, so it needed a web version.

My part was the design: what the app should look like, how it should behave, and what to change when something wasn't right.

## Why a web app

A web app opens from a link and can be added to the home screen, where it gets its own icon and opens like any other app. One version works on every device, and there is no app store in between.

There is a catch. On an iPhone, the icon on the home screen can keep its data separate from Safari. If you create a list in the browser and then install the app, your list may not be there. The app can't change how the phone works, so it tells you before you start: install first, then create your lists.

**Takeaway:** when you can't remove a limitation, explain it at the moment it matters.

## Designing a supermarket, not a form

The first version was clean and correct: a budget, a list and some checkboxes. It could have been any to-do app. I asked for a supermarket, with a character who watches what you buy.

![The same shopping list in light and dark themes, with an awning, a shelf of products, Paltita the avocado and the budget summary](/images/lista-super-themes.jpg)

Each part of the screen now has a job:

- **The shelf** shows what you still need. When you check a product, it flies into the cart.
- **The receipt** shows your budget, the planned total, what you have spent and what is left.
- **The price tags** open the price details for each product.
- **Paltita**, an avocado in a hat, follows your taps with her eyes, gives tips for choosing products and looks worried when you go over budget. *Palta* is the Chilean word for avocado. In Paraguay, where I come from, we say *aguacate*.

The playful parts sit on top of some quieter decisions. Buttons are large enough for a thumb. The theme can be light, dark or the same as your device. If you have asked your device to reduce motion, the animations stop. On a tablet, your lists and the open list appear side by side.

**Takeaway:** personality works best when it also carries information. Paltita's face tells you how your budget is doing before you read a number.

## Should the avocado use AI?

My first idea was an AI guide that knew everything about the supermarkets in Santiago. When I had to choose, I went without it. Paltita doesn't hold a conversation. She uses published prices and tips that were written in advance.

That means no cost per question, no shopping list sent to an AI provider, and no invented prices.

**Takeaway:** "Can we add AI?" and "Does this need AI?" are different questions.

## Prices you can trust

The averages come from ODEPA, the Chilean agriculture ministry's office that publishes weekly consumer prices. In the week of December 21 to 25, 2026, a kilo of lemons in Santiago cost an average of $846 pesos at the *feria*, the street market, and $1,907 at the supermarket.

![A price comparison between the street market and the supermarket on a phone, next to the tablet layout with two columns](/images/lista-super-prices.jpg)

Getting the data was only half of the work. The other half was deciding when to stay quiet:

- If you write "lemon juice", the app must not show you the price of lemons.
- If two places differ by less than 5%, it doesn't recommend either one.
- It always shows the week and the source, because an average is not the price on today's shelf.

**Takeaway:** a wrong answer that looks confident is worse than no answer.

## Small details that become bugs

In Chile, "1.500" in a price means one thousand five hundred. In a quantity, "1.500" can mean one and a half kilos. The same text has two meanings, so the app reads it according to the field you are typing in.

Another bug was a single word. "null" appeared above my lists, in the space reserved for the installation message. When there was no message to show, the app printed the word "null" instead of leaving the space empty.

The fix was simple and it was published, but I still saw "null". My device was opening the copy it had saved for offline use. The code was right and the experience was still wrong.

**Takeaway:** a fix isn't finished when it is published. It is finished when the person who reported the problem stops seeing it.

## Working without a signal

A web app can save a copy of itself on your device, using a browser feature called a service worker. The question is which version to open first: the saved one or the published one.

Opening the saved copy first is fast, but it is what kept showing me the old bug. So the app now asks for the published version first. If the network fails or takes too long, it opens the saved copy. Your lists are stored on the device, so you can keep using them either way.

**Takeaway:** test offline mode in both directions. Check that the app works without internet, and that it updates when the internet comes back.

## One list, two devices

The first version had two buttons: copy a list on one device and paste it on the other. They worked, but I expected the list to travel by itself. When a button does its job and people still misunderstand it, the design needs to change.

So the app got real sync, which raises a harder question: what if two devices change the same list while they are both offline? These are the rules:

1. **Compare item by item.** If I edit the milk and another device edits the bread, both changes survive.
2. **For the same item, the most recent change wins.**
3. **Remember what was deleted.** Without that record, an old device would bring deleted products back.
4. **Never overwrite blindly.** If another device saved first, combine both versions and try again.

**Takeaway:** the difficult part of sync isn't sending data. It is deciding what is true when two devices disagree.

## Privacy, even for a grocery list

A shopping list can say a lot about a home: what you eat, what you spend, who you live with. These decisions came from that idea:

- **Lists stay on your device** unless you turn on sync.
- **Lists are encrypted before they leave.** The online service stores text that it can't read, because the key stays on your devices.
- **Devices are linked with a temporary code.** It works once and expires after five minutes.
- **Live prices are a choice.** The app sends a product name to a supermarket's website only when you tap to search there.
- **Sync is optional.** You can also move your lists in an encrypted file, with no online copy.
- **You can erase everything** on the device from the privacy screen, and the online copy too.

**Takeaway:** the easiest data to protect is the data you never collect.

## What I would tell someone starting out

- **Pick a small, real problem.** Using the app at home shows you things that a specification won't.
- **Say what you expected, not only what failed.** Explaining that I expected the list to arrive by itself is what led to real sync.
- **Test the unhappy paths:** no signal, an old version, two devices, an empty field.
- **Know the limits of your tests.** A simulated screen catches layout problems, but it isn't a real phone in a real supermarket.

You can find Lista Súper in [my portfolio](/portafolio/#projects). And I still have one question for you: *palta* or *aguacate*? 🥑

## Copyright

Lista Súper is © 2026 [psep.cl](https://www.psep.cl/). Its design is © 2026 Lourdes Castillo. All rights reserved. This article explains the ideas behind the app for educational purposes. It doesn't grant permission to copy, modify or redistribute the app, its code or its design.

Price averages: [ODEPA](https://www.odepa.gob.cl/), Chilean Ministry of Agriculture (CC BY).
