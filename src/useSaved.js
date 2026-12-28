import { useState } from 'preact/hooks';

/** A state that is kept in localStorage. `restore` gets the saved text or null and returns the first value. */
export const useSaved = (key, restore) => {
	const [value, setValue] = useState(() => restore(localStorage.getItem(key)));

	const save = (next) => {
		setValue(next);
		localStorage.setItem(key, next);
	};

	return [value, save];
};
