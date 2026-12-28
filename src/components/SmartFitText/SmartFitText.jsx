import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';

import './style.css';

/** Text of the largest size with which it fits the free space. Sizes are in rem. */
const SmartFitText = ({ text, lang, maxFont = 3.4, minFont = 0.8 }) => {
	const boxRef = useRef(null);
	const textRef = useRef(null);

	const fitText = () => {
		const box = boxRef.current;
		const item = textRef.current;
		let font = maxFont;

		item.style.fontSize = `${font}rem`;

		while ((item.scrollWidth > box.clientWidth || item.offsetHeight > box.clientHeight) && font > minFont) {
			font -= 0.05;
			item.style.fontSize = `${font}rem`;
		}
	};

	useLayoutEffect(fitText, [text]);

	// The card changes its size when the phone is turned.
	useEffect(() => {
		const observer = new ResizeObserver(fitText);

		observer.observe(boxRef.current);

		return () => observer.disconnect();
	}, []);

	return (
		<div ref={boxRef} class="smartfittext">
			<span ref={textRef} class="smartfittext-text" lang={lang}>{text}</span>
		</div>
	);
};

export default SmartFitText;
