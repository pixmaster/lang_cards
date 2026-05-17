import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const projectRoot = process.cwd();
const defaultDir = 'src/assets/words/ru-sk';
const wordsDirArg = process.argv[2] ?? defaultDir;
const wordsDir = path.resolve(projectRoot, wordsDirArg);
const outputFile = path.join(wordsDir, 'topics.json');

async function buildTopics(dirPath) {
	const entries = await readdir(dirPath, { withFileTypes: true });

	const jsonFiles = entries
		.filter(entry => entry.isFile())
		.map(entry => entry.name)
		.filter(name => name.endsWith('.json') && name !== 'topics.json')
		.sort((a, b) => a.localeCompare(b));

	const topics = [];

	for (const fileName of jsonFiles) {
		const filePath = path.join(dirPath, fileName);
		const raw = await readFile(filePath, 'utf8');
		const parsed = JSON.parse(raw);

		if (!parsed || typeof parsed !== 'object' || !parsed.title || typeof parsed.title !== 'object') {
			throw new Error(`Missing or invalid title in ${fileName}`);
		}

		topics.push({
			title: parsed.title,
			file: fileName
		});
	}

	return topics;
}

async function main() {
	const topics = await buildTopics(wordsDir);
	const content = `${JSON.stringify(topics, null, 2)}\n`;

	await writeFile(outputFile, content, 'utf8');

	const relativeOutput = path.relative(projectRoot, outputFile);

	console.log(`Generated ${topics.length} topics in ${relativeOutput}`);
}

main().catch((error) => {
	console.error(error instanceof Error ? error.message : String(error));
	process.exitCode = 1;
});
