import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'scripts'))

R = '/Lotus/Upgrades/Mods/Randomized/'


def entry(tag, value, loc, prefix='x', reverse=None):
    v = {'value': value, 'locTag': loc}
    e = {'tag': tag, 'prefixTag': prefix, 'suffixTag': 'y', 'upgradeValues': [v]}
    if reverse:
        e['upgradeValues'][0]['reverseValueSymbol'] = True
    return e


def upgrades():
    rifle = [
        entry('WeaponCritChanceMod', 0.016666001, '|val|% Critical Chance', 'crita'),
        entry('WeaponRecoilReductionMod', -0.0099999998, '|val|% Weapon Recoil', 'zeti'),
        entry('WeaponAmmoEfficiency', -0.0049999999, '|val|% Ammo Efficiency', 'parci'),
        entry('WeaponFactionDamageCorpus', 0.0049999999, '|val| Damage to Corpus', 'manti'),
        entry('WeaponFactionDamageGrineer', 0.0049999999, '|val| Damage to Grineer', 'argi'),
        entry('WeaponFactionDamageOrokin', 0.0049999999, '|val| Damage to Orokin', 'effi'),
        entry('WeaponPunctureDepthMod', 0.029999999, '|val| Punch Through', 'lexi'),
        entry('WeaponFireDamageMod', 0.0099999998, '|val|% <DT_FIRE_COLOR>Heat', 'igni'),
        entry('WeaponToxinDamageMod', 0.0099999998, '|val|% <DT_POISON_COLOR>Toxin', 'toxi'),
        entry('WeaponGasDamageMod', 0.0099999998, '|val|% <DT_GAS_COLOR>Gas', 'cali'),
    ]
    melee = [
        entry('ComboDurationMod', 0.090000004, '|val|s Combo Duration', 'tempi'),
        entry('WeaponMeleeComboPointsOnHitMod', -0.01165, '|val|% Chance to Gain Combo Count', '', reverse=True),
        entry('WeaponMeleeFactionDamageCorpus', 0.0049999999, '|val| Damage to Corpus', 'manti'),
        entry('WeaponMeleeFactionDamageGrineer', 0.0049999999, '|val| Damage to Grineer', 'argi'),
        entry('WeaponFactionDamageOrokin', 0.0049999999, '|val| Damage to Orokin', 'effi'),
    ]
    return [
        {'uniqueName': R + 'LotusRifleRandomModRare', 'name': 'Rifle Riven Mod', 'upgradeEntries': rifle},
        {'uniqueName': R + 'PlayerMeleeWeaponRandomModRare', 'name': 'Melee Riven Mod', 'upgradeEntries': melee},
        {'uniqueName': R + 'InnateDamageRandomMod', 'name': 'Unfused Artifact', 'upgradeEntries': []},
    ]


def stats(t):
    import gen_riven
    return {s['tag']: s for s in gen_riven.riven_types(upgrades())[t]['stats']}


class TypesTest(unittest.TestCase):
    def test_only_riven_types(self):
        import gen_riven
        self.assertEqual(sorted(gen_riven.riven_types(upgrades())), ['melee', 'rifle'])

    def test_base_values_units_and_names(self):
        s = stats('rifle')
        self.assertAlmostEqual(s['WeaponCritChanceMod']['base8'], 149.994, places=2)
        self.assertEqual(s['WeaponCritChanceMod']['unit'], '%')
        self.assertEqual(s['WeaponCritChanceMod']['zh'], '暴擊機率')
        self.assertEqual(s['WeaponCritChanceMod']['prefix'], 'crita')
        self.assertAlmostEqual(s['WeaponRecoilReductionMod']['base8'], -90, places=2)
        self.assertAlmostEqual(s['WeaponFactionDamageCorpus']['base8'], 0.45, places=3)
        self.assertEqual(s['WeaponFactionDamageCorpus']['unit'], 'x')
        self.assertEqual(s['WeaponPunctureDepthMod']['unit'], 'm')
        self.assertAlmostEqual(s['WeaponPunctureDepthMod']['base8'], 2.7, places=3)
        self.assertEqual(stats('melee')['ComboDurationMod']['unit'], 's')
        self.assertEqual(stats('melee')['ComboDurationMod']['en'], 'Combo Duration')

    def test_parry_angle_is_percent_without_sign(self):
        """Wiki：招架角度實際是百分比，遊戲顯示時不加 %（8 級基礎值 81）"""
        import gen_riven
        s = gen_riven._stat(entry('WeaponMeleeParryAngleMod', 0.0089999996, '|val| Parry Angle', 'laci'))
        self.assertAlmostEqual(s['base8'], 81, places=2)
        self.assertEqual(s['unit'], '')

    def test_reverse_and_negative_only(self):
        s, m = stats('rifle'), stats('melee')
        self.assertTrue(s['WeaponAmmoEfficiency']['reverse'])
        self.assertFalse(s['WeaponRecoilReductionMod']['reverse'])
        self.assertTrue(m['WeaponMeleeComboPointsOnHitMod']['reverse'])
        self.assertTrue(m['WeaponMeleeComboPointsOnHitMod']['negOnly'])
        self.assertFalse(s['WeaponCritChanceMod']['negOnly'])

    def test_spliced_flag_and_recipes_per_type(self):
        import gen_riven
        t = gen_riven.riven_types(upgrades())
        self.assertTrue(stats('rifle')['WeaponGasDamageMod']['spliced'])
        self.assertFalse(stats('rifle')['WeaponFireDamageMod']['spliced'])
        rifle = {(r['a'], r['b'], r['out']) for r in t['rifle']['recipes']}
        self.assertIn(('WeaponToxinDamageMod', 'WeaponFireDamageMod', 'WeaponGasDamageMod'), rifle)
        self.assertIn(('WeaponFactionDamageCorpus', 'WeaponFactionDamageGrineer', 'WeaponFactionDamageOrokin'), rifle)
        melee = {(r['a'], r['b'], r['out']) for r in t['melee']['recipes']}
        self.assertEqual(melee, {('WeaponMeleeFactionDamageCorpus', 'WeaponMeleeFactionDamageGrineer', 'WeaponFactionDamageOrokin')})


class RecipeCheckTest(unittest.TestCase):
    def test_recipe_used_by_no_type_is_error(self):
        """官方改了詞條代碼時，配方會悄悄失效（拼接詞條還可能被當成一般詞條）→ 要報錯"""
        import gen_riven
        types = {'rifle': {'recipes': [{'a': 'A', 'b': 'B', 'out': 'C'}]}}
        with self.assertRaises(SystemExit):
            gen_riven.check_recipes(types, [(['A'], ['B'], ['C']), (['X'], ['Y'], ['Z'])])
        gen_riven.check_recipes(types, [(['A'], ['B'], ['C'])])


class UnchangedTest(unittest.TestCase):
    def test_only_date_differs(self):
        import gen_riven
        new = {'types': {'rifle': {}}, 'weapons': {'Braton': 'rifle'}}
        self.assertTrue(gen_riven.unchanged(new, dict(new, updated='2026-12-01')))
        self.assertFalse(gen_riven.unchanged(new, {'types': {}, 'weapons': {}, 'updated': 'x'}))
        self.assertFalse(gen_riven.unchanged(new, None))


class WeaponsTest(unittest.TestCase):
    def test_weapon_types(self):
        import gen_riven
        w = gen_riven.weapon_types([
            {'name': 'Braton', 'category': 'Primary', 'type': 'Rifle'},
            {'name': 'Hek', 'category': 'Primary', 'type': 'Shotgun'},
            {'name': 'Paris', 'category': 'Primary', 'type': 'Bow'},
            {'name': 'Lato', 'category': 'Secondary', 'type': 'Pistol'},
            {'name': 'Skana', 'category': 'Melee', 'type': 'Melee'},
            {'name': 'Jai', 'category': 'Melee', 'type': 'Zaw Component'},
            {'name': 'Imperator', 'category': 'Arch-Gun', 'type': 'Arch-Gun'},
            {'name': 'Veritux', 'category': 'Arch-Melee', 'type': 'Arch-Melee'},
        ])
        self.assertEqual(w, {'Braton': 'rifle', 'Hek': 'shotgun', 'Paris': 'rifle', 'Lato': 'pistol',
                             'Skana': 'melee', 'Imperator': 'archgun'})


if __name__ == '__main__':
    unittest.main()
