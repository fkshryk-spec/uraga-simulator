# Uraga Channel Simulator

> Scope　English guide
>
> Status　Older reference. Earlier English guide. Check the current controls in the play guide.
>
> Applicable version　Unconfirmed. Previous text updated 2026-12-29.
>
> Estimates and unknowns　Ship response, coastline, depth and rule coverage.

[Ondo Seto to Kure](ONDO.md) is a northbound exercise for civilian vessels under both Ondo bridges. Choose Extras → Seto Inland Sea. The notes distinguish the historical channel dimensions from unverified present conditions. Not for navigation.

[Play the alpha in your browser](https://uraga-sim-dev.github.io/uraga-simulator/) · [日本語](README.md)

[Watch AIS](OBSERVER.md) lets you zoom from overhead to a close view and follow a ship. **World sailing** is a separate free run with a 200 m container ship. Depths, navigation rules and port details are unverified in this mode. It has no grounding, speed limit or collision checks. [Uraga scenery](URAGA-SCENERY.md) combines aerial imagery, elevation and coastal buildings.

The [16 US and European ports](PORT-TRIALS.md) are open to merchant vessels only. [Ship particulars](FLEET.md) distinguish published data from model assumptions.

Take a 200 m container ship north through the Uraga Channel into Tokyo Bay. Watch the buoys from the bridge, check the chart and allow time for the ship to turn.

**For entertainment only. Do not use for navigation.** This independent project models selected traffic rules. Depths, landmarks, lights, currents, vessel handling and traffic include estimates and omissions.

## First voyage

1. Select **EN**, keep the default ship and route, then choose **Start in Uraga**. A wide screen works best.
2. Keep right. **ROUTE 12 kt** sets a target speed. The in-game limit applies to speed through water (**STW**). Currents affect speed over ground (**SOG**).
3. Use **PORT** or **STBD** to steer left or right. Select **MID** to centre the rudder. The ship will keep turning for a while.
4. Select **Bridge** or press **C** to switch from **Aerial**. Drag horizontally to look around 360° or vertically to look up and down. The camera shifts for a clear view aft. You can still steer and adjust the engine.

Press **Space** to pause, **V** to hide the panels and **L** to resume from an earlier point. Reloading or closing the tab clears the log. Use the speaker button for ambient sound. If 3D fails, continue on the chart.

## Port rules and pilotage

Open the rules indicator to see the sources for speed limits, compulsory pilotage, traffic schemes and VTS, ship dimensions and under-keel clearance, and pilot boarding positions. Unverified items may still carry restrictions in real life. A separate [physical fit estimate](PORTS.md#入港の可否と水先人) can prevent departure if the vessel lacks depth, channel width or turning room. There is no single size limit for all overseas ports.

Eligible inbound voyages start with a pilot aboard when the boarding ground is within the simulation area. Flag H is displayed. Captions suggest a course, speed and when to consider tugs. You retain control of the helm and engine.

## Extras

Each area loads when selected under **Extras · Areas and ships**.

- **Seto Inland Sea** — The chart shows all eight designated routes. At Kurushima, follow the arrows through the middle channel with the current or the west channel against it. Wrong-channel and off-course warnings let you continue. Collision and grounding checks still apply.
- **Japan** — Approach Chiba, Yokohama or Kawasaki in inner Tokyo Bay. Cross [Irago Suido or Tsugaru Strait](IRAGO-TSUGARU.md). The 248 m, 161 m and 133 m escorts are available on Japanese routes in Extras.
- **Overseas** — Choose a civilian ship. The game explains why a ship is unavailable. A pleasure boat is recommended on the [Chao Phraya](CHAOPHRAYA.md) to Bangkok. Use the engine controls to get underway.
- **Panama Canal** — Enter the [Gatún Locks](PANAMA.md) from the Caribbean. The ship moves through the chambers automatically. **Skip** takes you to the exit of that flight. Steer across Gatún Lake, then descend through Pedro Miguel and Miraflores to the Pacific.
- **More crossings** — [Malacca and Singapore, Dover](MALACCA-DOVER.md), [Bosphorus, Dardanelles and Magellan](TURKEY-MAGELLAN.md). The Bosphorus course ends short of the Black Sea.
- **Suez Canal** — Head south from Port Said through the Great Bitter Lake toward the Gulf of Suez. Convoy movements and speed warnings are simplified.
- **Strait of Gibraltar** — Sail west from the Mediterranean toward the Atlantic through the northern traffic lane. The current is simulated. See [international route notes and sources](INTERNATIONAL.md).

- **Harbour approaches** — Explore [New York, Rotterdam, the Singapore Strait and Djibouti](HARBOURS.md). Djibouti also offers a 190 m bulk carrier. Depths and routes include estimates.
- **Japanese ports** — Practise manoeuvring in [six additional harbours](JAPAN-PORTS.md). The 144 m and 224 m ferries have estimated handling. Start beside the quay at Aomori or Hakodate, or leave East Maizuru towards Otaru as far as the bay entrance. The offshore Tsugaru crossing remains a separate course.
- **Free sailing** — Start offshore, on the approach or inside [49 overseas ports or Hirara on Miyako Island](PORTS.md). There is no finish line. Hatching on the chart indicates the limits of the simulation. Entering a restricted area or leaving the chart stops the voyage. These game boundaries do not represent maritime borders.
- **Western Black Sea and Strait of Hormuz** — [Civilian shipping scenarios](BLACKSEA-HORMUZ.md) only. This simulation does not reflect current conditions or events. Do not use it for navigation.

## Scenery and traffic

In WebGL 2, coastal scenery loads around the camera. Local building tiles include parts of Tokyo Bay and [22 western municipalities](PLATEAU.md). In Japan the renderer prioritizes GSI aerial photos and local models, with extra PLATEAU outlines where available. Other ports use the 2016 EOxCloudless mosaic and OpenStreetMap buildings. Heights, colours, quays and cargo equipment are partly estimated.

The browser requests visible tiles from GSI, EOX, OpenFreeMap and shi-works.com. The viewer and world sailing also use Mapzen elevation tiles. If detail is unavailable, built-in sailing areas keep their local terrain. See [data credits](CREDITS.md).

In sailing mode, your browser requests a snapshot from [Open Waters AIS](https://openwaters.io/ais/faq/license/) on first departure in each area. This mode uses only reports attributed to [AISHub contributors](https://www.aishub.net/). The tab reuses those initial positions. Later movement is simulated. If the request fails, **AIS unavailable · simulated traffic** appears and fictional vessels take over.

[Watch AIS](OBSERVER.md) also displays reports from other providers when their source can be credited.

Under AIS details, choose All, Nearby only (default) or Off for ship labels. Nearby only shows names and speeds for vessels within 1 nautical mile (1,852 m) and for approaching vessels with a predicted closest point of approach (CPA) of 500 m or less. Closer vessels take priority when labels overlap.

While sailing, you see tracks for the vessel selected in AIS details and for approaching vessels with a CPA of 500 m or less. Hiding labels leaves the vessels and these tracks visible. The minimap legend identifies your track, other vessels’ tracks, the 10 m depth contour and route boundaries.

Vessel labels show reported speed over ground. The default 30-minute AIS track ends at the report time. Individual tracks load in sequence within the shared request budget. Gaps are left blank. Simulated vessels have their own speed and track. Reports within 1,000 yd of your starting position appear as translucent references without collisions.

The start screen changes simulated time. Select **Past time** after departure to look up historical reports for individual vessels. Coverage varies. [Open-Meteo](https://open-meteo.com/) provides weather and sea data.

## Source and credits

For local play, keep the entire [docs](docs) folder together and open `index.html`. [Build instructions](GUIDE-ARCHIVE.md#ソースから再構築する場合) use Node.js 24 and npm.

Copyright © 2026 Uraga Simulator. Original program code is available under the [MIT License](LICENSE). The project name, logo, images and datasets are excluded. See [data credits and terms](CREDITS.md) and the [Three.js license](THREE-LICENSE.txt).
