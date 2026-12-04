/////// 精简版 jq，操作 DOM tree
//
// API 兼容性: http://quirksmode.org/dom/core/

define(["Fun"], (Fun) => {
	function DomUtils() {}

	////// public ////////

	// @param fun Fun in js-fp.js
	// @param win global window
	// @param doc global document
	DomUtils.init = function (fun, win, doc) {
		this.fun = fun;
		this.win = win;
		this.doc = doc;

		this.$ = this.doc.querySelectorAll.bind(this.doc);
	};

	Element.prototype.on = Element.prototype.addEventListener;

	DomUtils.removeClass = (el, cls) => {
		const reg = new RegExp(`(\\s|^)${cls}(\\s|$)`);
		el.className = el.className.replace(reg, " ").replace(/(^\s*)|(\s*$)/g, "");
	};

	DomUtils.hasClass = (el, cls) => {
		return (
			el.className && new RegExp(`(\\s|^)${cls}(\\s|$)`).test(el.className)
		);
	};

	DomUtils.isInViewport = (element) => {
		const rect = element.getBoundingClientRect();
		const html = document.documentElement;
		return (
			rect.top >= 0 &&
			rect.left >= 0 &&
			rect.bottom <= (window.innerHeight || html.clientHeight) &&
			rect.right <= (window.innerWidth || html.clientWidth)
		);
	};

	DomUtils.select = function (nodeId) {
		return this.doc.getElementById(nodeId);
	};

	DomUtils.selectAll = function (selector) {
		return Array.from(this.doc.querySelectorAll(selector));
	};

	DomUtils.surround = function (withElement, attributes = {}) {
		return (element) => {
			const parent = element.parentNode;

			// 已经被 surround 了，且所有的属性外层都有，就不需要了，这个操作很快，因为只是查询，不改变 dom tree
			if (
				parent.tagName.toLowerCase() === withElement &&
				Object.keys(attributes).every((attr) => {
					return parent.hasAttribute(attr);
				})
			) {
				return;
			}

			// surround
			const outer = this.doc.createElement(withElement);
			element.parentNode.insertBefore(outer, element);
			outer.appendChild(element);

			Object.keys(attributes).forEach((attr) => {
				outer.setAttribute(attr, attributes[attr]);
			});
		};
	};

	// export
	DomUtils.init(Fun, window, document); // inject dependency
	return DomUtils;
});
