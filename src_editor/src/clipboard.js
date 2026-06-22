// Clipboard helpers for copying/pasting word lists in a spreadsheet-friendly
// format (TSV + an HTML <table>), so values round-trip with Google Sheets,
// Excel, etc. Mirrors the copyTable / paste-parsing approach used elsewhere.

const escapeHtml = value =>
	String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// rows: array of rows, each row an array of cell strings.
export const copyTable = async (rows) => {
	const tsv = rows.map(row => row.join('\t')).join('\n');

	try {
		if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
			const html = `<table>${rows
				.map(row => `<tr>${row.map(c => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`)
				.join('')}</table>`;

			await navigator.clipboard.write([
				new ClipboardItem({
					'text/plain': new Blob([tsv], { type: 'text/plain' }),
					'text/html': new Blob([html], { type: 'text/html' })
				})
			]);
		} else {
			await navigator.clipboard.writeText(tsv);
		}

		return true;
	} catch {
		return false;
	}
};

const parseHtmlTable = (html) => {
	const doc = new DOMParser().parseFromString(html, 'text/html');

	return Array.from(doc.querySelectorAll('tr')).map(row =>
		Array.from(row.querySelectorAll('td, th')).map(cell =>
			(cell.textContent || '').trim()
		)
	);
};

const parseText = text =>
	text
		.replace(/\r\n/g, '\n')
		.split('\n')
		.map(line => line.split('\t').map(cell => cell.trim()));

// Reads the clipboard and returns rows (array of arrays). Prefers an HTML
// table (from a spreadsheet) and falls back to tab/newline-separated text.
export const readClipboardRows = async () => {
	try {
		if (navigator.clipboard && navigator.clipboard.read) {
			const items = await navigator.clipboard.read();

			for (const item of items) {
				if (item.types.includes('text/html')) {
					const blob = await item.getType('text/html');
					const rows = parseHtmlTable(await blob.text());

					if (rows.length) {
						return rows;
					}
				}
			}
		}
	} catch {
		// Fall back to plain text below.
	}

	try {
		return parseText(await navigator.clipboard.readText());
	} catch {
		return [];
	}
};
