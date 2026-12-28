/* eslint-disable no-console */
import path from 'node:path';

import { generateTopics } from './lib/topics.js';

const dir = process.argv[2] ?? 'src/assets/words/ru-sk';
const topics = await generateTopics(path.resolve(dir));

console.log(`Generated ${topics.length} topics in ${path.join(dir, 'topics.json')}`);
