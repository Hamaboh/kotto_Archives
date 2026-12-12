(function () {
  'use strict';
  var data = window.KOTTO_SHEET || {};
  var page = document.body.dataset.page;
  var names = {events:'イベント出演情報',songs:'楽曲情報',media:'メディア',goods:'グッズ',discography:'ディスコグラフィー'};
  if (!names[page] || !data[names[page]]) return;
  var esc = window.KOTTO.esc, sheet = data[names[page]], root = document.getElementById('catalog');
  var rows = sheet.rows, headers = sheet.headers, eventRows = data['イベント出演情報'].rows;
  var eventsByTime = {};
  eventRows.forEach(function(r,i) { if (r[2]) eventsByTime[r[2]] = {row:r,id:'event-'+(i+1)}; });
  var pageIndex = 0, pageSize = 1000;
  function field(row,name) { var i = headers.indexOf(name); return i < 0 ? '' : row[i] || ''; }
  function url(v) { return /^https?:\/\/[^\s]+$/i.test(v); }
  function display(v) { if (url(v)) return '<a href="'+esc(v)+'" target="_blank" rel="noopener noreferrer">'+esc(v)+'</a>'; return esc(v).replace(/\n/g,'<br>'); }
  function yen(v) { return /^-?\d+(?:\.\d+)?$/.test(v) ? '¥'+Number(v).toLocaleString('ja-JP') : v; }
  function eventLink(v) { var e=eventsByTime[v]; return e ? '<a href="events.html#'+esc(e.id)+'">'+esc(e.row[3])+'</a>' : esc(v); }
  function detail(label,html) { return html ? '<div class="record-field"><dt>'+esc(label)+'</dt><dd>'+html+'</dd></div>' : ''; }
  function options(values,all) { return '<option value="">'+esc(all || 'すべて')+'</option>'+values.map(function(v){return '<option value="'+esc(v)+'">'+esc(v)+'</option>';}).join(''); }
  function select(id,label,values) { return '<label>'+esc(label)+' <select id="'+id+'">'+options(values)+'</select></label>'; }
  function yesNo(id,label) { return select(id,label,['はい','いいえ']); }
  function statusSelect(id,label) { return '<label>'+esc(label)+' <select id="'+id+'"><option value="いいえ">いいえ</option><option value="はい">はい</option></select></label>'; }
  var songForms = ['琴山しずく','琴山しずく弾き語り','琴山しずく生誕バンド「コットリアン」','琴山しずく TECHNO SET','DJ琴山しずく','hypermoshkotto'];
  var controls = '';
  if(page==='events') controls = '<div class="event-filter-row"><span class="filter-label">検索</span><div class="event-search"><select id="search-field" aria-label="検索対象"><option value="公演名">公演名で検索</option><option value="会場">会場で検索</option></select><input class="search" type="search" id="keyword" aria-label="キーワード" placeholder="キーワードを入力"></div></div>'+
    '<div class="event-filter-row"><span class="filter-label">日付</span><div class="event-date-controls"><label class="visually-hidden" for="date-first">基準日</label><input type="date" id="date-first" aria-label="基準日"><label class="visually-hidden" for="date-mode">日付の条件</label><select id="date-mode"><option value="onafter">以降</option><option value="onbefore">以前</option><option value="after">より後</option><option value="before">より前</option><option value="range">期間</option></select><label id="date-last-wrap" hidden>終了日 <input type="date" id="date-last"></label></div></div>'+
    '<div class="event-filter-row event-other-filters"><span class="filter-label">その他</span>'+statusSelect('postponed','延期')+statusSelect('cancelled','中止')+yesNo('host','主催')+yesNo('produce','生誕/プロデュース公演')+yesNo('travel','遠征')+yesNo('stream','配信')+'</div>';
  if(page==='songs') controls=select('form','活動形態',songForms)+select('type','種別',['オリジナル','カバー','アレンジ'])+'<label>キーワード <input class="search" type="search" id="keyword" placeholder="楽曲名・アーティストなど"></label>';
  if(page==='media') controls=select('category','分類',headers.slice(7))+'<label>キーワード <input class="search" type="search" id="keyword" placeholder="タイトルなど"></label>';
  if(page==='goods') controls='<label>キーワード <input class="search" type="search" id="keyword" placeholder="名称など"></label>';
  root.innerHTML=(controls ? '<div class="catalog-controls'+(page==='events'?' event-controls':'')+'">'+controls+'</div>' : '')+'<p id="catalog-count" class="result-count" aria-live="polite"></p><div id="catalog-list"></div><div id="catalog-pages" class="records-pagination"></div>';
  var list=root.querySelector('#catalog-list'), count=root.querySelector('#catalog-count'), pages=root.querySelector('#catalog-pages');
  function val(id) { var el=document.getElementById(id); return el ? el.value : ''; }
  function matches(r) {
    var keyword=val('keyword').trim().toLocaleLowerCase();
    if(page==='events') {
      var target=field(r,val('search-field')); if(keyword && target.toLocaleLowerCase().indexOf(keyword)<0) return false;
      var filters=[['postponed','延期'],['cancelled','中止'],['host','主催'],['produce','生誕/プロデュース公演'],['travel','遠征'],['stream','配信']];
      if(filters.some(function(f){return val(f[0]) && field(r,f[1])!==val(f[0]);})) return false;
      var d=field(r,'開演日時').slice(0,10).replace(/\//g,'-'), a=val('date-first'), b=val('date-last'), mode=val('date-mode');
      if(mode && a && (!d || mode==='after'&&d<=a || mode==='before'&&d>=a || mode==='onbefore'&&d>a || mode==='onafter'&&d<a || mode==='range'&&d<a)) return false;
      if(mode==='range'&&b&&(!d||d>b)) return false;
      return true;
    }
    if(keyword && r.join(' ').toLocaleLowerCase().indexOf(keyword)<0) return false;
    if(page==='songs') return (!val('form')||field(r,'披露形態').split(/,\s*\n/).indexOf(val('form'))>=0)&&(!val('type')||field(r,'種別')===val('type'));
    if(page==='media') return !val('category')||field(r,val('category'))==='はい';
    return true;
  }
  function render(r) {
    var titleName=({events:'公演名',songs:'楽曲名',media:'タイトル',goods:'グッズ名',discography:'アルバム'})[page];
    var dateName=({events:'開演日時',songs:'初披露日（開演日時）',media:'発信日',goods:'発売日',discography:'リリース日'})[page];
    var id=page==='events'?' id="event-'+(rows.indexOf(r)+1)+'"':'';
    var details='';
    headers.forEach(function(h,i) {
      var v=r[i]; if(!v) return;
      if(page==='events' && (h==='延期'||h==='中止'||i>11)) return;
      if(page==='media' && (i>6 || h==='アカウント名')) return;
      if(page==='media'&&h==='媒体') { details+=detail('媒体／アカウント名',display([v,field(r,'アカウント名')].filter(Boolean).join('／'))); return; }
      if((page==='media'||page==='goods')&&h==='開演日時') { details+=detail(page==='media'?'関連イベント':'イベントリンク',eventLink(v)); return; }
      if(((page==='goods'||page==='discography')&&h==='価格') || (page==='events'&&h==='料金')) v=yen(v);
      details+=detail(page==='songs'&&h==='URL'?'楽曲情報':page==='media'&&h==='URL'?'メディアURL':h,display(v));
    });
    var body = '<dl>'+details+'</dl>';
    if(page==='events') {
      var eventTime=field(r,'開演日時');
      var mediaSheet=data['メディア'], mediaTimeIndex=mediaSheet.headers.indexOf('開演日時'), mediaUrlIndex=mediaSheet.headers.indexOf('URL');
      var mediaUrls=eventTime && mediaTimeIndex>=0 && mediaUrlIndex>=0 ? mediaSheet.rows.filter(function(m){return m[mediaTimeIndex]===eventTime && url(m[mediaUrlIndex]||'');}).map(function(m){return display(m[mediaUrlIndex]);}) : [];
      if(mediaUrls.length) details+=detail('メディアURL',mediaUrls.join('<br>'));
      var setlist=eventTime ? data['セットリスト'].rows.filter(function(s){return s[0]===eventTime;}) : [];
      var setlistHtml=setlist.length ? '<table><thead><tr><th scope="col">種別</th><th scope="col">曲順</th><th scope="col">楽曲名</th></tr></thead><tbody>'+setlist.map(function(s){
        return '<tr><td>'+esc(s[3]||'—')+'</td><td>'+esc(s[4]||'—')+'</td><td>'+esc(s[5]||'—')+'</td></tr>';
      }).join('')+'</tbody></table>' : '<p class="event-setlist-empty">記録なし</p>';
      body='<div class="event-detail-layout"><dl class="event-detail-fields">'+details+'</dl><section class="event-setlist" aria-label="セットリスト"><h3>セットリスト</h3>'+setlistHtml+'</section></div>';
    }
    var labelName=page==='media'?'媒体':page==='events'?'会場':'';
    var labelValue=labelName?field(r,labelName):'';
    var platform=labelValue ? '<span class="record-platform" aria-label="'+esc(labelName)+': '+esc(labelValue)+'">'+esc(labelValue)+'</span>' : '';
    return '<details class="record anchor-offset"'+id+'><summary><span class="record-date">'+esc(field(r,dateName))+'</span><strong>'+esc(field(r,titleName)||'名称未記入')+'</strong>'+platform+'</summary>'+body+'</details>';
  }
  function draw() {
    var selected=rows.filter(matches), max=Math.max(1,Math.ceil(selected.length/pageSize)); pageIndex=Math.min(pageIndex,max-1);
    count.textContent=selected.length+'件'+(max>1?'（'+(pageIndex+1)+' / '+max+'ページ）':'');
    list.innerHTML=selected.length ? selected.slice(pageIndex*pageSize,(pageIndex+1)*pageSize).map(render).join('') : '<p class="empty">該当する記録はありません。</p>';
    pages.innerHTML=max>1 ? '<button type="button" class="chip" data-step="-1" '+(pageIndex===0?'disabled':'')+'>前へ</button><span>'+(pageIndex+1)+' / '+max+'</span><button type="button" class="chip" data-step="1" '+(pageIndex===max-1?'disabled':'')+'>次へ</button>' : '';
  }
  root.addEventListener('input',function(e){if(e.target.matches('input')){pageIndex=0;draw();}});
  root.addEventListener('change',function(e){
    if(e.target.id==='date-mode') document.getElementById('date-last-wrap').hidden=e.target.value!=='range';
    pageIndex=0;draw();
  });
  pages.addEventListener('click',function(e){var b=e.target.closest('[data-step]');if(!b||b.disabled)return;pageIndex+=Number(b.dataset.step);draw();root.scrollIntoView({behavior:'smooth'});});
  function showHash() {
    if(page!=='events'||!/^#event-\d+$/.test(location.hash))return;
    var n=Number(location.hash.slice(7))-1, r=rows[n];if(!r)return;
    document.getElementById('postponed').value=r[0]||'いいえ';
    document.getElementById('cancelled').value=r[1]||'いいえ';
    pageIndex=0;draw(); var node=document.getElementById(location.hash.slice(1)); if(node){node.open=true;node.scrollIntoView();}
  }
  draw(); showHash(); window.addEventListener('hashchange',showHash);
})();
