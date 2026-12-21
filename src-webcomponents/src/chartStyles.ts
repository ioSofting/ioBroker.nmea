/** The colors, the styles and the icons of the chart plotter (`ChartPlotter.tsx`) */

/** What is drawn on the chart by day: dark on the light chart */
export const DAY = {
    water: '#D6EAF6',
    ink: '#14222E',
    halo: '#FFFFFF',
    boat: '#12305A',
    cog: '#0B62C4',
    track: '#12305A',
    route: '#C2006E',
    ais: '#1E7B34',
    aton: '#7A2BB8',
    rings: '#33475A',
};

export type ChartColors = typeof DAY;

/** And by night: light on the dark chart */
export const NIGHT: ChartColors = {
    water: '#0B1A26',
    ink: '#D5DEE6',
    halo: '#05090D',
    boat: '#5AA2FF',
    cog: '#5AA2FF',
    track: '#5AA2FF',
    route: '#FF5FB4',
    ais: '#57C776',
    aton: '#C48BF0',
    rings: '#8CA0B3',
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
@media (prefers-reduced-motion: reduce) { .risk { animation: none; } }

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
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
}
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
.compact .extra, .compact .face, .compact .spark, .compact h2, .compact .tabs { display: none; }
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
    .panel, .compact .panel { width: 100%; max-height: 42cqh; }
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
/* the copyright takes three lines */
@container (max-width: 480px) {
    .tools.bottom { bottom: 46px; }
}
/* a small tile: only what matters most; the copyright of the maps is in the menu of the layers */
@container ((max-width: 420px) and (max-height: 500px)) or (max-height: 300px) {
    .extra, .values .position, .values header, .values .spark, .face, .tabs, .copyright .long, .rose, .tool.night { display: none; }
    .values .gauge.gauge.gauge { grid-template-columns: 1fr 1fr; grid-template-rows: auto; }
    .values .gauge.gauge .reading { grid-area: auto; display: block; justify-self: start; text-align: left; }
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
    fullscreen: 'M5,5H10V7H7V10H5V5M14,5H19V10H17V7H14V5M17,14H19V19H14V17H17V14M10,17V19H5V14H7V17H10Z',
} as const;

export type IconName = keyof typeof ICONS;
