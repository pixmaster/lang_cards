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

export const shuffle = (array) => {
	const shuffled = [...array];

	for (let i = shuffled.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));

		[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
	}

	return shuffled;
};

export const generateVariants = (variantCount, totalCount, currentIndex) => {
	if (totalCount < variantCount) {
		return [];
	}

	const wrongVariants = new Set();

	while (wrongVariants.size < variantCount - 1) {
		const randIndex = Math.floor(Math.random() * totalCount);

		if (randIndex !== currentIndex) {
			wrongVariants.add(randIndex);
		}
	}

	return [...wrongVariants, currentIndex].sort(() => Math.random() - 0.5);
};
