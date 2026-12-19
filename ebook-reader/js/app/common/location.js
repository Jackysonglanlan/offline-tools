// 记录书籍的阅读进度信息

// 分隔符
const separator = ",";

function geneKey(bookKey) {
	return `currentLocationCfi${bookKey}`;
}

function saveLocAsJson(loc, jsonStr) {
	const json = JSON.parse(jsonStr);
	json[loc.end.href] = loc.start.cfi;
	return JSON.stringify(json);
}

function findByKey(localStorage, key) {
	for (let i = 0; i < localStorage.length; i++) {
		const sKey = localStorage.key(i);
		if (sKey === geneKey(key)) {
			return localStorage.getItem(sKey);
		}
	}
	return null;
}

export const Location = {
	recordCurrentLocation: (loc, localStorage) => {
		const bookKey = localStorage.getItem("reading");
		const locJson = findByKey(localStorage, bookKey) ?? "{}";
		const json = saveLocAsJson(loc, locJson);
		localStorage.setItem(geneKey(bookKey), json);
	},

	getCurrentLocation: (chapterKey, localStorage) => {
		const bookKey = localStorage.getItem("reading", localStorage);

		const jsonStr = findByKey(localStorage, bookKey) ?? "{}";
		const locations = JSON.parse(jsonStr);

		return locations[chapterKey];

		// for (let i = 0; i < localStorage.length; i++) {
		// 	const sKey = localStorage.key(i);
		// 	if (sKey === key(bookKey)) {
		// 		const loc = localStorage.getItem(sKey); //.split(separator);
		// 		return {
		// 			cfi: loc,
		// 			posY: 0,
		// 		};
		// 	}
		// }
		//
		// return {};
	},

	// 清除特定书籍的进度信息
	clear: (bookKey) => {
		for (let i = 0; i < localStorage.length; i++) {
			if (localStorage.key(i) === key(bookKey)) {
				localStorage.removeItem(localStorage.key(i));
				break;
			}
		}
	},
};
