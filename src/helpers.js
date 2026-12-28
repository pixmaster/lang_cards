const modules = import.meta.glob('./assets/words/*/*.json');
const intlModules = import.meta.glob('./assets/intl_*.json');

export const getJSON = async ({ pairLang, file }) => {
	const module = await modules[`./assets/words/${pairLang}/${file}`]();

	return module.default;
};

export const getTranslations = async (lang) => {
	const loader = intlModules[`./assets/intl_${lang}.json`];

	if (!loader) {
		return {};
	}

	const module = await loader();

	return module.default;
};

// Falls back to the first language of the pair when the chosen one is not part of it.
export const resolveLang = (lang, pairLang) => {
	const codes = pairLang.split('-');

	return codes.includes(lang) ? lang : codes[0];
};
