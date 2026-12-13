import { reactive } from "@vue/petite-vue";
import { ensureTemplateMounted } from "@/app/ui/modules/template-loader.js";

const overlayState = reactive({
	openStack: [], // 记录打开了多少 modal
	opacity: "0.5",
	duration: "0.5s",
});

/**
 * Create a popup Modal box, with template content and customized action buttons.
 *
 * @param  {string}    contentHtmlURL           your <template> html file path, relate to ./js/app/ui, will be rendered to modal-content with contentScope as scope object
 * @param  {string}    options.id               modal id
 * @param  {String}    options.title            modal title
 * @param  {String}    options.contentTemplate  id of your <template>
 * @param  {object}    options.contentState     will be put into contentScope, then can be accessed in the 'modal-content' template
 * @param  {Array}     options.actions          <button> actions in modal-footer, type object:{label, className, onClick}
 * @param  {String}    options.opacity          modal opacity
 * @param  {String}    options.duration         modal animation duration
 * @param  {Boolean}   options.dismissible      can modal be closed by clicking background overlay(outside modal box)
 * @param  {function}  options.onOpen           function(payload), callback when invoke open(payload)
 * @param  {function}  options.onClose          function(reason = "close"), callback when invoke close(reason)
 *
 * @return {object}                          	  a modal object which can be passed to petite-vue's createApp():
 *			  																				{
 *			  																					id,
 *			  																					state, // reactive state
 *			  																					open,  // function(payload), will trigger onOpen
 *			  																					close, // function(reason = "close"), will trigger onClose
 *			  																					scope, // function(), used in a <div v-scope=""> in your html
 *			  																				};
 */
export async function createModal(
	contentHtmlURL,
	{
		id,
		title = "",
		contentTemplate = "",
		contentState = null,
		actions = [],
		opacity = "0.5",
		duration = "0.5s",
		dismissible = true,
		onOpen,
		onClose,
	} = {},
) {
	await Promise.all([
		ensureTemplateMounted(`./js/app/ui/${contentHtmlURL}`, contentTemplate),
		await ensureTemplateMounted(
			new URL("./template.html", import.meta.url),
			"modal-template",
		),
	]);

	const state = reactive({
		isOpen: false,
		title,
		actions,
		opacity,
		duration,
		dismissible,
	});

	const open = (payload) => {
		if (state.isOpen) return;

		state.isOpen = true;
		overlayState.openStack.push({ id, dismissible: state.dismissible, close });
		onOpen?.(payload);
	};

	const close = (reason = "close") => {
		if (!state.isOpen) return;

		state.isOpen = false;
		const idx = overlayState.openStack.findIndex((entry) => entry.id === id);
		if (idx !== -1) overlayState.openStack.splice(idx, 1);
		onClose?.(reason);
	};

	function overlayScope() {
		return {
			get overlayStyle() {
				const active = overlayState.openStack.length !== 0;
				return {
					transitionDuration: overlayState.duration,
					visibility: active ? "visible" : "hidden",
					opacity: active ? overlayState.opacity : "0",
				};
			},
			onClick() {
				const topEntry = overlayState.openStack.pop();
				if (topEntry?.dismissible) {
					topEntry.close("overlay");
				}
			},
		};
	}

	function scope() {
		return {
			$template: "#modal-template",
			id,
			get title() {
				return state.title;
			},
			get actions() {
				return state.actions;
			},
			get isOpen() {
				return state.isOpen;
			},
			get modalStyle() {
				return {
					transitionDuration: state.duration,
					visibility: state.isOpen ? "visible" : "hidden",
					opacity: state.isOpen ? "1" : "0",
					transform: state.isOpen ? "scale(1, 1)" : "scale(0.7, 0.7)",
				};
			},
			contentScope: contentTemplate
				? {
						// mounts the inner content <template> cleanly inside .modal-content while keeping its state
						// completely separate from the modal shell.
						$template: contentTemplate,
						contentState,
					}
				: null,
			open,
			close,
			overlayScope,
		};
	}

	return {
		id,
		state, // reactive state
		open,
		close,
		scope,
	};
}
