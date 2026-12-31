import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { useLayoutEffect } from 'preact/hooks';

const LIGHT = 'light'; // the other themes are dark

/** Gives the page the colors of the theme, and the Android system bars icons that are seen on them. */
export const useTheme = (theme) => {
	useLayoutEffect(() => {
		document.body.className = `theme-${theme}`;

		if (Capacitor.getPlatform() === 'android') {
			// The names are of the background: "Light" means dark icons.
			SystemBars.setStyle({ style: theme === LIGHT ? SystemBarsStyle.Light : SystemBarsStyle.Dark });
		}
	}, [theme]);
};
