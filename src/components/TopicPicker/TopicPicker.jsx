import { useState } from 'preact/hooks';

import { groups, scopes } from '@assets/settings.json';
import { useTranslations } from '@/hooks/useTranslations.js';
import { fill, groupOf, sortTopics, splitSets, topicTitle } from '@/lib/helpers.js';
import { dayNumber, startedWords, topicProgress } from '@/lib/progress.js';

import Choice from '@components/Choice';
import Icon from '@components/Icon';
import Panel from '@components/Panel';

import './style.css';

const TopicProgress = ({ progress }) => {
	const translations = useTranslations();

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

const TopicList = ({ topics, topic, reviewing, sets, uiLang, recordOf, onChoose, onReview }) => {
	const [group, setGroup] = useState(groupOf(topic));
	const translations = useTranslations();

	const isCurrent = file => !reviewing && file === topic.file;
	const present = groups.filter(name => topics.some(item => groupOf(item) === name));
	const progressOf = Object.fromEntries((sets ?? []).map(({ topic: { file }, words }) => [file, topicProgress(words, recordOf, dayNumber())]));
	const isStarted = file => progressOf[file]?.fresh < progressOf[file]?.total;
	const shown = sortTopics(topics, uiLang)
		.filter(item => groupOf(item) === group)
		.map(item => ({ ...item, name: topicTitle(item, uiLang) }));
	const { due } = topicProgress(startedWords(sets ?? [], recordOf), recordOf, dayNumber());

	return (
		<>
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
								{isStarted(file) && <TopicProgress progress={progressOf[file]} />}
							</span>
							{isCurrent(file) && <Icon name="check" />}
						</button>
					))}
				</div>
			</div>
		</>
	);
};

/** Instead of the list when all words are learned: there is no topic to choose, only what has been done. */
const AllWords = ({ sets, recordOf, onStart }) => {
	const translations = useTranslations();
	const blocks = Object.entries(splitSets(sets ?? [])).filter(([, words]) => words.length);

	return (
		<div class="panel-body all-words">
			<p>{translations.allWordsText}</p>
			{blocks.map(([name, words]) => (
				<div key={name} class="topic-text">
					<span class="topic-name">{translations.blocks[name]}</span>
					<TopicProgress progress={topicProgress(words, recordOf, dayNumber())} />
				</div>
			))}
			<button type="button" class="start-button" onClick={onStart}>{translations.start}</button>
		</div>
	);
};

const TopicPicker = ({ scope, setScope, pairLang, onClose, ...list }) => {
	const translations = useTranslations();
	const choice = (
		<Choice
			className="scopes"
			label={translations.scope}
			options={scopes.map(name => ({ value: name, label: translations.scopes[name] }))}
			value={scope}
			onChange={setScope}
		/>
	);

	return (
		<Panel title={translations.topics} head={choice} onClose={onClose}>
			{scope === 'all' ?
				<AllWords sets={list.sets} recordOf={list.recordOf} onStart={onClose} /> :
				<TopicList key={pairLang} {...list} />}
		</Panel>
	);
};

export default TopicPicker;
