/**
 * What the adapter marine-vision sees with the camera on the mast: a picture of every boat around, and the position
 * of those without AIS, estimated from the picture.
 *
 * `marine-vision.<n>.boats.list` is a JSON with all boats. The ones with `source: "ais"` lie where their AIS says,
 * the others (`"image"`) where the camera sees their waterline: bearing within a degree or two, the distance the less
 * certain the farther away. The pictures come one by one with the message `boatImage`, when they are looked at.
 */
import type { WebComponentSocket } from '@iobroker/web-components';

/** Nothing answers for so long: the picture is not there */
const PHOTO_TIMEOUT_MS = 15_000;
/** So long after a failure it is asked again */
const PHOTO_RETRY_MS = 30_000;
/** At most so many pictures are kept */
const MAX_PHOTOS = 40;

const LIST_ID = /^marine-vision\.\d+\.boats\.list$/;

/** A boat in the list of marine-vision */
export interface VisionBoat {
    /** Unique over all instances */
    key: string;
    instance: string;
    /** The name of the boat for the message `boatImage` */
    id: string;
    /** Empty without AIS */
    mmsi: string;
    name: string;
    lat: number;
    lon: number;
    /** The position is estimated from the picture */
    estimated: boolean;
    /** The waterline was seen: the distance is good to some 10 % */
    certain: boolean;
    /** From the camera, m; null if unknown */
    distance: number | null;
    /** The limits of the distance, m; `max` is null if it may be any more */
    min: number | null;
    max: number | null;
    bearing: number | null;
    /** When the camera saw it last, ms; 0 if it never did */
    seen: number;
    /** When the picture was taken, ms; null if there is none */
    image: number | null;
    /** The picture shows the place the AIS reports, the boat itself was not recognized */
    approx: boolean;
}

/** A picture of a boat */
export interface Photo {
    /** Data URL; empty while it is loaded */
    src: string;
    /** When it was taken, ms */
    time: number;
    approx: boolean;
}

interface CachedPhoto extends Photo {
    /** The time of the picture that was asked for */
    asked: number;
    /** When it was asked for the last time and failed; 0: it did not */
    failed: number;
}

interface PhotoAnswer {
    data?: string;
    contentType?: string;
    time?: number;
    approx?: boolean;
    error?: string;
}

/**
 * The states with the boats of all instances of marine-vision, and whether these run
 *
 * @param socket the connection
 */
export async function findVisionStates(socket: WebComponentSocket): Promise<string[]> {
    try {
        const objects = await socket.getObjectViewSystem('state', 'marine-vision.', 'marine-vision.香');
        return Object.keys(objects || {})
            .filter(id => LIST_ID.test(id))
            .sort()
            .flatMap(id => [id, `system.adapter.${id.replace('.boats.list', '')}.alive`]);
    } catch {
        // not allowed to read the objects
        return [];
    }
}

/**
 * The states of the instances that are chosen in the settings of nmea
 *
 * @param ids what `findVisionStates()` found
 * @param chosen `visionInstance` of the settings: one instance, empty for none; `*` or not known: all
 */
export function selectVisionStates(ids: string[], chosen: unknown): string[] {
    if (typeof chosen !== 'string' || chosen === '*') {
        return ids;
    }
    return ids.filter(id => id === `${chosen}.boats.list` || id === `system.adapter.${chosen}.alive`);
}

function numOf(val: unknown): number | null {
    return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

/**
 * The boats in the state `boats.list`; whatever has no position is left out
 *
 * @param val the value of the state
 * @param instance the instance it belongs to, `marine-vision.0`
 */
export function parseVisionBoats(val: unknown, instance: string): VisionBoat[] {
    let list = val;
    if (typeof val === 'string') {
        try {
            list = JSON.parse(val);
        } catch {
            return [];
        }
    }
    if (!Array.isArray(list)) {
        return [];
    }
    const boats: VisionBoat[] = [];
    for (const item of list as (Record<string, unknown> | null)[]) {
        const lat = numOf(item?.lat);
        const lon = numOf(item?.lon);
        if (!item || typeof item.id !== 'string' || !item.id || lat === null || lon === null) {
            continue;
        }
        boats.push({
            key: `${instance}/${item.id}`,
            instance,
            id: item.id,
            mmsi: typeof item.mmsi === 'number' || typeof item.mmsi === 'string' ? String(item.mmsi) : '',
            name: typeof item.name === 'string' ? item.name.trim() : '',
            lat,
            lon,
            estimated: item.source === 'image',
            certain: item.certain === true,
            distance: numOf(item.distance),
            min: numOf(item.min),
            max: numOf(item.max),
            bearing: numOf(item.bearing),
            seen: numOf(item.seen) ?? 0,
            image: numOf(item.image),
            approx: item.approx === true,
        });
    }
    return boats;
}

/** Asks for the picture and puts it into `photo` */
async function loadPhoto(socket: WebComponentSocket, boat: VisionBoat, photo: CachedPhoto): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        const answer = await Promise.race([
            socket.sendTo<PhotoAnswer | null | undefined>(boat.instance, 'boatImage', { id: boat.id }),
            new Promise<null>(resolve => {
                timer = setTimeout(() => resolve(null), PHOTO_TIMEOUT_MS);
            }),
        ]);
        if (answer?.data) {
            photo.src = `data:${answer.contentType || 'image/jpeg'};base64,${answer.data}`;
            photo.time = answer.time || photo.asked;
            photo.approx = !!answer.approx;
            return;
        }
    } catch {
        // no connection or no permission
    } finally {
        clearTimeout(timer);
    }
    photo.failed = Date.now();
}

/** The boats of all instances of marine-vision and their pictures */
export class VisionBoats {
    #boats: VisionBoat[] = [];

    readonly #lists = new Map<string, { val: unknown; boats: VisionBoat[] }>();

    readonly #photos = new Map<string, CachedPhoto>();

    /** Takes the lists that have changed; the boats of an instance that does not run any more get old */
    update(
        ids: string[],
        states: Record<string, ioBroker.State | null | undefined>,
        now: number,
        staleMs: number,
    ): void {
        const all: VisionBoat[] = [];
        for (const id of ids) {
            if (!LIST_ID.test(id)) {
                continue;
            }
            const val = states[id]?.val;
            let list = this.#lists.get(id);
            const instance = id.replace('.boats.list', '');
            if (!list || list.val !== val) {
                list = { val, boats: parseVisionBoats(val, instance) };
                this.#lists.set(id, list);
            }
            const runs = !!states[`system.adapter.${instance}.alive`]?.val;
            all.push(...list.boats.filter(boat => runs || now - boat.seen <= staleMs));
        }
        this.#boats = all;
    }

    /**
     * The boats to draw at their estimated position: all the chart does not show as AIS targets
     *
     * @param isShown whether the chart shows the ship with this MMSI
     */
    getEstimated(isShown: (mmsi: string) => boolean): VisionBoat[] {
        return this.#boats.filter(boat => boat.estimated && !(boat.mmsi && isShown(boat.mmsi)));
    }

    /** What marine-vision knows about a ship with AIS */
    getShip(mmsi: string): VisionBoat | undefined {
        const boats = this.#boats.filter(boat => boat.mmsi === mmsi);
        return boats.find(boat => boat.image !== null) ?? boats[0];
    }

    /**
     * The picture of a boat. It is loaded when it is asked for the first time, and again when there is a newer one;
     * until then the last one stays.
     *
     * @param socket the connection
     * @param boat the boat
     * @param onLoaded called when the picture is there
     * @returns null if there is none
     */
    getPhoto(socket: WebComponentSocket | null | undefined, boat: VisionBoat, onLoaded: () => void): Photo | null {
        if (boat.image === null) {
            return null;
        }
        let photo = this.#photos.get(boat.key);
        const isOld = photo?.asked !== boat.image;
        const isFailed = !!photo?.failed && Date.now() - photo.failed > PHOTO_RETRY_MS;
        if (socket && (isOld || isFailed)) {
            photo = {
                src: photo?.src || '',
                time: photo?.time || boat.image,
                approx: photo?.src ? photo.approx : boat.approx,
                asked: boat.image,
                failed: 0,
            };
            // the newest at the end
            this.#photos.delete(boat.key);
            this.#photos.set(boat.key, photo);
            for (const key of this.#photos.keys()) {
                if (this.#photos.size <= MAX_PHOTOS) {
                    break;
                }
                this.#photos.delete(key);
            }
            void loadPhoto(socket, boat, photo).then(onLoaded);
        }
        return photo && (photo.src || !photo.failed) ? photo : null;
    }
}
