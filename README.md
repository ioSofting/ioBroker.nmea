![Logo](admin/nmea.png)
# ioBroker.nmea
This adapter allows connecting ioBroker to NMEA-2000 yacht bus.

**This adapter uses Sentry libraries to automatically report exceptions and code errors to the developers.**
For more details and for information how to disable the error reporting, see [Sentry-Plugin Documentation](https://github.com/ioBroker/plugin-sentry#plugin-sentry)!
Sentry reporting is used starting with js-controller 3.0.

To use this adapter, you need a hardware that can read NMEA-2000 bus and convert it to the serial port:
- [Actisense NGT-1 (USB)](https://actisense.com/products/ngt-1-nmea-2000-to-pc-interface/)
- [Actisense NGX1-USB (USB)](https://actisense.com/products/nmea-2000-gateway-ngx-1/)
- or [Raspberry PI with PiCAN-M](https://www.skpang.co.uk/collections/hats/products/copy-of-pican-m-with-can-bus-micro-c-and-rs422-connector-no-smps)
- [Yacht Devices YDWG-02/03](https://www.yachtd.com/products/wifi_gateway.html)
- [Yacht Devices YDEN-02/03](https://www.yachtd.com/products/ethernet_gateway.html)
- or an [Orca Core](https://getorca.com/orca-core), over the network and only for reading, see [below](#orca-core)

PiCAN-M could work with Raspberry 4 and [5](https://copperhilltech.com/blog/testing-pican-can-bus-hats-with-the-raspberry-pi-5/).

![Widgets](img/widgetExamples.png)

The widget "NMEA Complex" four times in one vis-2 view, every instance shows one display: wind, compass,
rudder and autopilot.

![vis-2 widgets: wind, compass, rudder, autopilot](img/vis2-widget-instruments.png)

[YouTube explanation](https://youtu.be/flp_-mypbRU?si=k0lp95OukQ88LBxj)

## How to use it on Raspberry PI with PiCAN-M

The PiCAN M is a compact add-on board designed for the Raspberry Pi 3/4.
It enables the connection of both NMEA2000 and NMEA0183 networks to a Raspberry Pi.
The board can be powered through an external 12V source.
Additionally, it offers the option to power the Raspberry Pi directly via the NMEA2000 bus when used with the PiCAN-M board.

**The PiCAN-M lacks appropriate protection against reverse polarity for the 12V supply voltage. When operated externally at 12V, it is necessary to include a 1A fuse in the power supply line.**

Because of the high requirements of Raspberry Pi to power supply, we suggest powering the Raspberry PI from the external power source (at least 3A).
Power over NMEA2000 and over USB could function in parallel without a problem.

### Installation
See chapter 3 in [PiCAN-M User Guide](img/pican-m_UGB_10.pdf) for more details, but here is a short summary:

Edit file `/boot/config.txt` (with `sudo nano /boot/config.txt`) and add the following lines to the end of the file:
```
enable_uart=1
dtparam=i2c_arm=on
dtparam=spi=on
dtoverlay=mcp2515-can0,oscillator=16000000,interrupt=25 
```

Disable outputs on the UART console: 
- start in CLI `sudo raspi-config`
- go to `3 Interface Options`
- go ot `I5 Serial Port`
- Disable `shell accessible over serial` and `serial port hardware enabled`
- Exit from `raspi-config` and reboot

Install can-utils
```shell
sudo apt-get install can-utils
```

## Actisense NGT-1
Actisense NGT-1 is visible on Windows or Linux without any additional drivers. It is visible as a serial port 'COMn' (Windows) or ttyN(on linux).

## YDEN, YDWG
Enable server N2 with TCP protocol and bidirectional mode.

![YDWG](img/yacht-devices.png)

UDP could work too, but the gateway sends the data into the network continuously, so the bus could be overloaded.

## Orca Core
The adapter reads an Orca Core over the network, in one of two ways:
- as the only source: choose *Orca Core* as hardware type;
- beside a gateway: enable *Also read an Orca Core*. The gateway has priority, and from the Orca Core comes only what the gateway does
  not deliver for 10 seconds: a single value, a ship, or everything if the gateway fails.

The Orca Core must be in the same network as ioBroker. Without an address in the settings the adapter looks for it (mDNS); if it is not
found, e.g. in another subnet, enter its IP address. The state `info.orcaCore` shows if it is connected.

These data are used: position, satellites, course and speed over ground, heading, variation, rate of turn, heel and pitch, wind, depth,
speed through water, water temperature, rudder, batteries, date and time, way to the waypoint, and the AIS targets with their details.
They get into the same states as the ones of a gateway, so the widgets, the chart plotter, the anchor alarm and the track work with them.
If several devices deliver the same value, the one calculated by the Orca Core is taken.

- **The adapter only reads.** The autopilot, the media player and the own values for the bus (page "Simulate") need a gateway.
- **At anchor** the Orca Core may hold its position although the boat moves, until it is about 10 m away. The anchor alarm then comes later:
  prefer the position of a gateway or an auxiliary position.
- Orca documents no interface. It is known from the projects [signalk-orca-core](https://github.com/trondhindenes/signalk-orca-core) by
  Trond Hindenes and [OrcaCore2-AnchorWatch](https://github.com/tvangaalen/OrcaCore2-AnchorWatch) by tvangaalen, and an update of
  the Orca Core may change it. Values that the adapter does not know are in the log with the level `debug`.

## Todo
- Encode code
- AIS
- find out why sent data from address 100
- Integration of [iKonvert NMEA 2000](https://digitalyachtamerica.com/product/ikonvert-usb/)
- Integration of [Shipmodul MiniPlex-3-N2K](https://www.shipmodul.com/products.html)

## Data simulation
You can feed the data from external sensors to the NMEA2000 bus.
Actually, you can only simulate environmental data, like temperature, humidity, pressure.

With the flag `Combined environment` you can define the PGN number which will be used for temperature, humidity and pressure:
- If you unselect the flag `Combined environment`, so for the temperature will be used PGN 130314, for humidity PGN 130313 and for pressure PGN 130314.
- If you select the flag `Combined environment`, so all three values will be sent in PGN 130311 together with other possible environmental values.

## Time zone
There is a possibility to set the time zone from GPS coordinates.
For this the according option must be enabled in the adapter settings and allowed for `iobroker` user the command execution:
`sudo visudo`

```
iobroker ALL=(ALL) timedatectl set-timezone
```

## Autopilot
Actually, only one autopilot is supported: Raymarine

The development of Simrad/navico/B&G is not completed yet.

### Is it switched on?
`autoPilot.available` is `true` while the autopilot sends and can steer. The compass of a Raymarine Evolution autopilot gets
its power from the bus and goes on with "Standby" while the drive is switched off. nmea recognizes this by the angle of the
rudder, which is missing then. While the bus is silent, the state keeps its last value.

### Wind datum display
For Raymarine units that publish the "Pilot Wind Datum" (PGN 65345), the adapter stores the
raw angle in radians under `seatalkPilotWindDatum.windDatum` (this is the canonical value the
autopilot reads back when you change the wind angle, so it must stay in radians).

In addition, a read-only convenience state `seatalkPilotWindDatum.windDatumDisplay` is created.
It shows the angle exactly the way the Raymarine pilot head does:
- `0…180°` → starboard, `180…360°` → port,
- each as a `≤180°` value plus a language-dependent side letter (e.g. a datum of `230°`
  is shown as `130°P` in English and `130°B` in German). `0°` (dead ahead) and `180°`
  (dead astern) carry no side letter.

Use `windDatumDisplay` for visualization and `windDatum` for calculations/automation.

## Web components
Besides the vis-2 widgets and the devices widgets, the adapter offers web components for Aura and other hosts
(`common.webComponents`, `admin/webcomponents/`). Each one is a single module and shows the same as its native widget;
the chart plotter exists only as a web component:

| Tag | Shows | Settings |
|-----|-------|----------|
| `iob-nmea-wind` | Wind instrument: apparent and true wind, heading, COG, set and drift, AWS, TWS, STW, SOG | instance, wind shift history, close-hauled zone, speed unit, sail trim |
| `iob-nmea-history-chart` | Live chart of a state with min/avg/max lines, filled from the default history instance | state, label, unit, time window, Y-axis, lines, decimals, color |
| `iob-nmea-autopilot` | Autopilot mode, locked heading, rudder and the buttons to steer (large changes ask for confirmation) | instance, AWA, rudder bar |
| `iob-nmea-ais-radar` | AIS targets around the own boat on a sea chart, with trails and COG vectors | instance, range, hide after, vectors, course up, own MMSI |
| `iob-nmea-anchor-position` | Anchor, boat, swing circle, track and anchor alarm on a map; the dialog sets the anchor and the alarm | instance, anchor/boat position states, chain length, depth at drop, map style |
| `iob-nmea-chart-plotter` | Sea chart with depths, sea marks, route, track and AIS targets, and beside it depth, speed, course, wind or autopilot, rudder and the way to the waypoint | instance, range, map or own chart, safety depth, layers, CPA/TCPA, vectors, track, wind or autopilot, course up, night colors |
| `iob-nmea-instrument` | Up to four values as on a marine instrument, one at a time | per value: state, name, unit, digits, color, plus sign, change flash |
| `iob-nmea-compass` | Compass with course over ground, true wind direction and rudder (the "Navigation" window of the vis-2 widget "Complex") | instance, rudder |
| `iob-nmea-rudder` | Rudder angle indicator that zooms in on small angles (the "Rudder" window of the vis-2 widget "Complex") | instance, full range, zoom threshold, hysteresis |

### Chart plotter
`iob-nmea-chart-plotter` is made for a page of its own, e.g. on a tablet at the helm; a button shows it on the full screen.
**It is not for navigation**: it does not replace official charts and a proper look-out.

- **Chart**: OpenStreetMap or satellite, the depths as colored areas ([EMODnet Bathymetry](https://emodnet.ec.europa.eu/en/bathymetry),
  only the seas of Europe, grid of about 115 m) and the sea marks of [OpenSeaMap](https://www.openseamap.org). The darkest
  blue is shallower than the *safety depth*, the next colors end at 2, 4 and 8 times of it. Without a safety depth in the
  settings of the component it is the draft of the boat plus 1 m, or 3 m if the draft is unknown.
- **Satellite**: the pictures of Esri, Bing or Google, chosen in the menu below *Satellite* (or in the settings). They come
  through the adapter, which keeps every picture it loaded in its data folder (`satellite/<source>/<z>/<x>/<y>`): all
  devices on board share them, and an area that was looked at once is there without internet too. There is no size limit
  and no expiry; to get newer pictures, delete the folder of a source. Bing and Google are asked without an API key, which
  their terms do not allow. With an older adapter the pictures come from the internet as before.
- **Own chart**: the URL of tiles (`{z}`, `{x}`, `{y}`, or `{-y}` for TMS) or of a WMS (`{bbox}`, EPSG:3857) replaces the map, e.g.
  a tile server on board, which works without internet, or an official chart like the one of Norway:
  `https://cache.kartverket.no/v1/wmts/1.0.0/sjokartraster/default/webmercator/{z}/{y}/{x}.png`
- **Follow the boat**: the chart keeps the boat in the middle (with the course up a bit lower, to show more of what is ahead).
  Moving the chart with a finger, the mouse or the arrow keys stops that, and the chart stays where it was moved to. The button with
  the target, or moving the boat back into the middle of the chart, lets it follow the boat again. The button is lit while it follows.
- **Collision warning**: a ship that comes closer than *CPA* within *TCPA* turns red and is named above the chart, the most
  urgent first. It is calculated from course and speed of both ships and is only shown while the page is open.
- **Route**: the active route and waypoint that the plotter or the navigation software sends on the bus (PGN 129284 and 129285).
- **Plan a route**: the button with the points starts the route planner. Every tap on the water sets a waypoint (the route begins at
  the boat), and the adapter finds the way between them where the water is deep enough, around land and shallows. Drag a waypoint to
  move it, drag or tap the line to add one in between, tap a waypoint to delete it; every step can be undone. The card shows length,
  duration, the shallowest place and what is not good: parts over land, too shallow or of unknown depth are red and dashed, and a tap
  on the warning shows them. A canal or a dredged channel may be too narrow for the depths, and the way goes a long way around: tap
  the waypoint behind it, choose *Straight line* and drag the line along the canal. In a harbor the depths are not detailed enough, there the line is only dashed. The depth the boat needs and
  the speed for the duration are in the settings of the adapter ("Route and track"). The depths are those of EMODnet: the seas of Europe,
  a grid of about 100 m, without tides. The adapter loads them from the internet when it needs them and keeps them for a year.
  **The route is only a planning aid**: what is smaller than the grid, e.g. a narrow spit, a pier or a dam, is not in the depths, and
  the route may lead across it. It also knows no tides, bridges, restricted areas, buoys and traffic separation schemes.
- **Routes of a chart plotter**: while a plotter on the bus follows a route, e.g. a Raymarine Axiom, the card of the route planner
  offers to take it over, with the names of its waypoints. Its legs stay straight lines as they were planned there, and the card
  shows where they lead over shallow water or land. Plotters send only the route they follow, not the saved ones, and they do not
  take a route from the adapter over the bus, so the way back is a file: *Save as GPX* saves the planned route with all its turns, to be copied onto the
  memory card and imported there (on an Axiom: *My data*, *Import/Export*). *Open GPX* plans with a route that a plotter or another
  program saved; if the file has several, the card asks which one. A plotter takes only a limited number of points per route: if it
  refuses the file, plan the route in parts.
- **Track**: the adapter records the way of the boat, and the chart shows the last 4 hours (or as chosen in the menu of the layers: up
  to 30 days). The color is the speed: by day the darker the faster, by night the brighter the faster, the scale is below. The small
  marks across the track are at full minutes, e.g. every 10: the farther apart, the faster. A tap on the track shows when the
  boat was there and how fast. "Record the track" in the same menu switches the recording off and on. Without a recording (or before
  it) the track comes from the default history instance, if it logs `gnssPositionData.latitude` and `gnssPositionData.longitude`.
- **Wind**: the yellow pointer at the boat shows the true wind: it lies on the side the wind comes from, and its tip points where it
  blows to. In it stands the speed (TWS) in knots. When the wind shifts, the pointer turns smoothly around the boat.
- **Instruments**: the dial beside the chart is the one of the wind instrument. A touch on it, or on the names above it, changes to
  the dial of the autopilot and back. Below both the rudder. A colored dot beside "Autopilot" tells that it steers.
  Without an autopilot that is switched on there is only the wind, and without an angle no rudder.
- **Steer**: below the dial of the autopilot are its buttons. They act at once, without a question. *Standby*, *Auto* and *Wind*
  switch the mode: the button blinks until the autopilot reports the new mode, and if it does not do so within 5 seconds, a warning
  stands above the chart. -10, -1, +1 and +10 change the course by so many degrees, in Wind mode the wind angle; they are locked in
  Standby and Track. All of them are locked while the bus is silent.
- **Own boat**: a sailing boat, a motor boat or a catamaran, as soon as the adapter knows it (see below), and in its real size where
  the chart is large enough.
- **Tap** a ship for its data with CPA and TCPA, or the water for position, bearing, distance and depth on the chart. The compass
  switches between north up and course up; two fingers or the mouse wheel change the range.
- **Boats without AIS**: with the adapter marine-vision and its camera the chart
  shows the boats around that send no AIS, as teal dots where the camera sees them; a ring: their distance is uncertain. A tap shows
  the picture, bearing, distance and when the boat was seen last, and a line on the chart between which distances it lies. Ships with
  AIS get their picture as well, beside their data; `≈` marks a picture of the place the AIS reports, where the camera did not recognize
  the boat. A tap on the picture makes it larger. The positions are estimates and give no collision warning. Which instance of
  marine-vision the chart takes is chosen in the settings of nmea ("Chart plotter": all, one or none). The ships with AIS come from
  the bus and are drawn without marine-vision as well.
- **Copy a position**: a tap on the position below the instruments, or on the one of a tapped place, copies it to the clipboard,
  e.g. `54°18.000' N 010°06.000' E`.
- Values that the bus no longer sends are shown as `—` after 90 seconds (with the default settings of the instance), all of them
  at once if the connection is lost.

The sources are in `src-webcomponents/`; `npm run build:wc` builds them.

## Used states
admin asks every instance with the message `getStateUsages` which states it uses and shows it in the object browser
(tab "Usage") and before an object is deleted. nmea names the foreign states of its settings: the sources of the
simulation (read; not active while the simulation is off), the auxiliary position of the anchor alarm (read, its
change is checked against the alarm radius) and the chain length of the anchor tracker (read, its change records the
drop and the bottom position; set to 0 when the boat moves with the chain out).

## The own boat in AIS
The own AIS transponder is on the bus as well and reports the boat like any other ship. nmea recognizes it and ignores its
messages: the boat is no AIS target, neither in the objects nor on the chart, the radar or in Signal K. If it appears
nevertheless, enter its MMSI in the settings.

The name, the MMSI and the call sign of the boat are in `info.boatName`, `info.mmsi` and `info.callSign`: from the
settings or, if a field is empty there, from the transponder. The chart plotter shows the name above its instruments, and
Signal K gives them to other programs.

What the boat is comes from there as well:

| State | Content |
|-------|---------|
| `info.boatType` | `sail` or `motor` |
| `info.catamaran` | `true` for two hulls, of a sailing or a motor boat. If the settings do not say it: AIS knows no catamarans, but a yacht that is almost half as wide as long is one |
| `info.length`, `info.beam` | m |
| `info.draft` | m. Only transponders of class A send it, so it usually has to be entered in the settings |

A value that is not known is `null`.

## Route planner and track
The chart plotter plans routes and shows the track (see there), but both work without it as well:

| State | Content |
|-------|---------|
| `route.waypoints` | Writable: the waypoints as a JSON list, e.g. `[{"lat": 54.43, "lon": 10.19, "name": "Lighthouse"}, {"lat": 54.86, "lon": 10.52}]`, at most 100. With `"direct": true` the way to this waypoint is a straight line. The adapter calculates the route as soon as it changes |
| `route.path` | The calculated route as JSON: for every leg its length (NM), its points `[lat, lon]` and the parts that are not good (`harbor`, `shallow`, `land`, `unknown`) |
| `route.status` | 0: no route, 1: calculating, 2: ready, 3: check it, parts of it are not good, 4: the depths could not be loaded |
| `route.distance`, `route.duration` | NM, and hours at the speed of the settings |
| `track.recording` | Writable: record the track. On by default |

The track is kept in the data directory of the instance, one file per day (`tracks/2026-06-01.csv`: time stamp, latitude,
longitude, speed in knots). On a straight way there is one point per minute, in curves and when the speed changes there are more,
and none while the boat lies in the harbor or at anchor.

## Substitute values
If a sensor fails on the way, or the gateway is not reachable at all, nmea can go on with values from elsewhere: the wind
of a weather service, the position, course and speed of a second GPS, and so on. Switch it on in the settings on the tab
"Substitute values" and enter where the values come from. If a value has several sources, the first one with a current
value is used.

| Value | State | Without a source of its own |
|-------|-------|-----------------------------|
| Apparent wind speed | `windData.windSpeedApparent` | calculated from the true wind |
| Apparent wind angle | `windData.windAngleApparent` | calculated from the true wind |
| True wind speed | `windData.windSpeedTrue` | calculated from the apparent wind |
| True wind direction | `windData.windDirectionTrue` | calculated from the apparent wind |
| Heading (true) | `vesselHeading.headingTrue` | compass of the autopilot, else the course over ground from 1.5 kn on |
| Course over ground | `cogSogRapidUpdate.cogTrue` | heading, from 1.5 kn through the water on |
| Speed over ground | `cogSogRapidUpdate.sog` | speed through water |
| Speed through water | `speed.speedWaterReferenced` | speed over ground |
| Water depth | `waterDepth.waterDepthTrue` | none |
| Position | `gnssPositionData.*` | auxiliary position of the anchor alarm |

A wind meter on board, e.g. a weather station, measures the apparent wind: enter it as "Apparent wind speed" and
"Apparent wind angle" (from the bow: 0° is ahead, port is negative or above 180°). A weather service knows the true wind.
nmea calculates the other one with the heading and the speed of the boat. If both are there, the wind measured on board is
used, and the weather service only while the wind meter has no current value. Without a heading the true wind direction
cannot be calculated and still comes from the weather service.

The values without a source of their own are replaced only on a boat that had the sensor before.

- A value is replaced if the bus did not deliver it for 10 seconds (adjustable), and the measured one is used again as
  soon as it is back.
- The substitutes are written into the same states as the measured values, with the quality `0x40` (substitute value of an
  instance). So every visualization shows them. The web components for the chart plotter, the wind, the compass and a
  single value mark them with `≈`.
- A value of a source is used for 5 minutes, that of the true wind for 2 hours, because a weather service updates it
  rarely. It can be set for every source. The unit of a speed comes from the state or from the settings (kn, m/s, km/h,
  mph, bft).
- The settings show below every state its current value and how long ago it was updated. A wrong state, or one that is too
  old to be used, is seen at once.
- If there is no substitute, the state becomes `null` with the quality `0x82` (sensor not connected). Only the last known
  position stays.
- `substitute.active` tells if a substitute is used, and `substitute.values` lists all missing values with their source
  and since when they are missing.
- Substitute values are never sent to the bus or to the Signal K server, and the autopilot does not steer by them.

**The wind of a weather service is a forecast for the area and not a measurement at the boat. Gusts and local effects are
missing.**

## System health
admin (8.4 or newer) asks every instance with the message `getHealth` what is wrong that only the adapter knows, and
shows it on its page "Health"; an error is also reported as an ioBroker notification. That the bus is not connected, or
that a state of the settings does not exist, admin sees itself. nmea reports:

| Check | Severity | When | What to do |
|-------|----------|------|------------|
| `anchorPosition` | error | the auxiliary position of the anchor alarm is no position, has longitude and latitude in the wrong order, or is more than 1 km away from the position on the bus | choose a state that gives `latitude;longitude`, or none to use the position of the bus |
| `anchorNotification` | error | the instance that sends the anchor alarm does not exist or is switched off | switch it on or choose another one |
| `tankCapacity` | warning | the level of a tank comes in liters, but its capacity is not set: a wrong level is sent to the bus | enter the capacity in the simulation |
| `sensorFailed` | warning | the bus is connected, but no longer delivers a value, and a substitute value is used for more than a minute | check the sensor and its cable |
| `substituteSource` | warning | a source of the substitute values could not help: it has no usable value, an unknown unit of speed, was not updated for a day, or its position is more than 1 km away from the one on the bus | choose another state or its unit |

From a script: `sendTo('nmea.0', 'getHealth', {}, findings => log(JSON.stringify(findings)));`

## Acknowledgements
NMEA 2000 decoding by [canboatjs](https://github.com/canboat/canboatjs), using the [CANboat](https://github.com/canboat/canboat) PGN database (Apache License 2.0).

<!--
	### **WORK IN PROGRESS**
-->
## Changelog
### **WORK IN PROGRESS**
- (@ioSofting) The data can be read from an Orca Core over the network, instead of a gateway or beside it for everything that the gateway does not deliver
- (@ioSofting) Substitute values: if a sensor fails or the gateway is not connected, the values are taken from other states, e.g. the wind of a weather service or a second GPS
- (@ioSofting) Substitute values: the apparent wind of a wind meter on board can be a source, the true wind is calculated from it; it goes before the wind of a weather service
- (@ioSofting) The settings show below every chosen state its current value and how long ago it was updated (live, details in the tooltip); a state that does not exist is marked
- (@ioSofting) The wind is calculated also without a compass, and at a wind speed of 0
- (@ioSofting) The values of the bus have the right type (number or string) instead of `mixed`, so admin offers the chart for them
- (@ioSofting) nmea reports wrong settings and failed sensors to the page "Health" of admin
- (@ioSofting) The name, the MMSI and the call sign of the boat can be entered in the settings. The own boat is no AIS target anymore, its objects are deleted
- (@ioSofting) nmea knows what the boat is: sailing or motor boat, catamaran, length, beam and draft (`info.*`), from the own AIS transponder or from the settings
- (@ioSofting) New web component `iob-nmea-chart-plotter`: a sea chart with depths, sea marks, route, track, the true wind at the boat and AIS targets with collision warning (CPA/TCPA) that look like sailing boats, motor boats, catamarans, ferries, freighters and so on, and beside it depth, speed, course, the dial of the wind or of the autopilot with buttons to steer, the rudder and the way to the waypoint
- (@ioSofting) Chart plotter: route planner. The waypoints are set on the chart (or in the state `route.waypoints`), and the adapter finds the way between them where the water is deep enough for the boat (`route.path`, `route.distance`, `route.duration`)
- (@ioSofting) Chart plotter: the route planner takes over the route that a plotter on the bus follows (e.g. a Raymarine Axiom), and opens and saves routes as GPX files for the memory card of a plotter
- (@ioSofting) Chart plotter: a chart that is moved so that the boat is in the middle again follows the boat again, and the button *Follow the boat* is lit while it follows
- (@ioSofting) The adapter records the track of the boat with its speed (`track.recording`). The chart plotter shows it in the colors of the speed, for up to 30 days
- (@ioSofting) Before nmea opens a port, it asks js-controller 8 whether another instance holds it already and names that instance in its own log. If another program holds the port of the SignalK server, the log says so too
- (@ioSofting) Chart plotter: with the adapter marine-vision it shows the picture of a boat in its data, and the boats without AIS that the camera sees at their estimated position. The instance of marine-vision is chosen in the settings
- (@ioSofting) Chart plotter: satellite pictures of Esri, Bing or Google. The adapter loads and keeps them, so that all devices share them and an area seen once is there without internet too
- (@ioSofting) Chart plotter: every ship that comes too close shows where it comes closest, without a tap on it: a dashed line between the two places with the distance on it, and below the ship CPA and the time to it (`CPA 55 m · 3 min`). Its course line reaches past that place
- (@ioSofting) Autopilot: the new state `autoPilot.available` tells if it is switched on. The chart plotter shows the autopilot only then, and the rudder only with an angle
- (@ioSofting) The own values (temperature, humidity, pressure, tanks) are sent once every 2 seconds. Before, every start sent them up to 24 times per second, also after the connection was lost, and a Yacht Devices gateway could hang
- (@ioSofting) The settings are translated completely and fit on small and large screens. The timers of the gateways and of the device announcement are the ones of the adapter and end with it
- (@ioSofting) A Yacht Devices gateway that is back does not get at once everything that waited in the meantime
- (@ioSofting) Autopilot: commands are dropped while the gateway is not connected. Before, they were sent when it was back, and the autopilot could take over the helm by itself
- (@ioSofting) Autopilot: after a command `autoPilot.heading` shows the true heading as always, not the magnetic one until the next report of the pilot
- (@ioSofting) devices widgets: a click just beside the gear opens the settings of the tile, not its big dialog

### 3.4.2 (2026-12-17)
- (@GermanBluefox) Commands to the media player, the autopilot and the anchor alarm are confirmed with ack

### 3.4.1 (2026-12-13)
- (@GermanBluefox) devices: the AIS radar widget can be shown as 2×2 tile and over the whole width of the page (one or two rows high; the full width needs devices >= 4.4.3)

### 3.4.0 (2026-12-13)
- (@GermanBluefox) admin shows which states the instance uses (message `getStateUsages`): the sources of the simulation, the auxiliary position of the anchor alarm and the chain length of the anchor tracker

### 3.3.2 (2026-12-13)
- (@GermanBluefox) Signal K: the values of the NMEA 2000 PGNs reach the Signal K server again. The mappers read the fields by their canboat names (`Speed Water Referenced`), but canboatjs delivers them by their ids (`speedWaterReferenced`), so no PGN gave a value. Also fixed: the wind with the references "True (ground referenced to North)", "True (water referenced)" and "True (boat referenced)" (now `angleTrueGround`), the date as ISO date, the fuel rate in m³/s, the tank capacity in m³, the tank types with the names of Signal K (`freshWater`, `wasteWater`, ...), the humidity as `relativeHumidity` and the trim as ratio in `drive.trimState`

### 3.3.1 (2026-12-13)
- (@GermanBluefox) A water depth of more than 11 km in PGN 128267 is no measurement (an echo sounder that finds no bottom sends e.g. 0xFFFFFFFC × 0.01 m = 42 949 672.92 m, which canboat decodes): `waterDepth.depth` and `waterDepth.waterDepthTrue` are set to null instead of 42 949 673 m, and the anchor tracker does not use it

[Older changelogs can be found there](CHANGELOG_OLD.md)

## License
Copyright (c) 2026 ioSofting GmbH <iosofting@gmail.com>

Licensed under [CC BY-NC-ND 4.0](LICENSE) (Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International).
Commercial use needs a separate permission of the copyright holder.
