import QiuModal from "@/app/common/modal.js";
import { mountBookMark } from "@/app/reader/toolbar/book-mark.js";
import { mountColorPanel } from "@/app/reader/toolbar/color-panel.js";
import { mountExitBtn } from "@/app/reader/toolbar/exit.js";
import { mountFullScreenButton } from "@/app/reader/toolbar/full-screen.js";
import MainBody from "@/app/reader/toolbar/main.js";
import SettingPanel from "@/app/reader/toolbar/setting-panel.js";
import { loadUiMutators } from "@/app/reader/ui-mutators/bootstrap.js";

function Toolbar() {}

Toolbar.init = async (ctx, book) => {
	//
	MainBody.init();

	QiuModal.init();

	await mountBookMark(
		"#book-mark-panel",
		"#book-mark-list",
		"#modals-root",
		{ book },
		ctx,
	);
	SettingPanel.init();

	mountExitBtn("#exit", null, ctx);
	mountFullScreenButton("#full-screen", null, ctx);
	mountColorPanel("#color-panel", null, ctx);

	loadUiMutators(ctx); // Fixme: 时序问题，必须在 toolbar 之后初始化，否则会找不到 dom ele
};

export default Toolbar;
