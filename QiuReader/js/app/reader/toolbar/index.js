import BookExit from "@/app/reader/toolbar/BookExit.js";
import BookMark from "@/app/reader/toolbar/bookMark.js";
import ColorPanel from "@/app/reader/toolbar/colorPanel.js";
import FullScreen from "@/app/reader/toolbar/fullScreen.js";
import MainBody from "@/app/reader/toolbar/main.js";
import QiuSettings from "@/app/reader/toolbar/setting.js";
import QiuTab from "@/app/reader/toolbar/tab.js";

function Toolbar() {}

Toolbar.init = (onSetPageStyle, onSetPageMargins) => {
	QiuSettings.init(onSetPageStyle, onSetPageMargins);

	new QiuTab("setting-tab");

	//
	MainBody.init();
	ColorPanel.init();
	BookExit.init();
	FullScreen.init();
	BookMark.init();
};

export default Toolbar;
