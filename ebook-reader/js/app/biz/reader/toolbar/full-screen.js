// tool-bar 退出按钮的事件处理程序

import { createApp, reactive } from "@vue/petite-vue";

export function mountFullScreenButton(rootEl, deps, ctx) {
	const app = createApp({
		fullScreenScope: () => fullScreenScope(ctx),
	});

	app.mount(rootEl);
	ctx?.onDispose(() => app.unmount());
	return app;
}

function fullScreenScope(ctx) {
	const state = reactive({
		isFullscreen: isCurrentlyFullscreen(),
	});

	const syncFullscreenState = () => {
		state.isFullscreen = isCurrentlyFullscreen();
	};

	document.addEventListener("fullscreenchange", syncFullscreenState);
	document.addEventListener("webkitfullscreenchange", syncFullscreenState);
	ctx?.onDispose(() => {
		document.removeEventListener("fullscreenchange", syncFullscreenState);
		document.removeEventListener("webkitfullscreenchange", syncFullscreenState);
	});

	return {
		get isFullscreen() {
			return state.isFullscreen;
		},

		async toggleFullscreen() {
			if (state.isFullscreen || isCurrentlyFullscreen()) {
				await exitDocumentFullscreen(document);
				state.isFullscreen = false;
				return;
			}

			await requestElementFullscreen(document.documentElement);
			state.isFullscreen = true;
		},
	};
}

function isCurrentlyFullscreen() {
	return Boolean(
		document.fullscreenElement ||
			document.webkitFullscreenElement ||
			document.mozFullScreenElement ||
			document.msFullscreenElement,
	);
}

function requestElementFullscreen(element) {
	const fn = [
		element.requestFullscreen,
		element.webkitRequestFullscreen,
		element.mozRequestFullScreen,
		element.msRequestFullscreen,
	].find((candidate) => typeof candidate === "function");

	return fn?.call(element);
}

function exitDocumentFullscreen(doc) {
	const fn = [
		doc.exitFullscreen,
		doc.webkitExitFullscreen,
		doc.mozCancelFullScreen,
		doc.msExitFullscreen,
	].find((candidate) => typeof candidate === "function");

	return fn?.call(doc);
}
