export const FileList = ({ pair, files, current, onSelect, onAdd, onDelete }) => (
	<section class="panel">
		<div class="panel-head">
			<h2>{pair ? `Files · ${pair}` : 'Files'}</h2>
			<button
				class="btn btn-sm"
				title="Add file"
				disabled={!pair}
				onClick={onAdd}
			>
				+
			</button>
		</div>
		<ul class="list">
			{files.map(file => (
				<li key={file} class={file === current ? 'active' : ''}>
					<span class="name" onClick={() => onSelect(file)}>
						{file}
					</span>
					<button
						class="btn-icon"
						title="Delete file"
						onClick={(event) => {
							event.stopPropagation();
							onDelete(file);
						}}
					>
						×
					</button>
				</li>
			))}
		</ul>
	</section>
);
