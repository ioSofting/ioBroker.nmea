// React of the host, as in the widgets
import { React } from '@iobroker/dm-widgets';

const CLASS_NAME = 'nmea-tile-indicators';
const STYLE_ID = 'nmea-tile-indicators-style';

/**
 * The settings button of the host is only 22 px big, and a click anywhere else on the tile opens its big dialog: a
 * click just beside the gear showed the dialog instead of the settings. So the last button among the indicators (the
 * gear) takes the clicks 10 px around it too. Only the last one: the info button stands right beside it.
 */
const CSS = `.${CLASS_NAME} [role="button"]:last-of-type { position: relative; }
.${CLASS_NAME} [role="button"]:last-of-type::after { content: ""; position: absolute; inset: -10px; border-radius: 50%; }`;

function ensureStyle(): void {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) {
        return;
    }
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
}

/**
 * The indicators and the settings button of the host on a tile that opens a dialog when clicked: clicks on them do
 * not reach the tile. `display: contents`, so that the host places the indicators as before.
 */
export function TileIndicators(props: { children: React.ReactNode }): React.JSX.Element {
    ensureStyle();
    return (
        <div
            className={CLASS_NAME}
            onClick={e => e.stopPropagation()}
            style={{ display: 'contents' }}
        >
            {props.children}
        </div>
    );
}
