/* 단어장 등록은 notebooks.js, 단어 추가는 해당 단어장의 데이터 파일에서 합니다. */
(function () {
  'use strict';
  const PAGE_SIZE = 30;
  const notebooks = window.VOCAB_NOTEBOOKS;
  const maskedFields = new Set();
  const app = document.getElementById('app');
  const controls = document.getElementById('controls');

  function makeDays(batches) {
    const days = [];
    const allWords = [];
    for (const batch of batches) {
      for (const word of batch.words) allWords.push(word);
    }
    // TXT/묶음의 경계와 관계없이 마지막 Day부터 채웁니다. 원본은 변경하지 않습니다.
    for (let i = 0; i < allWords.length; i += PAGE_SIZE) {
      const words = allWords.slice(i, i + PAGE_SIZE);
      days.push({number: days.length + 1, start: i + 1,
        end: i + words.length, words: words});
    }
    return days;
  }

  function validateBatches(batches, fields = notebooks.n3.fields) {
    if (!Array.isArray(batches)) return '단어 데이터 배열이 없거나 형식이 잘못되었습니다.';
    let expectedId = 1;
    const batchIds = new Set();
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      if (!batch || typeof batch !== 'object' || Array.isArray(batch) || !Array.isArray(batch.words)) {
        return (i + 1) + '번째 묶음의 words가 배열이 아닙니다.';
      }
      if (typeof batch.id !== 'string' || !batch.id.trim() || batchIds.has(batch.id)) {
        return (i + 1) + '번째 묶음의 id가 없거나 중복되었습니다.';
      }
      batchIds.add(batch.id);
      if (batch.source !== undefined && typeof batch.source !== 'string') {
        return (i + 1) + '번째 묶음의 source는 문자열이어야 합니다.';
      }
      for (const word of batch.words) {
        if (!word || typeof word !== 'object' || Array.isArray(word)) {
          return expectedId + '번째 단어의 형식이 잘못되었습니다.';
        }
        if (!Number.isSafeInteger(word.id) || word.id !== expectedId) {
          return expectedId + '번째 단어의 id를 확인해 주세요. 각 단어장은 1번부터 중복·누락 없이 이어져야 합니다.';
        }
        for (const field of fields) {
          if (typeof word[field.key] !== 'string' || !word[field.key].trim()) {
            return word.id + '번 단어의 ' + field.label + ' 항목이 비어 있거나 문자열이 아닙니다.';
          }
        }
        for (const field of ['note', 'sourceRomaji', 'sourceMeaning']) {
          if (word[field] !== undefined && typeof word[field] !== 'string') {
            return word.id + '번 단어의 ' + field + ' 항목은 문자열이어야 합니다.';
          }
        }
        if (word.sourceLine !== undefined && (!Number.isSafeInteger(word.sourceLine) || word.sourceLine < 1)) {
          return word.id + '번 단어의 sourceLine은 양의 정수여야 합니다.';
        }
        expectedId++;
      }
    }
    // [] 또는 words: []는 오류가 아닙니다. 고정 총 개수 검증은 하지 않습니다.
    return null;
  }

  function parseRoute(hash) {
    const legacy = /^#day-([1-9]\d*)$/.exec(hash);
    if (legacy) return {level:'n3', day:Number(legacy[1])};
    const match = /^#([a-z0-9-]+)(?:\/(.*))?$/.exec(hash);
    if (!match || !Object.prototype.hasOwnProperty.call(notebooks, match[1])) {
      return {level:null, day:null};
    }
    const day = /^day-([1-9]\d*)$/.exec(match[2]);
    return {level:match[1], day:day ? Number(day[1]) : null};
  }

  // 기존 makeDays API를 유지하며 데이터/URL 검증에도 사용할 수 있게 합니다.
  window.Vocab = {makeDays:makeDays, validateBatches:validateBatches, parseRoute:parseRoute};

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function link(text, href, className) {
    const node = el('a', className, text);
    node.href = href;
    return node;
  }
  function intro(title, eyebrow) {
    const node = el('section', 'intro');
    node.appendChild(el('div', 'eyebrow', eyebrow || 'MY LANGUAGE NOTEBOOK'));
    node.appendChild(el('h1', '', title));
    return node;
  }
  function selectionCard(label, detail, href) {
    const card = link('', href, 'day-link');
    const description = el('span');
    description.appendChild(el('span', 'day-label', label));
    description.appendChild(el('span', 'day-range', detail));
    card.appendChild(description);
    const arrow = el('span', 'arrow', '↗');
    arrow.setAttribute('aria-hidden', 'true');
    card.appendChild(arrow);
    return card;
  }
  function showContent(...nodes) {
    app.textContent = '';
    app.append(...nodes);
  }
  function countText(book) {
    return '총 ' + book.total.toLocaleString('ko-KR') + '개 · ' + book.days.length + (book.days.length === 1 ? ' Day' : ' Days');
  }
  function showHome() {
    controls.hidden = true;
    const heading = intro('오늘도, 한 단어씩.');
    heading.appendChild(el('p', '', '공부할 단어장을 골라 주세요.'));
    const groups = new Map();
    showContent(heading);
    for (const [level, book] of Object.entries(notebooks)) {
      if (!groups.has(book.language)) {
        const section = el('section', 'language-group');
        const list = el('nav', 'day-list level-list');
        list.setAttribute('aria-label', book.language + ' 단어장 선택');
        section.append(el('h2', 'language-name', book.language), list);
        groups.set(book.language, list);
        app.appendChild(section);
      }
      const detail = book.error ? '데이터를 확인해 주세요' : countText(book);
      groups.get(book.language).appendChild(selectionCard(book.label, detail, '#' + level));
    }
    document.title = '언어 단어장';
  }
  function showList(level) {
    controls.hidden = true;
    const book = notebooks[level];
    const heading = intro(book.label, book.language);
    heading.prepend(link('← 단어장 선택', '#', 'back-link'));
    if (book.error) {
      const message = el('p', 'error', book.file + ': ' + book.error);
      message.setAttribute('role', 'alert');
      heading.appendChild(message);
      showContent(heading);
    } else {
      heading.appendChild(el('p', '', countText(book)));
      heading.appendChild(el('p', '', book.days.length ? 'Day를 고르고, 원하는 항목을 가리며 읽어 보세요.' : '아직 등록된 단어가 없습니다.'));
      const list = el('nav', 'day-list');
      list.setAttribute('aria-label', book.label + ' 전체 Day 목록');
      book.days.forEach(function (day) {
        list.appendChild(selectionCard('Day ' + day.number, day.start + '–' + day.end + ' · ' + day.words.length + '개', '#' + level + '/day-' + day.number));
      });
      showContent(heading, list);
    }
    document.title = book.label + ' · ' + book.language + ' 단어장';
  }
  function maskField(node, field) {
    const masked = maskedFields.has(field);
    node.classList.toggle('is-masked', masked);
    // CSS와 접근성 트리에서 함께 숨깁니다. 칸의 높이는 유지합니다.
    node.querySelector('.field-content').setAttribute('aria-hidden', String(masked));
    if (masked) node.setAttribute('aria-label', field.label + ' 숨김');
    else node.removeAttribute('aria-label');
  }
  function showControls(book) {
    controls.hidden = false;
    controls.setAttribute('aria-label', book.label + ' 단어 표시 설정');
    const grid = controls.querySelector('.toggle-grid');
    grid.textContent = '';
    for (const field of book.fields) {
      const button = el('button', 'toggle', field.label + ' ');
      button.type = 'button';
      button.dataset.field = field.key;
      if (field.label.length > 8) button.classList.add('wide');
      const status = el('span');
      button.appendChild(status);
      function updateButton() {
        const visible = !maskedFields.has(field);
        button.setAttribute('aria-pressed', String(visible));
        status.textContent = visible ? 'ON' : 'OFF';
      }
      button.addEventListener('click', function () {
        if (maskedFields.has(field)) maskedFields.delete(field);
        else maskedFields.add(field);
        updateButton();
        for (const node of app.querySelectorAll('.field')) {
          if (node.dataset.field === field.key) maskField(node, field);
        }
      });
      updateButton();
      grid.appendChild(button);
    }
  }
  function fieldNode(field, word) {
    const node = el('div', 'field');
    node.dataset.field = field.key;
    node.dataset.type = field.type;
    node.lang = field.lang || 'ko';
    const content = el('div', 'field-content', word[field.key]);
    if (field.note && word.note) {
      content.appendChild(el('span', 'note' + (word.note.includes('확인 필요') ? ' review' : ''), word.note));
    }
    node.appendChild(content);
    maskField(node, field);
    return node;
  }
  function nav(level, day, bottom) {
    const days = notebooks[level].days;
    const prefix = '#' + level + '/day-';
    const wrapper = el('div', bottom ? 'bottom-nav' : '');
    const node = el('nav', 'day-nav');
    node.setAttribute('aria-label', bottom ? '아래 Day 이동' : '위 Day 이동');
    node.appendChild(day.number > 1 ? link('← 이전', prefix + (day.number - 1)) : el('span', 'disabled', '← 이전'));
    node.appendChild(el('span', 'day-position', 'Day ' + day.number + ' / ' + days.length));
    node.appendChild(day.number < days.length ? link('다음 →', prefix + (day.number + 1)) : el('span', 'disabled', '다음 →'));
    wrapper.appendChild(node);
    if (bottom) wrapper.appendChild(link(notebooks[level].label + ' 전체 Day 목록', '#' + level, 'list-return'));
    return wrapper;
  }
  function showDay(level, day) {
    const book = notebooks[level];
    showControls(book);
    const heading = el('section', 'study-heading');
    heading.appendChild(link('← ' + book.label + ' 전체 Day 목록', '#' + level, 'back-link'));
    const row = el('div', 'day-title-row');
    row.appendChild(el('h1', '', 'Day ' + day.number));
    row.appendChild(el('p', '', day.start + '–' + day.end + ' · ' + day.words.length + '개'));
    heading.appendChild(row);
    const list = el('div', 'word-list');
    day.words.forEach(function (word, i) {
      const card = el('article', 'word-card');
      card.setAttribute('aria-label', '단어 ' + (day.start + i));
      card.appendChild(el('p', 'word-number', String(day.start + i).padStart(3, '0')));
      let group = card;
      for (const field of book.fields) {
        if (field.type === 'example' || field.type === 'translation') {
          if (group === card) group = card.appendChild(el('div', 'example-group'));
        } else group = card;
        group.appendChild(fieldNode(field, word));
      }
      list.appendChild(card);
    });
    showContent(heading, nav(level, day, false), list, nav(level, day, true));
    document.title = 'Day ' + day.number + ' · ' + book.label + ' · ' + book.language + ' 단어장';
  }
  function render(moveFocus) {
    const route = parseRoute(window.location.hash);
    let canonical = '#';
    if (route.level) {
      const book = notebooks[route.level];
      const day = !book.error && Number.isSafeInteger(route.day) && book.days[route.day - 1];
      canonical += route.level;
      if (day) {
        canonical += '/day-' + day.number;
        showDay(route.level, day);
      } else showList(route.level);
    } else showHome();
    // 이전 #day-N 링크와 존재하지 않는 Day는 기록을 늘리지 않고 정상 경로로 정리합니다.
    if (window.location.hash !== canonical && !(canonical === '#' && !window.location.hash)) {
      try { window.history.replaceState(null, '', canonical); } catch (error) {
        // 일부 로컬 파일 브라우저는 replaceState를 제한합니다. 표시 자체는 계속 가능합니다.
      }
    }
    if (moveFocus) {
      const heading = app.querySelector('h1');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({preventScroll:true});
      }
    }
    window.scrollTo(0, 0);
  }

  function loadNotebook(book, revision) {
    return new Promise(function (resolve) {
      const script = document.createElement('script');
      // 새로고침마다 데이터 URL을 갱신합니다. 데이터만 교체해도 이전 브라우저 캐시를 피합니다.
      // 상대 경로 + 일반 script를 사용하므로 GitHub Pages 하위 경로와 file:// 모두 지원합니다.
      const url = new URL(book.file, document.baseURI);
      url.searchParams.set('v', revision);
      script.src = url.href;
      let settled = false;
      const timer = window.setTimeout(function () {
        finish('불러오기가 지연되고 있습니다. 인터넷 연결과 파일을 확인한 뒤 새로고침해 주세요.');
      }, 20000);
      function finish(error) {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        script.onload = null;
        script.onerror = null;
        const batches = window[book.global];
        book.error = error || validateBatches(batches, book.fields);
        book.days = book.error ? [] : makeDays(batches);
        book.total = book.days.length ? book.days[book.days.length - 1].end : 0;
        resolve();
      }
      script.onload = function () { finish(null); };
      script.onerror = function () {
        finish('단어 데이터를 읽지 못했습니다. index.html과 같은 폴더에 파일이 있는지 확인한 뒤 새로고침해 주세요.');
      };
      document.head.appendChild(script);
    });
  }
  const revision = String(Date.now());
  Promise.all(Object.keys(notebooks).map(function (level) {
    return loadNotebook(notebooks[level], revision);
  })).then(function () {
    window.addEventListener('hashchange', function () { render(true); });
    render(false);
  });
}());
