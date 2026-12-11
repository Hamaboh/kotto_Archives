from pathlib import Path
from datetime import date, datetime, time
import json
import os
import sys

try:
    import openpyxl
except ImportError:
    sys.exit('openpyxl が必要です: python -m pip install openpyxl')

source = Path('source.xlsx')
target = Path('data/sheet.js')
if not source.exists() or not target.parent.is_dir():
    sys.exit('リポジトリのフォルダで source.xlsx と data/ を確認してください')
book = openpyxl.load_workbook(source, data_only=True)
required = ['プロフィール', '体制', 'イベント出演情報', 'セットリスト',
            '楽曲情報', 'ディスコグラフィー', 'メディア', 'グッズ']
missing = [name for name in required if name not in book.sheetnames]
if missing:
    sys.exit('必要なシートがありません: ' + ', '.join(missing))

def convert(v):
    if isinstance(v, bool):
        return 'はい' if v else 'いいえ'
    if isinstance(v, datetime):
        fmt = '%Y/%m/%d %H:%M' if v.time() != time() else '%Y/%m/%d'
        return v.strftime(fmt)
    if isinstance(v, date):
        return v.strftime('%Y/%m/%d')
    if v is None:
        return ''
    if isinstance(v, float) and v.is_integer():
        return str(int(v))
    return str(v)

out = {}
for name in required:
    sheet = book[name]
    rows = list(sheet.values)
    if not rows or not any(rows[0]):
        sys.exit('見出し行がありません: ' + name)
    headers = list(rows[0])
    values = []
    for row in rows[1:]:
        if not any(v is not None and v is not False and v != '' for v in row):
            continue
        values.append([convert(v) for v in row[:len(headers)]])
    out[name] = {'headers': headers, 'rows': values}

expected = {
    'イベント出演情報':['延期','中止','開演日時','公演名','会場','予約特典',
                   '料金','出演者','衣装','共演者','イベント情報URL','備考',
                   '主催','生誕/プロデュース公演','遠征','配信'],
    'セットリスト':['開演日時','アーティスト','形態','種別','曲順','楽曲名',
              '統計対象','限定披露'],
    '楽曲情報':['初披露日（開演日時）','楽曲名','アーティスト','披露形態',
            '種別','原曲アーティスト','作詞','作曲','編曲','振付','URL','アレンジver.'],
    'ディスコグラフィー':['リリース日','アルバム','アーティスト','レーベル',
                    '価格','収録楽曲','サブスクリプション','備考'],
    'メディア':['発信日','タイトル','媒体','アカウント名','アーティスト名',
            'URL','開演日時'],
    'グッズ':['発売日','グッズ名','アーティスト','展開','価格','URL',
           'コラボアーティスト','備考','開演日時']}
for name, prefix in expected.items():
    if out[name]['headers'][:len(prefix)] != prefix or (name != 'メディア' and len(out[name]['headers']) != len(prefix)):
        sys.exit(name + ' の列名または順序が想定と異なります。処理を中止しました。')
media_flags = ['コットクラブ','#エヴリデイコットマト','#ライヴコット',
               '配信','Total Feedback','琴山しずく presents「コットパーティー」','その他']
if out['メディア']['headers'][7:] != media_flags:
    sys.exit('メディアの分類列が想定と異なります。処理を中止しました。')
events = out['イベント出演情報']['rows']
times = [r[2] for r in events if r[2]]
if len(times) != len(set(times)):
    sys.exit('イベントの開演日時が重複しています。関連付けを見直してください。')
known = set(times)
for name, col in [('セットリスト',0),('メディア',6),('グッズ',8)]:
    missing_times = [(i+2,r[col]) for i,r in enumerate(out[name]['rows'])
                     if len(r)>col and r[col] and r[col] not in known]
    if missing_times:
        print('注意: ' + name + ' に対応するイベントがない日時:', missing_times)
text = 'window.KOTTO_SHEET = ' + json.dumps(out,ensure_ascii=False,separators=(',',':')) + ';\n'
tmp = target.with_suffix('.js.tmp')
tmp.write_text(text, encoding='utf-8')
os.replace(tmp, target)
for name in required:
    print(name + ': ' + str(len(out[name]['rows'])) + '件')
print('作成完了: ' + str(target))
