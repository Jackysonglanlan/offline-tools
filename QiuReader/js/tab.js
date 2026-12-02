((win) => {
  // QiuTab 的构造函数
  function QiuTab(element) {
    this.element = typeof element === 'object' ? element : document.getElementById(element);
    this.tabs = _getTabs(this.element);
    this.panels = _getTargetPanels(this.element);
    this.slider = _addSlider(this.tabs);
    this.init();
  }

  // 原型方法
  QiuTab.prototype = {
    constructor: QiuTab,

    init: function () {
      _initPanel(this.tabs, this.panels); // 初始化tab-panel
      _bindEvent(this); // 绑定事件
    },

    // 选中特定tab
    select: function (tab_panel_id) {
      const children = this.tabs.childNodes,
        targetPanel = document.getElementById(tab_panel_id),
        panels = this.panels;

      let targetTab;

      for (let i = 0; i < children.length; i++) {
        if (children[i].nodeType === 1 && children[i].classList.contains('tab')) {
          if (
            children[i].firstElementChild?.href &&
            children[i].firstElementChild.href.split('#')[1] === tab_panel_id
          ) {
            targetTab = children[i];
            targetTab.classList.add('active');
          } else {
            children[i].classList.remove('active');
          }
        }
      }

      for (let i = 0; i < panels.length; i++) {
        if (panels[i].id !== tab_panel_id) panels[i].style.display = 'none';
      }

      if (targetPanel?.style) targetPanel.style.display = 'block';

      // slider滑动到相应位置
      _setSliderPosition(this.tabs, this.slider);
    },
  };

  function _getTabs(element) {
    const children = element.childNodes;

    for (let i = 0; i < children.length; i++) {
      if (children[i].nodeType === 1 && children[i].classList.contains('tabs')) return children[i];
    }
  }

  function _getTargetPanels(element) {
    const children = element.childNodes,
      panels = [];

    for (let i = 0; i < children.length; i++) {
      if (children[i].nodeType === 1 && children[i].classList.contains('tab-panel')) panels.push(children[i]);
    }

    return panels;
  }

  function _addSlider(tabs) {
    const slider = document.createElement('div');
    slider.className = 'tab-slider';
    tabs.appendChild(slider);
    _setSliderPosition(tabs, slider);

    return slider;
  }

  function _setSliderPosition(tabs, slider) {
    let left = 0,
      right = 0;

    const children = tabs.childNodes;

    for (i = 0; i < children.length; i++) {
      if (children[i].nodeType === 1 && children[i].classList.contains('tab'))
        right += parseFloat(_getWidth(children[i]));
      if (children[i].nodeType === 1 && children[i].classList.contains('active')) {
        left = right - parseFloat(_getWidth(children[i]));
        break;
      }
    }

    slider.style.left = `${left}px`;
    slider.style.right = `${parseFloat(_getWidth(tabs)) - right}px`;
  }

  function _getWidth(element) {
    return document.defaultView.getComputedStyle
      ? document.defaultView.getComputedStyle(element, null).width
      : element.currentStyle.width;
  }

  function _initPanel(tabs, panels) {
    const children = tabs.childNodes;
    let activeTab, panelId;

    for (let i = 0; i < children.length; i++) {
      if (children[i].classList?.contains('tab') && children[i].classList.contains('active')) activeTab = children[i];
    }

    if (activeTab.firstElementChild?.href) panelId = activeTab.firstElementChild.href.split('#')[1];

    for (let i = 0; i < panels.length; i++) {
      if (panels[i].id === panelId) panels[i].style.display = 'block';
      else panels[i].style.display = 'none';
    }
  }

  // 为tab绑定事件（事件委托）
  function _bindEvent(element) {
    element.tabs.addEventListener('click', (e) => {
      const target = e.target;
      let targetId;

      if (target.href) {
        targetId = target.href.split('#')[1];
        element.select(targetId);
        e.preventDefault();
      }
    });
  }

  win.QiuTab = QiuTab;
})(window);
