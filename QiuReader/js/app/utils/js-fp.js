define([], () => {
	function Fun() {}

	/**
	 * TODO: use ramda?
	 * @param ramda see https://ramdajs.com/docs
	 *
	 * @return this
	 */
	Fun.init = function () {
		return this;
	};

	////// 下面是仿制 ramda 的函数，目的是为了练习 FP
	//
	// see https://jrsinclair.com/articles/2022/javascript-function-composition-whats-the-big-deal/

	// 牢记写 FP 的诀窍: 要操作的 "数据" 永远是最后一个 high-order function 的参数，这样就交给 driver 来执行
	//
	// 下面都是对 array 的操作，然后返回一个 array，即 array 是 "数据"，应该放在最后一个 high-order function

	Fun.each = (f) => (arr) => {
		arr.forEach(f);
		return arr;
	};
	Fun.map = (f) => (functor) => functor.map(f);
	Fun.filter = (p) => (arr) => arr.filter(p);

	// driver fun: 使用上面的 FP 函数(即 monad)
	//
	// 每个 monad 都是 "传一个数据" 就可以调用，所以下面的 driver 可以跑得起来

	Fun.pipe =
		(...fns) =>
		(init) =>
			fns.reduce((x, f) => f(x), init); // f 即上面的 monad，每个都返回 array(下一个的参数)
	Fun.flow = Fun.pipe; // pipe 别名是 flow
	Fun.compose =
		(...fns) =>
		(init) =>
			fns.reduceRight((x, f) => f(x), init);

	// 其他 monad
	Fun.reduce = (accu) => (init) => (arr) => arr.reduce(accu, init);
	Fun.take = (n) => (arr) => arr.slice(0, n);
	Fun.join = (s) => (arr) => arr.join(s);
	Fun.prop = (k) => (x) => x[k];

	// function _interceptor(handler) {
	//   let count = 1;
	//   return (element) => {
	//     console.log(`${element}-${count++} will be centered..`); // 拦截
	//     return handler(element); // 委托给真正的 handler，实现透明拦截
	//   }
	// }
	//
	// Fun.eachSurroundCenter = compose(_each, _interceptor, _surround('center'));

	// export
	// Fun.init(R);
	return Fun;
});
