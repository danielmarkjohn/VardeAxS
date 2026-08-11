/**
 * DOM builders for the focus-trap specs.
 *
 * A `<Sheet>`'s panel is a `tabindex="-1"` container holding controls, so that is what these build.
 * They attach to the real document rather than building a detached tree, because every question the
 * trap asks — does this panel contain the focused element, is that element still connected, has it
 * been displayed away — is a question about a document.
 */

/** A sheet panel holding `count` buttons captioned `1`, `2`, `3` …, attached to the document. */
export const aPanelOfButtons = (count: number): HTMLDivElement => {
    const panel = document.createElement('div');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.tabIndex = -1;

    for (let n = 1; n <= count; n++) {
        const button = document.createElement('button');
        button.textContent = String(n);
        panel.append(button);
    }

    document.body.append(panel);
    return panel;
};

/** A control standing on the page behind a sheet — what a sheet is opened from, and closes back to. */
export const aControlOnThePage = (id: string): HTMLButtonElement => {
    const button = document.createElement('button');
    button.id = id;
    button.textContent = id;
    document.body.append(button);
    return button;
};

/** An overlay of the kind PrimeReact renders at `document.body`, outside any sheet. */
export const anOverlayOutsideEverySheet = (): HTMLElement => {
    const overlay = document.createElement('div');
    const option = document.createElement('button');
    option.textContent = 'option';
    overlay.append(option);
    document.body.append(overlay);
    return option;
};

/** Empties the document between specs — the suite runs every file in one shared environment. */
export const clearPanels = (): void => {
    document.body.replaceChildren();
    document.body.style.overflow = '';
};
