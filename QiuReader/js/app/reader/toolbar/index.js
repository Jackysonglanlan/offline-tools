import BookExit from "@/app/reader/toolbar/BookExit.js";
import BookMark from "@/app/reader/toolbar/bookMark.js";
import ColorPanel from "@/app/reader/toolbar/colorPanel.js";
import FullScreen from "@/app/reader/toolbar/fullScreen.js";
import MainBody from "@/app/reader/toolbar/main.js";
import QiuSettings from "@/app/reader/toolbar/setting.js";
import QiuTab from "@/app/reader/toolbar/tab.js";

function Toolbar() {}

Toolbar.init = (window, document, book, onSetPageStyle, onSetPageMargins) => {
	new QiuTab("setting-tab"); // TODO: move to toolbar/setting.js module

	//
	MainBody.init(document);
	BookExit.init(document);
	FullScreen.init(document);
	ColorPanel.init(document, book);
	BookMark.init(document);
	QiuSettings.init(window, document, book, onSetPageStyle, onSetPageMargins);
};

export default Toolbar;
