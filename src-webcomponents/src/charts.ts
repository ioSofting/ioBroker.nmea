/**
 * The layers that make a sea chart of a street map, for the chart plotter: the depths as colored areas (EMODnet
 * Bathymetry, the seas of Europe) and the sea marks (OpenSeaMap, the whole world). Both work without an API key.
 *
 * A chart of the own (`{z}/{x}/{y}` tiles or a WMS) can replace the map: a tile server on board, which works
 * without internet, or an official chart, e.g. the one of the Norwegian mapping authority.
 */
import type { TileSource } from './MapTiles';
// with the extension: the tests load this file without a bundler
import { toMercator } from './nautic.ts';

/** Half the circumference of the earth in Web Mercator meters */
const WORLD_M = 20037508.342789244;

const EMODNET_WMS = 'https://ows.emodnet-bathymetry.eu/wms';

export const SEAMARKS: TileSource = {
    url: (z: number, x: number, y: number): string => `https://tiles.openseamap.org/seamark/${z}/${x}/${y}.png`,
    // farther out the tiles are empty
    minZoom: 9,
    maxZoom: 18,
    attribution: '© OpenSeaMap contributors',
};

/** From the shallowest to the deepest band, as on a paper chart: the shallower, the darker */
const DEPTH_COLORS = {
    day: ['#5FA3D6', '#94C8E8', '#BFE0F3', '#DCEEF9', '#F7FBFE'],
    night: ['#2F6F9E', '#215577', '#183F5A', '#112E43', '#0B2030'],
};

/** The corners of a tile in Web Mercator meters: west,south,east,north */
function tileBox(z: number, x: number, y: number): string {
    const size = (2 * WORLD_M) / 2 ** z;
    return [x * size - WORLD_M, WORLD_M - (y + 1) * size, (x + 1) * size - WORLD_M, WORLD_M - y * size]
        .map(v => v.toFixed(2))
        .join(',');
}

/**
 * The limits of the depth bands in meters: the first one ends at the safety depth of the boat
 *
 * @param safetyDepth the depth the boat needs
 */
export function getDepthBands(safetyDepth: number): number[] {
    return [1, 2, 4, 8].map(factor => Math.round(safetyDepth * factor * 10) / 10);
}

const depthSources = new Map<string, TileSource>();

/**
 * The depths as colored areas; land is transparent. The server draws them in the colors of the request (SLD).
 *
 * @param safetyDepth shallower water has the darkest color
 * @param night the colors for the night
 */
export function getDepthSource(safetyDepth: number, night: boolean): TileSource {
    const key = `${safetyDepth}|${night}`;
    let source = depthSources.get(key);
    if (!source) {
        const colors = night ? DEPTH_COLORS.night : DEPTH_COLORS.day;
        // the heights are negative below the sea level, every entry is the upper limit of its color
        const entries = [
            ...getDepthBands(safetyDepth)
                .map((depth, i) => ({ quantity: -depth, color: colors[i + 1] }))
                .reverse(),
            { quantity: 0, color: colors[0] },
        ].map(e => `<ColorMapEntry color="${e.color}" quantity="${e.quantity}"/>`);
        const style =
            '<StyledLayerDescriptor version="1.0.0"><NamedLayer><Name>emodnet:mean</Name><UserStyle>' +
            '<FeatureTypeStyle><Rule><RasterSymbolizer><ColorMap type="intervals">' +
            `${entries.join('')}<ColorMapEntry color="#000000" quantity="9000" opacity="0"/>` +
            '</ColorMap></RasterSymbolizer></Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>';
        const params = new URLSearchParams({
            service: 'WMS',
            version: '1.1.1',
            request: 'GetMap',
            layers: 'emodnet:mean',
            srs: 'EPSG:3857',
            width: '512',
            height: '512',
            format: 'image/png',
            transparent: 'true',
            interpolations: 'bicubic',
            SLD_BODY: style,
        }).toString();
        source = {
            url: (z: number, x: number, y: number): string => `${EMODNET_WMS}?${params}&bbox=${tileBox(z, x, y)}`,
            minZoom: 5,
            // the grid is about 115 m wide: closer tiles only cost time
            maxZoom: 13,
            attribution: '© EMODnet Bathymetry',
        };
        depthSources.set(key, source);
    }
    return source;
}

/**
 * The depth on the chart at a point, in meters
 *
 * @param lat latitude
 * @param lon longitude
 * @returns negative on land (the height), null where there are no data
 */
export async function getChartDepth(lat: number, lon: number): Promise<number | null> {
    const point = toMercator(lat, lon);
    const x = (point.x * 2 - 1) * WORLD_M;
    const y = (1 - point.y * 2) * WORLD_M;
    const params = new URLSearchParams({
        service: 'WMS',
        version: '1.1.1',
        request: 'GetFeatureInfo',
        layers: 'emodnet:mean',
        query_layers: 'emodnet:mean',
        srs: 'EPSG:3857',
        bbox: [x - 50, y - 50, x + 50, y + 50].map(v => v.toFixed(2)).join(','),
        width: '3',
        height: '3',
        x: '1',
        y: '1',
        info_format: 'application/json',
    });
    const response = await fetch(`${EMODNET_WMS}?${params.toString()}`);
    if (!response.ok) {
        return null;
    }
    const answer = (await response.json()) as { features?: { properties?: { Depth?: number } }[] };
    const height = answer.features?.[0]?.properties?.Depth;
    return typeof height === 'number' && Number.isFinite(height) ? -height : null;
}

/**
 * A chart of the own from the settings
 *
 * @param template a URL with `{z}`, `{x}`, `{y}` (or `{-y}` for TMS), or a WMS request with `{bbox}` (EPSG:3857)
 * @returns null if it is no such URL
 */
export function getCustomSource(template: string | undefined): TileSource | null {
    const url = (template || '').trim();
    const isTiles = url.includes('{z}') && url.includes('{x}') && (url.includes('{y}') || url.includes('{-y}'));
    // a path is a chart on the server of the page
    if (!/^(https?:\/\/[^/{}]+\/|\/)/i.test(url) || !(isTiles || url.includes('{bbox}'))) {
        return null;
    }
    return {
        url: (z: number, x: number, y: number): string =>
            url
                .replaceAll('{z}', String(z))
                .replaceAll('{x}', String(x))
                .replaceAll('{y}', String(y))
                .replaceAll('{-y}', String(2 ** z - 1 - y))
                .replaceAll('{bbox}', tileBox(z, x, y)),
        maxZoom: 18,
        // who made it is not known, but where it comes from
        attribution: url.startsWith('/') ? '' : new URL(url).host,
    };
}
