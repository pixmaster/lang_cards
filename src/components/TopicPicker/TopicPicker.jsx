import { useState } from 'preact/hooks';

import { groups } from '@assets/settings.json';
import { groupOf, topicTitle } from '@/helpers.js';
import { useTranslations } from '@/i18n.js';

import Choice from '@components/Choice';
import Icon from '@components/Icon';
import Panel from '@components/Panel';

import './style.css';

const TopicPicker = ({ topics, topic, uiLang, onChoose, onClose }) => {
	const [group, setGroup] = useState(groupOf(topic));
	const translations = useTranslations();

	const present = groups.filter(name => topics.some(item => groupOf(item) === name));
	const shown = topics
		.filter(item => groupOf(item) === group)
		.map(item => ({ ...item, name: topicTitle(item, uiLang) }))
		.sort((a, b) => a.name.localeCompare(b.name, uiLang));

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
							<span>{name}</span>
							{file === topic.file && <Icon name="check" />}
						</button>
					))}
				</div>
			</div>
		</Panel>
	);
};

export default TopicPicker;
