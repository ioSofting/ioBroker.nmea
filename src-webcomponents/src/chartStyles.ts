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

/** The colors of the wind, as in the wind instrument */
export const TRUE_WIND = '#FFDF00';
/** Marks a value whose sensor failed */
export const SUBSTITUTE = '#FFB454';
/** The wind beside the chart */
const WIND_HAND = '#FFCB54';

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
.card header button {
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
.cell .name, .position span {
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
.wind, .route, .position { border-top: 1px solid #314456; padding-top: calc(var(--u) * 5.5); }
.head {
    display: flex;
    align-items: baseline;
    gap: calc(var(--u) * 2.4);
    font-size: max(11px, calc(var(--u) * 4.5));
    color: #C0D0DE;
    white-space: nowrap;
}
.head h3 { flex: 1; color: #F4F9FF; }
.dial {
    width: calc(var(--u) * 70.8);
    height: calc(var(--u) * 70.8);
    margin: calc(var(--u) * 4) auto calc(var(--u) * 5);
}
.dial .face { fill: #091521; stroke: #304758; stroke-width: 3; }
.dial .port, .dial .starboard { fill: none; stroke: #FF6B62; stroke-width: 5; }
.dial .starboard { stroke: #43D9A0; }
.dial .tick { stroke: #7E97A9; stroke-width: 1.4; }
.dial .tick.big { stroke: #A9C0D0; stroke-width: 3.4; }
.dial text { font-size: 15px; font-weight: 600; fill: #BDD2DF; text-anchor: middle; }
.dial .hull { fill: #20394D; stroke: #CFDFEB; stroke-width: 2.6; stroke-linejoin: round; }
.dial .deck { fill: none; stroke: #668498; stroke-width: 1.6; }
.hand { fill: ${WIND_HAND}; stroke: ${WIND_HAND}; stroke-width: 2; stroke-linejoin: round; }
/* the apparent wind is hollow */
.hand.apparent { fill: #091521; }
.wind .cell .name { color: ${WIND_HAND}; }
.wind .cell .num { font-size: calc(var(--u) * 11.8); }
.key { display: inline-block !important; width: 0.6em; height: 0.8em; margin-left: 0.35em; }
.key .hand { stroke-width: 4; }

.route .num { font-size: calc(var(--u) * 9); }
.route .target { margin-bottom: calc(var(--u) * 2.5); }
.route .target .num { overflow: hidden; text-overflow: ellipsis; letter-spacing: 0; }
.route .pair + .pair { margin-top: calc(var(--u) * 2.5); }
.position { display: flex; align-items: center; gap: calc(var(--u) * 4.2); }
.position svg { width: calc(var(--u) * 7); height: calc(var(--u) * 7); fill: none; stroke: #60D9EF; stroke-width: 1.8; }
.position div {
    flex: 1;
    font-family: 'Courier New', Courier, monospace;
    font-size: max(11px, calc(var(--u) * 5.2));
    line-height: 1.45;
    white-space: nowrap;
    color: #DCEBF6;
}

/* with a route the dial makes room for it */
.routed { gap: calc(var(--u) * 3); padding-block: calc(var(--u) * 4); }
.routed .depth { min-height: 0; padding-block: calc(var(--u) * 1.5); }
.routed .wind, .routed .route, .routed .position { padding-top: calc(var(--u) * 3); }
.routed .wind, .half .wind { display: grid; grid-template-columns: auto 1fr; align-items: center; column-gap: calc(var(--u) * 5); }
.routed .head { grid-column: 1 / -1; }
.routed .dial { width: calc(var(--u) * 45); height: calc(var(--u) * 45); margin: calc(var(--u) * 1.5) 0 0; }
.routed .wind .pair { grid-template-columns: 1fr; gap: calc(var(--u) * 2); }
.routed .wind .pair .cell + .cell { border: 0; padding: 0; }

/* only what matters most, in one column */
.compact .panel { width: clamp(132px, min(14cqw, 26cqh), 230px); }
.compact .values { --u: 1.75cqi; }
.compact .extra, .compact .dial, .compact .spark, .compact h2, .compact .head { display: none; }
.compact header { justify-content: space-between; }
.compact .depth { flex-wrap: wrap; }
.compact .depth > span { text-align: left; }
.compact .pair, .compact .wind { grid-template-columns: 1fr; gap: calc(var(--u) * 4); }
.compact .pair .cell + .cell { border-left: 0; padding-left: 0; }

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
    .values .wind { grid-row: span 2; display: grid; grid-template-columns: auto 1fr; align-items: center; column-gap: calc(var(--u) * 4); }
    .values .head { grid-column: 1 / -1; }
    .values .dial { width: calc(var(--u) * 42); height: calc(var(--u) * 42); margin: calc(var(--u) * 2) 0 0; }
    .cell .num small { margin-left: calc(var(--u) * 1.8); }
    .values .wind .pair { grid-template-columns: 1fr; gap: calc(var(--u) * 2); }
    .values .wind .pair .cell + .cell { border: 0; padding: 0; }
    .values .wind, .values .route, .values .position { border-top: 0; padding-top: 0; }
    .compact .pair { grid-template-columns: 1fr 1fr; gap: 0; }
    .position { flex-wrap: wrap; }
    .position span { display: none; }
}
/* the copyright takes three lines */
@container (max-width: 480px) {
    .tools.bottom { bottom: 46px; }
}
/* a small tile: only what matters most; the copyright of the maps is in the menu of the layers */
@container ((max-width: 420px) and (max-height: 500px)) or (max-height: 300px) {
    .extra, .values header, .values .spark, .values .dial, .head, .copyright .long, .rose, .tool.night { display: none; }
    .values .wind { display: block; }
    .values .wind .pair { grid-template-columns: 1fr 1fr; }
    .alarms { left: 10px; right: 54px; }
    .alarms div { font-size: 12px; padding: 4px 8px; }
    .copyright { max-width: none; }
    .tools { right: 6px; gap: 6px; }
    .tools.bottom { bottom: 22px; }
    .tools.top { top: 6px; }
    button.tool { width: 38px; height: 38px; }
    .menu { right: 50px; top: 6px; }
}
`;

/** Material Design icons */
export const ICONS = {
    boat: 'M11 3 4 15h7V3zm2 1v11h7L13 4zM3 17l1.5 3h15l1.5-3H3z',
    plus: 'M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z',
    minus: 'M19,13H5V11H19V13Z',
    center: 'M12,8A4,4 0 0,1 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12A4,4 0 0,1 12,8M3.05,13H1V11H3.05C3.5,6.83 6.83,3.5 11,3.05V1H13V3.05C17.17,3.5 20.5,6.83 20.95,11H23V13H20.95C20.5,17.17 17.17,20.5 13,20.95V23H11V20.95C6.83,20.5 3.5,17.17 3.05,13M12,5A7,7 0 0,0 5,12A7,7 0 0,0 12,19A7,7 0 0,0 19,12A7,7 0 0,0 12,5Z',
    layers: 'M12,16L19.36,10.27L21,9L12,2L3,9L4.63,10.27M12,18.54L4.62,12.81L3,14.07L12,21.07L21,14.07L19.37,12.8L12,18.54Z',
    night: 'M17.75,4.09L15.22,6.03L16.13,9.09L13.5,7.28L10.87,9.09L11.78,6.03L9.25,4.09L12.44,4L13.5,1L14.56,4L17.75,4.09M21.25,11L19.61,12.25L20.2,14.23L18.5,13.06L16.8,14.23L17.39,12.25L15.75,11L17.81,10.95L18.5,9L19.19,10.95L21.25,11M18.97,15.95C19.8,15.87 20.69,17.05 20.16,17.8C19.84,18.25 19.5,18.67 19.08,19.07C15.17,23 8.84,23 4.94,19.07C1.03,15.17 1.03,8.83 4.94,4.93C5.34,4.53 5.76,4.17 6.21,3.85C6.96,3.32 8.14,4.21 8.06,5.04C7.79,7.9 8.75,10.87 10.95,13.06C13.14,15.26 16.1,16.22 18.97,15.95Z',
    fullscreen: 'M5,5H10V7H7V10H5V5M14,5H19V10H17V7H14V5M17,14H19V19H14V17H17V14M10,17V19H5V14H7V17H10Z',
} as const;

export type IconName = keyof typeof ICONS;
