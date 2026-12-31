import { useLayoutEffect, useRef } from 'preact/hooks';

import { useBackButton } from '@/hooks/useBackButton.js';
import { useTranslations } from '@/hooks/useTranslations.js';

import Icon from '@components/Icon';

import './style.css';

/** A window over the cards, with `head` next to its title. Closes with the button, Esc, the Android "Back" and a click next to it. */
const Panel = ({ title, head, onClose, children }) => {
	const dialogRef = useRef(null);
	const titleRef = useRef(null);
	const translations = useTranslations();

	useLayoutEffect(() => {
		dialogRef.current.showModal();
		titleRef.current.focus(); // otherwise the button that closes the window is highlighted
	}, []);

	useBackButton(true, onClose);

	const closeFromOutside = (event) => {
		if (event.target === dialogRef.current) {
			onClose();
		}
	};

	return (
		<dialog ref={dialogRef} class="panel" aria-label={title} onClose={onClose} onClick={closeFromOutside}>
			<div class="panel-content">
				<div class="panel-head">
					<h2 ref={titleRef} tabIndex={-1}>{title}</h2>
					{head}
					<button type="button" class="panel-close" onClick={onClose} aria-label={translations.close}>
						<Icon name="close" />
					</button>
				</div>
				{children}
			</div>
		</dialog>
	);
};

export default Panel;
