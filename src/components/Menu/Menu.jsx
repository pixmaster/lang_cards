import { useEffect, useState } from 'preact/hooks';
import * as Menubar from '@radix-ui/react-menubar';

import { themes, langs, pairLangs, learnTypes } from '@assets/settings.json';

import './style.css';

import MenuItem from './MenuItem';

const Menu = ({ themeState, langState, pairLangState, topicState, learnTypeState, topics }) => {
	const [currentTheme, setCurrentTheme] = themeState;
	const [currentLang, setLang] = langState;
	const [, setPairLang] = pairLangState;
	const [topicIndex, setTopicIndex] = topicState;
	const [learnTypeIndex, setLearnTypeIndex] = learnTypeState;

	const [themeIndex, setThemeIndex] = useState(0);
	const [langIndex, setLangIndex] = useState(0);
	const [pairLangIndex, setPairLangIndex] = useState(0);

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
		setLang(langs[index]);
		setLangIndex(index);

		localStorage.setItem('app-lang', langs[index]);
	};

	const pairLangHandler = (index) => {
		setPairLang(pairLangs[index]);
		setPairLangIndex(index);
		localStorage.setItem('app-lang-pair', pairLangs[index]);
	};

	const learnTypeHandler = (index) => {
		setLearnTypeIndex(index);
		localStorage.setItem('app-learn-type', index);
	};

	const changeTopic = (index) => {
		setTopicIndex(index);
		localStorage.setItem('app-topic', index);
	};

	if (!topics.length) {
		return null;
	}

	const topicTitles = topics.map(topic => topic.title[currentLang]);

	return (
		<Menubar.Root class="menubar-root">
			<MenuItem title="Темы" subTitle={topicTitles[topicIndex]} options={topicTitles} onValueChange={changeTopic} currentValue={topicIndex} />
			<MenuItem title={learnTypes[learnTypeIndex]} options={learnTypes} onValueChange={learnTypeHandler} currentValue={learnTypeIndex} />
			<MenuItem title={pairLangs[pairLangIndex]} options={pairLangs} onValueChange={pairLangHandler} currentValue={pairLangIndex} />
			<MenuItem title={langs[langIndex]} options={langs} onValueChange={langHandler} currentValue={langIndex} />
			<MenuItem title="Цвета" options={themes} onValueChange={themeHandler} currentValue={themeIndex} />
		</Menubar.Root>
	);
};

export default Menu;
