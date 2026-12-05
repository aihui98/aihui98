/* 공통 화면 코드. 단어 추가는 words-n3.js 또는 words-n2.js에서만 합니다. */
(function () {
  'use strict';
  const PAGE_SIZE = 30;
  const fields = ['kanji', 'furigana', 'meaning', 'example', 'translation'];
  const labels = {kanji:'한자', furigana:'후리가나', meaning:'뜻', example:'예문', translation:'예문 해석'};
  const visible = {kanji:true, furigana:true, meaning:true, example:true, translation:true};
  const notebooks = {
    n3: {label:'JLPT N3', file:'words-n3.js', global:'VOCAB_N3_BATCHES'},
    n2: {label:'JLPT N2', file:'words-n2.js', global:'VOCAB_N2_BATCHES'}
  };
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

  function validateBatches(batches) {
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
          return expectedId + '번째 단어의 id를 확인해 주세요. 각 등급은 1번부터 중복·누락 없이 이어져야 합니다.';
        }
        for (const field of fields) {
          if (typeof word[field] !== 'string' || !word[field].trim()) {
            return word.id + '번 단어의 ' + labels[field] + ' 항목이 비어 있거나 문자열이 아닙니다.';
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
    const match = /^#(n3|n2)(?:\/day-([1-9]\d*))?$/.exec(hash);
    if (match) return {level:match[1], day:match[2] ? Number(match[2]) : null};
    const parent = /^#(n3|n2)(?:\/|$)/.exec(hash);
    return {level:parent ? parent[1] : null, day:null};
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
    node.appendChild(el('div', 'eyebrow', eyebrow || 'MY JAPANESE NOTEBOOK'));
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
  function showHome() {
    controls.hidden = true;
    const heading = intro('오늘도, 한 단어씩.');
    heading.appendChild(el('p', '', '공부할 단어장을 골라 주세요.'));
    const list = el('nav', 'day-list level-list');
    list.setAttribute('aria-label', 'JLPT 등급 선택');
    Object.keys(notebooks).forEach(function (level) {
      const book = notebooks[level];
      const detail = book.error ? '데이터를 확인해 주세요' : '총 ' + book.total + '개 · ' + book.days.length + ' Days';
      list.appendChild(selectionCard(book.label, detail, '#' + level));
    });
    app.replaceChildren(heading, list);
    document.title = '일본어 단어장';
  }
  function showList(level) {
    controls.hidden = true;
    const book = notebooks[level];
    const heading = intro(book.label);
    heading.prepend(link('← 단어장 선택', '#', 'back-link'));
    if (book.error) {
      const message = el('p', 'error', book.file + ': ' + book.error);
      message.setAttribute('role', 'alert');
      heading.appendChild(message);
      app.replaceChildren(heading);
    } else {
      heading.appendChild(el('p', '', '총 ' + book.total + '개 · ' + book.days.length + ' Days'));
      heading.appendChild(el('p', '', book.days.length ? 'Day를 고르고, 원하는 항목을 가리며 읽어 보세요.' : '아직 등록된 단어가 없습니다.'));
      const list = el('nav', 'day-list');
      list.setAttribute('aria-label', book.label + ' 전체 Day 목록');
      book.days.forEach(function (day) {
        list.appendChild(selectionCard('Day ' + day.number, day.start + '–' + day.end + ' · ' + day.words.length + '개', '#' + level + '/day-' + day.number));
      });
      app.replaceChildren(heading, list);
    }
    document.title = book.label + ' · 일본어 단어장';
  }
  function maskField(node, field) {
    const masked = !visible[field];
    node.classList.toggle('is-masked', masked);
    // CSS와 접근성 트리에서 함께 숨깁니다. 칸의 높이는 유지합니다.
    node.querySelector('.field-content').setAttribute('aria-hidden', String(masked));
    if (masked) node.setAttribute('aria-label', labels[field] + ' 숨김');
    else node.removeAttribute('aria-label');
  }
  function fieldNode(field, text, word) {
    const node = el('div', 'field ' + field);
    node.dataset.field = field;
    const content = el('div', 'field-content', text);
    if (field === 'kanji' || field === 'furigana' || field === 'example') content.lang = 'ja';
    if (field === 'meaning' && word.note) {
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
    controls.hidden = false;
    controls.setAttribute('aria-label', book.label + ' 단어 표시 설정');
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
      ['kanji', 'furigana', 'meaning'].forEach(function (field) { card.appendChild(fieldNode(field, word[field], word)); });
      const examples = el('div', 'example-group');
      examples.appendChild(fieldNode('example', word.example, word));
      examples.appendChild(fieldNode('translation', word.translation, word));
      card.appendChild(examples);
      list.appendChild(card);
    });
    app.replaceChildren(heading, nav(level, day, false), list, nav(level, day, true));
    document.title = 'Day ' + day.number + ' · ' + book.label + ' · 일본어 단어장';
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
  controls.querySelectorAll('button[data-field]').forEach(function (button) {
    button.addEventListener('click', function () {
      const field = button.dataset.field;
      visible[field] = !visible[field];
      button.setAttribute('aria-pressed', String(visible[field]));
      button.querySelector('span').textContent = visible[field] ? 'ON' : 'OFF';
      app.querySelectorAll('.field[data-field="' + field + '"]').forEach(function (node) { maskField(node, field); });
    });
  });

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
        book.error = error || validateBatches(batches);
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
