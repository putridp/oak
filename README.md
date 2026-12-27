# The long acorn

An oak, growing in real time since 18:18 UTC on 25 December 2026, at 52.5° N, 0° E.

See it at https://putridp.github.io/oak/

It grows no faster than a real oak, under the real sky and weather of its place, and nobody knows in advance what shape it will take. "About and credits", at the bottom of the page, explains it in plain words.

Drag to turn, pinch or scroll to zoom, and double tap or double click to go back.

## Looking back and forward

Add a date to the address:

- `https://putridp.github.io/oak/#2027-05-20` is that day, in the late afternoon
- `https://putridp.github.io/oak/#2027-05-20-0630` is that day at 06:30 UTC

A date that has passed shows what happened. A date still to come shows one possible oak, and a different one each time.

## How it works

The rules of growth are in `index.html`. What they lack is chance. Five times a year (noon UTC on 1 April, May, June, July and November) the tree takes a random number from [drand](https://drand.love), a public service. No one can know a number before its moment. One more number each midnight decides which animals come by. The same numbers always give the same oak.

## One thing leads to another

Each year follows from the one before, using the same public numbers and the measured winters. Voles feed owls, hard winters thin the small birds, a glut of acorns brings jays, and the acorns they forget come up as young oaks. One robin holds the field at a time, with its own small mark, until another takes over. The oak itself is protected: nothing in the field can kill it.

## Wet and dry

The soil keeps an account of its water, day by day over the last twenty months: rain and melted snow in, and what the sun and the grass take out. In a long dry spell the grass turns to straw, first on the higher ground and last in the furrows, and comes back a few weeks after good rain. Water the soil cannot hold goes down to a water table, which rises through the winter and falls over weeks. The hollow near the oak fills from the rain, the wet ground and the water table. It leaves mud as it shrinks, cracks when it dries, goes green in warm weather and freezes in real cold. None of this affects the oak's growth.

Grass length is worked out in the same daily account, from warmth, light and water, less what withers, is grazed or is mown. Weeds follow from it:

- **Creeping thistle** spreads in patches where sheep graze round it, and mowing wears it out. Its seed brings goldfinches.
- **Dock** comes up in the mud the hollow leaves.
- **Nettle** stands where the soil is rich, and dies back after frost.
- **Ragwort** seeds into the gaps left by a dry summer, spends a year as a rosette, then flowers and dies. In some years cinnabar moth caterpillars strip it.

## The record

A daily job (`.github/workflows/keep-the-record.yml`) saves these in the `record` folder:

| File | What it holds |
|---|---|
| `turns.json` | The numbers that shape the tree: round, number, signature |
| `days-YYYY.json` | The daily numbers, in the same form |
| `weather-YYYY.json` | Each day's weather, hour by hour (UTC): temperature °C, precipitation mm, snowfall cm, snow depth m, cloud %, visibility m, wind km/h |
| `climate.json` | Each year's monthly mean temperature, rainfall and days counted |

Nothing already saved is changed, except that the present year in `climate.json` fills in as it goes. Each number is the SHA-256 hash of its signature, and the signature can be checked against drand's quicknet public key.

**If the job stops**, the page will say so. Open the Actions tab, choose "Keep the record", press "Enable workflow", then "Run workflow". It collects every day it missed.

## Keeping it alive

Everything needed is in this folder. To move the oak, copy the whole folder to any web server. If the growing rules in `index.html` are ever changed, leave alone whatever decides the tree's shape, or its past will change too.

## Credits

Weather: [Open-Meteo](https://open-meteo.com) (CC BY 4.0). Chance: drand and the League of Entropy. Sky: [Astronomy Engine](https://github.com/cosinekitty/astronomy) (MIT) and star data from [d3-celestial](https://github.com/ofrohn/d3-celestial) (BSD 3-Clause). Lettering: Alegreya Sans (SIL Open Font License).
