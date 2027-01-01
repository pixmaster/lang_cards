const paths = {
	arrowLeft: 'M19 12H5M11 6l-6 6 6 6',
	arrowRight: 'M5 12h14M13 6l6 6-6 6',
	check: 'M5 12.5l4.5 4.5L19 7.5',
	chevronDown: 'M6 9l6 6 6-6',
	close: 'M6 6l12 12M18 6L6 18',
	microphone: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M6 11a6 6 0 0 0 12 0M12 17v4',
	settings: 'M3 7h9M18 7h3M3 17h3M12 17h9M18 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
	swap: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4'
};

const Icon = ({ name }) => (
	<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<path d={paths[name]} />
	</svg>
);

export default Icon;
