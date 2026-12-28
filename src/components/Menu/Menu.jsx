import { useEffect, useMemo, useState } from 'preact/hooks';
import * as Menubar from '@radix-ui/react-menubar';

import { themes, langs, pairLangs, learnTypes } from '@assets/settings.json';
import { useBackButton } from '@/backButton.js';
import { resolveLang } from '@/helpers.js';
import { useTranslations } from '@/i18n.js';

import './style.css';

import MenuItem from './MenuItem';

const Menu = ({ themeState, langState, pairLangState, learnTypeState, topics, topic, setTopic }) => {
	const [currentTheme, setCurrentTheme] = themeState;
	const [currentLang, setLang] = langState;
	const [currentPairLang, setPairLang] = pairLangState;
	const [learnTypeIndex, setLearnTypeIndex] = learnTypeState;

	const [themeIndex, setThemeIndex] = useState(themes.indexOf(currentTheme));
	const [pairLangIndex, setPairLangIndex] = useState(pairLangs.indexOf(currentPairLang));

	const menuLangs = useMemo(() => {
		const menuLangs = langs.filter(lang => pairLangs[pairLangIndex].includes(lang));

		return menuLangs;
	}, [pairLangIndex]);

	const langIndex = menuLangs.indexOf(currentLang);
	const [openMenu, setOpenMenu] = useState('');

	useBackButton(openMenu !== '', () => setOpenMenu(''));

	const transaltions = useTranslations();

	useEffect(() => {
		document.body.classList.add(`theme-${currentTheme}`);
	}, [currentTheme]);

	const themeHandler = (index) => {
		const theme = themes[index];

		setThemeIndex(index);
		setCurrentTheme(theme);
		document.body.classList.remove(...themes.map(theme => `theme-${theme}`));
		document.body.classList.add(`theme-${theme}`);

		localStorage.setItem('app-theme', theme);
	};

	const langHandler = (index) => {
		setLang(menuLangs[index]);

		localStorage.setItem('app-lang', menuLangs[index]);
	};

	const pairLangHandler = (index) => {
		if (index === pairLangIndex) {
			return;
		}

		const lang = resolveLang(currentLang, pairLangs[index]);

		setPairLang(pairLangs[index]);
		setPairLangIndex(index);
		localStorage.setItem('app-lang-pair', pairLangs[index]);

		setLang(lang);
		localStorage.setItem('app-lang', lang);
	};

	const learnTypeHandler = (index) => {
		setLearnTypeIndex(index);
		localStorage.setItem('app-learn-type', index);
	};

	const changeTopic = (index) => {
		setTopic(topics[index].file);
		localStorage.setItem('app-topic', topics[index].file);
	};

	if (!topics.length) {
		return null;
	}

	const topicTitles = topics.map(topic => topic.title[currentLang]);
	const topicIndex = topics.indexOf(topic);

	return (
		<Menubar.Root class="menubar-root" value={openMenu} onValueChange={setOpenMenu}>
			<MenuItem title={transaltions.topics} subTitle={topicTitles[topicIndex]} options={topicTitles} onValueChange={changeTopic}
				currentValue={topicIndex} />
			<MenuItem title={learnTypes[learnTypeIndex]} options={learnTypes} onValueChange={learnTypeHandler} currentValue={learnTypeIndex} />
			<MenuItem title={pairLangs[pairLangIndex]} options={pairLangs} onValueChange={pairLangHandler} currentValue={pairLangIndex} />
			<MenuItem title={menuLangs[langIndex]} options={menuLangs} onValueChange={langHandler} currentValue={langIndex} />
			<MenuItem title={transaltions.colors} options={themes} onValueChange={themeHandler} currentValue={themeIndex} />
		</Menubar.Root>
	);
};

export default Menu;
