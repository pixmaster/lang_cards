import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useEffect } from 'preact/hooks';

/** While `active`, the Android "Back" calls `onBack`. The rest of the time it works as the system wants. */
export const useBackButton = (active, onBack) => {
	useEffect(() => {
		if (!active || Capacitor.getPlatform() !== 'android') {
			return;
		}

		const listener = App.addListener('backButton', onBack);

		App.toggleBackButtonHandler({ enabled: true });

		return () => {
			App.toggleBackButtonHandler({ enabled: false });
			listener.then(handle => handle.remove());
		};
	}, [active]);
};
