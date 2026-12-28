"""產生 web/js/riven-data.js（紫卡頁籤的資料）。只用 Python 標準函式庫。

用法：python scripts/gen_riven.py

資料來源：
- 各紫卡類型的詞條、基礎值、名稱前後綴：Warframe 官方 PublicExport（ExportUpgrades 的 */Randomized/*RandomModRare）
- 拼接配方（Update 44.1 拼接器）：Warframe Wiki「Riven Mods」，手動維護在 RECIPES
- 詞條中文名：官方 Mod 說明的用字（ExportUpgrades 繁中），官方沒有的自譯（ZH 裡註明）
- 武器 → 紫卡類型：api.warframestat.us weapons 的 category／type
傾向已取消（Wiki：所有武器固定 1.2），所以不需要各武器的傾向值。GitHub Actions 每天跑一次。
"""
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

import wfexport

WFSTAT = 'https://api.warframestat.us/weapons?language=en'
OUT = Path(__file__).resolve().parent.parent / 'web' / 'js' / 'riven-data.js'

TYPES = {  # 官方 uniqueName 最後一段 → (類型代碼, 中文)
    'LotusRifleRandomModRare': ('rifle', '步槍'),
    'LotusShotgunRandomModRare': ('shotgun', '霰彈槍'),
    'LotusPistolRandomModRare': ('pistol', '手槍'),
    'PlayerMeleeWeaponRandomModRare': ('melee', '近戰'),
    'LotusArchgunRandomModRare': ('archgun', 'Archgun'),
    'LotusModularPistolRandomModRare': ('kitgun', 'Kitgun'),
    'LotusModularMeleeRandomModRare': ('zaw', 'Zaw'),
}

# 英文說明（官方 locTag 去掉標記）→ 中文。官方 Mod 說明查得到的照官方用字；★＝官方查不到，自譯
ZH = {
    'Puncture': '穿刺傷害', 'Impact': '衝擊傷害', 'Slash': '切割傷害',
    'Heat': '火焰傷害', 'Cold': '冰凍傷害', 'Electricity': '電擊傷害', 'Toxin': '毒素傷害',
    'Gas': '毒氣傷害',  # ★
    'Corrosive': '腐蝕傷害', 'Viral': '病毒傷害', 'Radiation': '輻射傷害',
    'Blast': '爆炸傷害',  # ★
    'Magnetic': '磁力傷害',
    'Critical Chance': '暴擊機率', 'Critical Chance (x2 for Heavy Attacks)': '暴擊機率（重擊 x 2）',
    'Critical Damage': '暴擊傷害', 'Damage': '傷害', 'Melee Damage': '近戰傷害', 'Multishot': '多重射擊',
    'Fire Rate (x2 for Bows)': '射速（弓類武器效果加倍）', 'Fire Rate': '射速', 'Attack Speed': '攻擊速度',
    'Status Chance': '觸發機率', 'Status Duration': '狀態持續時間', 'Status Damage': '狀態傷害',
    'Ammo Maximum': '彈藥最大值', 'Magazine Capacity': '彈匣容量', 'Reload Speed': '裝填速度',
    'Projectile Speed': '投射物速度', 'Punch Through': '穿透', 'Weapon Recoil': '武器後座力', 'Zoom': '變焦',
    'Weak Point Damage': '弱點傷害',
    'Weak Point Critical Chance': '弱點暴擊機率',  # ★
    'Ammo Efficiency': '彈藥效率',  # ★
    'Magazine Reloaded/s when Holstered': '收起武器時彈匣每秒自動裝填',
    'Damage to Corpus': '對 Corpus 傷害', 'Damage to Grineer': '對 Grineer 傷害',  # ★（陣營傷害都是）
    'Damage to Infested': '對 Infested 傷害', 'Damage to Orokin': '對 Orokin 傷害',
    'Damage to Techrot': '對 Techrot 傷害', 'Damage to Scaldra': '對 Scaldra 傷害',
    'Combo Duration': '連擊時間', 'Critical Chance for Slide Attack': '滑行攻擊暴擊機率',
    'Range': '攻擊範圍', 'Finisher Damage': '處決傷害', 'Heavy Attack Efficiency': '重擊效率',
    'Initial Combo': '起始連擊數', 'Additional Combo Count Chance': '額外連擊數機率',
    'Chance to Gain Combo Count': '獲得連擊數機率',  # ★
    'Melee Damage on Heavy Attack': '重擊時近戰傷害', 'Heavy Attack Wind Up Speed': '重擊蓄力攻擊速率',
    'Parry Angle': '招架角度', 'Slam Attack Damage': '震地攻擊傷害',
}

# 顯示時要反轉符號的詞條（Wiki：彈藥效率、獲得連擊數機率顯示為 −100v；後者官方有 reverseValueSymbol）
REVERSE = {'WeaponAmmoEfficiency'}
# 實際是百分比、但遊戲顯示不加 % 的詞條（Wiki：招架角度 8 級 81）
PERCENT_NO_SIGN = {'WeaponMeleeParryAngleMod'}


def _faction(name):
    return ['WeaponFaction' + 'Damage' + name, 'WeaponMeleeFactionDamage' + name]


# 拼接配方（Wiki「Riven Mods」Splicing）：[(詞條 A 候選, 詞條 B 候選, 產物候選)]；
# 候選是同一詞條在不同類型的代碼（近戰的陣營傷害、近戰傷害代碼不同），某類型三者都有才算數
_E = {'heat': 'WeaponFireDamageMod', 'cold': 'WeaponFreezeDamageMod',
      'elec': 'WeaponElectricityDamageMod', 'toxin': 'WeaponToxinDamageMod'}
RECIPES = [
    ([_E['toxin']], [_E['heat']], ['WeaponGasDamageMod']),
    ([_E['toxin']], [_E['elec']], ['WeaponCorrosiveDamageMod']),
    ([_E['toxin']], [_E['cold']], ['WeaponViralDamageMod']),
    ([_E['heat']], [_E['elec']], ['WeaponRadiationDamageMod']),
    ([_E['heat']], [_E['cold']], ['WeaponBlastDamageMod']),
    ([_E['elec']], [_E['cold']], ['WeaponMagneticDamageMod']),
    (_faction('Corpus'), _faction('Grineer'), ['WeaponFactionDamageOrokin']),
    (_faction('Corpus'), _faction('Infested'), ['WeaponFactionDamageTechrot']),
    (_faction('Infested'), _faction('Grineer'), ['WeaponFactionDamageScaldra']),
    # 遠程
    (['WeaponDamageAmountMod'], ['WeaponZoomFovMod'], ['WeaponWeakpointDamage']),
    (['WeaponDamageAmountMod'], ['WeaponFireIterationsMod'], ['WeaponWeakpointDamage']),
    (['WeaponCritChanceMod'], ['WeaponZoomFovMod'], ['WeaponWeakpointCriticalChance']),
    (['WeaponCritChanceMod'], ['WeaponFireIterationsMod'], ['WeaponWeakpointCriticalChance']),
    (['WeaponClipMaxMod'], ['WeaponReloadSpeedMod'], ['WeaponAmmoEfficiency']),
    (['WeaponRecoilReductionMod'], ['WeaponAmmoMaxMod'], ['WeaponAmmoEfficiency']),
    (['WeaponAmmoMaxMod'], ['WeaponReloadSpeedMod'], ['WeaponMagazineReloadHolstered']),
    (['WeaponAmmoMaxMod'], ['WeaponClipMaxMod'], ['WeaponMagazineReloadHolstered']),
    (['WeaponDamageAmountMod', 'WeaponMeleeDamageMod'], ['WeaponStunChanceMod'], ['WeaponStatusDamage']),
    # 近戰
    (['WeaponMeleeComboEfficiencyMod'], ['WeaponMeleeComboBonusOnHitMod'], ['WeaponMeleeHeavyAttackDamageMod']),
    (['WeaponMeleeComboEfficiencyMod'], ['ComboDurationMod'], ['WeaponMeleeHeavyAttackChargeMod']),
    (['WeaponFireRateMod'], ['WeaponMeleeRangeIncMod'], ['WeaponMeleeParryAngleMod']),
    (['WeaponMeleeDamageMod'], ['WeaponFireRateMod'], ['WeaponMeleeSlamDamageMod']),
]
SPLICED = {t for _, _, outs in RECIPES for t in outs}


def _en(loc):
    s = re.sub(r'<[^>]+>', '', loc or '').replace('|val|', '').replace('|STAT1|', '').strip()
    return re.sub(r'^[%s]\s*', '', s).strip() if re.match(r'^[%s]\s', s) else s.lstrip('%').strip()


def _unit(loc, en):
    if '|val|%' in loc or '|STAT1|%' in loc:
        return '%'
    if en.startswith('Damage to '):
        return 'x'
    if '|val|s' in loc:
        return 's'
    if en in ('Punch Through', 'Range'):
        return 'm'
    return ''


def _stat(e):
    v = e['upgradeValues'][0]
    loc = v.get('locTag') or ''
    en = _en(loc)
    unit = _unit(loc, en)
    zh = ZH.get(en)
    if zh is None:
        raise SystemExit('紫卡詞條沒有中文名：%s（%s），請加進 ZH' % (en, e['tag']))
    return {
        'tag': e['tag'], 'en': en, 'zh': zh,
        'base8': round(v['value'] * 90 * (100 if unit == '%' or e['tag'] in PERCENT_NO_SIGN else 1), 4),  # 8 級、傾向 1、L 1、W 1 的顯示值
        'unit': unit,
        'reverse': bool(v.get('reverseValueSymbol') or e.get('reverseValueSymbol')) or e['tag'] in REVERSE,
        'negOnly': not e['prefixTag'],  # 官方沒有前後綴＝只會是負面詞條
        'spliced': e['tag'] in SPLICED,
        'prefix': e['prefixTag'], 'suffix': e['suffixTag'],
    }


def riven_types(upgrades):
    out = {}
    for x in upgrades:
        key = x['uniqueName'].rsplit('/', 1)[-1]
        if key not in TYPES or not x.get('upgradeEntries'):
            continue
        code, label = TYPES[key]
        stats = [_stat(e) for e in x['upgradeEntries']]
        tags = {s['tag'] for s in stats}
        pick = lambda cands: next((t for t in cands if t in tags), None)
        recipes = []
        for a, b, o in RECIPES:
            ra, rb, ro = pick(a), pick(b), pick(o)
            if ra and rb and ro:
                recipes.append({'a': ra, 'b': rb, 'out': ro})
        out[code] = {'label': label, 'stats': stats, 'recipes': recipes}
    return out


def check_recipes(types, recipes=None):
    """每條配方至少要在一種紫卡類型成立；官方改了詞條代碼時配方會悄悄失效，所以直接報錯"""
    recipes = RECIPES if recipes is None else recipes
    used = {(r['a'], r['b'], r['out']) for t in types.values() for r in t['recipes']}
    for a, b, o in recipes:
        if not any((x, y, z) in used for x in a for y in b for z in o):
            raise SystemExit('拼接配方對不到任何紫卡類型：%s ＋ %s → %s（官方詞條代碼可能改了）' % (a[0], b[0], o[0]))


def weapon_types(weapons):
    """武器 → 紫卡類型（主武器的霰彈槍用霰彈槍紫卡、其餘用步槍；Arch-Melee 與 Zaw 零件沒有）"""
    out = {}
    for w in weapons:
        cat, typ = w.get('category'), w.get('type')
        if cat == 'Primary':
            out[w['name']] = 'shotgun' if typ == 'Shotgun' else 'rifle'
        elif cat == 'Secondary':
            out[w['name']] = 'pistol'
        elif cat == 'Melee' and typ != 'Zaw Component':
            out[w['name']] = 'melee'
        elif cat == 'Arch-Gun':
            out[w['name']] = 'archgun'
    return out


def _read_old():
    try:
        text = OUT.read_text(encoding='utf-8')
        return json.loads(text[text.index('{', text.index('WFRivenData')):text.rindex('}') + 1])
    except (OSError, ValueError):
        return None


def unchanged(new, old):
    """除了更新日期以外都一樣 → 不重寫檔案（排程才不會每天都 commit）"""
    return bool(old) and {k: v for k, v in old.items() if k != 'updated'} == new


def main():
    print('下載官方 ExportUpgrades…', file=sys.stderr)
    types = riven_types(wfexport.export('Upgrades', 'en'))
    if len(types) != len(TYPES):
        raise SystemExit('紫卡類型不齊：%s' % sorted(types))
    check_recipes(types)
    print('下載 api.warframestat.us weapons（武器 → 紫卡類型）…', file=sys.stderr)
    try:
        weapons = weapon_types(json.loads(wfexport.get(WFSTAT)))
    except Exception as e:
        weapons = None
        print('  抓不到（%s），沿用舊檔的武器對照' % e, file=sys.stderr)
    old = _read_old()
    if not weapons:
        if not old or not old.get('weapons'):
            raise SystemExit('沒有武器對照可用')
        weapons = old['weapons']
    data = {'types': types, 'weapons': weapons}
    if unchanged(data, old):
        print('資料沒有變化，不更新檔案', file=sys.stderr)
        return
    data = dict(data, updated=datetime.now(timezone.utc).strftime('%Y-%m-%d'))
    OUT.write_text(
        '/* 自動產生，請勿手改。重新產生：python scripts/gen_riven.py（GitHub Actions 每天跑一次）\n'
        ' * 來源：官方 PublicExport ExportUpgrades（詞條、基礎值）、Warframe Wiki（拼接配方）、api.warframestat.us（武器類型）。\n'
        ' * base8 = 8 級、傾向 1、倍率 1、隨機 1 時的顯示值。 */\n'
        'window.WFRivenData = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n',
        encoding='utf-8', newline='\n')
    print('寫入 %s：%s，武器 %d' % (OUT, ', '.join('%s %d 詞條' % (k, len(v['stats'])) for k, v in types.items()),
                                 len(weapons)), file=sys.stderr)


if __name__ == '__main__':
    main()
