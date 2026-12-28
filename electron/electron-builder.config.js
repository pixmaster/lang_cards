import fs from 'node:fs';
import path from 'node:path';

const rootJsonPath = path.resolve(import.meta.dirname, '../package.json');
const rootPackage = JSON.parse(fs.readFileSync(rootJsonPath, 'utf8'));

export default {
	'appId': 'io.github.pixmaster.langcards',
	'productName': rootPackage.name,
	extraMetadata: {
		version: rootPackage.version,
		name: rootPackage.name
	},
	'directories': {
		'buildResources': 'resources'
	},
	'files': [
		'assets/**/*',
		'src/**/*',
		'capacitor.config.*',
		'app/**/*'
	],
	'publish': null,
	'win': {
		'target': ['portable']
	},
	portable: {
		'artifactName': '${name}_portable_v${version}.${ext}'
	}
};
