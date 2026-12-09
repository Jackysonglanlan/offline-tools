// tool-bar 退出按钮的事件处理程序
import { createApp } from "@vue/petite-vue";

export function mountExitBtn(rootEl, deps, ctx) {
	const app = createApp(exitScope(deps, ctx));

	app.mount(rootEl);
	ctx.onDispose(() => app.unmount());

	return app;
}

function exitScope(deps, ctx) {
	return {
		backToIndexPage: () => (window.location = "index.html"),
	};
}
