import { useState } from 'preact/hooks';

import { langs, pairLangs, themes } from '@assets/settings.json';
import { useTranslations } from '@/hooks/useTranslations.js';
import { fill } from '@/lib/helpers.js';

import Choice from '@components/Choice';
import Panel from '@components/Panel';

import './style.css';

/** Asks once more before it deletes: the first press only changes the text of the button. */
const ResetProgress = ({ pairName, hasProgress, onReset }) => {
	const [asked, setAsked] = useState(false);
	const translations = useTranslations();
	const reset = () => {
		asked && onReset();
		setAsked(!asked);
	};

	return (
		<button type="button" class={`settings-wide reset-button ${asked ? 'asked' : ''}`} disabled={!hasProgress} onClick={reset}>
			{asked ? translations.resetSure : `${translations.reset}: ${pairName}`}
		</button>
	);
};

/** One button for the whole way: looks for a new version, downloads it and opens the installer. */
const Update = ({ version, release, status, percent, check, install }) => {
	const { update: texts } = useTranslations();
	const text = release && ['idle', 'latest'].includes(status) ? texts.install : texts[status] ?? texts.check;

	return (
		<>
			<h3>{fill(texts.version, { version })}</h3>
			<button
				type="button"
				class={`settings-wide update-button ${release ? 'found' : ''}`}
				disabled={['checking', 'downloading'].includes(status)}
				onClick={release ? install : check}
			>
				{fill(text, { ...release, percent })}
			</button>
		</>
	);
};

const Settings = ({
	scope, pairLang, setPairLang, uiLang, setUiLang, theme, setTheme, update, hasProgress, resetProgress, openLicenses, onClose
}) => {
	const translations = useTranslations();
	const pairName = pair => pair.split('-').map(code => translations.langs[code]).join(' – ');

	return (
		<Panel title={translations.settings} onClose={onClose}>
			<div class="panel-body settings">
				{update && <Update {...update} />}

				<h3>{translations.pair}</h3>
				<Choice
					className="list"
					label={translations.pair}
					options={pairLangs.map(pair => ({ value: pair, label: pairName(pair) }))}
					value={pairLang}
					onChange={setPairLang}
				/>

				<h3>{translations.uiLang}</h3>
				<Choice
					label={translations.uiLang}
					options={langs.map(code => ({ value: code, label: translations.langs[code] }))}
					value={uiLang}
					onChange={setUiLang}
				/>

				<h3>{translations.colors}</h3>
				<div class="themes" role="group" aria-label={translations.colors}>
					{themes.map(name => (
						<button type="button" key={name} class={`theme theme-${name}`} aria-pressed={name === theme} onClick={() => setTheme(name)}>
							<span class="theme-card">Aa</span>
							<span>{translations.themes[name]}</span>
						</button>
					))}
				</div>

				<h3>{translations.progress} · {translations.scopes[scope]}</h3>
				<ResetProgress key={pairLang} pairName={pairName(pairLang)} hasProgress={hasProgress} onReset={resetProgress} />

				<button type="button" class="settings-wide licenses-button" onClick={openLicenses}>{translations.licenses}</button>
			</div>
		</Panel>
	);
};

export default Settings;
