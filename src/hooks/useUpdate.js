import { App } from '@capacitor/app';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { useEffect, useState } from 'preact/hooks';

import { dayNumber } from '@/lib/progress.js';
import { findUpdate } from '@/lib/updates.js';

const Updater = registerPlugin('Updater'); // Updater.java: only the APK from GitHub has it

/**
 * The update of the app, or null where the app does not update itself. Looks for a new version at the start and then once a
 * day, and says nothing if that fails: there may be no network. `status` is `idle`, `checking`, `latest`, `downloading` or
 * `failed`, `release` is the new version, if there is one.
 */
export const useUpdate = () => {
	const [version, setVersion] = useState('');
	const [release, setRelease] = useState(null);
	const [status, setStatus] = useState('idle');
	const [percent, setPercent] = useState(0);
	const available = Capacitor.isPluginAvailable('Updater');

	const find = async () => {
		const { version } = await App.getInfo();

		setVersion(version);
		const release = await findUpdate(version);

		setRelease(release);

		return release;
	};

	const check = async () => {
		setStatus('checking');
		try {
			setStatus(await find() ? 'idle' : 'latest');
		} catch {
			setStatus('failed');
		}
	};

	const install = async () => {
		setPercent(0);
		setStatus('downloading');
		try {
			await Updater.install({ version: release.version, url: release.url });
			setStatus('idle'); // the installer is open, and the user may still say no
		} catch {
			setStatus('failed');
		}
	};

	useEffect(() => {
		if (!available) {
			return;
		}
		let checkedOn;
		const checkOnceADay = async () => {
			const today = dayNumber();

			if (document.hidden || checkedOn === today) {
				return;
			}
			try {
				await find();
				checkedOn = today;
			} catch {
				// the next time the app is opened
			}
		};
		const listener = Updater.addListener('progress', ({ percent }) => setPercent(percent));

		checkOnceADay();
		document.addEventListener('visibilitychange', checkOnceADay);

		return () => {
			document.removeEventListener('visibilitychange', checkOnceADay);
			listener.then(handle => handle.remove());
		};
	}, []);

	return available ? { version, release, status, percent, check, install } : null;
};
