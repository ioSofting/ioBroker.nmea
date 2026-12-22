import { haversine } from './anchorTracker';
import type { DepthGrid } from './depthGrid';

/**
 * Finds the way for a boat from one point to another where the water is deep enough, in a grid of depths.
 *
 * Every cell costs something per meter: deep water 1, near shallow water more, so the way keeps clear of it. A long way
 * is searched in a coarse grid first and then, piece by piece, in the fine one. Finally the way is pulled straight.
 *
 * A harbor is smaller than a cell of the grid, so a boat in it often stands on "land". From there the way first goes
 * to the open water, over as little land and shallow water as possible.
 */

export interface LatLon {
    lat: number;
    lon: number;
}

/**
 * `harbor`: near a waypoint the grid is too coarse, one has to look; `land` and `shallow`: the way leads over it;
 * `unknown`: there are no depths
 */
export type ProblemType = 'harbor' | 'shallow' | 'land' | 'unknown';

/** A part of the way that is not safe */
export interface Problem {
    type: ProblemType;
    from: LatLon;
    to: LatLon;
    /** Meters */
    length: number;
}

export interface Leg {
    points: LatLon[];
    /** Meters */
    distance: number;
    /** The shallowest place outside of the harbors, m; null if nothing is known */
    minDepth: number | null;
    problems: Problem[];
    /** There is no way over water, or it is too long to be found: the leg is straight */
    noWay?: boolean;
}

/** The cells of a way; `closed`: there is none, `far`: it was not found in time */
type Way = number[] | 'closed' | 'far';

/** Another route was asked for in the meantime */
export class Canceled extends Error {}

const DEG = Math.PI / 180;
const METERS_PER_DEGREE = 111_195;
const NM = 1852;

/** What a meter costs, by the distance to the next unsafe cell: 1, 2 and 3 cells */
const NEAR_COST = [3, 2, 1.4];
/** Barely deep enough: the depths of the grid are not exact */
const BARELY = { factor: 1.5, cost: 1.3 };
const SHALLOW_COST = 30;
const LAND_COST = 300;
/** Everything below is safe */
const SAFE = SHALLOW_COST;
/** So many cells around a cell decide what it costs */
const MARGIN = NEAR_COST.length;

/** A straight way that costs hardly more than its length needs no search */
const GOOD_COST = 1.15;
/** So many connected safe cells are open water, not a basin: about 200 km² */
const OPEN_CELLS = 20_000;
/** So many cells are looked at on the way from a harbor to the open water */
const MAX_ESCAPE = 100_000;
/** Longer legs are searched in the coarse grid first, m */
const COARSE_FROM = 25 * NM;
/** The pieces of a long leg, m */
const PIECE = 15 * NM;
/** So many cells are looked at for one search */
const MAX_CELLS = { fine: 700_000, coarse: 1_500_000 };
/** So many cells are enough for most ways, and to see that a water is closed */
const FEW_CELLS = 100_000;
/** After so many cells the adapter does something else for a moment */
const BREATHE = 10_000;
/** What is unsafe so near to a waypoint in a harbor belongs to the harbor, m */
const HARBOR = 1200;
/** The way goes a little more directly to the goal than the exact search would: it is pulled straight afterwards */
const GREED = 1.03;

const DIRECTIONS = [
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, -1],
];

function mercator(lat: number): number {
    return Math.log(Math.tan(Math.PI / 4 + (lat * DEG) / 2));
}

/** A point on the straight line of the chart between two points; t from 0 to 1 */
function between(a: LatLon, b: LatLon, t: number): LatLon {
    if (Math.abs(a.lat - b.lat) < 0.2) {
        return { lat: a.lat + (b.lat - a.lat) * t, lon: a.lon + (b.lon - a.lon) * t };
    }
    const y = mercator(a.lat) + (mercator(b.lat) - mercator(a.lat)) * t;
    return { lat: (2 * Math.atan(Math.exp(y)) - Math.PI / 2) / DEG, lon: a.lon + (b.lon - a.lon) * t };
}

function distance(a: LatLon, b: LatLon): number {
    return haversine(a.lat, a.lon, b.lat, b.lon);
}

/** The cells that are looked at next, the best one first */
class Heap {
    private readonly ids: number[] = [];
    private readonly keys: number[] = [];

    get size(): number {
        return this.ids.length;
    }

    push(id: number, key: number): void {
        const { ids, keys } = this;
        let i = ids.length;
        while (i > 0) {
            const parent = (i - 1) >> 1;
            if (keys[parent] <= key) {
                break;
            }
            ids[i] = ids[parent];
            keys[i] = keys[parent];
            i = parent;
        }
        ids[i] = id;
        keys[i] = key;
    }

    pop(): number {
        const { ids, keys } = this;
        const top = ids[0];
        const id = ids.pop()!;
        const key = keys.pop()!;
        const n = ids.length;
        if (n) {
            let i = 0;
            for (;;) {
                let child = 2 * i + 1;
                if (child >= n) {
                    break;
                }
                if (child + 1 < n && keys[child + 1] < keys[child]) {
                    child++;
                }
                if (keys[child] >= key) {
                    break;
                }
                ids[i] = ids[child];
                keys[i] = keys[child];
                i = child;
            }
            ids[i] = id;
            keys[i] = key;
        }
        return top;
    }
}

const BLOCK_BITS = 6;
const BLOCK = 1 << BLOCK_BITS;

/** A value for every cell, in blocks of 64 × 64 cells: a search looks at a million of them */
class Blocks<T> {
    private readonly blocks = new Map<number, T>();

    private lastKey = -1;

    private last!: T;

    /** Where the cell is in its block, after `find()` */
    index = 0;

    constructor(
        private readonly cols: number,
        private readonly create: () => T,
    ) {}

    find(cell: number): T {
        const col = cell % this.cols;
        const row = (cell - col) / this.cols;
        this.index = ((row & (BLOCK - 1)) << BLOCK_BITS) | (col & (BLOCK - 1));
        const key = (row >> BLOCK_BITS) * 65536 + (col >> BLOCK_BITS);
        if (key !== this.lastKey) {
            let block = this.blocks.get(key);
            if (!block) {
                block = this.create();
                this.blocks.set(key, block);
            }
            this.lastKey = key;
            this.last = block;
        }
        return this.last;
    }
}

const NO_DIRECTION = 255;

/** How far a search is */
class Field {
    private readonly blocks: Blocks<{ sum: Float64Array; from: Uint8Array; done: Uint8Array }>;

    /** The cells whose way is known */
    done = 0;

    constructor(private readonly cols: number) {
        this.blocks = new Blocks(cols, () => ({
            sum: new Float64Array(BLOCK * BLOCK).fill(Infinity),
            from: new Uint8Array(BLOCK * BLOCK).fill(NO_DIRECTION),
            done: new Uint8Array(BLOCK * BLOCK),
        }));
    }

    /** What the way to the cell costs so far */
    sum(cell: number): number {
        return this.blocks.find(cell).sum[this.blocks.index];
    }

    /**
     * A better way to the cell
     *
     * @param cell the cell
     * @param sum what it costs
     * @param direction index of DIRECTIONS
     */
    set(cell: number, sum: number, direction = NO_DIRECTION): void {
        const block = this.blocks.find(cell);
        block.sum[this.blocks.index] = sum;
        block.from[this.blocks.index] = direction;
    }

    isDone(cell: number): boolean {
        return !!this.blocks.find(cell).done[this.blocks.index];
    }

    /** @returns false if it was finished before */
    finish(cell: number): boolean {
        const { done } = this.blocks.find(cell);
        if (done[this.blocks.index]) {
            return false;
        }
        done[this.blocks.index] = 1;
        this.done++;
        return true;
    }

    /** The cells of the way to this cell */
    trace(end: number): number[] {
        const way = [end];
        for (let cell = end; ; ) {
            const direction = this.blocks.find(cell).from[this.blocks.index];
            if (direction === NO_DIRECTION) {
                return way.reverse();
            }
            const [dx, dy] = DIRECTIONS[direction];
            cell -= dx + dy * this.cols;
            way.push(cell);
        }
    }
}

/** The grid as the search sees it: what the cells cost */
class CostGrid {
    /** Cells in a row of the whole world: the number of a cell is `row * cols + col` */
    readonly cols: number;

    /** 0: not calculated yet */
    private readonly costs: Blocks<Float32Array>;

    constructor(
        readonly grid: DepthGrid,
        private readonly safeDepth: number,
    ) {
        this.cols = 360 * grid.cellsPerDegree;
        this.costs = new Blocks(this.cols, () => new Float32Array(BLOCK * BLOCK));
    }

    cell({ lat, lon }: LatLon): number {
        const { cellsPerDegree } = this.grid;
        return Math.floor((90 - lat) * cellsPerDegree) * this.cols + Math.floor((lon + 180) * cellsPerDegree);
    }

    point(cell: number): LatLon {
        const { cellsPerDegree } = this.grid;
        return {
            lat: 90 - (Math.floor(cell / this.cols) + 0.5) / cellsPerDegree,
            lon: ((cell % this.cols) + 0.5) / cellsPerDegree - 180,
        };
    }

    /** The width of a cell from north to south, m */
    get height(): number {
        return METERS_PER_DEGREE / this.grid.cellsPerDegree;
    }

    depth(cell: number): number {
        return this.grid.depth(cell % this.cols, Math.floor(cell / this.cols));
    }

    async prepare(cell: number): Promise<void> {
        const col = cell % this.cols;
        const row = Math.floor(cell / this.cols);
        if (!this.grid.isReady(col, row, MARGIN + 1)) {
            await this.grid.prepare(col, row, MARGIN + 1);
        }
    }

    isReady(cell: number): boolean {
        return this.grid.isReady(cell % this.cols, Math.floor(cell / this.cols), MARGIN + 1);
    }

    /** What a meter costs in this cell */
    cost(cell: number): number {
        const block = this.costs.find(cell);
        const { index } = this.costs;
        return (block[index] ||= this.calculate(cell));
    }

    isSafe(cell: number): boolean {
        return this.cost(cell) < SAFE;
    }

    private calculate(cell: number): number {
        const col = cell % this.cols;
        const row = Math.floor(cell / this.cols);
        const depth = this.grid.depth(col, row);
        if (!(depth >= this.safeDepth)) {
            return depth > 0 ? SHALLOW_COST : LAND_COST;
        }
        const base = depth < this.safeDepth * BARELY.factor ? BARELY.cost : 1;
        for (let r = 1; r <= MARGIN; r++) {
            for (let i = -r; i <= r; i++) {
                if (
                    !(this.grid.depth(col + i, row - r) >= this.safeDepth) ||
                    !(this.grid.depth(col + i, row + r) >= this.safeDepth) ||
                    !(this.grid.depth(col - r, row + i) >= this.safeDepth) ||
                    !(this.grid.depth(col + r, row + i) >= this.safeDepth)
                ) {
                    return Math.max(base, NEAR_COST[r - 1]);
                }
            }
        }
        return base;
    }
}

export interface FinderOptions {
    fine: DepthGrid;
    coarse: DepthGrid;
    /** The water has to be so deep, m */
    safeDepth: number;
    isCanceled?: () => boolean;
}

export class RouteFinder {
    private readonly fine: CostGrid;

    private readonly coarse: CostGrid;

    private looked = 0;

    constructor(private readonly options: FinderOptions) {
        this.fine = new CostGrid(options.fine, options.safeDepth);
        this.coarse = new CostGrid(options.coarse, options.safeDepth);
    }

    /**
     * The way between two waypoints
     *
     * @param from the first one
     * @param to the second one
     */
    async findLeg(from: LatLon, to: LatLon): Promise<Leg> {
        const straight = await this.lineCost(from, to);
        if (straight.isSafe && straight.cost <= straight.length * GOOD_COST) {
            return this.finish([from, to]);
        }
        const way = await this.search(from, to);
        if (!way) {
            return { ...(await this.finish([from, to])), noWay: true };
        }
        return this.finish(await this.straighten(way));
    }

    /** The straight line, e.g. through a canal that is too narrow for the grid, with what is not good on it */
    findDirect(from: LatLon, to: LatLon): Promise<Leg> {
        return this.finish([from, to]);
    }

    /** The leg if the depths are not known */
    static straight(from: LatLon, to: LatLon): Leg {
        const length = distance(from, to);
        return {
            points: [from, to],
            distance: length,
            minDepth: null,
            problems: [{ type: 'unknown', from, to, length }],
        };
    }

    /** Other work of the adapter goes on; stops if the route is not needed any more */
    private async breathe(): Promise<void> {
        if (++this.looked % BREATHE === 0) {
            await new Promise(resolve => setImmediate(resolve));
            if (this.options.isCanceled?.()) {
                throw new Canceled();
            }
        }
    }

    // ---- the search -------------------------------------------------------------------------------------------

    private async search(from: LatLon, to: LatLon): Promise<LatLon[] | null> {
        const { fine } = this;
        const start = fine.cell(from);
        const goal = fine.cell(to);
        await Promise.all([fine.prepare(start), fine.prepare(goal)]);
        if (Number.isNaN(fine.depth(start)) || Number.isNaN(fine.depth(goal))) {
            return null;
        }
        const out = await this.findOpenWater(start, goal);
        if (!out) {
            return null;
        }
        const wrap = (cells: number[]): LatLon[] => [from, ...cells.map(cell => fine.point(cell)), to];
        if (out[out.length - 1] === goal) {
            return wrap(out);
        }
        const back = await this.findOpenWater(goal, start);
        if (!back) {
            return null;
        }
        back.reverse();
        const a = out[out.length - 1];
        const b = back[0];
        const main = await this.findMain(a, b);
        return main && wrap([...out, ...main.slice(1, -1), ...back]);
    }

    /** The way from one open water to the other, if need be over shallow water */
    private async findMain(a: number, b: number): Promise<number[] | null> {
        const { fine } = this;
        const isNear = distance(fine.point(a), fine.point(b)) < COARSE_FROM;
        // most ways are found soon
        let way = isNear ? await this.findWater(fine, a, b, FEW_CELLS) : ('far' as Way);
        if (way === 'far') {
            // from the other end one sees it at once if that water is closed
            const back = await this.findWater(fine, b, a, FEW_CELLS);
            if (typeof back !== 'string') {
                return back.reverse();
            }
            if (back === 'closed') {
                way = back;
            } else {
                way = isNear ? await this.findWater(fine, a, b, MAX_CELLS.fine) : (await this.findFar(a, b)) || 'far';
            }
        }
        if (way === 'far') {
            way = isNear ? (await this.findFar(a, b)) || way : await this.findWater(fine, a, b, MAX_CELLS.fine);
        }
        if (typeof way === 'string') {
            way = await this.findWater(fine, a, b, MAX_CELLS.fine, LAND_COST);
        }
        return typeof way === 'string' ? null : way;
    }

    /**
     * The way from a place, e.g. in a harbor, to the open water
     *
     * @param start the cell
     * @param goal if it is on the way, the search ends there
     * @returns the cells of the way, null if the water is too far away
     */
    private async findOpenWater(start: number, goal: number): Promise<number[] | null> {
        const { fine } = this;
        const field = new Field(fine.cols);
        field.set(start, 0);
        /** The cells of basins that are too small */
        const basins = new Set<number>();
        const heap = new Heap();
        heap.push(start, 0);
        while (heap.size && field.done < MAX_ESCAPE) {
            const cell = heap.pop();
            if (!field.finish(cell)) {
                continue;
            }
            await this.breathe();
            if (!fine.isReady(cell)) {
                await fine.prepare(cell);
            }
            if (cell === goal || (fine.isSafe(cell) && !basins.has(cell) && (await this.isOpen(cell, basins)))) {
                return field.trace(cell);
            }
            const sumBefore = field.sum(cell);
            const width = fine.height * Math.cos(fine.point(cell).lat * DEG);
            for (let d = 0; d < DIRECTIONS.length; d++) {
                const [dx, dy] = DIRECTIONS[d];
                const next = cell + dx + dy * fine.cols;
                if (!field.isDone(next)) {
                    const step = Math.hypot(dx * width, dy * fine.height);
                    const sum = sumBefore + (step * (fine.cost(cell) + fine.cost(next))) / 2;
                    if (sum < field.sum(next)) {
                        field.set(next, sum, d);
                        heap.push(next, sum);
                    }
                }
            }
        }
        return null;
    }

    /** Is a safe cell part of a large water? If not, its cells are added to the basins */
    private async isOpen(start: number, basins: Set<number>): Promise<boolean> {
        const { fine } = this;
        const seen = new Set([start]);
        // a Set runs also through what is added meanwhile
        for (const cell of seen) {
            if (seen.size >= OPEN_CELLS) {
                return true;
            }
            await this.breathe();
            for (const next of [cell - 1, cell + 1, cell - fine.cols, cell + fine.cols]) {
                if (!seen.has(next)) {
                    if (!fine.isReady(next)) {
                        await fine.prepare(next);
                    }
                    if (fine.isSafe(next)) {
                        seen.add(next);
                    }
                }
            }
        }
        seen.forEach(cell => basins.add(cell));
        return false;
    }

    /**
     * The shortest way through safe water (A*)
     *
     * @param costs the grid
     * @param start the first cell
     * @param goal the last cell
     * @param maxCells the search gives up after so many
     * @param maxCost cells that cost so much are not entered
     * @returns the cells of the way, or why there is none
     */
    private async findWater(
        costs: CostGrid,
        start: number,
        goal: number,
        maxCells: number,
        maxCost = SAFE,
    ): Promise<Way> {
        const { cols, height } = costs;
        const goalCol = goal % cols;
        const goalRow = Math.floor(goal / cols);
        const lat = Math.max(Math.abs(costs.point(start).lat), Math.abs(costs.point(goal).lat));
        const minWidth = height * Math.cos(lat * DEG);
        const diagonal = Math.hypot(minWidth, height);
        // at least so much it costs from there to the goal, in steps of the grid
        const rest = (cell: number): number => {
            const dx = Math.abs((cell % cols) - goalCol);
            const dy = Math.abs(Math.floor(cell / cols) - goalRow);
            const both = Math.min(dx, dy);
            return GREED * (both * diagonal + (dx - both) * minWidth + (dy - both) * height);
        };
        const field = new Field(cols);
        field.set(start, 0);
        const heap = new Heap();
        heap.push(start, rest(start));
        while (heap.size) {
            const cell = heap.pop();
            if (cell === goal) {
                return field.trace(cell);
            }
            if (!field.finish(cell)) {
                continue;
            }
            if (field.done > maxCells) {
                return 'far';
            }
            await this.breathe();
            if (!costs.isReady(cell)) {
                await costs.prepare(cell);
            }
            const sumBefore = field.sum(cell);
            const costHere = costs.cost(cell);
            const width = height * Math.cos((90 - (Math.floor(cell / cols) + 0.5) / costs.grid.cellsPerDegree) * DEG);
            const across = Math.hypot(width, height);
            for (let d = 0; d < DIRECTIONS.length; d++) {
                const [dx, dy] = DIRECTIONS[d];
                const next = cell + dx + dy * cols;
                if (field.isDone(next)) {
                    continue;
                }
                const costThere = costs.cost(next);
                if (costThere >= maxCost) {
                    continue;
                }
                const step = dx && dy ? across : dx ? width : height;
                const sum = sumBefore + (step * (costHere + costThere)) / 2;
                if (sum < field.sum(next)) {
                    field.set(next, sum, d);
                    heap.push(next, sum + rest(next));
                }
            }
        }
        return 'closed';
    }

    /** A long way: first in the coarse grid, then its pieces in the fine one */
    private async findFar(start: number, goal: number): Promise<number[] | null> {
        const { fine, coarse } = this;
        const a = await this.nearestSafe(coarse, coarse.cell(fine.point(start)), 6);
        const b = await this.nearestSafe(coarse, coarse.cell(fine.point(goal)), 6);
        const rough = a !== null && b !== null ? await this.findWater(coarse, a, b, MAX_CELLS.coarse) : null;
        if (!rough || typeof rough === 'string') {
            return null;
        }
        const piece = async (from: number, to: number, i: number, j: number): Promise<number[] | null> => {
            const p = fine.point(from);
            const q = fine.point(to);
            const line = await this.lineCost(p, q);
            if (line.isSafe && line.cost <= line.length * GOOD_COST) {
                return [from, to];
            }
            const length = distance(p, q);
            if (length > PIECE && j - i > 1) {
                // the middle of the rough way, or the next place beside it that is safe in the fine grid as well
                const middle = (i + j) >> 1;
                for (let k = 0; middle - k > i || middle + k < j; k++) {
                    for (const n of k ? [middle - k, middle + k] : [middle]) {
                        const via =
                            n > i && n < j ? await this.nearestSafe(fine, fine.cell(coarse.point(rough[n])), 4) : null;
                        if (via !== null) {
                            const first = await piece(from, via, i, n);
                            const second = first && (await piece(via, to, n, j));
                            return second && [...first, ...second.slice(1)];
                        }
                    }
                }
            }
            const way = await this.findWater(fine, from, to, MAX_CELLS.fine);
            return typeof way === 'string' ? null : way;
        };
        return piece(start, goal, 0, rough.length - 1);
    }

    /** The next safe cell, at most so many cells away; null if there is none */
    private async nearestSafe(costs: CostGrid, cell: number, radius: number): Promise<number | null> {
        for (let r = 0; r <= radius; r++) {
            for (let dy = -r; dy <= r; dy++) {
                for (let dx = -r; dx <= r; dx += Math.abs(dy) === r || !r ? 1 : 2 * r) {
                    const next = cell + dx + dy * costs.cols;
                    await costs.prepare(next);
                    if (costs.isSafe(next)) {
                        return next;
                    }
                }
            }
        }
        return null;
    }

    // ---- the line ---------------------------------------------------------------------------------------------

    /** Runs along the straight line of the chart in the fine grid, half a cell at a time */
    private async walk(
        a: LatLon,
        b: LatLon,
        visit: (cell: number, t: number, meters: number) => void,
    ): Promise<number> {
        const { fine } = this;
        const length = distance(a, b);
        const n = Math.max(1, Math.ceil(length / (fine.height / 2.5)));
        for (let i = 0; i < n; i++) {
            const t = (i + 0.5) / n;
            const cell = fine.cell(between(a, b, t));
            if (!fine.isReady(cell)) {
                await fine.prepare(cell);
            }
            visit(cell, t, length / n);
        }
        return length;
    }

    private async lineCost(a: LatLon, b: LatLon): Promise<{ cost: number; length: number; isSafe: boolean }> {
        let cost = 0;
        let isSafe = true;
        const length = await this.walk(a, b, (cell, _t, meters) => {
            cost += this.fine.cost(cell) * meters;
            isSafe &&= this.fine.isSafe(cell);
        });
        return { cost, length, isSafe };
    }

    /** Leaves out the points that are not needed: the boat goes straight where that costs no more */
    private async straighten(way: LatLon[]): Promise<LatLon[]> {
        // where the way through the grid turns
        const turns = way.filter((p, i) => {
            const before = way[i - 1];
            const after = way[i + 1];
            return (
                !before ||
                !after ||
                Math.abs((p.lat - before.lat) * (after.lon - p.lon) - (after.lat - p.lat) * (p.lon - before.lon)) > 1e-9
            );
        });
        // what the way costs up to every turn
        const sums = [0];
        for (let i = 1; i < turns.length; i++) {
            sums.push(sums[i - 1] + (await this.lineCost(turns[i - 1], turns[i])).cost);
        }
        const isGood = async (i: number, j: number): Promise<boolean> => {
            if (j === i + 1) {
                return true;
            }
            const line = await this.lineCost(turns[i], turns[j]);
            // where the grid knows no water, every corner of its cells would be a turn
            const tolerance = sums[j] - sums[i] > line.length * SAFE ? 1.08 : 1.002;
            return line.cost <= (sums[j] - sums[i]) * tolerance;
        };
        const points = [turns[0]];
        for (let i = 0; i < turns.length - 1; ) {
            // farther and farther, then the last good one
            let good = i + 1;
            let bad = turns.length;
            for (let step = 1; good + step < bad; step *= 2) {
                if (await isGood(i, good + step)) {
                    good += step;
                } else {
                    bad = good + step;
                }
            }
            while (bad - good > 1) {
                const middle = (good + bad) >> 1;
                if (await isGood(i, middle)) {
                    good = middle;
                } else {
                    bad = middle;
                }
            }
            await this.breathe();
            points.push(turns[good]);
            i = good;
        }
        return points;
    }

    /** The length of the way, its shallowest place and the parts that are not safe */
    private async finish(points: LatLon[]): Promise<Leg> {
        const { fine } = this;
        const { safeDepth } = this.options;
        const total = points.slice(1).reduce((sum, p, i) => sum + distance(points[i], p), 0);
        const runs: (Problem & { start: number; end: number; depth: number })[] = [];
        let run: (typeof runs)[number] | null = null;
        let minDepth = Infinity;
        let gone = 0;
        const rank: ProblemType[] = ['harbor', 'shallow', 'land', 'unknown'];
        for (let i = 1; i < points.length; i++) {
            const a = points[i - 1];
            const b = points[i];
            const before = gone;
            gone += await this.walk(a, b, (cell, t, meters) => {
                const depth = fine.depth(cell);
                if (depth >= safeDepth) {
                    minDepth = Math.min(minDepth, depth);
                    run = null;
                    return;
                }
                const type = Number.isNaN(depth) ? 'unknown' : depth > 0 ? 'shallow' : 'land';
                const half = meters / 2 / (distance(a, b) || 1);
                const middle = before + distance(a, b) * t;
                if (!run) {
                    run = {
                        type,
                        from: between(a, b, Math.max(0, t - half)),
                        to: b,
                        length: 0,
                        start: middle - meters / 2,
                        end: 0,
                        depth: Infinity,
                    };
                    runs.push(run);
                }
                if (rank.indexOf(type) > rank.indexOf(run.type)) {
                    run.type = type;
                }
                run.depth = Math.min(run.depth, depth > 0 ? depth : Infinity);
                run.to = between(a, b, Math.min(1, t + half));
                run.end = middle + meters / 2;
                run.length = run.end - run.start;
            });
        }
        // a waypoint on "land" is in a harbor that is smaller than the cells
        const cell = fine.height;
        const inHarbor = [
            !!runs.length && runs[0].start < cell,
            !!runs.length && total - runs[runs.length - 1].end < cell,
        ];
        const problems = runs.map(({ start, end, depth, ...problem }) => {
            if (
                problem.type !== 'unknown' &&
                ((inHarbor[0] && end < HARBOR) || (inHarbor[1] && total - start < HARBOR))
            ) {
                problem.type = 'harbor';
            } else if (problem.type === 'shallow') {
                minDepth = Math.min(minDepth, depth);
            }
            return problem;
        });
        return { points, distance: total, minDepth: Number.isFinite(minDepth) ? minDepth : null, problems };
    }
}
