# Chalo Godda (चलो गोड्डा)

A 3D game of the real town of Godda, Jharkhand, that runs only on your computer.

## Play

Double-click `Play Chalo Godda.command`, or run `npm start`. It opens http://127.0.0.1:5190. After `npm install` no internet is needed.

On a low battery the browser itself slows the picture to 30 frames a second. Plug the computer in for 60.

| Key | Does |
| --- | --- |
| W A S D | walk, drive |
| Shift | run |
| Mouse | look |
| E | enter, buy, talk, sit in a vehicle, board a train |
| B | bag: eat, wear, look at or give away what you own |
| N | shows the way home |
| M | map: look for a name, a colony or a DIGIPIN, click a place, take a toto there |
| C | camera distance |
| H | horn |
| T | one hour later |
| X | drop the passenger |
| V | sounds only (as it starts), sounds with a speaking voice, silence |

## What there is to do

- **Drive a toto.** Passengers call, ask for a real place and pay when you get there.
- **Find any address.** The map (M) shows the town as it stands in the game, finds shops, temples, colonies and your own house by its DIGIPIN, and can send you there in a toto.
- **Go inside.** Walk through the door of a shop, office, bank, school, clinic, temple or hotel. There is no loading screen.
- **Shop.** The keeper fetches, weighs or unrolls what you buy. Food gives energy, clothes are worn, and a vehicle you buy waits on the street, also after a restart.
- **Visit people at home.** About one home in four is open by day, from a mud hut to a flat upstairs. They ask you in, make tea and tell you what is worth seeing nearby.
- **Take the train.** Trains keep the real timetable. Buy a ticket in the station hall, board at the platform and ride out along the line.
- **Live there.** You have a home near Kargil Chowk with a bed and a wardrobe, and an account at the bank. Send a postcard from the post office and the answer comes to your home.

Shops, banks and schools keep opening hours. Trains also run at night.

## What is real

| Part | Real | Typical or guessed | Invented |
| --- | --- | --- | --- |
| Town | building outlines, how high most buildings stand (to about 1.5 m, from satellite pictures of 2023), streets, the new four-lane bypass and railway bank as far as they were built in December 2026 (to about 15 m), rivers, ponds, ground height, names and places | houses built since the map was drawn are plain rectangles, lanes and junctions of the bypass, wall designs, roof edges, kinds of trees, vehicles, street lamps, power poles | nothing |
| Railway | track, platform shapes, level crossing, timetable of December 2026 | the build of the trains (WAP-7 engine, ICF and LHB coaches, DEMU, MEMU, Humsafar) follows photographs of the types, but which one runs which number is typical; fares, signals, footbridge, platform furniture | shunting between trains |
| Landmarks | every position. Looks after photographs: station front, Collectorate, Sadar Hospital, Hotel Tushtaya, the red memorial tower of 2025 at Kargil Chowk, road sign gantry, Vaishnavi Durga Mandir, Ratneshwar Nath, college gate, Muller's Tank, the mother-and-child hospital on the old Collectorate ground | the looks of the other temples, the mosque, church, jail, court, police station and post office, the measures of the tower, where on its ground the mother-and-child hospital stands, the back and sides of the station building. The lift tower and the glazed bridge beside the station gate are left out, because their exact place is not known | three small shrines at chowks |
| Shops | the shops with a name on the map, the fuel stations | what unnamed shops sell, every interior, prices, opening hours, the stalls and what lies on them | keepers and customers, names of vehicles |
| People | nobody: no face follows a real person | clothes of a winter in Jharkhand: sarees, shawls, kurtas, lungis, gamchas, monkey caps | faces, names, what they say |
| Homes | the building | mud huts and brick houses of the district, what stands in them | which homes are open, who lives there, every room |
| Addresses | names of colonies and roads, DIGIPIN | which colony a house on the edge of two belongs to | nothing: no open source has the house numbers of Godda, so the game shows none |
| Public rooms | names, the street map on the walls | every interior, fees, opening hours | people, letters, the film in the cinema |

Place names come from open map data and can be out of date. A listing is shown only when its source rates it reliable or its written address fits its spot; it is left out when the address names another part of town. It gets a signboard only when its point lies on or within 8 m of a building. Shops without a recorded name carry a sign for their trade alone (`किराना`, `मोबाइल`). `proof` in `tools/build_world.py` holds the rules, and `MOVED`, `RENAMED` and `AWAY` the corrections made by hand.

## Develop

- `npm run dev`, `npm run typecheck`, `npm run build`
- `npm run check` plays the built game in Brave and saves pictures to `shots/`. `node tools/check.mjs trains save` runs only those. Set `BROWSER_PATH` for another Chromium browser.
- `python tools/build_world.py tools/raw public/world` rebuilds the world from the map extracts (needs duckdb, numpy, pillow, pyproj, scipy, shapely).
- `python tools/heights.py tools/raw` fetches the heights and new houses again (needs rasterio too). `tools/raw/changes.json` holds the bypass and the railway bank, traced by hand from Sentinel-2 pictures of December 2026.
- The small pictures in the bag, the shops and the menu are taken from the things in the game while it runs (`src/pictures.ts`), and the map is the game seen from above (`src/atlas.ts`).
- House fronts, ground, trees, vehicles, trains, the station and its line, stalls, power poles, the tower at Kargil Chowk, people and what stands in the shops in `public/street` are made in Blender too. `python tools/blender/photos.py` fetches the photographs, scanned plants and things, and the bodies and clothes once (about 2 GB to download, not kept in git), then `blender --background --factory-startup --python tools/blender/street.py -- [ground walls plants vehicles stalls poles people rooms wares fittings machines decor sale sites trains station]` renders them. `labels.mjs`, `portraits.mjs` and `views.py` make the packets, the portraits and the framed views the shops show; the portraits are of people from the game. `--draft` is quick and rough, `--processor` helps when the graphics card has too little memory.

`src/play.ts` is the contract between the game and its parts. Each part is a folder with an `Install` function, listed in `src/features.ts`: `trains`, `civic` and `heritage` (landmarks), `shops`, `indoors` (public rooms), `homes`, and `poles`. A part teaches the game new rooms with `play.rooms.add`, and things to do with `play.uses`.

## Data credits

Surface photographs, scanned plants and things: Poly Haven (CC0). Bodies, faces, hair and some clothes: MakeHuman and its community (CC0). © OpenStreetMap contributors (ODbL). Overture Maps Foundation. Google Open Buildings and Open Buildings 2.5D Temporal (CC BY 4.0 / ODbL). Microsoft Building Footprints (ODbL). Some public places: Wikimapia contributors (CC BY-SA 3.0). Copernicus DEM GLO-30. ESA WorldCover 2021 (CC BY 4.0). Contains modified Copernicus Sentinel data 2026. Address codes: DIGIPIN by the Department of Posts, Government of India (Apache-2.0).
