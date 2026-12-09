import BookExit from "@/app/reader/toolbar/BookExit.js";
import BookMark from "@/app/reader/toolbar/bookMark.js";
import ColorPanel from "@/app/reader/toolbar/colorPanel.js";
import FullScreen from "@/app/reader/toolbar/fullScreen.js";
import MainBody from "@/app/reader/toolbar/main.js";
import SettingPanel from "@/app/reader/toolbar/setting-panel.js";

function Toolbar() {}

Toolbar.init = () => {
	//
	MainBody.init();
	SettingPanel.init();
	ColorPanel.init();
	BookExit.init();
	FullScreen.init();
	BookMark.init();
};

export default Toolbar;
