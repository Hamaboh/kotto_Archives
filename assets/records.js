(function () {
  'use strict';
  var data = window.KOTTO_SHEET || {};
  var names = Object.keys(data);
  var selected = new URLSearchParams(location.search).get('sheet');
  var defaultSheet = document.body.getAttribute('data-page') === 'media' ? 'メディア' : 'イベント出演情報';
  var current = names.indexOf(selected) >= 0 ? selected : defaultSheet;
  var mount = document.getElementById('records-app');
  if (!mount) return;
  var esc = window.KOTTO.esc;
  var page = 0, size = 25, term = '';
  mount.innerHTML = '<div class="records-tabs" role="group" aria-label="記録の種類"></div>' +
    '<div class="records-tools"><label for="records-search">記録を検索</label>' +
    '<input class="search" id="records-search" type="search" placeholder="タイトル・日付・会場など">' +
    '<span class="result-count" id="records-count" aria-live="polite"></span></div>' +
    '<div id="records-list"></div><div class="records-pagination" id="records-pagination"></div>';
  var tabs = mount.querySelector('.records-tabs'), list = mount.querySelector('#records-list');
  var count = mount.querySelector('#records-count'), pagination = mount.querySelector('#records-pagination');
  var search = mount.querySelector('#records-search');
  function safeUrl(v) { return /^https?:\/\/[^\s]+$/i.test(v); }
  function value(v) {
    if (safeUrl(v)) return '<a href="' + esc(v) + '" target="_blank" rel="noopener noreferrer">' + esc(v) + '</a>';
    return esc(v).replace(/\n/g, '<br>');
  }
  function titleIndex(name) {
    return ({'プロフィール':0,'体制':2,'イベント出演情報':3,'セットリスト':5,'楽曲情報':1,'ディスコグラフィー':1,'メディア':1,'グッズ':1})[name];
  }
  function draw() {
    var sheet = data[current], headers = sheet.headers, titleCol = titleIndex(current);
    var matching = sheet.rows.filter(function (row) { return row.join(' ').toLocaleLowerCase().indexOf(term) !== -1; });
    var pages = Math.max(1, Math.ceil(matching.length / size));
    page = Math.min(page, pages - 1);
    tabs.innerHTML = names.map(function (name) {
      return '<button type="button" class="chip" data-sheet="' + esc(name) + '" aria-pressed="' + (name === current) + '">' + esc(name) + '</button>';
    }).join('');
    count.textContent = matching.length + '件（' + (page + 1) + ' / ' + pages + 'ページ）';
    list.innerHTML = matching.length ? matching.slice(page * size, (page + 1) * size).map(function (row) {
      var title = row[titleCol] || '名称未記入';
      var lead = current === 'イベント出演情報' ? row[2] : (titleCol !== 0 ? row[0] : '');
      var fields = headers.map(function (h, i) {
        return row[i] !== '' ? '<div class="record-field"><dt>' + esc(h) + '</dt><dd>' + value(row[i]) + '</dd></div>' : '';
      }).join('');
      return '<details class="record"><summary><span class="record-date">' + esc(lead) + '</span><strong>' + esc(title) + '</strong></summary><dl>' + fields + '</dl></details>';
    }).join('') : '<p class="empty">該当する記録はありません。</p>';
    pagination.innerHTML = '<button type="button" class="chip" data-step="-1" ' + (page === 0 ? 'disabled' : '') + '>前へ</button>' +
      '<span>' + (page + 1) + ' / ' + pages + '</span><button type="button" class="chip" data-step="1" ' + (page >= pages - 1 ? 'disabled' : '') + '>次へ</button>';
  }
  tabs.addEventListener('click', function (event) {
    var b = event.target.closest('[data-sheet]'); if (!b) return;
    current = b.getAttribute('data-sheet'); page = 0; term = ''; search.value = ''; draw();
  });
  search.addEventListener('input', function () { term = search.value.trim().toLocaleLowerCase(); page = 0; draw(); });
  pagination.addEventListener('click', function (event) {
    var b = event.target.closest('[data-step]'); if (!b || b.disabled) return;
    page += Number(b.getAttribute('data-step')); draw(); mount.scrollIntoView({behavior:'smooth',block:'start'});
  });
  draw();
})();
