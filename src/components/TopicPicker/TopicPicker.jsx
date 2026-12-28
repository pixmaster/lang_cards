import { useState } from 'preact/hooks';

import { groups } from '@assets/settings.json';
import { fill, groupOf, topicTitle } from '@/helpers.js';
import { useTranslations } from '@/i18n.js';
import { dayNumber, startedWords, topicProgress } from '@/progress.js';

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

const TopicPicker = ({ topics, topic, reviewing, sets, uiLang, recordOf, onChoose, onReview, onClose }) => {
	const [group, setGroup] = useState(groupOf(topic));
	const translations = useTranslations();

	const isCurrent = file => !reviewing && file === topic.file;
	const present = groups.filter(name => topics.some(item => groupOf(item) === name));
	const shown = topics
		.filter(item => groupOf(item) === group)
		.map(item => ({ ...item, name: topicTitle(item, uiLang) }))
		.sort((a, b) => a.name.localeCompare(b.name, uiLang));

	const wordsOf = Object.fromEntries((sets ?? []).map(({ topic: { file }, words }) => [file, words]));
	const { due } = topicProgress(startedWords(sets ?? [], recordOf), recordOf, dayNumber());

	return (
		<Panel title={translations.topics} onClose={onClose}>
			<div class={`topics-head ${due ? 'with-review' : ''}`}>
				{due > 0 && (
					<button type="button" class="review-button" aria-current={reviewing} onClick={onReview}>
						{fill(translations.review, { due })}
						<Icon name={reviewing ? 'check' : 'arrowRight'} />
					</button>
				)}
				{present.length > 1 && (
					<Choice
						label={translations.topics}
						options={present.map(name => ({ value: name, label: translations.groups[name] }))}
						value={group}
						onChange={setGroup}
					/>
				)}
			</div>
			<div class="panel-body">
				<div class="topics">
					{shown.map(({ file, name }) => (
						<button type="button" key={file} class="topic" aria-current={isCurrent(file)} onClick={() => onChoose(file)}>
							<span class="topic-text">
								<span class="topic-name">{name}</span>
								{wordsOf[file] && <TopicProgress progress={topicProgress(wordsOf[file], recordOf, dayNumber())} />}
							</span>
							{isCurrent(file) && <Icon name="check" />}
						</button>
					))}
				</div>
			</div>
		</Panel>
	);
};

export default TopicPicker;
