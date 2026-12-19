// 记录书籍的阅读进度信息

function geneKey(bookKey) {
	return `currentLocationCfi${bookKey}`;
}

function saveLocAsJson(loc, jsonStr) {
	const json = JSON.parse(jsonStr);
	json[loc.start.href] = loc.start.cfi;
	// 最后一次阅读地点，第一次 book open 时使用
	json.lastTime = loc.start.cfi;

	return JSON.stringify(json);
}

function isKeyExist(localStorage, key) {
	for (let i = 0; i < localStorage.length; i++) {
		const sKey = localStorage.key(i);
		if (sKey === geneKey(key)) {
			return true;
		}
	}
	return false;
}

export const Location = {
	normalizeLocation(href, cfi) {
		// 去除 [p11] 这种非标准格式，epub.js 不支持，会导致直接跳回第一页
		const strippedCfi = cfi ? cfi.replace(/\[[^\]]+\]/g, "") : null;
		const target = strippedCfi || href;

		return target;
	},

	recordCurrentLocation: (loc, localStorage) => {
		const bookKey = localStorage.getItem("reading");

		const jsonStr = isKeyExist(localStorage, bookKey)
			? localStorage.getItem(geneKey(bookKey))
			: "{}";

		const json = saveLocAsJson(loc, jsonStr);
		localStorage.setItem(geneKey(bookKey), json);
	},

	// chapterKey 支持一个特殊值: "lastTime"，可以获取最后一次的阅读地点
	getCurrentLocation: (chapterKey, localStorage) => {
		const bookKey = localStorage.getItem("reading");

		const jsonStr = isKeyExist(localStorage, bookKey)
			? localStorage.getItem(geneKey(bookKey))
			: "{}";

		const locations = JSON.parse(jsonStr);

		return locations[chapterKey];
	},

	// 清除特定书籍的进度信息
	clear: (bookKey) => {
		if (isKeyExist(localStorage, bookKey)) {
			localStorage.removeItem(geneKey(bookKey));
		}
	},
};
