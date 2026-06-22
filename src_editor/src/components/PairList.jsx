export const PairList = ({ pairs, current, onSelect, onAdd }) => (
	<section class="panel">
		<div class="panel-head">
			<h2>Language pairs</h2>
			<button class="btn btn-sm" title="Add pair" onClick={onAdd}>
				+
			</button>
		</div>
		<ul class="list">
			{pairs.map(pair => (
				<li
					key={pair}
					class={pair === current ? 'active' : ''}
					onClick={() => onSelect(pair)}
				>
					<span class="name">{pair}</span>
				</li>
			))}
		</ul>
	</section>
);
