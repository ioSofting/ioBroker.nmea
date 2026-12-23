/** The colors, the styles and the icons of the chart plotter (`ChartPlotter.tsx`) */

/** What is drawn on the chart by day: dark on the light chart */
export const DAY = {
    water: '#D6EAF6',
    ink: '#14222E',
    halo: '#FFFFFF',
    boat: '#12305A',
    cog: '#0B62C4',
    route: '#C2006E',
    ais: '#1E7B34',
    aton: '#7A2BB8',
    seen: '#00798C',
    rings: '#33475A',
    /** The speed on the track, from slow to fast: one hue, the faster the farther from the color of the chart */
    speeds: ['#E08A1E', '#BF6712', '#96490D', '#6B300A', '#421A05'],
};

export type ChartColors = typeof DAY;

/** And by night: light on the dark chart */
export const NIGHT: ChartColors = {
    water: '#0B1A26',
    ink: '#D5DEE6',
    halo: '#05090D',
    boat: '#5AA2FF',
    cog: '#5AA2FF',
    route: '#FF5FB4',
    ais: '#57C776',
    aton: '#C48BF0',
    seen: '#4FD0E0',
    rings: '#8CA0B3',
    speeds: ['#7A4A12', '#B06C16', '#E0962A', '#FFC766', '#FFF0CC'],
};

/** Shallow water and ships that come too close, on the chart and beside it */
export const DANGER = '#E5261F';

/** Marks a value whose sensor failed */
export const SUBSTITUTE = '#FFB454';
/** The wind on the chart and beside it */
export const WIND = '#FFCB54';

export const CSS = `
.plotter {
    position: absolute;
    inset: 0;
    display: flex;
    background: #0B1218;
    color: #E9EFF4;
    border-radius: var(--iob-border-radius, 4px);
    overflow: hidden;
}
.chart {
    position: relative;
    flex: 1;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
}
.chart > svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    touch-action: none;
    cursor: grab;
    user-select: none;
    -webkit-user-select: none;
    outline: none;
}
.chart > svg:active { cursor: grabbing; }
.chart > svg:focus-visible { outline: 2px solid #5AA2FF; outline-offset: -2px; }
.chart > svg text { paint-order: stroke; stroke-width: 3px; stroke-linejoin: round; }
.risk { animation: risk 1.2s ease-in-out infinite; }
@keyframes risk { 50% { opacity: 0.25; } }
/* the wind turns; a new direction before the end goes on from where it is */
.wind-turn { transition: transform 1s ease-out; }
@media (prefers-reduced-motion: reduce) {
    .risk, .searching { animation: none; }
    .wind-turn { transition: none; }
}

.tools {
    position: absolute;
    right: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
}
.tools.top { top: 10px; }
.tools.bottom { bottom: 34px; }
button.tool {
    box-sizing: border-box;
    width: 44px;
    height: 44px;
    padding: 0;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: 8px;
    background: rgba(11, 18, 24, 0.86);
    color: #E9EFF4;
    cursor: pointer;
}
button.tool:hover { background: #22313D; }
button.tool.on { background: #E9EFF4; color: #0B1218; }
button.tool svg { width: 24px; height: 24px; fill: currentColor; }
button.tool:focus-visible,
.menu input:focus-visible,
.menu button:focus-visible,
.card button:focus-visible,
.rose:focus-visible {
    outline: 2px solid #5AA2FF;
    outline-offset: 2px;
}
.rose {
    position: absolute;
    left: 10px;
    top: 10px;
    width: 76px;
    height: 76px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    cursor: pointer;
}
.rose svg { width: 100%; height: 100%; }

.menu {
    position: absolute;
    right: 62px;
    top: 10px;
    max-height: calc(100% - 40px);
    overflow-y: auto;
    box-sizing: border-box;
    min-width: 190px;
    padding: 10px 12px;
    border-radius: 8px;
    background: rgba(11, 18, 24, 0.95);
    font-size: 14px;
}
.menu label {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 36px;
    cursor: pointer;
}
.menu input { width: 18px; height: 18px; accent-color: #5AA2FF; margin: 0; }
.maps {
    display: flex;
    gap: 6px;
    padding-bottom: 8px;
    border-bottom: 1px solid #2A3A47;
    margin-bottom: 4px;
}
.maps button {
    flex: 1;
    font: inherit;
    min-height: 36px;
    padding: 0 8px;
    border: 0;
    border-radius: 6px;
    background: #22313D;
    color: inherit;
    cursor: pointer;
}
.maps button.on { background: #E9EFF4; color: #0B1218; }
.menu hr { height: 1px; margin: 6px 0; border: 0; background: #2A3A47; }
.hours { display: flex; gap: 4px; margin: 0 0 6px 28px; }
.hours button {
    flex: 1;
    min-height: 32px;
    padding: 0 7px;
    border: 0;
    border-radius: 6px;
    background: #22313D;
    color: inherit;
    font: inherit;
    font-size: 12px;
    white-space: nowrap;
    cursor: pointer;
}
.hours button.on { background: #E9EFF4; color: #0B1218; }
/* below the buttons of the maps, not below a checkbox */
.hours.sources { margin: 0 0 6px; }
.menu small { display: block; max-width: 190px; padding-top: 6px; font-size: 10px; color: #93A7B8; }

.alarms {
    position: absolute;
    top: 10px;
    left: 96px;
    right: 62px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    pointer-events: none;
}
.alarms div {
    padding: 6px 12px;
    border-radius: 8px;
    background: ${DANGER};
    color: #fff;
    font-size: 14px;
    font-weight: 600;
    text-align: center;
}
.alarms div.quiet { background: rgba(11, 18, 24, 0.86); }
.alarms div.quiet.substitute { color: ${SUBSTITUTE}; font-size: 12px; padding: 4px 10px; }

.card {
    position: absolute;
    left: 10px;
    bottom: 24px;
    box-sizing: border-box;
    width: min(270px, calc(100% - 76px));
    padding: 10px 12px;
    border-radius: 8px;
    background: rgba(11, 18, 24, 0.94);
    font-size: 13px;
    line-height: 1.35;
}
.card header { display: flex; align-items: start; gap: 8px; margin-bottom: 6px; }
.card h3 { flex: 1; margin: 0; font-size: 15px; font-weight: 700; overflow-wrap: anywhere; }
.card header > button {
    width: 32px;
    height: 32px;
    margin: -6px -8px 0 0;
    border: 0;
    background: transparent;
    color: inherit;
    font-size: 20px;
    line-height: 1;
    cursor: pointer;
}
.card dl { display: grid; grid-template-columns: auto 1fr; gap: 2px 12px; margin: 0; }
.card dt { color: #93A7B8; }
.card dt::first-letter { text-transform: uppercase; }
.card dd { margin: 0; text-align: right; font-variant-numeric: tabular-nums; }
.card dd.bad { color: #FF7A73; font-weight: 700; }
.card > small { display: block; margin-top: 6px; color: #93A7B8; font-size: 11px; }
.chart.planning > svg { cursor: crosshair; }
.searching { animation: risk 1.2s ease-in-out infinite; }
.planner { max-height: calc(100% - 34px); overflow-y: auto; }
.planner p { margin: 6px 0 0; color: #C9D6E0; }
.planner p.bad { color: #FF7A73; }
.planner > button.bad {
    display: block;
    width: 100%;
    min-height: 34px;
    margin-top: 6px;
    padding: 4px 10px;
    border: 1px solid #FF7A73;
    border-radius: 6px;
    background: transparent;
    color: #FF9A94;
    font: inherit;
    font-weight: 600;
    text-align: left;
    cursor: pointer;
}
.planner footer { display: flex; gap: 6px; margin-top: 10px; }
.planner footer + footer { margin-top: 6px; }
.planner .choice button,
.planner .offer button {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    min-height: 34px;
    margin-top: 6px;
    padding: 4px 10px;
    border: 1px solid #3A4E5E;
    border-radius: 6px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
}
.planner .choice button:hover,
.planner .offer button:hover { background: #22313D; }
.planner .choice button span,
.planner .offer button span { color: #93A7B8; white-space: nowrap; }
.planner .offer button { align-items: center; margin-top: 10px; }
.planner .offer b { flex: 1 1 auto; font-weight: 600; }
.planner .offer svg { flex: none; width: 20px; height: 20px; fill: currentColor; }
.planner footer button {
    flex: 1 1 0;
    min-width: 0;
    min-height: 50px;
    padding: 5px 2px 4px;
    border: 0;
    border-radius: 6px;
    background: #22313D;
    color: inherit;
    font: inherit;
    font-size: 11px;
    line-height: 1.2;
    cursor: pointer;
}
.planner footer button:hover { background: #2E404E; }
.planner footer button:disabled { opacity: 0.4; cursor: default; }
.planner footer svg { display: block; width: 20px; height: 20px; margin: 0 auto 2px; fill: currentColor; }
/* with a picture the card may be higher than a small chart */
.card.pictured { max-height: calc(100% - 34px); overflow-y: auto; }
.card.large { width: min(440px, calc(100% - 76px)); }
.card .photo {
    position: relative;
    display: block;
    width: 100%;
    aspect-ratio: 4 / 3;
    margin: 0 0 8px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    overflow: hidden;
    background: #22313D;
    color: inherit;
    font: inherit;
    cursor: pointer;
}
.card .photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.card .photo span {
    position: absolute;
    left: 0;
    bottom: 0;
    padding: 1px 6px;
    border-radius: 0 6px 0 0;
    background: rgba(11, 18, 24, 0.78);
    font-size: 11px;
}
/* beside the short values: the names left, the values right, the picture between them */
.card dl.shot { grid-template-columns: auto minmax(0, 1fr) auto; }
.card dl.shot dt { grid-column: 1; }
.card dl.shot dd { grid-column: 2 / 4; }
.card dl.shot dd.short { grid-column: 3; }
.card .photo.beside { grid-column: 2; height: 100%; min-height: 84px; margin: 0; aspect-ratio: auto; }

.scale {
    position: absolute;
    left: 10px;
    bottom: 5px;
    display: flex;
    align-items: end;
    gap: 6px;
    padding: 2px 4px;
    font-size: 11px;
    line-height: 1;
    pointer-events: none;
}
.scale i { display: block; height: 5px; border: solid currentColor; border-width: 0 2px 2px; }
/* the colors of the track, above the scale */
.speeds {
    position: absolute;
    left: 10px;
    bottom: 24px;
    display: flex;
    align-items: end;
    padding: 3px 5px;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.72);
    font-size: 11px;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    pointer-events: none;
}
.speeds span { min-width: 25px; }
.speeds i { display: block; height: 5px; margin-bottom: 2px; }
.speeds .mark { display: flex; align-items: end; gap: 5px; margin-left: 12px; }
.speeds b { width: 2px; height: 13px; background: currentColor; }
.night .speeds { background: rgba(5, 9, 13, 0.72); }
.copyright {
    position: absolute;
    right: 0;
    bottom: 0;
    /* beside the scale */
    max-width: calc(100% - 170px);
    padding: 2px 5px;
    font-size: 10px;
    text-align: right;
    background: rgba(255, 255, 255, 0.72);
    color: #22303B;
    pointer-events: none;
}
.night .copyright { background: rgba(5, 9, 13, 0.72); color: #A9B8C5; }

.panel {
    flex: none;
    /* not wider than its values fit into the height */
    width: clamp(168px, min(25cqw, 36.5cqh), 420px);
    box-sizing: border-box;
    container-type: inline-size;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: #2A3A47 transparent;
    background: linear-gradient(170deg, #14293B 0%, #0D1D2C 45%, #091623 72%);
}
.values {
    /* everything in the panel is as large as its width allows */
    --u: 1cqi;
    box-sizing: border-box;
    min-height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: calc(var(--u) * 4.5);
    padding: calc(var(--u) * 5.6) calc(var(--u) * 6.2);
    color: #F4F9FF;
    font-variant-numeric: tabular-nums;
}
.values svg { display: block; flex: none; }
.values header { display: flex; align-items: center; gap: calc(var(--u) * 2); }
.values header svg { width: calc(var(--u) * 7); height: calc(var(--u) * 7); fill: #60D9EF; }
.values h2, .values h3 {
    margin: 0;
    font-size: max(12px, calc(var(--u) * 4.7));
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.values h2 { flex: 1; }
.values header button {
    flex: none;
    min-height: max(28px, calc(var(--u) * 9.6));
    padding: 0 calc(var(--u) * 3.2);
    border: 1px solid #385266;
    border-radius: 99px;
    background: #203649;
    color: #DCEBF6;
    font: inherit;
    font-size: max(11px, calc(var(--u) * 3.6));
    font-weight: 700;
    letter-spacing: 0.03em;
    cursor: pointer;
}
.values header button:hover { background: #2B465C; }
.values header button:focus-visible { outline: 2px solid #5AA2FF; outline-offset: 2px; }

.cell { min-width: 0; }
.cell .name {
    font-size: max(11px, calc(var(--u) * 4.1));
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #AFC5D6;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.cell .num {
    font-size: calc(var(--u) * 13.6);
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: -0.02em;
    white-space: nowrap;
}
.cell .num small {
    font-size: max(11px, calc(var(--u) * 4.9));
    font-weight: 400;
    letter-spacing: 0;
    color: #AFC5D6;
    margin-left: calc(var(--u) * 3);
}
.values .substitute { color: ${SUBSTITUTE}; margin-right: 0.12em; }

.depth {
    box-sizing: border-box;
    min-height: calc(var(--u) * 26.3);
    display: flex;
    align-items: center;
    gap: calc(var(--u) * 4);
    padding: calc(var(--u) * 3) calc(var(--u) * 4.5);
    border-radius: calc(var(--u) * 2.7);
    background: #1A3143;
}
.depth .num { font-size: calc(var(--u) * 15); }
.depth .none .num { font-size: calc(var(--u) * 10); }
.depth > span { flex: 1; text-align: right; font-size: max(11px, calc(var(--u) * 4.4)); font-weight: 500; color: #CAD9E5; }
.depth.bad { background: ${DANGER}; }
.depth.bad .name, .depth.bad small { color: #fff; }
.values .spark { flex: 1; min-width: 0; height: calc(var(--u) * 17); }

/* two values with a line between them */
.pair { display: grid; grid-template-columns: 1fr 1fr; }
.pair .cell + .cell { border-left: 1px solid #344858; padding-left: calc(var(--u) * 4.7); }
/* a line above */
.gauge, .route { border-top: 1px solid #314456; padding-top: calc(var(--u) * 5.5); }
/* the wind or the autopilot: the dial, around it the values, below it the rudder */
.gauge {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    grid-template-rows: auto auto 1fr;
    row-gap: calc(var(--u) * 2.5);
}
.tabs { grid-area: 1 / 1 / 2 / -1; display: flex; gap: calc(var(--u) * 1.5); }
.tabs button {
    flex: 1 1 auto;
    min-width: 0;
    min-height: max(28px, calc(var(--u) * 9.6));
    padding: 0 calc(var(--u) * 2);
    border: 1px solid #2B4153;
    border-radius: 99px;
    background: transparent;
    color: #AFC5D6;
    font: inherit;
    font-size: max(11px, calc(var(--u) * 3.9));
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;
}
.tabs button:hover { background: #1A3143; }
.tabs button[aria-pressed='true'] { background: #203649; border-color: #5F86A3; color: #F4F9FF; }
.tabs button:focus-visible, .face:focus-visible { outline: 2px solid #5AA2FF; outline-offset: 2px; }
.tabs small { margin-left: 0.5em; font-size: 1em; font-weight: 500; color: #C0D0DE; }
/* the autopilot steers, in the color of its mode */
.tabs i { display: inline-block; width: 0.7em; height: 0.7em; margin-right: 0.5em; border-radius: 50%; box-shadow: 0 0 0 1.5px rgb(255 255 255 / 55%); }
/* no autopilot: nothing to switch */
.tabs.title {
    justify-content: space-between;
    align-items: baseline;
    font-size: max(11px, calc(var(--u) * 4.1));
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #AFC5D6;
}
.tabs.title small { letter-spacing: 0; text-transform: none; }
.face {
    grid-area: 2 / 1 / 4 / -1;
    justify-self: center;
    width: 100%;
    height: calc(var(--u) * 93);
    padding: 0;
    border: 0;
    border-radius: calc(var(--u) * 4);
    background: transparent;
    color: inherit;
    font: inherit;
    -webkit-tap-highlight-color: transparent;
}
button.face { cursor: pointer; }
.values .face svg { width: 100%; height: 100%; }
/* over the corners of the dial: a touch goes through */
.reading { position: relative; pointer-events: none; text-align: center; }
.reading .name {
    font-size: max(11px, calc(var(--u) * 4.1));
    font-weight: 700;
    letter-spacing: 0.04em;
    line-height: 1.2;
    white-space: nowrap;
}
.reading .name small { margin-left: 0.35em; font-size: 0.85em; font-weight: 500; opacity: 0.75; }
.reading .num {
    font-size: calc(var(--u) * 8.4);
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.03em;
    white-space: nowrap;
}
.orange { color: var(--nmea-orange); }
.yellow { color: var(--nmea-yellow); }
.blue { color: var(--nmea-blue); }
.tl { grid-area: 2 / 1 / 3 / 4; justify-self: start; }
.tr { grid-area: 2 / 4 / 3 / 7; justify-self: end; }
.bl { grid-area: 3 / 1 / 4 / 4; justify-self: start; align-self: end; }
.br { grid-area: 3 / 4 / 4 / 7; justify-self: end; align-self: end; }
/* half a dial: the lower values stand below it */
.pilot { grid-template-rows: auto calc(var(--u) * 45) auto; }
.pilot .face { grid-row: 2 / 3; align-self: end; width: calc(var(--u) * 84); height: calc(var(--u) * 42); }
.pilot .bl, .pilot .bm, .pilot .br { grid-area: 3 / 1 / 4 / 3; justify-self: center; }
.pilot .bm { grid-column: 3 / 5; }
.pilot .br { grid-column: 5 / 7; }
.rudder {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    gap: calc(var(--u) * 3);
    font-size: max(12px, calc(var(--u) * 5));
    font-weight: 700;
    white-space: nowrap;
}
.rudder .name {
    font-size: max(11px, calc(var(--u) * 4.1));
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #AFC5D6;
}
.rudder b { min-width: 3em; text-align: right; }
.track {
    position: relative;
    flex: 1;
    height: max(8px, calc(var(--u) * 3.4));
    border-radius: 99px;
    overflow: hidden;
    /* the marks at 10, 20 and 30 degrees */
    background:
        linear-gradient(#5D788C, #5D788C) 7.1% 0 / 1px 100% no-repeat,
        linear-gradient(#5D788C, #5D788C) 21.4% 0 / 1px 100% no-repeat,
        linear-gradient(#5D788C, #5D788C) 35.7% 0 / 1px 100% no-repeat,
        linear-gradient(#5D788C, #5D788C) 64.3% 0 / 1px 100% no-repeat,
        linear-gradient(#5D788C, #5D788C) 78.6% 0 / 1px 100% no-repeat,
        linear-gradient(#5D788C, #5D788C) 92.9% 0 / 1px 100% no-repeat,
        #1A3143;
}
.track::after { content: ''; position: absolute; inset: 0 auto 0 calc(50% - 1px); width: 2px; background: #F4F9FF; }
.track i { position: absolute; top: 0; bottom: 0; transition: left 300ms linear, width 300ms linear; }
.track .port { background: #FF5A50; }
.track .starboard { background: #2FCB8C; }
/* the buttons of the autopilot: its mode, below it the course */
.steer { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(4, 1fr); gap: calc(var(--u) * 1.5); }
.steer button {
    min-width: 0;
    min-height: max(38px, calc(var(--u) * 13));
    padding: 0;
    border: 1px solid #5F86A3;
    border-radius: calc(var(--u) * 2.7);
    background: #203649;
    color: #F4F9FF;
    font: inherit;
    font-size: max(15px, calc(var(--u) * 6.4));
    font-weight: 700;
    cursor: pointer;
    /* two quick touches are two degrees, no zoom */
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
}
/* without a route there is room for wet fingers */
.values:not(.routed) .steer button { min-height: max(44px, calc(var(--u) * 16)); }
.modes { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(3, 1fr); gap: inherit; }
.steer .modes button {
    border-color: var(--mode);
    background: transparent;
    font-size: max(12px, calc(var(--u) * 4.8));
    overflow: hidden;
    text-overflow: ellipsis;
}
.steer .modes button[aria-pressed='true'] { background: var(--mode); color: #fff; }
.steer .modes button:nth-child(3)[aria-pressed='true'] { color: #07131D; }
.steer .modes button.pending { animation: pending 700ms ease-in-out infinite alternate; }
@keyframes pending { to { background: var(--mode); } }
.steer button:hover { background: #2B4A63; }
.steer button:active { background: #5AA2FF; border-color: #5AA2FF; color: #07131D; }
.steer button:focus-visible { outline: 2px solid #5AA2FF; outline-offset: 2px; }
.steer button:disabled { border-color: #2B4153; background: transparent; color: #6E8496; cursor: default; }

.route .num { font-size: calc(var(--u) * 9); }
.route .target { margin-bottom: calc(var(--u) * 2.5); }
.route .target .num { overflow: hidden; text-overflow: ellipsis; letter-spacing: 0; }
.route .pair + .pair { margin-top: calc(var(--u) * 2.5); }
/* a touch copies the position */
.copy {
    position: relative;
    box-sizing: border-box;
    width: 100%;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
}
.copy:disabled { cursor: default; }
.copy:focus-visible { outline: 2px solid #5AA2FF; outline-offset: 2px; }
.copy .state { position: absolute; right: 0; top: 50%; transform: translateY(-50%); }
.copy .state svg { width: 1.4em; height: 1.4em; fill: currentColor; stroke: none; }
.copy .state { display: flex; align-items: center; gap: 0.35em; font-size: max(12px, calc(var(--u, 1px) * 4)); font-weight: 700; color: #7FA0B5; white-space: nowrap; }
.copy:hover:enabled .state { color: #F4F9FF; }
.copy:disabled .state { visibility: hidden; }
.copy .state.copied, .copy .state.failed { padding: 0.35em 0.75em 0.35em 0.6em; border-radius: 99px; background: #1C7A55; color: #fff; }
.copy .state.failed { padding-left: 0.75em; background: #9A3B34; }
.values .position { display: flex; align-items: center; gap: calc(var(--u) * 4.2); border-top: 1px solid #314456; padding-top: calc(var(--u) * 5.5); }
.position .state { margin-top: calc(var(--u) * 2.75); }
.routed .position .state { margin-top: calc(var(--u) * 1.5); }
.position > svg { width: calc(var(--u) * 7); height: calc(var(--u) * 7); fill: none; stroke: #60D9EF; stroke-width: 1.8; }
.position div {
    flex: 1;
    font-family: 'Courier New', Courier, monospace;
    font-size: max(11px, calc(var(--u) * 5.2));
    line-height: 1.45;
    white-space: nowrap;
    color: #DCEBF6;
}

/* with a route the dial makes room for it: the values stand beside it */
.routed { gap: calc(var(--u) * 3); padding-block: calc(var(--u) * 4); }
.routed .depth { min-height: 0; padding-block: calc(var(--u) * 1.5); }
.routed .gauge, .routed .route, .values.routed .position { padding-top: calc(var(--u) * 3); }
.routed .gauge:not(.pilot) { grid-template-columns: auto 1fr; grid-template-rows: auto repeat(4, 1fr); column-gap: calc(var(--u) * 3); }
.routed .gauge:not(.pilot) .face { grid-area: 2 / 1 / 6 / 2; width: calc(var(--u) * 54); height: calc(var(--u) * 54); }
.routed .gauge:not(.pilot) .reading {
    grid-area: auto / 2;
    justify-self: stretch;
    align-self: center;
    display: flex;
    align-items: baseline;
    justify-content: space-between;
}
.routed .gauge:not(.pilot) .reading small { display: none; }
.routed .pilot { grid-template-rows: auto calc(var(--u) * 37) auto; }
.routed .pilot .face { width: calc(var(--u) * 68); height: calc(var(--u) * 34); }

/* only what matters most, in one column */
.compact .panel { width: clamp(132px, min(14cqw, 26cqh), 230px); }
.compact .values { --u: 1.75cqi; }
.compact .extra, .compact .face, .compact .spark, .compact h2, .compact .tabs, .compact .steer { display: none; }
.compact header { justify-content: space-between; }
.compact .depth { flex-wrap: wrap; }
.compact .depth > span { text-align: left; }
.compact .pair { grid-template-columns: 1fr; gap: calc(var(--u) * 4); }
.compact .pair .cell + .cell { border-left: 0; padding-left: 0; }
.compact .gauge.gauge.gauge { display: flex; flex-direction: column; gap: calc(var(--u) * 4); }
.compact .gauge.gauge.gauge .extra { display: none; }
.compact .gauge.gauge .reading { display: block; align-self: start; text-align: left; }
.compact .reading .num { font-size: calc(var(--u) * 13.6); line-height: 1.2; }
.compact .gauge.gauge.gauge .reading small { display: inline; }
.compact .rudder { flex-wrap: wrap; }
.compact .track { order: 3; flex-basis: 100%; }
.compact .rudder b { flex: 1; }

/* higher than wide, e.g. a phone: the instruments below the chart */
@container (max-aspect-ratio: 1/1) {
    .plotter { flex-direction: column; }
    .panel, .compact .panel { width: 100%; max-height: 47cqh; }
    .values, .compact .values {
        --u: min(0.5cqi, 4.2px, 0.27cqh);
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        grid-auto-flow: dense;
        align-content: start;
        align-items: start;
        gap: calc(var(--u) * 6);
        padding: calc(var(--u) * 6);
    }
    .values header { display: none; }
    .values .gauge { grid-row: span 4; }
    .values:not(.routed) .gauge:not(.pilot) .face { height: calc(var(--u) * 86); }
    .cell .num small { margin-left: calc(var(--u) * 1.8); }
    .values .gauge, .values .route, .values .position.position { border-top: 0; padding-top: 0; }
    .values .position .state { margin-top: 0; }
    .compact .pair { grid-template-columns: 1fr 1fr; gap: 0; }
}
/* a low chart: the buttons of the autopilot matter more than the wind, which stands at the boat as well */
@container (min-width: 421px) and (min-height: 301px) and (max-height: 700px) and (min-aspect-ratio: 1/1) {
    .routed .pilot .bl, .routed .pilot .bm, .routed .pilot .br { display: none; }
}
@container (min-width: 421px) and (min-height: 301px) and (max-height: 600px) and (min-aspect-ratio: 1/1) {
    .routed:has(.pilot) .position { display: none; }
    .values:not(.routed) .steer button { min-height: 38px; }
}
@container (max-width: 600px) and (min-height: 501px) and (max-aspect-ratio: 1/1) {
    .pilot .bl, .pilot .bm, .pilot .br { display: none; }
    .values:not(.routed) .steer button { min-height: 40px; }
}
/* the copyright takes three lines */
@container (max-width: 480px) {
    .tools.bottom { bottom: 46px; }
    .card.pictured { bottom: 60px; max-height: calc(100% - 70px); }
    /* one plans on the chart: the card must not hide it */
    .planner { bottom: 44px; max-height: calc(100% - 54px); padding: 8px 10px; }
    .planner header { margin-bottom: 2px; }
    .planner footer, .planner footer + footer { margin-top: 6px; }
    .planner footer button { min-height: 38px; padding: 4px; }
    .planner footer svg { margin: 0 auto; }
    .planner footer span, .planner.routed > small { display: none; }
}
/* no room for its button; it is there in full screen */
@container (max-height: 430px) {
    .tool.route, .speeds { display: none; }
}
/* a small tile: only what matters most; the copyright of the maps is in the menu of the layers */
@container ((max-width: 420px) and (max-height: 500px)) or (max-height: 300px) {
    .extra, .values .position, .values header, .values .spark, .face, .tabs, .steer, .copyright .long, .rose, .tool.night, .tool.route, .speeds { display: none; }
    .values .gauge.gauge.gauge { grid-template-columns: 1fr 1fr; grid-template-rows: auto; }
    .values .gauge.gauge .reading { grid-area: auto; display: block; justify-self: start; text-align: left; }
    .values .pilot.gauge .tl { display: none; }
    .reading .num { font-size: calc(var(--u) * 11.8); }
    .alarms { left: 10px; right: 54px; }
    .alarms div { font-size: 12px; padding: 4px 8px; }
    .copyright { max-width: none; }
    .tools { right: 6px; gap: 6px; }
    .tools.bottom { bottom: 22px; }
    .tools.top { top: 6px; }
    button.tool { width: 38px; height: 38px; }
    .menu { right: 50px; top: 6px; }
}
@container (max-height: 270px) {
    .values .gauge.gauge.gauge .extra, .rudder { display: none; }
}
`;

/** Material Design icons */
export const ICONS = {
    copy: 'M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z',
    check: 'M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z',
    boat: 'M11 3 4 15h7V3zm2 1v11h7L13 4zM3 17l1.5 3h15l1.5-3H3z',
    plus: 'M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z',
    minus: 'M19,13H5V11H19V13Z',
    center: 'M12,8A4,4 0 0,1 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12A4,4 0 0,1 12,8M3.05,13H1V11H3.05C3.5,6.83 6.83,3.5 11,3.05V1H13V3.05C17.17,3.5 20.5,6.83 20.95,11H23V13H20.95C20.5,17.17 17.17,20.5 13,20.95V23H11V20.95C6.83,20.5 3.5,17.17 3.05,13M12,5A7,7 0 0,0 5,12A7,7 0 0,0 12,19A7,7 0 0,0 19,12A7,7 0 0,0 12,5Z',
    layers: 'M12,16L19.36,10.27L21,9L12,2L3,9L4.63,10.27M12,18.54L4.62,12.81L3,14.07L12,21.07L21,14.07L19.37,12.8L12,18.54Z',
    night: 'M17.75,4.09L15.22,6.03L16.13,9.09L13.5,7.28L10.87,9.09L11.78,6.03L9.25,4.09L12.44,4L13.5,1L14.56,4L17.75,4.09M21.25,11L19.61,12.25L20.2,14.23L18.5,13.06L16.8,14.23L17.39,12.25L15.75,11L17.81,10.95L18.5,9L19.19,10.95L21.25,11M18.97,15.95C19.8,15.87 20.69,17.05 20.16,17.8C19.84,18.25 19.5,18.67 19.08,19.07C15.17,23 8.84,23 4.94,19.07C1.03,15.17 1.03,8.83 4.94,4.93C5.34,4.53 5.76,4.17 6.21,3.85C6.96,3.32 8.14,4.21 8.06,5.04C7.79,7.9 8.75,10.87 10.95,13.06C13.14,15.26 16.1,16.22 18.97,15.95Z',
    route: 'M18,15A3,3 0 0,1 21,18A3,3 0 0,1 18,21C16.69,21 15.58,20.17 15.17,19H14V17H15.17C15.58,15.83 16.69,15 18,15M18,17A1,1 0 0,0 17,18A1,1 0 0,0 18,19A1,1 0 0,0 19,18A1,1 0 0,0 18,17M18,8A1.43,1.43 0 0,0 19.43,6.57C19.43,5.78 18.79,5.14 18,5.14C17.21,5.14 16.57,5.78 16.57,6.57A1.43,1.43 0 0,0 18,8M18,2.57A4,4 0 0,1 22,6.57C22,9.56 18,14 18,14C18,14 14,9.56 14,6.57A4,4 0 0,1 18,2.57M8.83,17H10V19H8.83C8.42,20.17 7.31,21 6,21A3,3 0 0,1 3,18C3,16.69 3.83,15.58 5,15.17V14H7V15.17C7.85,15.47 8.53,16.15 8.83,17M6,17A1,1 0 0,0 5,18A1,1 0 0,0 6,19A1,1 0 0,0 7,18A1,1 0 0,0 6,17M6,3A3,3 0 0,1 9,6C9,7.31 8.17,8.42 7,8.83V10H5V8.83C3.83,8.42 3,7.31 3,6A3,3 0 0,1 6,3M6,5A1,1 0 0,0 5,6A1,1 0 0,0 6,7A1,1 0 0,0 7,6A1,1 0 0,0 6,5M11,19V17H13V19H11M7,13H5V11H7V13Z',
    straight:
        'M5,15A4,4 0 0,1 7.4,15.8L15.8,7.4A4,4 0 1,1 18.2,8.9L17.2,8.8L8.8,17.2A4,4 0 1,1 5,15M5,17A2,2 0 1,0 5,21A2,2 0 0,0 5,17Z',
    // a route goes into the planner; a file is opened; one is saved
    take: 'M12,2C15.31,2 18,4.66 18,7.95C18,12.41 12,19 12,19C12,19 6,12.41 6,7.95C6,4.66 8.69,2 12,2M12,6A2,2 0 0,0 10,8A2,2 0 0,0 12,10A2,2 0 0,0 14,8A2,2 0 0,0 12,6M20,19C20,21.21 16.42,23 12,23C7.58,23 4,21.21 4,19C4,17.71 5.22,16.56 7.11,15.83L7.75,16.74C6.67,17.19 6,17.81 6,18.5C6,19.88 8.69,21 12,21C15.31,21 18,19.88 18,18.5C18,17.81 17.33,17.19 16.25,16.74L16.89,15.83C18.78,16.56 20,17.71 20,19Z',
    open: 'M19,20H4C2.89,20 2,19.1 2,18V6C2,4.89 2.89,4 4,4H10L12,6H19A2,2 0 0,1 21,8H21L4,8V18L6.14,10H23.21L20.93,18.5C20.7,19.37 19.92,20 19,20Z',
    save: 'M5,20H19V18H5M19,9H15V3H9V9H5L12,16L19,9Z',
    undo: 'M12.5,8C9.85,8 7.45,9 5.6,10.6L2,7V16H11L7.38,12.38C8.77,11.22 10.54,10.5 12.5,10.5C16.04,10.5 19.05,12.81 20.1,16L22.47,15.22C21.08,11.03 17.15,8 12.5,8Z',
    reverse: 'M21,9L17,5V8H10V10H17V13M7,11L3,15L7,19V16H14V14H7V11Z',
    trash: 'M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z',
    fullscreen: 'M5,5H10V7H7V10H5V5M14,5H19V10H17V7H14V5M17,14H19V19H14V17H17V14M10,17V19H5V14H7V17H10Z',
} as const;

export type IconName = keyof typeof ICONS;
