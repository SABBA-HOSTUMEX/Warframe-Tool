"""讀 Warframe 官方 PublicExport 的共用函式（只用 Python 標準函式庫）。

索引 index_<lang>.txt.lzma 列出各份 Export 的實際檔名（含雜湊），再到 Manifest/ 下載。
"""
import json
import lzma
import re
import struct
import urllib.request

PE = 'https://content.warframe.com/PublicExport/'


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'warframe-tools-data/1.0'})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def lzma_alone(data):
    """官方索引是 LZMA alone 格式：檔頭記有解壓後長度、沒有結束標記，結尾還可能多出位元組。
    用 FORMAT_ALONE 解的話最後幾個字會卡在解碼器裡出不來（最後一筆檔名被截斷 → 404），
    所以檔頭有長度時改用 raw 模式解到該長度。"""
    size = struct.unpack('<q', data[5:13])[0]
    if size >= 0:
        props = data[0]
        lc, rest = props % 9, props // 9
        dec = lzma.LZMADecompressor(format=lzma.FORMAT_RAW, filters=[{
            'id': lzma.FILTER_LZMA1, 'lc': lc, 'lp': rest % 5, 'pb': rest // 5,
            'dict_size': struct.unpack('<I', data[1:5])[0]}])
        try:
            out = dec.decompress(data[13:], max_length=size)
        except lzma.LZMAError:
            out = b''
        if len(out) == size:
            return out.decode('utf-8')
    # 長度未知（或上面失敗）：逐位元組解到出錯為止
    dec = lzma.LZMADecompressor(format=lzma.FORMAT_ALONE)
    out = bytearray()
    try:
        for i in range(len(data)):
            out += dec.decompress(data[i:i + 1])
            if dec.eof:
                break
    except lzma.LZMAError:
        pass
    return out.decode('utf-8')


_names = {}


def manifest_names(lang):
    if lang not in _names:
        _names[lang] = lzma_alone(get(PE + 'index_' + lang + '.txt.lzma')).split()
    return _names[lang]


def export(kind, lang):
    """export('Warframes', 'en') → ExportWarframes 陣列"""
    name = next(l for l in manifest_names(lang) if l.startswith('Export' + kind + '_'))
    raw = get(PE + 'Manifest/' + name).decode('utf-8')
    raw = re.sub(r'[\x00-\x1f]', ' ', raw)  # 官方 JSON 字串裡有未跳脫的換行
    return json.loads(raw)['Export' + kind]


def region_nodes(regions):
    """官方 ExportRegions → {節點代碼: '名稱 (星球)'}，格式同 WFCD 的 solNodes（官方名稱有全大寫、尾端空白）"""
    out = {}
    for x in regions:
        name = ' '.join(w[:1].upper() + w[1:].lower() if w.isupper() else w for w in x['name'].split())
        out[x['uniqueName']] = '%s (%s)' % (name, x['systemName'].strip())
    return out


if __name__ == '__main__':
    # node scripts/gen_world.js 用：python scripts/wfexport.py region-nodes → 印出 JSON
    import sys
    if sys.argv[1:] == ['region-nodes']:
        sys.stdout.reconfigure(encoding='utf-8')
        print(json.dumps(region_nodes(export('Regions', 'en')), ensure_ascii=False))
    else:
        raise SystemExit('用法：python scripts/wfexport.py region-nodes')