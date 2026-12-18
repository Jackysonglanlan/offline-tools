import { mountBookMark } from "@/app/reader/toolbar/book-mark.js";
import { mountExitBtn } from "@/app/reader/toolbar/exit.js";
import { mountFullScreenButton } from "@/app/reader/toolbar/full-screen.js";
import MainBody from "@/app/reader/toolbar/main.js";
import { mountSettingsPanel } from "@/app/reader/toolbar/setting-panel.js";
import { loadUiMutators } from "@/app/reader/ui-mutators/bootstrap.js";
import { mountColorPanel } from "@/app/ui/modules/color-panel/scope.js";

function Toolbar() {}

Toolbar.init = async (ctx, book) => {
	//
	MainBody.init();

	await mountBookMark(
		"#book-mark-list",
		"#book-mark",
		"#book-mark-panel",
		"#book-mark-modal",
		{ book },
		ctx,
	);

	mountExitBtn("#exit", null, ctx);
	mountFullScreenButton("#full-screen", null, ctx);
	mountColorPanel("#color-panel", "#color-panel-modal", ctx, null);

	await mountSettingsPanel("#setting", "#settings-modal-root", ctx, null);

	await loadUiMutators(ctx); // Fixme: 时序问题，必须在 toolbar 之后初始化，否则会找不到 dom ele
};

export default Toolbar;
