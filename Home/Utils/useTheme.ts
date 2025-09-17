

import { useDarkMode } from "usehooks-ts";
import { useLayoutEffect } from "react";

export const useTheme = () => {
    const { toggle, enable, disable } = useDarkMode();
    const isDarkMode = true;

    useLayoutEffect(() => {
        const theme = isDarkMode ? 'dark' : 'light';
        document.getElementById('theme')?.setAttribute('href', `/themes/${theme}.css`);
        document.body.classList.toggle('dark', isDarkMode);
        document.body.classList.toggle('light', !isDarkMode);
    }, [isDarkMode]);
    return { isDarkMode, toggle, enable, disable };
};
