import { useRef, useEffect, useState } from 'preact/hooks';

import './style.css';

const SmartFitText = ({ children, maxFont = 3.2, minFont = 0.8, className, text, ...props }) => {
	const containerRef = useRef(null);
	const hiddenTextRef = useRef(null);

	const [computedFontSize, setComputedFontSize] = useState(maxFont);
	const [animate, setAnimate] = useState(false);

	const fitText = () => {
		const container = containerRef.current;
		const hiddenText = hiddenTextRef.current;
		let current = maxFont;

		hiddenText.style.fontSize = `${maxFont}rem`;

		while ((hiddenText.offsetWidth > container.clientWidth || hiddenText.offsetHeight > container.clientHeight) && current > minFont) {
			current -= 0.05;
			hiddenText.style.fontSize = `${current}rem`;
		}

		setComputedFontSize(current);
	};

	useEffect(() => {
		setAnimate(false);

		const timer = setTimeout(() => {
			fitText();
			setAnimate(true);
		}, 150);

		return () => clearTimeout(timer);
	}, [text]);

	// The card changes its size when the phone is turned.
	useEffect(() => {
		const observer = new ResizeObserver(fitText);

		observer.observe(containerRef.current);

		return () => observer.disconnect();
	}, []);

	const textStyle = {
		fontSize: `${computedFontSize}rem`,
		opacity: animate ? 1 : 0.3,
		transform: animate ? 'scale(1)' : 'scale(0.7)'
	};

	return (
		<div ref={containerRef} style={{ overflow: 'hidden' }} class={className} {...props}>
			{children}
			<span style={textStyle} class="smartfittext-text">{text}</span>
			<span ref={hiddenTextRef} class="smartfittext-hidden-text">
				{text}
			</span>
		</div>
	);
};

export default SmartFitText;
