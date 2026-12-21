# Moon Tonight 🌙

Tonight's moon phase in India Standard Time, a 3D moon you can spin, and a moon calendar.

**Live:** https://deeksha1502.github.io/moon-tonight/

## What it does

- Shows the current phase, how much of the moon is lit, and whether it's waxing or waning
- Gives the next full moon and new moon in IST, with a countdown
- Shows a timeline of the current lunar cycle, with each phase at its true position
- Lets you drag a 3D moon to spin it and see the far side, lit the way the sun lights it tonight
- Has a month calendar (January 1900 to December 2100) with each evening's moon and the four main phases marked
- Can show NASA's real moon image for the hour being viewed
- **Time travel:** a slider moves the whole page up to 30 days either side of now, in one-hour steps. Tap a calendar day to centre the slider on 8 pm IST that evening. "Back to now" returns to the live moon.
- **Where to look:** the moon's compass direction and height, plus moonrise and moonset, from the place set in `src/location.ts`
- **Distance and size:** how far away the moon is, how big it looks compared with average, and a Supermoon or Micromoon badge on close or far full moons

Everything is calculated in the browser. There's no backend and no API key.

### Using the slider

- Drag it, or focus it and use the keyboard: arrow keys move one hour, Page Up and Page Down move one day, Home returns to the centre.
- Moving the slider freezes the page on that moment. Only "Back to now" goes back to the live moon.
- While you drag, the 3D moon updates every frame; the text updates at most every 100 ms.
- The 3D moon's size follows its distance (drawn up to about 7% bigger than average when closest, and about 5% smaller when farthest; it never grows past the frame).

## How the moon maths works

All formulas are from Jean Meeus, *Astronomical Algorithms*, written out in TypeScript with no libraries.

| What | Where | Meeus chapter |
|---|---|---|
| Phase times (new, quarters, full) | `src/astro/phases.ts` | 48, 49 |
| Moon's position and distance | `src/astro/position.ts` | 47 |
| Tilt of Earth's axis and its wobble | `src/astro/position.ts` | 22 |
| Sidereal time (which stars are overhead) | `src/astro/sky.ts` | 12 |
| Sun's position | `src/astro/sky.ts` | 25 |
| Moon's direction and height from a place, with parallax | `src/astro/sky.ts` | 40 |
| Moonrise and moonset | `src/astro/riseSet.ts` | sampled and bisected (see below) |

**Parallax.** The moon is close enough that its position against the stars shifts by up to about 1° depending on where you stand on Earth, so the page corrects for the observer's position rather than using Earth's centre.

**Refraction.** Air bends light, lifting objects near the horizon. The height shown on the page includes it (Bennett's formula), but only when the moon's true height is above −1°. Below that, the formula stops making sense and the true height is used.

**The horizon rule.** The moon counts as risen when its *centre* is 0.83° below the flat horizon. That is about 0.57° for air bending the light plus about 0.26° for half the moon's width, so the top edge appears on the horizon. Because this rule already includes the air bending, moonrise and moonset use the true height *without* refraction. Using the refracted height as well would count it twice. Rise and set are found by sampling the moon's height every 10 minutes across the IST day, then halving each crossing down to under 20 seconds.

**Supermoon and Micromoon.** A full moon is a Supermoon if the moon is closer than 360,000 km at the exact full-moon moment, and a Micromoon if it is farther than 405,000 km. Distance is measured from Earth's centre. Other lists use looser definitions, so some dates may differ from them.

**Time zone.** IST is a fixed UTC+5:30 everywhere. (The browser's own "Asia/Kolkata" zone carries India's old offsets, such as +5:21 in 1900 and +6:30 in 1943, which would show the wrong clock time on old dates.)

### How accuracy is tested

Every check compares our code with [Astronomy Engine](https://github.com/cosinekitty/astronomy), a high-precision reference library. It is a dev dependency used only by the tests; the site itself ships none of it.

| Check | Test | Allowed | Measured when written |
|---|---|---|---|
| Phase times, 2026 to 2027 | `src/astro/phases.test.ts` | 2 minutes | about 45 seconds |
| Moon distance, hourly, 2026 to 2027 | `src/astro/position.test.ts` | 500 km | about 20 km |
| Moon right ascension and declination | `src/astro/position.test.ts` | 0.05° | passes |
| Moon height and direction, hourly, 2026 to 2027 | `src/astro/sky.test.ts` | 0.5° | height 0.003° without air bending |
| Sun's height, hourly, 2026 | `src/astro/sky.test.ts` | 0.3° | passes |
| Moonrise and moonset, every day of 2026 | `src/astro/riseSet.test.ts` | 2 minutes | about 15 seconds, with the same no-rise and no-set days |
| Supermoon or Micromoon label, every full moon 2026 to 2027 | `src/ui/distance.test.ts` | exact match | all match |

Notes on what the tests do and don't prove:

- The height test compares the true height at every hour. It compares the *refracted* height only where our refraction rule applies (true height above −1°), because the reference library scales its refraction by depth below that, which isn't physical.
- The closest call for a Supermoon or Micromoon label in 2026 and 2027 is 17 August 2027, a Micromoon by 69 km. Our distance is good to about 20 km, so no label depends on maths error. The test checks that every full moon is at least 40 km from a threshold.
- **Far ends of the calendar.** The phase maths assumes Earth's rotation is 69 seconds behind the atomic clock, which is right for today. Spot checks of 1900 and 2100 against the reference show phase times within about 2 minutes (116 s and 106 s), distance within 15 km and height within 0.02°.
- Everything is calculated at sea level. Bangalore is about 920 m up; at that height the difference is far smaller than the accuracy above.

## Changing the place

The sky is calculated for one place, set in `src/location.ts` (name, latitude, longitude). It is the only file that names a place. Times are always shown in IST.

## Tech

- TypeScript (strict mode) and Vite
- three.js for the 3D globe. Its surface (seas, craters and Tycho's rays) is generated in code; there are no image textures.
- Canvas 2D for the calendar moons and the twinkling stars
- Vitest for tests
- GitHub Actions deploys to GitHub Pages on every push to `main`

## Project structure

```
src/
  location.ts           the place the sky is calculated for
  state.ts              the shared "viewing time" (live or fixed) the page draws from
  time.ts               IST formatting helpers
  throttle.ts           limits how often something runs while dragging
  main.ts               wires it all together
  astro/phases.ts       moon phase maths (Meeus ch. 48-49)
  astro/position.ts     moon's position and distance, tilt of the axis (ch. 47, 22)
  astro/sky.ts          direction and height from a place, sun, refraction (ch. 12, 25, 40)
  astro/riseSet.ts      moonrise and moonset
  render/moonArt.ts     2D moon painter (calendar + fallback)
  render/globe.ts       3D globe with drag-to-spin (three.js)
  render/stars.ts       twinkling star background
  render/noise.ts       noise helpers for the moon surface
  render/features.ts    real seas and craters, positioned on the disc
  ui/hero.ts            phase, meaning, cycle timeline, next full/new moon
  ui/sky.ts             "In the sky": compass dial, height arc, rise and set
  ui/distance.ts        distance, apparent size, Supermoon and Micromoon
  ui/slider.ts          the time-travel slider
  ui/calendar.ts        month calendar
  ui/nasaPhoto.ts       optional NASA hourly photo
```

Each `*.test.ts` file sits next to the code it checks.

## Run it locally

```bash
npm install
npm run dev        # start a local server
npm test           # check the maths against the reference library
npm run build      # type-check and build into dist/
```

## Yearly upkeep

NASA publishes a new hourly moon image set each year. When the next year's set is out, add its id to `SVS_IDS` in `src/ui/nasaPhoto.ts`. Until then, the photo button stays hidden, both for the live moon (which falls back to NASA's API when it can) and for any date in a year without a set.

## Credits

Moon images: [NASA Scientific Visualization Studio](https://svs.gsfc.nasa.gov/gallery/moonphase/).
