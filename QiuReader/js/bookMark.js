// 记录书签信息
// 以 book-marks 为键存储在 localStorage，值得 JSON 字符串
// 序列化之前的对象以书籍的bookKey为属性，属性的值为MarkItem对象数组
// MarkItem使用id为当前时间作为id

((win) => {
  function MarkItem(cfi, posY) {
    this.id = Date.now();
    this.cfi = cfi;
    this.name = cfi;
    this.posY = posY;
  }

  const bookMark = {};

  // 添加书签

  bookMark.addBookMark = () => {
    const key = localStorage.getItem('reading');
    const markJSON = localStorage.getItem('book-marks');
    const currentCfi = book.getCurrentLocationCfi();
    const currentPosY = getYScroll();
    const item = new MarkItem(currentCfi, currentPosY);

    let marks = null;
    if (markJSON) {
      marks = JSON.parse(markJSON);
      if (marks[key]) {
        marks[key].push(item);
      } else {
        marks[key] = [];
        marks[key].push(item);
      }
    } else {
      marks = {};
      marks[key] = [];
      marks[key].push(item);
    }

    localStorage.setItem('book-marks', JSON.stringify(marks));
  };

  // 获取书签列表
  bookMark.getBookMarks = () => {
    const key = localStorage.getItem('reading');
    const markJSON = localStorage.getItem('book-marks');

    const marks = markJSON ? JSON.parse(markJSON) : {};
    marks[key] = marks[key] ? marks[key] : [];

    return marks[key];
  };

  // 删除某项书签
  bookMark.removeBookMark = (markId) => {
    const key = localStorage.getItem('reading');
    const markJSON = localStorage.getItem('book-marks');

    let marks = null;
    if (markJSON) {
      marks = JSON.parse(markJSON);
      marks = marks ? marks : {};
      if (marks[key]) {
        const markList = marks[key].filter((elem) => elem.id !== markId);
        marks[key] = markList;
      } else marks[key] = [];
    } else {
      marks = {};
      marks[key] = [];
    }

    localStorage.setItem('book-marks', JSON.stringify(marks));
  };

  // 删除某本书的书签
  bookMark.removeBookMarks = (bookKey) => {
    const markJSON = localStorage.getItem('book-marks');

    if (markJSON) {
      const marks = JSON.parse(markJSON);
      if (marks?.[bookKey]) {
        delete marks[bookKey]; // 删除此属性
        localStorage.setItem('book-marks', JSON.stringify(marks));
      }
    }
  };

  // 修改书签内容
  bookMark.modifyBookMark = (markId, name) => {
    const key = localStorage.getItem('reading');
    const markJSON = localStorage.getItem('book-marks');
    const marks = JSON.parse(markJSON);

    marks[key].forEach((e, i, arr) => {
      arr[i].name = e.id === markId ? name : arr[i].name;
    });

    localStorage.setItem('book-marks', JSON.stringify(marks));
  };

  win.bookMark = bookMark;
})(window);
