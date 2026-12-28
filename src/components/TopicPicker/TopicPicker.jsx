import { useEffect, useState } from 'preact/hooks';

import { groups } from '@assets/settings.json';
import { fill, getJSON, groupOf, topicTitle } from '@/helpers.js';
import { useTranslations } from '@/i18n.js';
import { dayNumber, topicProgress } from '@/progress.js';

import Choice from '@components/Choice';
import Icon from '@components/Icon';
import Panel from '@components/Panel';

import './style.css';

/** Shown only for a topic that has been started. */
const TopicProgress = ({ progress }) => {
	const translations = useTranslations();

	if (progress.fresh === progress.total) {
		return null;
	}

	return (
		<>
			<span class="progress-bar" aria-hidden="true"><span style={{ width: `${progress.done * 100}%` }} /></span>
			<span class="topic-counts">
				<span>{fill(translations.learned, progress)}</span>
				{progress.due > 0 && <span class="topic-due">{fill(translations.due, progress)}</span>}
			</span>
		</>
	);
};

const TopicPicker = ({ pairLang, topics, topic, uiLang, recordOf, onChoose, onClose }) => {
	const [group, setGroup] = useState(groupOf(topic));
	const [wordsOf, setWordsOf] = useState({}); // by the file of the topic
	const translations = useTranslations();

	const present = groups.filter(name => topics.some(item => groupOf(item) === name));
	const shown = topics
		.filter(item => groupOf(item) === group)
		.map(item => ({ ...item, name: topicTitle(item, uiLang) }))
		.sort((a, b) => a.name.localeCompare(b.name, uiLang));

	useEffect(() => {
		let cancelled = false;

		const fetchWords = async () => {
			const files = topics.filter(item => groupOf(item) === group).map(item => item.file);
			const sets = await Promise.all(files.map(async file => [file, (await getJSON({ pairLang, file })).words]));

			if (!cancelled) {
				setWordsOf(loaded => ({ ...loaded, ...Object.fromEntries(sets) }));
			}
		};

		fetchWords();

		return () => {
			cancelled = true;
		};
	}, [pairLang, topics, group]);

	return (
		<Panel title={translations.topics} onClose={onClose}>
			{present.length > 1 && (
				<Choice
					label={translations.topics}
					options={present.map(name => ({ value: name, label: translations.groups[name] }))}
					value={group}
					onChange={setGroup}
				/>
			)}
			<div class="panel-body">
				<div class="topics">
					{shown.map(({ file, name }) => (
						<button type="button" key={file} class="topic" aria-current={file === topic.file} onClick={() => onChoose(file)}>
							<span class="topic-text">
								<span class="topic-name">{name}</span>
								{wordsOf[file] && <TopicProgress progress={topicProgress(wordsOf[file], recordOf, dayNumber())} />}
							</span>
							{file === topic.file && <Icon name="check" />}
						</button>
					))}
				</div>
			</div>
		</Panel>
	);
};

export default TopicPicker;
