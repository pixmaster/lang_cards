// Thin wrapper around the editor REST API exposed by server.js.

const request = async (url, options = {}) => {
	const res = await fetch(url, {
		headers: { 'Content-Type': 'application/json' },
		...options
	});
	const data = await res.json().catch(() => ({}));

	if (!res.ok) {
		throw new Error(data.error || `Request failed (${res.status})`);
	}

	return data;
};

export const api = {
	listPairs: () => request('/api/pairs').then(d => d.pairs),
	createPair: pair =>
		request('/api/pairs', {
			method: 'POST',
			body: JSON.stringify({ pair })
		}),
	listFiles: pair => request(`/api/pairs/${pair}/files`).then(d => d.files),
	createFile: (pair, file) =>
		request(`/api/pairs/${pair}/files`, {
			method: 'POST',
			body: JSON.stringify({ file })
		}),
	getFile: (pair, file) =>
		request(`/api/pairs/${pair}/files/${encodeURIComponent(file)}`).then(
			d => d.content
		),
	saveFile: (pair, file, content) =>
		request(`/api/pairs/${pair}/files/${encodeURIComponent(file)}`, {
			method: 'PUT',
			body: JSON.stringify({ content })
		}),
	deleteFile: (pair, file) =>
		request(`/api/pairs/${pair}/files/${encodeURIComponent(file)}`, {
			method: 'DELETE'
		})
};
