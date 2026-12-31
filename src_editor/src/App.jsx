import { useState, useEffect, useCallback } from 'preact/hooks';

import { api } from './api.js';
import { PairList } from './components/PairList.jsx';
import { FileList } from './components/FileList.jsx';
import { WordEditor } from './components/WordEditor.jsx';

const normalizeDoc = (content, pair) => {
	const langs =
		Array.isArray(content.langs) && content.langs.length ?
			content.langs :
			pair.split('-');

	return {
		langs,
		title:
			content.title && typeof content.title === 'object' ?
				{ ...content.title } :
				Object.fromEntries(langs.map(l => [l, ''])),
		group: content.group ?? '',
		phrases: Boolean(content.phrases),
		words: Array.isArray(content.words) ? content.words : []
	};
};

export const App = () => {
	const [pairs, setPairs] = useState([]);
	const [currentPair, setCurrentPair] = useState(null);
	const [files, setFiles] = useState([]);
	const [currentFile, setCurrentFile] = useState(null);
	const [doc, setDoc] = useState(null);
	const [dirty, setDirty] = useState(false);
	const [status, setStatus] = useState({ msg: '', kind: '' });

	const flash = useCallback((msg, kind = '') => setStatus({ msg, kind }), []);

	useEffect(() => {
		api.listPairs()
			.then(setPairs)
			.catch(error => flash(error.message, 'err'));
	}, [flash]);

	// Auto-clear success messages.
	useEffect(() => {
		if (status.kind === 'ok' && status.msg) {
			const timer = setTimeout(() => setStatus({ msg: '', kind: '' }), 2500);

			return () => clearTimeout(timer);
		}
	}, [status]);

	// Warn before leaving with unsaved changes.
	useEffect(() => {
		const handler = (event) => {
			if (dirty) {
				event.preventDefault();
				event.returnValue = '';
			}
		};

		window.addEventListener('beforeunload', handler);

		return () => window.removeEventListener('beforeunload', handler);
	}, [dirty]);

	const confirmDiscard = () =>
		!dirty || window.confirm('You have unsaved changes. Discard them?');

	const selectPair = async (pair) => {
		if (!confirmDiscard()) {
			return;
		}
		setCurrentPair(pair);
		setCurrentFile(null);
		setDoc(null);
		setDirty(false);

		try {
			setFiles(await api.listFiles(pair));
		} catch (error) {
			flash(error.message, 'err');
		}
	};

	const selectFile = async (file) => {
		if (!confirmDiscard()) {
			return;
		}

		try {
			const content = await api.getFile(currentPair, file);

			setDoc(normalizeDoc(content, currentPair));
			setCurrentFile(file);
			setDirty(false);
		} catch (error) {
			flash(error.message, 'err');
		}
	};

	const addPair = async () => {
		const pair = window.prompt('New language pair (e.g. ru-de):');

		if (!pair) {
			return;
		}

		try {
			await api.createPair(pair.trim());
			setPairs(await api.listPairs());
			flash(`Created pair ${pair}`, 'ok');
			selectPair(pair.trim());
		} catch (error) {
			flash(error.message, 'err');
		}
	};

	const addFile = async () => {
		if (!currentPair) {
			return;
		}
		let name = window.prompt('New file name (e.g. animals):');

		if (!name) {
			return;
		}
		name = name.trim().toLowerCase().replace(/\s+/g, '_');
		if (!name.endsWith('.json')) {
			name += '.json';
		}

		try {
			await api.createFile(currentPair, name);
			setFiles(await api.listFiles(currentPair));
			flash(`Created ${name}`, 'ok');
			selectFile(name);
		} catch (error) {
			flash(error.message, 'err');
		}
	};

	const deleteFile = async (file) => {
		if (!window.confirm(`Delete ${file}? This cannot be undone.`)) {
			return;
		}

		try {
			await api.deleteFile(currentPair, file);
			if (currentFile === file) {
				setCurrentFile(null);
				setDoc(null);
				setDirty(false);
			}
			setFiles(await api.listFiles(currentPair));
			flash('Deleted · topics.json updated', 'ok');
		} catch (error) {
			flash(error.message, 'err');
		}
	};

	const saveFile = async () => {
		try {
			flash('Saving…');
			await api.saveFile(currentPair, currentFile, doc);
			setDirty(false);
			flash('Saved · topics.json updated', 'ok');
		} catch (error) {
			flash(error.message, 'err');
		}
	};

	const updateDoc = (next) => {
		setDoc(next);
		setDirty(true);
	};

	return (
		<div>
			<header class="topbar">
				<h1>Words Editor</h1>
				<span class={`status ${status.kind}`}>{status.msg}</span>
			</header>

			<div class="layout">
				<aside class="sidebar">
					<PairList
						pairs={pairs}
						current={currentPair}
						onSelect={selectPair}
						onAdd={addPair}
					/>
					<FileList
						pair={currentPair}
						files={files}
						current={currentFile}
						onSelect={selectFile}
						onAdd={addFile}
						onDelete={deleteFile}
					/>
				</aside>

				<main class="editor">
					{currentFile && doc ? (
						<WordEditor
							file={currentFile}
							doc={doc}
							onChange={updateDoc}
							onSave={saveFile}
							onDelete={() => deleteFile(currentFile)}
							onStatus={flash}
						/>
					) : (
						<div class="empty-state">
							{currentPair ?
								'Select a file to edit, or create a new one.' :
								'Select a language pair to begin.'}
						</div>
					)}
				</main>
			</div>
		</div>
	);
};
