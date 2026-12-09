import { reactive } from "@vue/petite-vue";

const overlayState = reactive({
	openStack: [],
	opacity: "0.5",
	duration: "0.5s",
});

export function createModal({
	id,
	title = "",
	contentTemplate = "",
	contentState = null, // will be put into contentScope, then can be accessed in the template
	actions = [],
	opacity = "0.5",
	duration = "0.5s",
	dismissible = false,
	top = "",
	onOpen,
	onClose,
} = {}) {
	const state = reactive({
		isOpen: false,
		title,
		actions,
		opacity,
		duration,
		dismissible,
		top,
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

	const setOptions = (opts = {}) => {
		if (opts.title !== undefined) state.title = String(opts.title);
		if (opts.opacity !== undefined) state.opacity = String(opts.opacity);
		if (opts.duration !== undefined) state.duration = String(opts.duration);
		if (opts.dismissible !== undefined)
			state.dismissible = Boolean(opts.dismissible);
		if (opts.top !== undefined) state.top = String(opts.top);
		if (Array.isArray(opts.actions)) {
			state.actions.splice(0, state.actions.length, ...opts.actions);
		}
	};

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
					...(state.top ? { top: state.top } : {}),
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
			setOptions,
		};
	}

	return {
		id,
		state,
		open,
		close,
		setOptions,
		scope,
	};
}

export function createOverlayScope() {
	return function overlayScope() {
		const topEntry = overlayState.openStack[overlayState.openStack.length - 1];
		const active = Boolean(topEntry);

		return {
			get overlayStyle() {
				return {
					transitionDuration: overlayState.duration,
					visibility: active ? "visible" : "hidden",
					opacity: active ? overlayState.opacity : "0",
				};
			},
			onClick() {
				if (topEntry?.dismissible) {
					topEntry.close("overlay");
				}
			},
		};
	};
}
