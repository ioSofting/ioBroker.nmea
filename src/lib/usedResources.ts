/** Feature flag of js-controller 8+, which keeps the used resources (ports, serial ports, ...) per host */
const USED_RESOURCES_FEATURE = 'CONTROLLER_USED_RESOURCES';

/** The types of resources this adapter occupies */
export type UsedResourceType = 'tcpPort' | 'udpPort' | 'serialPort';

/** A resource this instance occupies, with the words for the log */
export interface UsedResource {
    /** The resource type */
    type: UsedResourceType;
    /** The resource, e.g. { port: 3000 } or { port: '/dev/ttyUSB0' } */
    data: Record<string, string | number>;
    /** What it is, for the log, e.g. "Port 3000 of the SignalK server" */
    label: string;
}

/** An entry of the registry of js-controller, as far as it is read here */
interface RegisteredResource {
    instance?: string;
    isBlocked?: boolean;
}

/** The methods of js-controller 8+, typed here so that it compiles with older `@iobroker/types` too */
interface ResourceAdapter {
    registerUsedResource?: (type: string, data: Record<string, unknown>) => Promise<void>;
    checkUsedResource?: (type: string, data?: Record<string, unknown>) => Promise<RegisteredResource[]>;
    supportsFeature?: (feature: string) => boolean;
}

/**
 * The adapter with the methods of the registry, if js-controller keeps one
 *
 * @param adapter the adapter instance
 * @param method the method that is needed
 */
function withRegistry(adapter: ioBroker.Adapter, method: keyof ResourceAdapter): ResourceAdapter | null {
    const resourceAdapter = adapter as unknown as ResourceAdapter;
    if (
        typeof resourceAdapter[method] !== 'function' ||
        typeof resourceAdapter.supportsFeature !== 'function' ||
        !resourceAdapter.supportsFeature.call(adapter, USED_RESOURCES_FEATURE)
    ) {
        return null;
    }
    return resourceAdapter;
}

/**
 * Report a resource this instance uses to js-controller, which lists it per host and warns when it is used twice.
 * Does nothing on a js-controller without the registry.
 *
 * @param adapter the adapter instance
 * @param type the resource type
 * @param data the resource, e.g. { port: 3000 } or { port: '/dev/ttyUSB0' }
 * @returns true if js-controller registered it
 */
export async function registerUsedResource(
    adapter: ioBroker.Adapter,
    type: UsedResourceType,
    data: Record<string, string | number>,
): Promise<boolean> {
    const resourceAdapter = withRegistry(adapter, 'registerUsedResource');
    if (!resourceAdapter) {
        return false;
    }
    try {
        await resourceAdapter.registerUsedResource!.call(adapter, type, data);
        return true;
    } catch (err) {
        adapter.log.warn(
            `Cannot report the used ${type} ${JSON.stringify(data)} to js-controller: ${err instanceof Error ? err.message : String(err)}`,
        );
        return false;
    }
}

/**
 * Ask js-controller which other instances of this host hold a resource now, before this instance opens it.
 * The answer is a hint: the registry knows only what instances report, not programs outside ioBroker.
 *
 * @param adapter the adapter instance
 * @param resource the resource
 * @returns the other instances, empty if there is none or js-controller keeps no registry
 */
export async function findOtherUsers(adapter: ioBroker.Adapter, resource: UsedResource): Promise<string[]> {
    const resourceAdapter = withRegistry(adapter, 'checkUsedResource');
    if (!resourceAdapter) {
        return [];
    }
    try {
        const entries = await resourceAdapter.checkUsedResource!.call(adapter, resource.type, resource.data);
        const instances = (Array.isArray(entries) ? entries : [])
            .filter(entry => entry?.isBlocked !== false)
            .map(entry => entry?.instance)
            .filter((instance): instance is string => !!instance && instance !== adapter.namespace);
        return [...new Set(instances)];
    } catch (err) {
        adapter.log.debug(
            `Cannot ask js-controller who uses the ${resource.type} ${JSON.stringify(resource.data)}: ${err instanceof Error ? err.message : String(err)}`,
        );
        return [];
    }
}

/**
 * Warn in the log of this instance if another instance of this host holds the resource already
 *
 * @param adapter the adapter instance
 * @param resource the resource, nothing is checked without it
 * @returns the other instances
 */
export async function warnIfUsedByOthers(
    adapter: ioBroker.Adapter,
    resource: UsedResource | null | undefined,
): Promise<string[]> {
    if (!resource) {
        return [];
    }
    const others = await findOtherUsers(adapter, resource);
    if (others.length) {
        adapter.log.warn(
            `${resource.label} is already used by ${others.join(', ')}. Only one of them can use it: choose another one in the settings of ${adapter.namespace} or of ${others.join(', ')}`,
        );
    }
    return others;
}
