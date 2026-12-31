import { groups } from '@assets/settings.json';

const modules = import.meta.glob('../assets/words/*/*.json');
const intlModules = import.meta.glob('../assets/intl_*.json');

export const getJSON = async ({ pairLang, file }) => {
	const module = await modules[`../assets/words/${pairLang}/${file}`]();

	return module.default;
};

export const getTranslations = async (lang) => {
	const module = await intlModules[`../assets/intl_${lang}.json`]();

	return module.default;
};

/** Reads a saved value: one of the known ones, or the first of them. */
export const oneOf = values => saved => (values.includes(saved) ? saved : values[0]);

// Falls back to the first language of the pair when the chosen one is not part of it.
export const resolveLang = (lang, pairLang) => {
	const codes = pairLang.split('-');

	return codes.includes(lang) ? lang : codes[0];
};

/** The group of a topic. A set without a known one is shown in the first group, not lost. */
export const groupOf = topic => (groups.includes(topic.group) ? topic.group : groups[0]);

/** Single words or phrases: when all words are learned, the two are not mixed. */
export const blockOf = topic => (topic.phrases ? 'phrases' : 'words');

/** The words of the sets by block. */
export const splitSets = (sets) => {
	const wordsOf = block => sets.filter(({ topic }) => blockOf(topic) === block).flatMap(({ words }) => words);

	return { words: wordsOf('words'), phrases: wordsOf('phrases') };
};

/** The title in the language of the interface. A pair has titles only in its own two languages. */
export const topicTitle = (topic, lang) => topic.title[lang] ?? Object.values(topic.title)[0];

/** The topics in the order of the list: by group, and by name in a group. */
export const sortTopics = (topics, lang) => groups.flatMap(group => topics
	.filter(topic => groupOf(topic) === group)
	.sort((a, b) => topicTitle(a, lang).localeCompare(topicTitle(b, lang), lang)));

/** Puts values into a translated text: "{known} из {total}". */
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, name) => values[name]);
