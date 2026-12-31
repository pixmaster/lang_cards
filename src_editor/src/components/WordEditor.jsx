import { Fragment } from 'preact';

import { genders, groups } from '@assets/settings.json';

import { matchGenders } from '../../../scripts/lib/genders.js';
import { copyTable, readClipboardRows } from '../clipboard.js';

export const WordEditor = ({ file, doc, onChange, onSave, onDelete, onStatus }) => {
	const { langs, title, group, phrases, words } = doc;

	const notify = (msg, ok = true) => onStatus?.(msg, ok ? 'ok' : 'err');

	const setTitle = (lang, value) =>
		onChange({ ...doc, title: { ...title, [lang]: value } });

	// Replace the word column for `lang` with `list`, extending the words
	// array when the pasted list is longer and preserving other languages.
	// The words below a shorter list stay as they are.
	const applyWords = (lang, list) => {
		if (!list.length) {
			notify('Clipboard had no words to paste', false);

			return;
		}

		const matches = matchGenders(words.map(entry => ({ word: '', ...entry[lang] })), list);
		const next = list.map((word, i) => {
			const base =
				words[i] ||
				Object.fromEntries(langs.map(l => [l, { word: '', gender: '' }]));

			return { ...base, [lang]: { word, gender: matches[i].gender } };
		});

		if (words.length > list.length) {
			next.push(...words.slice(list.length));
		}

		onChange({ ...doc, words: next });

		const toCheck = list.filter((_, i) => matches[i].replaced);

		notify(`Pasted ${list.length} ${lang} word(s)${toCheck.length ? `. Check the gender of: ${toCheck.join(', ')}` : ''}`, !toCheck.length);
	};

	const copyRow = async (lang) => {
		const ok = await copyTable([words.map(entry => entry[lang]?.word || '')]);

		notify(ok ? `Copied ${lang} words as a row` : 'Copy failed', ok);
	};

	const copyColumn = async (lang) => {
		const ok = await copyTable(words.map(entry => [entry[lang]?.word || '']));

		notify(ok ? `Copied ${lang} words as a column` : 'Copy failed', ok);
	};

	const pasteRow = async (lang) => {
		const rows = await readClipboardRows();
		const list = (rows[0] || []).map(s => s.trim()).filter(Boolean);

		applyWords(lang, list);
	};

	const pasteColumn = async (lang) => {
		const rows = await readClipboardRows();
		const list = rows.map(row => (row[0] || '').trim()).filter(Boolean);

		applyWords(lang, list);
	};

	const setWord = (index, lang, field, value) => {
		const nextWords = words.map((entry, i) => {
			if (i !== index) {
				return entry;
			}
			const item = { ...(entry[lang] || {}) };

			if (field === 'gender' && !value) {
				delete item.gender;
			} else {
				item[field] = value;
			}

			return { ...entry, [lang]: item };
		});

		onChange({ ...doc, words: nextWords });
	};

	const addWord = () => {
		const blank = Object.fromEntries(
			langs.map(lang => [lang, { word: '', gender: '' }])
		);

		onChange({ ...doc, words: [...words, blank] });
	};

	const removeWord = index =>
		onChange({ ...doc, words: words.filter((_, i) => i !== index) });

	return (
		<div>
			<div class="editor-head">
				<h2>{file}</h2>
				<div class="spacer" />
				<button class="btn btn-danger" onClick={onDelete}>
					Delete file
				</button>
				<button class="btn btn-primary" onClick={onSave}>
					Save
				</button>
			</div>

			<div class="meta-grid">
				{langs.map(lang => (
					<Fragment key={lang}>
						<label class="title-label">
							<span>Title ({lang})</span>
							<span class="title-tools">
								<button
									class="btn-icon tool"
									title={`Copy ${lang} words as a row (horizontal)`}
									onClick={() => copyRow(lang)}
								>
									↦
								</button>
								<button
									class="btn-icon tool"
									title={`Copy ${lang} words as a column (vertical)`}
									onClick={() => copyColumn(lang)}
								>
									↧
								</button>
								<button
									class="btn-icon tool"
									title={`Paste ${lang} words from a row (horizontal)`}
									onClick={() => pasteRow(lang)}
								>
									↤
								</button>
								<button
									class="btn-icon tool"
									title={`Paste ${lang} words from a column (vertical)`}
									onClick={() => pasteColumn(lang)}
								>
									↥
								</button>
							</span>
						</label>
						<input
							value={title[lang] || ''}
							onInput={event => setTitle(lang, event.target.value)}
						/>
					</Fragment>
				))}
				<label class="title-label" for="group">Group</label>
				<select id="group" value={group} onChange={event => onChange({ ...doc, group: event.target.value })}>
					<option value="">— choose —</option>
					{groups.map(name => <option key={name} value={name}>{name}</option>)}
				</select>
				<label class="title-label" for="phrases">Phrases, not words</label>
				<input
					id="phrases"
					type="checkbox"
					checked={phrases}
					onChange={event => onChange({ ...doc, phrases: event.target.checked })}
				/>
			</div>

			<table class="words">
				<thead>
					<tr>
						<th class="row-index">#</th>
						{langs.map(lang => (
							<th key={lang}>{lang.toUpperCase()} · {genders[lang] ? 'word / gender' : 'word'}</th>
						))}
						<th />
					</tr>
				</thead>
				<tbody>
					{words.map((entry, index) => (
						<tr key={index}>
							<td class="row-index">{index + 1}</td>
							{langs.map((lang) => {
								const item = entry[lang] || {};

								return (
									<td key={lang}>
										<div class="cell-word">
											<input
												value={item.word || ''}
												placeholder="word"
												onInput={event =>
													setWord(index, lang, 'word', event.target.value)
												}
											/>
											{genders[lang] && (
												<select
													class="gender"
													value={item.gender || ''}
													onChange={event =>
														setWord(index, lang, 'gender', event.target.value)
													}
												>
													{['', ...genders[lang]].map(code => (
														<option key={code} value={code}>
															{code || '—'}
														</option>
													))}
												</select>
											)}
										</div>
									</td>
								);
							})}
							<td>
								<button
									class="btn-icon"
									title="Remove word"
									onClick={() => removeWord(index)}
								>
									×
								</button>
							</td>
						</tr>
					))}
				</tbody>
			</table>

			<button class="btn add-row" onClick={addWord}>
				+ Add word
			</button>
		</div>
	);
};
