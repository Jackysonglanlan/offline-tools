import { shallowRef, triggerRef } from "@vue/reactivity";

// 可以强制 trigger 的 Ref，用于 value 不变时的 trigger
export function createTriggerableRef(initialValue) {
	const state = shallowRef(initialValue);

	return {
		ref: state,
		get() {
			return state.value;
		},
		set(nextValue) {
			state.value = nextValue;
		},
		force() {
			triggerRef(state);
		},
		reset() {
			state.value = initialValue;
			triggerRef(state);
		},
	};
}
