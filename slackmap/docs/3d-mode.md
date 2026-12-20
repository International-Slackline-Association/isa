---
type: explanation
title: "3D mode"
description: "Why SlackMap's 3D view, drawing tool and terrain are built the way they are: Mapbox, three.js, drawing in 2D and 3D, Mapterhorn terrain and our cache, aerial photos, measured line numbers, where 3D is offered, and what is not decided."
---

# 3D mode

## Why it exists

Visits are rare. The goal is to make SlackMap a habit: a good UI, simple and fast access. Most 3D use is expected in the mountains, not at established spots near cities, so terrain detail matters less than the experience; this is an assumption, not checked. Inspired by Find-a-Line, a slackliner's tool that finds possible highlines from elevation data: we take inspiration and data sources from it, not the tool.

Creating and editing lines is where the design is really tested. Lines were placed by rough estimate, anchors sometimes 200 m off; seeing the line and its profile in 3D lets people place it much better.

## Decided

- **Classic browsing stays on Mapbox.** At SlackMap's traffic it costs nothing, and its satellite, search and world map stay.
- **three.js, for customization, not looks.** The same data looked the same in Mapbox and three.js. The reason is what people should do in 3D: draw and create lines, level the anchors, see the line in the air, edit them. Mapbox's drawing tools can't give that experience.
- **Hand-written three.js, no map toolkit on top.** Tested against Giro3D on the same spot: it matched the sharpness only after tuning, was slower to sharpen (8 s against 2 s), and took 2–3× the frame time and twice the data.
- **One drawing tool of our own, in 2D and 3D.** Mapbox Draw was never good enough, so drawing is fully ours and there is one way of drawing. The data stays 2D, positions on the map; 3D only drapes it on the terrain. No feature type is special-cased: whatever guides need, spots get for free.
- **Desktop draws next to the form, phones draw as the first of two steps.** Each screen has one clear way out.
- **Drawing helpers only warn;** nothing blocks saving. Anchors stay where people put them: a hint suggests higher ground nearby, never automatic snapping.
- **A saved line's measured numbers are calculated on the server and always flagged as estimated,** never as user-submitted data. No "lowest clearance": it means nothing to people.
- **Fixing existing lines is up to their people.** If they care, they edit them; we don't correct old data.
- **3D is offered only where the terrain is sharp,** read from the terrain data itself; no country list.
- **Terrain from Mapterhorn tiles, on demand.** One source for the whole world, no waiting for anything to be prepared. Browsers get it through our own cache in front of Mapterhorn's free server, nothing pre-downloaded: hosting the terrain ourselves costs far more than SlackMap's budget. Mapterhorn allows it but promises nothing; if it limits or closes, the cache points at a self-hosted extract of the regions people use, and nothing may foreclose that switch.
- **Aerial photos: open national photos where they exist, Mapbox satellite only as the fallback.** It keeps Mapbox inside its free tier, and where data is weak the photo matters more than the terrain.
- **Nothing depends on Can running it.** Any processing, measuring lines or preparing data, runs automatically in AWS, cheaply, just in time.

Not doing: a search engine that finds possible highlines. Not needed.

## Learned from the prototypes

- The data makes the picture, not the renderer: 1 m terrain plus sharp aerial photos.
- Tree and building heights barely change the look.
- Aerial photos can't show cliff faces; vertical walls look stretched.
- Free roaming downloads a lot: about 100 MB in a few minutes.

## Not decided

- Mapbox: whether its terms allow satellite in our renderer, and guarding its cost. Accepted for now, to check later; usage alarms exist.
- Scoring terrain for highline potential.
