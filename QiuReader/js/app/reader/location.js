import utils from "@/app/reader/utils.js";

// 记录书籍的阅读进度信息

// 分隔符
const separator = ",";

const Location = {
	recordCurrentLocation: (book) => {
		const bookKey = localStorage.getItem("reading");
		const currentCfi = book.getCurrentLocationCfi();
		const currentY = utils.getYScroll();
		const current = currentCfi + separator + currentY;
		localStorage.setItem(`currentLocationCfi${bookKey}`, current);
	},

	getCurrentLocation: () => {
		const bookKey = localStorage.getItem("reading");

		for (let i = 0; i < localStorage.length; i++) {
			if (localStorage.key(i) === `currentLocationCfi${bookKey}`) {
				const loc = localStorage.getItem(localStorage.key(i)).split(separator);

				return {
					cfi: loc[0],
					posY: loc[1],
				};
			}
		}

		return {};
	},

	// 清除特定书籍的进度信息
	clear: (bookKey) => {
		for (let i = 0; i < localStorage.length; i++) {
			if (localStorage.key(i) === `currentLocationCfi${bookKey}`) {
				localStorage.removeItem(localStorage.key(i));
				break;
			}
		}
	},
};

export default Location;
