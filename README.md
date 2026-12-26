# Cobalt Bay

An open-city driving and crime game that runs in a web browser. Built with JavaScript and [three.js](https://threejs.org), with no game engine.

![The city by day](docs/images/city-day.jpg)

| Street level | At night |
|---|---|
| ![A street](docs/images/street.jpg) | ![The city at night](docs/images/city-night.jpg) |

## What's in it

- **A whole city:** downtown, a beach, suburbs, a freeway, an island, a wetland and hills. Traffic, weather, day and night.
- **People with a routine:** each pedestrian has needs, a personality and a memory of what they saw you do. It's plain rules and scores, no machine learning. See [docs/BRAIN.md](docs/BRAIN.md).
- **Police that react to what they know:** witnesses, a search area, and a description of you and your car.
- **Things to do:** story missions, races, bank jobs, running a business, skateboarding, a casino, a radio with DJs, and many more.
- **Keyboard and mouse, gamepad and touch.**

Everything in the city is invented: the places, the brands, the car makes and the people.

## Run it

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm run build
npm start
```

Then open http://localhost:8080. Use a computer with a graphics card; on a slow one, set Graphics to "Fast" in the settings.

## How it's put together

| Path | What it is |
|---|---|
| `src/` | The game, in numbered files that are joined in order: city, buildings, vehicles, people, missions, HUD, sound |
| `build.mjs` | Joins `src/` into one page and packs the models beside it |
| `assets/` | Textures (made by code in `tools/gentex.py`) and 3D models |
| `test/` | Automatic playtests: a script plays the game and checks what happened |
| `tools/` | Python scripts that make the textures and the people |
| `docs/` | How the pedestrians think |

### Playtests

The tests step the real game frame by frame in a browser with no screen, so the results don't depend on how fast the computer is.

```bash
npx playwright install chromium
npm run build
npm test                            # the basic check
node test/play.mjs paradeview       # any one scenario from test/scenarios.mjs
```

## How it was made

I directed the design, the features and the testing, and built it with Claude (Anthropic's AI) writing code with me. This is a clean copy of the finished game; the day-by-day history is in a private repository.

## Licence

The code is [MIT](LICENSE). The 3D models come from other people under CC BY 4.0 or CC0 and keep their own licences: see [assets/models/CREDITS.txt](assets/models/CREDITS.txt). The people are built from the MakeHuman base mesh (CC0). `vendor/n8ao` is CC0.
