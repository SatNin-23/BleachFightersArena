export type VoiceCue = 'select' | 'special' | 'ultimate' | 'victory' | 'ko';

export type GeminiVoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export interface CharacterVoiceProfile {
  fighterId: string;
  voiceName: GeminiVoiceName;
  personaStyle: string;
  fallbackPitch: number;
  fallbackRate: number;
  lines: Record<VoiceCue, string>;
  romaji: Record<VoiceCue, string>;
}

export const VALID_VOICE_CUES: readonly VoiceCue[] = [
  'select',
  'special',
  'ultimate',
  'victory',
  'ko',
] as const;

export const CHARACTER_VOICES: Record<string, CharacterVoiceProfile> = {
  ichigo: {
    fighterId: 'ichigo',
    voiceName: 'Puck',
    personaStyle: 'Fierce, passionate teenage Japanese anime shonen hero, sharp determined tone, Tokyo Japanese',
    fallbackPitch: 1.05,
    fallbackRate: 1.15,
    lines: {
      select: '行くぜ！俺が護ってみせる！',
      special: '月牙天衝！',
      ultimate: '卍解！天鎖斬月！',
      victory: '悪ぃな、俺の勝ちだ！',
      ko: 'くそっ…まだだ…！',
    },
    romaji: {
      select: 'Iku ze! Ore ga mamotte miseru!',
      special: 'Getsuga Tensho!',
      ultimate: 'Bankai! Tensa Zangetsu!',
      victory: 'Warii na, ore no kachi da!',
      ko: 'Kuso... mada da...!',
    },
  },
  rukia: {
    fighterId: 'rukia',
    voiceName: 'Kore',
    personaStyle: 'Proud, composed young female Japanese anime warrior, crisp noble tone, Tokyo Japanese',
    fallbackPitch: 1.18,
    fallbackRate: 1.12,
    lines: {
      select: '覚悟はいいな！行くぞ！',
      special: '舞え、袖白雪！',
      ultimate: '卍解！白霞罸！',
      victory: 'これが死神の誇りだ。',
      ko: 'くっ…ここまでか…！',
    },
    romaji: {
      select: 'Kakugo wa ii na! Iku zo!',
      special: 'Mae, Sode no Shirayuki!',
      ultimate: 'Bankai! Hakka no Togame!',
      victory: 'Kore ga Shinigami no hokori da.',
      ko: 'Ku... koko made ka...!',
    },
  },
  byakuya: {
    fighterId: 'byakuya',
    voiceName: 'Charon',
    personaStyle: 'Cold, calm aristocratic Japanese male anime captain, serene dignified baritone, Tokyo Japanese',
    fallbackPitch: 0.85,
    fallbackRate: 1.0,
    lines: {
      select: '身の程を知れ。',
      special: '散れ、千本桜。',
      ultimate: '卍解。千本桜景厳。',
      victory: '貴様の刃は、私には届かぬ。',
      ko: '馬鹿な…この私が…！',
    },
    romaji: {
      select: 'Mi no hodo wo shire.',
      special: 'Chire, Senbonzakura.',
      ultimate: 'Bankai. Senbonzakura Kageyoshi.',
      victory: 'Kisama no yaiba wa, watashi ni wa todokanu.',
      ko: 'Bakana... kono watashi ga...!',
    },
  },
  kenpachi: {
    fighterId: 'kenpachi',
    voiceName: 'Fenrir',
    personaStyle: 'Wild, booming deep Japanese male anime berserker warrior, fierce battle-hungry growl, Tokyo Japanese',
    fallbackPitch: 0.68,
    fallbackRate: 1.08,
    lines: {
      select: 'さあ、斬り合おうぜ！',
      special: 'ぶっ斬ってやるぜ！',
      ultimate: '呑め、野晒！',
      victory: 'ハハハ！もっと楽しませろよ！',
      ko: 'ちっ…やるじゃねえか…！',
    },
    romaji: {
      select: 'Saa, kiriaou ze!',
      special: 'Bukkitte yaru ze!',
      ultimate: 'Nome, Nozarashi!',
      victory: 'Hahaha! Motto tanoshimasero yo!',
      ko: 'Chi... yaru janee ka...!',
    },
  },
  toshiro: {
    fighterId: 'toshiro',
    voiceName: 'Puck',
    personaStyle: 'Sharp, serious young prodigy Japanese male anime captain, cool focused voice, Tokyo Japanese',
    fallbackPitch: 1.12,
    fallbackRate: 1.12,
    lines: {
      select: '十番隊隊長、日番谷冬獅郎だ！',
      special: '霜天に坐せ、氷輪丸！',
      ultimate: '卍解！大紅蓮氷輪丸！',
      victory: '甘いんだよ。凍りつけ。',
      ko: 'くっ…油断したか…！',
    },
    romaji: {
      select: 'Jubantai taicho, Hitsugaya Toshiro da!',
      special: 'Soten ni zase, Hyorinmaru!',
      ultimate: 'Bankai! Daiguren Hyorinmaru!',
      victory: 'Amain da yo. Kooritsuke.',
      ko: 'Ku... yudan shita ka...!',
    },
  },
  renji: {
    fighterId: 'renji',
    voiceName: 'Puck',
    personaStyle: 'Fiery, loud rough young Japanese male anime fighter, energetic passionate shout, Tokyo Japanese',
    fallbackPitch: 0.96,
    fallbackRate: 1.18,
    lines: {
      select: '燃えてきたぜ！かかってこい！',
      special: '咆えろ、蛇尾丸！',
      ultimate: '卍解！双王蛇尾丸！',
      victory: 'へっ！俺の牙は止まらねえぜ！',
      ko: 'ぐあっ…ちくしょう…！',
    },
    romaji: {
      select: 'Moete kita ze! Kakatte koi!',
      special: 'Hoero, Zabimaru!',
      ultimate: 'Bankai! Soo Zabimaru!',
      victory: 'He! Ore no kiba wa tomaranee ze!',
      ko: 'Guaa... chikusho...!',
    },
  },
  aizen: {
    fighterId: 'aizen',
    voiceName: 'Charon',
    personaStyle: 'Smooth, commanding, ominous Japanese male anime mastermind, calm velvet baritone, Tokyo Japanese',
    fallbackPitch: 0.82,
    fallbackRate: 0.96,
    lines: {
      select: 'いつから鏡花水月を使っていないと錯覚していた？',
      special: '砕けろ、鏡花水月。',
      ultimate: '破道の九十、黒棺。',
      victory: '全ては私の計画通りだ。',
      ko: 'なに…あり得ん…！',
    },
    romaji: {
      select: 'Itsu kara Kyoka Suigetsu wo tsukatte inai to sakkaku shite ita?',
      special: 'Kudakero, Kyoka Suigetsu.',
      ultimate: 'Hado no Kyuju, Kurohitsugi.',
      victory: 'Subete wa watashi no keikaku doori da.',
      ko: 'Nani... arien...!',
    },
  },
  ulquiorra: {
    fighterId: 'ulquiorra',
    voiceName: 'Charon',
    personaStyle: 'Emotionless, cold quiet Japanese male anime villain, eerie hollow stillness, Tokyo Japanese',
    fallbackPitch: 0.92,
    fallbackRate: 0.95,
    lines: {
      select: '絶望を教えてやろう。',
      special: 'セロ・オスキュラス。',
      ultimate: '鎖せ、黒翼大魔。',
      victory: 'ゴミめ。無駄な足掻きだ。',
      ko: 'これが…心か…',
    },
    romaji: {
      select: 'Zetsubo wo oshiete yaro.',
      special: 'Cero Oscuras.',
      ultimate: 'Tozase, Murcielago.',
      victory: 'Gomi me. Muda na agaki da.',
      ko: 'Kore ga... kokoro ka...',
    },
  },
  grimmjow: {
    fighterId: 'grimmjow',
    voiceName: 'Fenrir',
    personaStyle: 'Aggressive, feral mocking Japanese male anime rival, snarling intense shout, Tokyo Japanese',
    fallbackPitch: 0.92,
    fallbackRate: 1.2,
    lines: {
      select: 'ぶっ殺してやるよ、死神！',
      special: '軋れ、豹王！',
      ultimate: 'デスガロン！引き裂いてやる！',
      victory: 'ハッ！王は俺だ！',
      ko: 'ふざけんな…まだ終われねえ！',
    },
    romaji: {
      select: 'Bukkoroshite yaru yo, Shinigami!',
      special: 'Kishire, Pantera!',
      ultimate: 'Desgarron! Hikisaite yaru!',
      victory: 'Ha! Ou wa ore da!',
      ko: 'Fuzakenna... mada owarenee!',
    },
  },
  uryu: {
    fighterId: 'uryu',
    voiceName: 'Charon',
    personaStyle: 'Composed, precise intellectual teenage Japanese male archer, sharp confident tone, Tokyo Japanese',
    fallbackPitch: 1.06,
    fallbackRate: 1.08,
    lines: {
      select: '滅却師の誇りにかけて！',
      special: 'リヒト・レーゲン！',
      ultimate: '滅却師最終形態！貫け！',
      victory: '勝負は最初から決まっていた。',
      ko: 'くっ…計算外だ…！',
    },
    romaji: {
      select: 'Quincy no hokori ni kakete!',
      special: 'Licht Regen!',
      ultimate: 'Quincy Letzt Stil! Tsuranuke!',
      victory: 'Shobu wa saisho kara kimatte ita.',
      ko: 'Ku... keisangai da...!',
    },
  },
  orihime: {
    fighterId: 'orihime',
    voiceName: 'Zephyr',
    personaStyle: 'Warm, earnest, brave teenage Japanese anime heroine, bright sincere voice, Tokyo Japanese',
    fallbackPitch: 1.32,
    fallbackRate: 1.08,
    lines: {
      select: '私だって、みんなを護りたいの！',
      special: '三天結盾、私は拒絶する！',
      ultimate: '双天帰盾、私は拒絶する！',
      victory: 'やった！みんな無事でよかった！',
      ko: 'きゃあっ…ごめんね…！',
    },
    romaji: {
      select: 'Watashi datte, minna wo mamoritai no!',
      special: 'Santen Kesshun, watashi wa kyozetsu suru!',
      ultimate: 'Soten Kisshun, watashi wa kyozetsu suru!',
      victory: 'Yatta! Minna buji de yokatta!',
      ko: 'Kyaa... gomen ne...!',
    },
  },
  chad: {
    fighterId: 'chad',
    voiceName: 'Fenrir',
    personaStyle: 'Deep, stoic, gentle-giant Japanese male fighter, steady resonant bass voice, Tokyo Japanese',
    fallbackPitch: 0.72,
    fallbackRate: 0.96,
    lines: {
      select: '俺の拳は、仲間を護るためにある。',
      special: '巨人の右腕！エル・ディレクト！',
      ultimate: '悪魔の左腕！ラ・ムエルテ！',
      victory: '約束は果たした。',
      ko: 'ぐっ…すまない、一護…',
    },
    romaji: {
      select: 'Ore no kobushi wa, nakama wo mamoru tame ni aru.',
      special: 'Brazo Derecha de Gigante! El Directo!',
      ultimate: 'Brazo Izquierda del Diablo! La Muerte!',
      victory: 'Yakusoku wa hatashita.',
      ko: 'Gu... sumanai, Ichigo...',
    },
  },
  urahara: {
    fighterId: 'urahara',
    voiceName: 'Charon',
    personaStyle: 'Playful yet sharp cunning Japanese male anime mentor, relaxed teasing charm, Tokyo Japanese',
    fallbackPitch: 1.0,
    fallbackRate: 1.08,
    lines: {
      select: 'おっと、本気で行かせてもらいますよ？',
      special: '起きろ、紅姫！',
      ultimate: '卍解！観音開紅姫改メ！',
      victory: 'いやあ、危なかったっすね〜。',
      ko: 'おっとっと…参りましたね…',
    },
    romaji: {
      select: 'Otto, honki de ikasete moraimasu yo?',
      special: 'Okiro, Benihime!',
      ultimate: 'Bankai! Kannonbiraki Benihime Aratame!',
      victory: 'Iyaa, abunakatta ssu ne.',
      ko: 'Ottotto... mairimashita ne...',
    },
  },
  yoruichi: {
    fighterId: 'yoruichi',
    voiceName: 'Kore',
    personaStyle: 'Confident, playful, fierce athletic Japanese female martial artist, charismatic smirk, Tokyo Japanese',
    fallbackPitch: 1.04,
    fallbackRate: 1.15,
    lines: {
      select: '瞬神・夜一の速さについてこられるかな？',
      special: '瞬閧！雷鳴のごとく！',
      ultimate: '雷獣戦形、瞬閧・黒猫戦姫！',
      victory: 'ふふ、まだまだ修行が足りんのう！',
      ko: 'ちっ…やるではないか…！',
    },
    romaji: {
      select: 'Shunshin Yoruichi no hayasa ni tsuite korareru ka na?',
      special: 'Shunko! Raimei no gotoku!',
      ultimate: 'Raiju Senkei, Shunko!',
      victory: 'Fufu, madamada shugyo ga tarin nou!',
      ko: 'Chi... yaru dewa nai ka...!',
    },
  },
  yamamoto: {
    fighterId: 'yamamoto',
    voiceName: 'Fenrir',
    personaStyle: 'Thunderous, ancient, authoritative Japanese male samurai commander, deep commanding roar, Tokyo Japanese',
    fallbackPitch: 0.62,
    fallbackRate: 0.92,
    lines: {
      select: '若造め、身の程を弁えよ！',
      special: '万象一切灰燼と為せ、流刃若火！',
      ultimate: '卍解！残火の太刀！',
      victory: '千年の重み、思い知ったか。',
      ko: 'ぬうっ…見事じゃ…',
    },
    romaji: {
      select: 'Wakazo me, mi no hodo wo wakimaeyo!',
      special: 'Bansho issai kaijin to nase, Ryujin Jakka!',
      ultimate: 'Bankai! Zanka no Tachi!',
      victory: 'Sennen no omomi, omoishitta ka.',
      ko: 'Nuu... migoto ja...',
    },
  },
  shunsui: {
    fighterId: 'shunsui',
    voiceName: 'Charon',
    personaStyle: 'Laid-back, charming yet deadly mature Japanese male anime captain, easygoing warmth, Tokyo Japanese',
    fallbackPitch: 0.88,
    fallbackRate: 1.0,
    lines: {
      select: 'やれやれ、仕方ないね。遊ぼうか。',
      special: '花風紊れて花神啼き、花天狂骨！',
      ultimate: '卍解。花天狂骨枯松心中。',
      victory: 'おつかれさん。一杯どうだい？',
      ko: 'ありゃりゃ…手厳しいねぇ…',
    },
    romaji: {
      select: 'Yareyare, shikatanai ne. Asobou ka.',
      special: 'Hanakaze midarete kashin naki, Katen Kyokotsu!',
      ultimate: 'Bankai. Katen Kyokotsu Karamatsu Shinju.',
      victory: 'Otsukaresan. Ippai dou dai?',
      ko: 'Aryarya... tekibishii nee...',
    },
  },
  gin: {
    fighterId: 'gin',
    voiceName: 'Puck',
    personaStyle: 'Sly, eerie, smiling Kansai-flavored Japanese male anime trickster, playful sinister edge, Japanese',
    fallbackPitch: 1.08,
    fallbackRate: 1.12,
    lines: {
      select: 'ほな、ちょっと遊ばせてもらおか。',
      special: '射殺せ、神鎗！',
      ultimate: '卍解！神殺鎗！',
      victory: 'バイバイ。また今度な。',
      ko: 'あちゃあ…やられたわ…',
    },
    romaji: {
      select: 'Hona, chotto asobasete moraoka.',
      special: 'Ikorose, Shinso!',
      ultimate: 'Bankai! Kamishini no Yari!',
      victory: 'Bye-bye. Mata kondo na.',
      ko: 'Achaa... yarareta wa...',
    },
  },
  starrk: {
    fighterId: 'starrk',
    voiceName: 'Charon',
    personaStyle: 'Weary, cool, effortlessly strong Japanese male anime gunslinger, laid-back raspy calm, Tokyo Japanese',
    fallbackPitch: 0.86,
    fallbackRate: 0.98,
    lines: {
      select: 'めんどくせえけど、やるしかねえか。',
      special: '蹴散らせ、群狼！',
      ultimate: 'セロ・メトラジェッタ！',
      victory: '悪く思うなよ。俺は一番だからな。',
      ko: 'はぁ…もう休ませてくれよ…',
    },
    romaji: {
      select: 'Mendokusee kedo, yaru shikanee ka.',
      special: 'Kechirase, Los Lobos!',
      ultimate: 'Cero Metralleta!',
      victory: 'Waruku omou na yo. Ore wa ichiban dakara na.',
      ko: 'Haa... mou yasumasete kure yo...',
    },
  },
  nelliel: {
    fighterId: 'nelliel',
    voiceName: 'Kore',
    personaStyle: 'Noble, fierce, compassionate Japanese female anime warrior, proud resonant voice, Tokyo Japanese',
    fallbackPitch: 1.12,
    fallbackRate: 1.1,
    lines: {
      select: '戦う理由があるなら、退きません！',
      special: '謳え、羚騎士！',
      ultimate: 'ランサドール・ヴェルデ！',
      victory: 'もう、争いは終わりにしましょう。',
      ko: 'くっ…まだ負けられないのに…！',
    },
    romaji: {
      select: 'Tatakau riyu ga aru nara, hikimasen!',
      special: 'Utae, Gamuza!',
      ultimate: 'Lanzador Verde!',
      victory: 'Mou, arasoi wa owari ni shimashou.',
      ko: 'Ku... mada makerarenai no ni...!',
    },
  },
  shinji: {
    fighterId: 'shinji',
    voiceName: 'Puck',
    personaStyle: 'Cocky, cool, mischievous Kansai-style Japanese male anime leader, grinning swagger, Japanese',
    fallbackPitch: 1.02,
    fallbackRate: 1.14,
    lines: {
      select: 'さあ、逆さまの世界へようこそ！',
      special: '倒れろ、逆撫！',
      ultimate: '卍解！逆様邪八宝塞！',
      victory: 'へっ、上下も分からんようになったか？',
      ko: 'うわっ…やりすぎやろ…！',
    },
    romaji: {
      select: 'Saa, sakasama no sekai e yokoso!',
      special: 'Taorero, Sakanade!',
      ultimate: 'Bankai! Sakashima Yokoshima Happofusagari!',
      victory: 'He, joge mo wakaran you ni natta ka?',
      ko: 'Uwa... yarisugi yaro...!',
    },
  },
  mayuri: {
    fighterId: 'mayuri',
    voiceName: 'Charon',
    personaStyle: 'Eccentric, theatrical mad-scientist Japanese male anime captain, dramatic mocking cadence, Tokyo Japanese',
    fallbackPitch: 1.1,
    fallbackRate: 1.12,
    lines: {
      select: '素晴らしい被験体だネェ！',
      special: '掻き毟れ、疋殺地蔵！',
      ultimate: '卍解！金色疋殺地蔵！',
      victory: '完璧だヨ！実に興味深いデータだ！',
      ko: 'なっ…私の計算が…！',
    },
    romaji: {
      select: 'Subarashii hikentai da nee!',
      special: 'Kakimushire, Ashisogi Jizo!',
      ultimate: 'Bankai! Konjiki Ashisogi Jizo!',
      victory: 'Kanpeki da yo! Jitsu ni kyomibukai data da!',
      ko: 'Na... watashi no keisan ga...!',
    },
  },
  soifon: {
    fighterId: 'soifon',
    voiceName: 'Kore',
    personaStyle: 'Sharp, disciplined, fierce Japanese female ninja captain, swift lethal precision, Tokyo Japanese',
    fallbackPitch: 1.16,
    fallbackRate: 1.2,
    lines: {
      select: '二撃決殺。逃がさん！',
      special: '尽敵螫殺、雀蜂！',
      ultimate: '卍解！雀蜂雷公鞭！',
      victory: '遅すぎる。隠密機動を侮るな。',
      ko: 'くっ…不覚をとった…！',
    },
    romaji: {
      select: 'Nigeki Kessatsu. Nigasan!',
      special: 'Jinteki Shakusetsu, Suzumebachi!',
      ultimate: 'Bankai! Jakuho Raikoben!',
      victory: 'Ososugiru. Onmitsukido wo anadoru na.',
      ko: 'Ku... fukaku wo totta...!',
    },
  },
  unohana: {
    fighterId: 'unohana',
    voiceName: 'Zephyr',
    personaStyle: 'Serene, soft-spoken yet chillingly deadly Japanese female swordmaster, calm gentle menace, Tokyo Japanese',
    fallbackPitch: 1.02,
    fallbackRate: 0.96,
    lines: {
      select: 'さあ、剣を交えましょう。',
      special: '斬り合いを楽しみましょう。',
      ultimate: '卍解。皆尽。',
      victory: 'まだ、終わりではありませんよ。',
      ko: 'お見事…満足ですわ…',
    },
    romaji: {
      select: 'Saa, ken wo majiemashou.',
      special: 'Kiriai wo tanoshimimashou.',
      ultimate: 'Bankai. Minazuki.',
      victory: 'Mada, owari dewa arimasen yo.',
      ko: 'Omigoto... manzoku desu wa...',
    },
  },
  yhwach: {
    fighterId: 'yhwach',
    voiceName: 'Fenrir',
    personaStyle: 'Supreme, regal, apocalyptic Japanese male emperor, deep godlike booming majesty, Tokyo Japanese',
    fallbackPitch: 0.66,
    fallbackRate: 0.94,
    lines: {
      select: '全ての未来は、我が眼前にある！',
      special: '聖別！全てを奪い去ろう！',
      ultimate: '全知全能、ジ・オールマイティ！',
      victory: '絶望せよ。未来は既に書き換えた。',
      ko: '馬鹿な…この我が…未来が…！',
    },
    romaji: {
      select: 'Subete no mirai wa, waga ganzen ni aru!',
      special: 'Auswahlen! Subete wo ubaisarou!',
      ultimate: 'Zenchi Zenno, The Almighty!',
      victory: 'Zetsubo seyo. Mirai wa sude ni kakikaeta.',
      ko: 'Bakana... kono ware ga... mirai ga...!',
    },
  },
};

export function isVoiceCue(value: string): value is VoiceCue {
  return (VALID_VOICE_CUES as readonly string[]).includes(value);
}

export function getJapaneseVoiceProfile(fighterId: string): CharacterVoiceProfile | null {
  return CHARACTER_VOICES[fighterId] ?? null;
}

export function getVoiceCueStyle(profile: CharacterVoiceProfile, cue: VoiceCue): string {
  switch (cue) {
    case 'select':
      return `${profile.personaStyle}. Confident arcade fighting game character select intro line.`;
    case 'special':
      return `${profile.personaStyle}. Short, sharp, punchy anime special attack callout!`;
    case 'ultimate':
      return `${profile.personaStyle}. Dramatic, high-intensity anime Bankai / ultimate technique battle shout!`;
    case 'victory':
      return `${profile.personaStyle}. Triumphant post-battle victory line.`;
    case 'ko':
      return `${profile.personaStyle}. Dramatic pained defeat grunt and knockout exclamation.`;
  }
}
