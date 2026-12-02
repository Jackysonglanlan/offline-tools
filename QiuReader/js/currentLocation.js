// 记录书籍的阅读进度信息
const currentLocation = {
  // 分隔符
  separator: ' qiu-separator ',

  recordCurrentLocation: function () {
    const bookKey = localStorage.getItem('reading');
    const currentCfi = book.getCurrentLocationCfi();
    const currentY = getYScroll();
    const current = currentCfi + this.separator + currentY;
    localStorage.setItem(`currentLocationCfi${bookKey}`, current);
  },

  getCurrentLocation: function () {
    const bookKey = localStorage.getItem('reading');

    for (let i = 0; i < localStorage.length; i++) {
      if (localStorage.key(i) === `currentLocationCfi${bookKey}`) {
        const value = localStorage.getItem(localStorage.key(i));
        const result = {};
        result.cfi = value.split(this.separator)[0];
        result.posY = value.split(this.separator)[1];

        return result;
      }
    }

    return false;
  },

  // 清除特定书籍的进度信息
  clear: (bookKey) => {
    for (let i = 0; i < localStorage.length; i++) {
      if (localStorage.key(i) === `currentLocationCfi${bookKey}`) {
        localStorage.removeItem(localStorage.key(i));
        break;
      }
    }
  },
};
