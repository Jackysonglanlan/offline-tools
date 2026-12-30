import { createApp, reactive } from "@vue/petite-vue";
import { createTOCScope } from "@/app/reader/toc.js";

export async function mountMain(ctx, book) {
	const tocScope = await createTOCScope(ctx, { book });
	const tocApp = createApp(tocScope);
	tocApp.mount("#main");

	const pScope = await paginationScope(ctx, book);
	const pApp = createApp(pScope);
	pApp.mount("#main");

	ctx.onDispose(() => {
		tocApp.unmount();
		pApp.unmount();
	});
}

async function paginationScope(ctx, book) {
	return {
		async prevPage() {
			const ret = await book.rendition.prev();
			if (!ret) {
				alert("没有上一章了~");
				return;
			}
		},
		async nextPage() {
			const ret = await book.rendition.next();
			if (!ret) {
				alert("没有下一章了~");
			}
		},
	};
}
