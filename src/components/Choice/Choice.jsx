import './style.css';

/** One of several values. `options` are `{ value, label }`. */
const Choice = ({ label, options, value, onChange, className = '' }) => (
	<div class={`choice ${className}`} role="group" aria-label={label}>
		{options.map(option => (
			<button type="button" key={option.value} class="choice-item" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
				{option.label}
			</button>
		))}
	</div>
);

export default Choice;
