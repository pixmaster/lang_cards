import { learnTypes } from '@assets/settings.json';
import { useTranslations } from '@/i18n.js';

import Choice from '@components/Choice';
import Icon from '@components/Icon';

import './style.css';

/** What is changed all the time: the topic, the mode and the direction. The rest is in the settings. */
const TopBar = ({ title, group, learnType, setLearnType, from, to, swapLangs, openTopics, openSettings }) => {
	const translations = useTranslations();

	return (
		<header class="topbar">
			<button type="button" class="topic-button" onClick={openTopics} aria-haspopup="dialog">
				<span class="topic-button-group">{translations.groups[group]}</span>
				<span class="topic-button-title">{title}</span>
				<Icon name="chevronDown" />
			</button>
			<Choice
				className="modes"
				label={translations.mode}
				options={learnTypes.map((name, index) => ({ value: index, label: translations[name] }))}
				value={learnType}
				onChange={setLearnType}
			/>
			<button type="button" class="direction-button" onClick={swapLangs} aria-label={`${translations.direction}: ${from} – ${to}`}>
				{from}
				<Icon name="swap" />
				{to}
			</button>
			<button type="button" class="settings-button" onClick={openSettings} aria-label={translations.settings} aria-haspopup="dialog">
				<Icon name="settings" />
			</button>
		</header>
	);
};

export default TopBar;
