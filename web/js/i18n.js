/* 繁體中文名稱表。
 * 戰甲／武器／素材／部件全名／星球／任務：names.js（官方繁中資料，自動產生）。
 * 任務類型、賞金、集團、敵人、活動：這個檔案（手動維護，官方資料沒有的部分）。
 * 沒有收錄的詞一律顯示英文原文，想補或改譯名直接改這裡就好。 */
(function (g) {
  const W = g.WFNames || { n: {}, planet: {}, node: {}, quest: {} };

  // 遺物等級
  // Requiem＝鎮魂（官方「鎮魂 I 遺物」）；Omnia 是可放任何遺物的裂縫
  const TIER = { Lith: '古紀', Meso: '中紀', Neo: '前紀', Axi: '後紀', Vanguard: '先鋒', Requiem: '鎮魂', Omnia: '全能' };

  // 遺物精煉
  const REFINE = { Intact: '未精煉', Exceptional: '優良', Flawless: '無瑕', Radiant: '光輝' };

  // 部件（原版武器／戰甲的部件只有這種泛稱；Prime 部件有官方全名，在 names.js）
  const PART = {
    Blueprint: '藍圖',
    Neuroptics: '頭部神經光元',
    Chassis: '機體',
    Systems: '系統',
    Barrel: '槍管',
    Barrels: '槍管',
    Receiver: '槍機',
    Receivers: '槍機',
    Stock: '槍托',
    Blade: '刀刃',
    Blades: '爪刃',
    Handle: '握柄',
    Link: '連接器',
    Gauntlet: '拳套',
    'Left Gauntlet': '左拳套',
    'Right Gauntlet': '右拳套',
    Glove: '手套',
    'Lower Limb': '下弓臂',
    'Upper Limb': '上弓臂',
    Limbs: '弓臂',
    String: '弓弦',
    Grip: '握把',
    Guard: '護手',
    Hilt: '握柄',
    Head: '鎚頭',
    Boot: '靴子',
    Ornament: '飾品',
    Pouch: '鏢袋',
    Chain: '鏈條',
    Disc: '圓盤',
    Stars: '星鏢',
    'Day Aspect': '日相',
    'Night Aspect': '夜相',
    Rivet: '鉚釘',
    Aegis: '神盾',
    Hook: '鉤爪',
    Engine: '引擎',
    Subcortex: '次皮質',
    Heatsink: '散熱片',
    Motor: '馬達',
    Core: '核心',
  };

  // 星球／地區（官方名稱優先；下面是官方資料沒有的）
  const PLANET = Object.assign({
    'Veil Proxima': '面紗毗鄰星區',
    Sanctuary: '聖殿',
  }, W.planet);

  // 任務類型
  const MODE = {
    Survival: '生存',
    Defense: '防禦',
    'Mobile Defense': '移動防禦',
    Rescue: '救援',
    Capture: '捕獲',
    Assassination: '刺殺',
    Exterminate: '殲滅',
    Extermination: '殲滅', // 裂縫 API 的寫法
    Volatile: '爆發', // 九重天任務，同 RAILJACK_TYPE
    Interception: '攔截',
    Spy: '間諜',
    Excavation: '挖掘',
    Disruption: '中斷',
    Sabotage: '破壞',
    Pursuit: '追擊',
    Defection: '叛逃',
    Alchemy: '轉化',
    Ascension: '升天電梯',
    Caches: '儲藏箱',
    Rush: '衝刺',
    Skirmish: '九重天：前哨戰', // 銳捷號節點的預設；有節點資料的用 RAILJACK_TYPE
    'Void Armageddon': '虛空末日',
    'Void Cascade': '虛空連鎖',
    'Void Flood': '虛空洪流',
    'Shrine Defense': '神殿防禦',
    'Infested Salvage': '感染回收',
    "Follie's Hunt": 'Follie 的狩獵',
    'Sanctuary Onslaught': '聖殿突襲',
    'The Perita Rebellion': '佩麗塔叛亂',
    // 以下取官方 PublicExport 的任務類型譯名（突擊、探研會用到）
    Assault: '強襲',
    Hive: '清巢',
    Hijack: '劫持',
    'Legacyte Harvest': '傳承細胞收割',
    Normal: '一般',
    Hard: '鋼韌之道', // 渡域無盡的困難模式就是鋼韌之道（掉落表寫成 Hard）
  };

  // 賞金／特殊活動
  const BOUNTY = {
    'Cetus Bounty': '夜靈平野賞金',
    'Orb Vallis Bounty': '奧布山谷賞金',
    'Cambion Drift Bounty': '魔裔禁地賞金',
    'Entrati Lab Bounty': '源拓氏實驗室賞金',
    'Ghoul Bounty': '食屍鬼賞金',
    'Zariman Bounty': '扎日曼賞金',
    'WF1999 Bounty': '1999 賞金',
    'Plague Star': '瘟疫之星',
    'Isolation Vault': '隔離庫',
    'Arcana Isolation Vault': 'Arcana 隔離庫',
  };

  // 沒有「星球/節點」格式的地點、活動、任務目標（整串比對）
  const PLACE = {
    Höllvania: '霍爾瓦尼亞',
    'Zariman Ten Zero': '扎日曼 Ten Zero',
    "Albrecht's Laboratories": '阿爾布雷希特實驗室',
    'Kuva Siphon': '赤毒虹吸',
    'Kuva Flood': '赤毒洪流',
    'Another Betrayer': '另一個背叛者',
    'Family Reunion': '家庭團聚',
    'Hot Mess': '亂成一團',
    'Recover The Orokin Archive': '奪回 Orokin 檔案',
    Sunkiller: '弒日者',
    'Table For Two': '雙人桌',
    'The Aftermath': '後續',
    "Time's Up": '時間到',
    'Faceoff: Single Squad': '對峙：小隊獨戰',
    'Faceoff: Squad VS Squad': '對峙：小隊對戰',
    'Operation: Orphix Venom': '行動代號：奧菲斯劇毒',
    'Nokko: Corporate Restructuring': 'Nokko：企業重組',
    'Nokko: Corporate Restructuring Rewards': 'Nokko：企業重組獎勵',
    'Nokko: Critter Liberation Rewards': 'Nokko：小動物解放獎勵',
    'Nokko: Weed The Gardens Rewards': 'Nokko：清除花園雜草獎勵',
    'Duviri Murmur Invasion Rewards': '渡域喃喃者入侵獎勵',
    'Sanctuary Onslaught': '聖殿突襲',
    'Elite Sanctuary Onslaught': '精英聖殿突襲',
    'Granum Void': 'Granum 虛空',
    'Extended Granum Void': '延長 Granum 虛空',
    'Nightmare Granum Void': '噩夢 Granum 虛空',
    'Galleon Of Ghouls': '食屍鬼大帆船',
    'Fomorian Sabotage': '巨人戰艦破壞',
    'Void Fissure Corrupted Enemy': '虛空裂縫 墮落敵人',
    'Orokin Derelict Assassinate': 'Orokin 遺跡刺殺',
    'Jordas Golem Assassinate': 'Jordas 魔像刺殺',
    'Mutalist Alad V Assassinate': '異融者 Alad V 刺殺',
    'Phorid Assassination': 'Phorid 刺殺',
    'Vay Hek Frequency Triangulator': 'Vay Hek 頻率三角定位器',
    'Orokin Storage Container': 'Orokin 儲物箱',
    'Exploiter Orb': '剝削者圓蛛',
    'Captain Vor': 'Vor 上尉',
    'Janus Captain Vor': 'Janus Vor 上尉',
    'Antivirus Bounty': '防毒賞金',
    Arbitrations: '仲裁',

    /* 賦能的取得來源。官方 PublicExport 沒有敵人、集團階級的譯名，以下是從同名物品的官方譯名推得：
     * 夜靈＝「夜靈兆力使可動式模型」等、夜羽階級＝「夜羽微塵紋章」等（Vox Solaris 的 Instrument 是「密探」，
     * 跟夜羽的「器械」不同，所以整串比對、不放進共用的 RANK）、追隨者＝「焦慮搖頭娃娃」等、
     * 老朋友／情同手足＝集團紋章、虛空天使＝浮印、H-09 ＝「H-09 尖端砲塔船標」「M-09 惡沸患戰車…」。
     * 官方物品說明：深度／時空探研、墮落淵獄、衰變庫、爬升（Ascension）、戰雄（Thrax）、貪婪（Ravenous）、地窟。
     * 官方繁中更新日誌（warframe.com/zh-hant/patch-notes/pc/40-0-0、41-0-0，與英文版逐項對照）：
     * Mocking Whispers＝譏刺低語、The Fragmented＝碎語霸主、Scaldra＝清剿隊、Infernum＝獄層。
     * 仍查不到官方譯名的詞（Centurion、Legatus、Scathing、Screamer、Suzerain、Static）保留英文。 */
    'Eidolon Teralyst': '夜靈兆力使',
    'Eidolon Teralyst (Capture)': '夜靈兆力使（捕獲）',
    'Eidolon Gantulyst': '夜靈巨力使',
    'Eidolon Gantulyst (Capture)': '夜靈巨力使（捕獲）',
    'Eidolon Hydrolyst': '夜靈水力使',
    'Eidolon Hydrolyst (Capture)': '夜靈水力使（捕獲）',
    'The Quills, Mote': '夜羽，微塵',
    'The Quills, Observer': '夜羽，觀察者',
    'The Quills, Adherent': '夜羽，信徒',
    'The Quills, Instrument': '夜羽，器械',
    'The Quills, Architect': '夜羽，構築師',
    'Solaris United (Rude Zuud), Old Mate': '索拉里斯聯盟（Rude Zuud），老朋友',
    'Ostron (Hok), Kin': 'Ostron（Hok），情同手足',
    'Angst (Level 0 - 100)': '追隨者 焦慮（等級 0 - 100）',
    'Malice (Level 0 - 100)': '追隨者 怨恨（等級 0 - 100）',
    'Mania (Level 0 - 100)': '追隨者 躁狂（等級 0 - 100）',
    'Misery (Level 0 - 100)': '追隨者 苦難（等級 0 - 100）',
    'Torment (Level 0 - 100)': '追隨者 折磨（等級 0 - 100）',
    'Violence (Level 0 - 100)': '追隨者 暴力（等級 0 - 100）',
    'Void Angel': '虛空天使',
    'Ravenous Void Angel': '貪婪虛空天使',
    'Thrax Centurion': '戰雄 Centurion',
    'Thrax Legatus': '戰雄 Legatus',
    'Mocking Whisper': '譏刺低語',
    'Scathing Whisper': 'Scathing 低語',
    'The Fragmented Suzerain': '碎語霸主（Suzerain 型態）',
    'Deep Archimedea Silver Rewards': '深度探研獎勵（銀）',
    'Deep Archimedea Gold Rewards': '深度探研獎勵（金）',
    'Deep Archimedea Legendary Rewards': '深度探研獎勵（傳說）',
    'Temporal Archimedea Silver Rewards': '時空探研獎勵（銀）',
    'Temporal Archimedea Gold Rewards': '時空探研獎勵（金）',
    'Temporal Archimedea Legendary Rewards': '時空探研獎勵（傳說）',
    'Entrati Netracell Coffer (Level 0 - 100)': '源拓氏衰變庫保險箱（等級 0 - 100）',
    'Duviri Static Undercroft Portal': '渡域 Static 地窟傳送門',
    'H-09 Apex': 'H-09 尖端',
    'H-09 Efervon Tank': 'H-09 惡沸患戰車',
    'Scaldra Screamer': '清剿隊 Screamer',
    'Sister Of Parvos (Ascension Mode)': 'Parvos 的姊妹（爬升模式）',
    'Sister Of Parvos (Ascension Mode Steel Path)': 'Parvos 的姊妹（爬升模式，鋼韌之道）',
  };

  // 集團與階級
  const SYNDICATE = {
    'Arbiters of Hexis': '均衡仲裁者',
    'Cephalon Suda': '中樞蘇達',
    'Cephalon Simaris': '中樞 Simaris',
    'New Loka': '新世間',
    'The Perrin Sequence': '佩蘭數列',
    'Red Veil': '血色面紗',
    'Steel Meridian': '鋼鐵防線',
    'Entrati (Father)': '源拓氏（父親）',
    'The Holdfasts (Cavalero)': '堅守者（Cavalero）',
    "Kahl's Garrison (Chipper)": 'Kahl 的駐軍（Chipper）',
    'NecraLoid (Loid)': '亡骸精靈（Loid）',
    'Operational Supply': '作戰補給',
    Ventkids: '通風小子',
    'Vox Solaris': '索拉里斯之聲',
  };
  const RANK = {
    Authentic: '正統',
    Lawful: '守法',
    Intelligent: '聰穎',
    Intriguing: '引人入勝',
    'Rank 2:Intriguing': '2 階：引人入勝',
    Benevolent: '仁慈',
    Bountiful: '豐饒',
    Executive: '主管',
    'Senior Associate': '資深合夥人',
    Honored: '尊榮',
    Esteemed: '崇高',
    Defender: '守衛者',
    Valiant: '英勇',
    Champion: '勇士',
    Collaborator: '合作者',
    Neutral: '中立',
    Stranger: '陌生人',
    Acquaintance: '熟人',
    Associate: '夥計',
    Friend: '朋友',
    Family: '家人',
    Fallen: '隕落者',
    Watcher: '守望者',
    Guardian: '守護者',
    Seraph: '熾天使',
    Angel: '大天使', // 堅守者 5 階（官方「堅守者大天使紋章」）
    Home: '家園',
    Encampment: '營地',
    Settlement: '聚落',
    Fort: '堡壘',
    'Clearance Modus': '摩得斯權限',
    'Clearance Odima': '奧迪瑪權限',
    Logical: '義親',
    Agent: '特務',
    Hand: '助手',
    /* 以下取自官方 PublicExport 的集團階級紋章（例如「索拉里斯之聲影之推手紋章」）。
     * Instrument 在索拉里斯之聲是「密探」、在夜羽是「器械」，夜羽的整串寫在 PLACE */
    Operative: '密探',
    Instrument: '密探',
    Shadow: '影之推手',
    Offworlder: '異域者',
    Visitor: '訪客',
    Trusted: '信譽者',
    Surah: '蘇拉（朋友）',
    Kin: '情同手足',
    Outworlder: '異世者',
    Rapscallion: '無賴',
    Doer: '實踐者',
    Cove: '好傢伙',
    'Old Mate': '老朋友',
    Glinty: '亮亮',
    Whozit: '你誰啊',
    'Proper Felon': '行家裡手',
    Primo: '一級棒',
    Assistant: '助理',
    Researcher: '研究員',
    Colleague: '同事',
    Scholar: '學者',
    Illuminate: '先覺者',
    Leftovers: '吃剩冷片',
    'Fresh Slice': '新鮮切片',
    '2-For-1': '買一送一',
    'Hot & Fresh': '新鮮出爐',
    'Pizza Party': '披薩派對',
  };

  // 其他詞（拼出敵人名稱用；沒收錄的詞保留英文，跟遊戲裡專有名詞的寫法一致）
  const WORD = [
    ['Heavy Gunner', '重裝槍兵'],
    ['Gunner', '槍兵'],
    ['Thumper', '重擊者'],
    ['Tusk', '巨牙'],
    ['Narmer', '那爾邁'],
    ['Kuva', '赤毒'],
    ['Lich', '巫妖'],
    ['Captain', '上尉'],
    ['Commander', '指揮官'],
    ['Trooper', '士兵'],
    ['Warden', '典獄長'],
    ['Corrupted', '墮落'],
    ['Demolisher', '拆毀者'],
    ['Boiler', '癰裂者'],
    ['Charger', '衝鋒者'],
    ['Juggernaut', '巨像'],
    ['Thrasher', '鞭笞者'],
    ['Ghoul', '食屍鬼'],
    ['Jackal', '豺狼'],
    ['Jester', '小丑'],
    ['Guardian', '守衛者'],
    ['Hunter', '獵者'],
    ['Prelate', '高階教士'],
    ['Conculyst', '震盪使'],
    ['Itzam', '一盞'],
    ['Symbilyst', '共生使'],
    ['Decaying', '衰敗的'],
    ['Bull', '公牛'],
    ['Doma', '多瑪'],
    ['Wolf Of Saturn Six', '土星六號之狼'],
    ['Alpha', 'Alpha'],
  ];
  const WORD_RX = new RegExp(WORD.map((w) => w[0]).sort((a, b) => b.length - a.length).join('|'), 'g');
  const WORD_MAP = Object.fromEntries(WORD);

  // 氏族道場的研究實驗室（化學、生物、能源、Orokin 是官方譯名；其餘依同樣格式命名）
  const LAB = {
    'Chem Lab': '化學實驗室',
    'Bio Lab': '生物實驗室',
    'Energy Lab': '能源實驗室',
    'Tenno Lab': 'Tenno 實驗室',
    "Ventkids' Bash Lab": '通風小子 Bash 實驗室',
  };

  /** 原版武器／戰甲的氏族研究：{ lab: '化學實驗室', need: '前置研究名稱', rank } 或 null */
  function research(en) {
    const r = (g.WFResearch || {})[en];
    if (!r) return null;
    return { lab: LAB[r[0]] || r[0], need: r[1] ? name(r[1]) : '', needType: r[2], rank: r[3] };
  }

  // 敵人從哪裡出現（API 沒有這種資料，手動維護；只收有把握的，沒收錄的就不顯示）
  const ENEMY_AT = {
    'Demolisher Boiler': '中斷任務',
    'Demolisher Charger': '中斷任務',
    'Demolisher Juggernaut': '中斷任務',
    'Demolisher Thrasher': '中斷任務',
    'Ghoul Auger': '夜靈平野的食屍鬼賞金',
    'Ghoul Auger Alpha': '夜靈平野的食屍鬼賞金',
    'Ghoul Devourer': '夜靈平野的食屍鬼賞金',
    'Ghoul Expired': '夜靈平野的食屍鬼賞金',
    'Ghoul Rictus': '夜靈平野的食屍鬼賞金',
    'Ghoul Rictus Alpha': '夜靈平野的食屍鬼賞金',
    'Tusk Thumper Bull': '夜靈平野的一般敵人',
    'Tusk Thumper Doma': '夜靈平野的一般敵人',
    'Kuva Guardian': '赤毒要塞任務、赤毒虹吸／赤毒洪流',
    'Kuva Jester': '赤毒要塞任務、赤毒虹吸／赤毒洪流',
    Stalker: '隨機出現（擊殺特定目標後被 Stalker 標記）',
    'Exploiter Orb': '福爾圖娜（奧布山谷）的剝削者圓蛛首領戰，需要稀釋的熱美亞；Hildryn 部件也是這裡掉',
    'Kela De Thaym': '賽德娜/Merrow 刺殺首領；Saryn 部件也是這裡掉',
    Jackal: '金星/Fossa 刺殺首領；Rhino 部件也是這裡掉',
    'Captain Vor': '谷神星/Exta 刺殺首領；Frost 部件也是這裡掉',
    'Phorid Assassination': '入侵任務剛好出現在刺殺節點時，Phorid 才會出現；Nyx 部件也是這裡掉',
    'Jordas Golem Assassinate': '鬩神星刺殺，要先完成 Jordas 樞律才會解鎖；Atlas 部件也是這裡掉',
    'Mutalist Alad V Assassinate': '鬩神星刺殺，需要鑰匙；Mesa 部件也是這裡掉',
    'Void Fissure Corrupted Enemy': '虛空裂縫或虛空風暴任務中擊殺墮落者敵人；Harrow 機體也是這裡掉',
    'Heavy Gunner': 'Grineer 任務',
  };

  const STEEL = '（鋼韌之道）';

  const tier = (en) => TIER[en] || en;

  /** 'Lith A1' → '古紀 A1' */
  function relic(name) {
    const i = name.indexOf(' ');
    const t = name.slice(0, i);
    return TIER[t] ? tier(t) + name.slice(i) : name;
  }

  const refine = (state) => REFINE[state] || state;

  /* names.js 還沒收錄的官方譯名（取自官方 PublicExport ExportWeapons_tc.json，以 uniqueName 對齊）。
   * 之後重新產生 names.js 時若已收錄，這裡可以刪掉。 */
  const EXTRA = {
    'Coda Bassocyst': '勾瘩 孢索肢囊',
    'Coda Bubonico': '勾瘩 疫囊毒砲',
    'Coda Catabolyst': '勾瘩 異化者',
    'Coda Caustacyst': '勾瘩 灼蝕變體鐮',
    'Coda Hema': '勾瘩 血肢',
    'Coda Hirudo': '勾瘩 螞蟥',
    'Coda Mire': '勾瘩 米爾',
    'Coda Motovore': '勾瘩 鋸獸',
    'Coda Pathocyst': '勾瘩 病囊飛刃',
    'Coda Pox': '勾瘩 膿痘',
    'Coda Sporothrix': '勾瘩 毒孢步槍',
    'Coda Synapse': '勾瘩 突觸生化槍',
    'Coda Tysis': '勾瘩 啐沫者',
    'Dual Coda Torxica': '勾瘩 冰孢雙槍',
    // 入侵獎勵（官方 PublicExport 的物品名；戰甲用的 Exilus Adapter 沒有同名物品，比照「武器特殊功能槽連接器」）
    'Orokin Reactor': 'Orokin 反應爐',
    'Orokin Reactor Blueprint': 'Orokin 反應爐 藍圖',
    'Orokin Catalyst': 'Orokin 催化劑',
    'Orokin Catalyst Blueprint': 'Orokin 催化劑 藍圖',
    'Exilus Adapter': '特殊功能槽連接器',
    'Exilus Adapter Blueprint': '特殊功能槽連接器 藍圖',
    'Mutalist Alad V Nav Coordinate': '異融 Alad V 導航座標',
  };

  /** 戰甲／武器／素材／Prime 部件全名 → 官方繁中名；沒有就回英文 */
  const name = (en) => W.n[en] || EXTRA[en] || PART[en] || en;

  /** 部件標籤（原版武器／戰甲的藍圖部件） */
  const part = (label) => PART[label] || W.n[label] || label;

  const node = (s) => {
    // 渡域無盡的鋼韌之道節點，掉落表有的寫「Endless: Tier 1 (Hard)」、有的沒寫；模式另外標示，這裡拿掉後綴
    s = s.replace(/^(Endless: .+) \(Hard\)$/, '$1');
    const e = /^Endless: Tier (\d+)$/.exec(s);
    if (e) return '無盡：第 ' + e[1] + ' 階';
    if (s === 'Endless: Repeated Rewards') return '無盡：重複獎勵'; // 渡域無盡打完所有階之後每輪的獎勵
    return W.node[s] || PLACE[s] || s;
  };

  /** 'Level 10 - 30 Cetus Bounty' → '夜靈平野賞金 10–30 級'；不是賞金回 null */
  function bounty(s) {
    const b = /^Level\s+(\d+) - (\d+) (.+)$/.exec(s);
    return b ? (BOUNTY[b[3]] || b[3]) + ' ' + (b[1] === b[2] ? b[1] : b[1] + '–' + b[2]) + ' 級' : null;
  }

  // 宇宙銳捷號的節點：掉落表把它們掛在一般星球底下，但其實是「○○毗鄰星區」
  const RAILJACK = new Set([
    'Earth/Bendar Cluster', 'Earth/Iota Temple', "Earth/Korm's Belt", 'Earth/Ogal Cluster', 'Earth/Sover Strait',
    'Venus/Orvin-Haarc', 'Venus/Falling Glory', 'Venus/Luckless Expanse', 'Venus/Vesper Strait',
    'Venus/Beacon Shield Ring', 'Venus/Bifrost Echo',
    "Saturn/Kasio's Rest", 'Saturn/Lupal Pass', 'Saturn/Mordo Cluster', 'Saturn/Nodo Gap', 'Saturn/Vand Cluster',
    'Neptune/Brom Cluster', 'Neptune/Enkidu Ice Drifts', 'Neptune/Arva Vector', "Neptune/Mammon's Prospect",
    'Neptune/Nu-Gua Mines', 'Neptune/Sovereign Grasp',
    "Uranus/Scoria's Angel", 'Uranus/The Kuva Wytch',
    'Pluto/Peregrine Axis', "Pluto/Fenton's Field", 'Pluto/Obol Crossing', 'Pluto/Khufu Envoy',
    'Pluto/Profit Margin', 'Pluto/Seven Sirens',
  ]);
  const PROXIMA = '毗鄰星區';

  // 銳捷號各節點的任務類型（繁中 Fandom「外太空」「銳捷號」頁）。
  // Grineer 節點是前哨戰；Corpus 節點是銳捷號戰鬥加上一般任務（殲滅、防禦、生存、間諜、奧菲斯、爆發）。
  // 掉落表把這些節點的任務類型一律標成 Skirmish，所以要靠這張表還原
  const RAILJACK_TYPE = {
    'Earth/Sover Strait': '前哨戰', 'Earth/Iota Temple': '前哨戰', 'Earth/Ogal Cluster': '前哨戰', "Earth/Korm's Belt": '前哨戰',
    'Venus/Beacon Shield Ring': '爆發', 'Venus/Vesper Strait': '奧菲斯', 'Venus/Luckless Expanse': '生存',
    'Venus/Falling Glory': '防禦', 'Venus/Bifrost Echo': '殲滅', 'Venus/Orvin-Haarc': '間諜',
    'Neptune/Arva Vector': '防禦', 'Neptune/Nu-Gua Mines': '殲滅', "Neptune/Mammon's Prospect": '奧菲斯',
    'Neptune/Brom Cluster': '間諜', 'Neptune/Enkidu Ice Drifts': '生存', 'Neptune/Sovereign Grasp': '爆發',
    'Pluto/Khufu Envoy': '奧菲斯', 'Pluto/Obol Crossing': '防禦', 'Pluto/Profit Margin': '爆發',
    'Pluto/Peregrine Axis': '間諜', 'Pluto/Seven Sirens': '殲滅', "Pluto/Fenton's Field": '生存',
    'Saturn/Mordo Cluster': '前哨戰', 'Saturn/Lupal Pass': '前哨戰', 'Saturn/Nodo Gap': '前哨戰',
    'Saturn/Vand Cluster': '前哨戰', "Saturn/Kasio's Rest": '前哨戰',
    'Veil Proxima/Calabash': '殲滅', 'Veil Proxima/Numina': '爆發', 'Veil Proxima/Arc Silver': '防禦',
    'Veil Proxima/Erato': '奧菲斯', 'Veil Proxima/Lu-Yan': '生存', 'Veil Proxima/Sabmir Cloud': '間諜',
    'Veil Proxima/Flexa': '前哨戰', 'Veil Proxima/R-9 Cloud': '前哨戰', 'Veil Proxima/H-2 Cloud': '前哨戰',
    'Veil Proxima/Nsu Grid': '前哨戰',
  };
  // 鏡像防禦節點：掉落表把它們標成一般的 Defense，依節點還原（WFCD solNodes：Tyana Pass、Munio）
  const MIRROR_DEFENSE = new Set(['Mars/Tyana Pass', 'Deimos/Munio']);

  const planet = (p, nodeName) => (PLANET[p] || p) + (nodeName && RAILJACK.has(p + '/' + nodeName) ? PROXIMA : '');

  /** 任務類型名稱（裂縫用）；沒收錄回英文 */
  const modeName = (en) => MODE[en] || en;

  // 九重天節點的小寫索引：裂縫 API 寫 'Nu-gua Mines (Neptune)'，掉落表寫 'Neptune/Nu-Gua Mines'
  const RAILJACK_LC = new Map([...RAILJACK].map((k) => [k.toLowerCase(), k]));

  /** 裂縫／入侵 API 的節點 'Hieracon (Pluto)' → '冥王星/Hieracon'。
   * 九重天節點 API 不寫 Proxima（'Iota Temple (Earth)'、'R-9 Cloud (Veil)'），靠 RAILJACK 判斷 */
  function solNode(s) {
    const m = /^(.+) \((.+?)( Proxima)?\)$/.exec(s);
    if (!m) return s;
    const [, nodeName, p] = m;
    if (p === 'Veil') return PLANET['Veil Proxima'] + '/' + node(nodeName);
    const rj = m[3] || RAILJACK_LC.has((p + '/' + nodeName).toLowerCase());
    return (rj ? planet(p) + PROXIMA : planet(p)) + '/' + node(nodeName);
  }

  /** 派系：Grineer／Corpus 等保留英文（跟遊戲一致），只有 The Murmur 用「喃喃者」 */
  const faction = (en) => (en === 'The Murmur' ? '喃喃者' : en);

  /** 任務地點 'Phobos/Iliad (Assassination)' → { where: '火衛一/Iliad', mode: '刺殺' }；不是任務就回 null */
  function mission(s) {
    const m = /^(.+?)\/(.+) \((.+)\)$/.exec(s);
    if (!m) return null;
    const rj = m[3] === 'Skirmish' && RAILJACK_TYPE[m[1] + '/' + m[2]];
    if (m[3] === 'Defense' && MIRROR_DEFENSE.has(m[1] + '/' + m[2])) return { where: planet(m[1], m[2]) + '/' + node(m[2]), mode: '鏡像防禦' };
    return { where: planet(m[1], m[2]) + '/' + node(m[2]), mode: bounty(m[3]) || (rj ? '九重天：' + rj : MODE[m[3]]) || W.node[m[3]] || m[3] };
  }

  /** 'Simaris 完成任務' 之類的行動 */
  function action(s) {
    const q = (t) => {
      const qq = /^(.+) \(Quest\)$/.exec(t);
      if (qq) return (W.quest[qq[1]] || qq[1]) + '（任務）';
      const j = /^(\w+) Junction$/.exec(t);
      if (j) return (PLANET[j[1]] || j[1]) + ' 轉運站';
      if (t === 'Daily Tribute') return '每日貢品';
      return W.quest[t] || t;
    };
    let m = /^Complete (.+)$/.exec(s);
    if (m) return tight('完成 ' + q(m[1]));
    m = /^Unlock through (.+)$/.exec(s);
    if (m) return tight('透過 ' + q(m[1]) + ' 解鎖');
    m = /^Defeat the (.+)$/.exec(s);
    if (m) return '擊敗' + (m[1] === 'Glassmaker' ? '玻璃工匠' : m[1]);
    return null;
  }

  /* 墮落淵獄（The Descendia）的獎勵表。鋼韌精華、羅瑟（Roathe）是官方 PublicExport 的物品／地點譯名，
   * 常見／罕見／稀有沿用遊戲的稀有度用詞 */
  const DESCENDIA = {
    'Common Rewards': '常見獎勵',
    'Uncommon Rewards': '罕見獎勵',
    'Rare Rewards': '稀有獎勵',
    'Steel Essence Rewards': '鋼韌精華獎勵',
    Roathe: '羅瑟',
  };
  /** 'The Descendia: Infernum 6 and 13 Arcane Rewards' → '墮落淵獄：第 6 與第 13 獄層賦能獎勵'；不是墮落淵獄回 null */
  function descendia(s) {
    const m = /^The Descendia: (.+)$/.exec(s);
    if (!m) return null;
    const inf = /^Infernum (\d+)(?: and (\d+))? (Triple )?Arcane Rewards$/.exec(m[1]);
    if (inf) return '墮落淵獄：第 ' + inf[1] + (inf[2] ? ' 與第 ' + inf[2] : '') + ' 獄層' + (inf[3] ? '三重' : '') + '賦能獎勵';
    return '墮落淵獄：' + (DESCENDIA[m[1]] || m[1]);
  }

  /** 中文與中文之間不留空格（中英之間保留） */
  const tight = (s) => s.replace(/([^\x00-\x7f])\s+(?=[^\x00-\x7f])/g, '$1');

  /** 拼字詞：認得的詞換成中文，其餘保留英文 */
  const words = (s) => tight(s.replace(WORD_RX, (w) => WORD_MAP[w]));

  /** 掉落地點（不含輪次）：任務、賞金、活動、集團、敵人。認不得的原樣回傳 */
  function where(s) {
    const steel = / \(Steel Path\)$/.exec(s);
    if (steel) return where(s.slice(0, steel.index)) + STEEL;
    const t = mission(s);
    if (t) return t.where + '（' + t.mode + '）';
    const b = bounty(s);
    if (b) return b;
    const hub = /^(.+) \((Level\s+\d+ - \d+ .+)\)$/.exec(s); // 'Höllvania (Level 55 - 60 WF1999 Bounty)'
    if (hub) return (PLACE[hub[1]] || hub[1]) + ' ' + bounty(hub[2]);
    const storm = /^Void Storm \((.+)\)$/.exec(s);
    if (storm) return '虛空風暴（' + (PLANET[storm[1]] || storm[1]) + (storm[1] === 'Veil Proxima' ? '' : PROXIMA) + '）'; // 虛空風暴只出現在毗鄰星區
    if (PLACE[s]) return PLACE[s];
    const ds = descendia(s);
    if (ds) return ds;
    if (W.quest[s]) return W.quest[s];
    const sy = /^(.+?), (.+)$/.exec(s);
    if (sy && (SYNDICATE[sy[1]] || action(sy[2]) || RANK[sy[2]])) {
      return (SYNDICATE[sy[1]] || sy[1]) + '，' + (action(sy[2]) || RANK[sy[2]] || sy[2]);
    }
    if (SYNDICATE[s]) return SYNDICATE[s];
    if (BOUNTY[s]) return BOUNTY[s];
    return words(s);
  }

  /** 'Phobos/Iliad (Assassination), Rotation A' → '火衛一/Iliad（刺殺），輪次 A' */
  function place(s) {
    const m = /^(.+?), Rotation ([ABC])$/.exec(s);
    return where(m ? m[1] : s) + (m ? '，輪次 ' + m[2] : '');
  }

  const source = place;

  /** 'Stage 3 of 5' → '第 3 階段（共 5 階段）' */
  function stage(s) {
    return s
      .replace(/Stage (\d+) of (\d+)/g, '第 $1 階段（共 $2 階段）')
      .replace(/Stage (\d+)/g, '第 $1 階段')
      .replace('Final Stage', '最終階段')
      .replace(/, and |, /g, '、');
  }

  /** 敵人出現位置提示；沒收錄回空字串 */
  const enemyAt = (label) => ENEMY_AT[label.replace(/, Rotation [ABC]$/, '')] || '';

  g.WFI18n = { relic, tier, name, part, refine, mission, modeName, solNode, faction, source, stage, enemyAt, research };
})(window);
