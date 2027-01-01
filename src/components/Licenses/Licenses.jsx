import { useEffect, useState } from 'preact/hooks';

import { useTranslations } from '@/hooks/useTranslations.js';

import Panel from '@components/Panel';

import './style.css';

// The licenses of the libraries ask to keep these texts in every copy of the app.
const files = import.meta.glob([
	'/node_modules/preact/LICENSE',
	'/node_modules/@capacitor/{android,app,core}/LICENSE',
	'/node_modules/@capacitor-community/electron/LICENSE'
], { query: '?raw', import: 'default', exhaustive: true });

const ANDROID_LIBRARIES = 'AndroidX, Kotlin, JetBrains annotations, Guava, JSpecify, Apache Cordova (Android)';

const loadLibraries = async () => {
	const texts = await Promise.all(Object.entries(files).map(async ([file, load]) => [file.match(/node_modules\/(.+)\/LICENSE$/)[1], await load()]));
	const { default: apache } = await import('@assets/apache-2.0.txt?raw');
	const { default: silero } = await import('@assets/silero-vad-license.txt?raw');

	return [...texts, ['tinyasr', apache], ['Silero VAD', silero], [ANDROID_LIBRARIES, apache]];
};

const Licenses = ({ onClose }) => {
	const [libraries, setLibraries] = useState([]);
	const translations = useTranslations();

	useEffect(() => {
		loadLibraries().then(setLibraries);
	}, []);

	return (
		<Panel title={translations.licenses} onClose={onClose}>
			<div class="panel-body licenses">
				<h3>{translations.appLicense}</h3>
				<p>{translations.appLicenseText}</p>
				<p class="license-name">© 2026 Egor Shumov<br />PolyForm Noncommercial 1.0.0<br />polyformproject.org/licenses/noncommercial/1.0.0</p>

				<h3>{translations.wordsLicense}</h3>
				<p>{translations.wordsLicenseText}</p>
				<p class="license-name">CC0 1.0<br />creativecommons.org/publicdomain/zero/1.0</p>

				<h3>{translations.libraries}</h3>
				{libraries.map(([name, text]) => (
					<details key={name}>
						<summary>{name}</summary>
						<pre lang="en">{text}</pre>
					</details>
				))}
			</div>
		</Panel>
	);
};

export default Licenses;
