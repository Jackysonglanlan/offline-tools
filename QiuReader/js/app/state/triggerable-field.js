/**
 *
 * 给一个 reactive property 添加 `reset_${valueKey}`, `force_${valueKey}`(强制 trigger)
 *
 * 用于 reset value 和 value 不变时的强制 trigger
 *
 * @param  {reactive object} store [description]
 * @param  {key name} valueKey     [description]
 * @param  {any} defaultValue 		 [description]
 */
export function triggerableField(store, valueKey, defaultValue) {
	const tickKey = `__j_${valueKey}_tick`;
	store[tickKey] = 0;

	store[`reset_${valueKey}`] = () => {
		store[valueKey] = defaultValue;
		store[tickKey]++;
	};

	store[`force_${valueKey}`] = () => {
		store[tickKey]++;
	};

	store[`${valueKey}Source`] = () => [store[valueKey], store[tickKey]];
}
