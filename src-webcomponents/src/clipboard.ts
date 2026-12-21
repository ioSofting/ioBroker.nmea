/**
 * Copies a text to the clipboard. On board most pages come without https, and there is no `navigator.clipboard` there: then
 * the old way, a selected text field and the command "copy".
 *
 * @param text what to copy
 * @param root where the text field may stand for a moment: inside the element, because a dialog takes the focus back from
 *     everything outside of it
 * @returns false if the browser does not allow it
 */
export async function copyText(text: string, root: ShadowRoot): Promise<boolean> {
    if (navigator.clipboard && window.isSecureContext) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {
            // e.g. in a frame without the permission
        }
    }
    const focused = root.activeElement;
    const field = document.createElement('textarea');
    field.value = text;
    // no keyboard on a touch screen, and nothing to see
    field.readOnly = true;
    field.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px';
    root.append(field);
    try {
        field.focus({ preventScroll: true });
        field.setSelectionRange(0, text.length);
        return document.execCommand('copy');
    } catch {
        return false;
    } finally {
        field.remove();
        if (focused instanceof HTMLElement) {
            focused.focus({ preventScroll: true });
        }
    }
}
