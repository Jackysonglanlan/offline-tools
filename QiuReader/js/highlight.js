((win) => {
  const QiuPen = {
    highlighter: null,
  };

  const classes = [
    'hl-red',
    'hl-orange',
    'hl-yellow',
    'hl-green',
    'hl-blue',
    'hl-purple',
    'line-red',
    'line-orange',
    'line-yellow',
    'line-green',
    'line-blue',
    'line-purple',
  ];
  const classAppliers = [];

  function Highlight(chapterPos, highlight) {
    this.chapterPos = chapterPos;
    this.highlight = highlight;
  }

  QiuPen.init = () => {
    rangy.init(); // 初始化rangy模块
    classes.forEach((item) => {
      const classApplier = rangy.createClassApplier(item, {
        ignoreWhiteSpace: true,
        elementTagName: 'span',
      });
      classAppliers.push(classApplier);
    });
  };

  QiuPen.create = (document) => {
    QiuPen.highlighter = rangy.createHighlighter(document); // 创建一个highlighter
    classAppliers.forEach((item) => {
      QiuPen.highlighter.addClassApplier(item);
    });
  };

  QiuPen.save = (book) => {
    let store = localStorage.getItem('highlight') || '{}';
    store = JSON.parse(store);
    const bookKey = localStorage.getItem('reading');
    store[bookKey] = store[bookKey] || [];
    const chapterPos = book.renderer.currentChapter.spinePos;
    const serStr = QiuPen.highlighter.serialize();
    const hlObj = new Highlight(chapterPos, serStr);
    store[bookKey].push(hlObj);
    localStorage.setItem('highlight', JSON.stringify(store));
  };

  QiuPen.load = (book) => {
    let store = localStorage.getItem('highlight');
    if (!store) return;
    const bookKey = localStorage.getItem('reading');
    store = JSON.parse(store);
    const hlObjs = store[bookKey];
    if (!hlObjs) return;
    const chapterPos = book.renderer.currentChapter.spinePos;

    let result = null;
    hlObjs.forEach((item) => {
      if (item.chapterPos === chapterPos) {
        result = item;
      }
    });
    if (!result) return;
    QiuPen.highlighter.deserialize(result.highlight);
  };

  QiuPen.clear = (bookKey) => {
    let store = localStorage.getItem('highlight');
    if (!store) return;
    store = JSON.parse(store);
    const hlObjs = store[bookKey];
    if (!hlObjs) return;
    delete store[bookKey];
    localStorage.setItem('highlight', JSON.stringify(store));
  };

  win.QiuPen = QiuPen;
})(window);
