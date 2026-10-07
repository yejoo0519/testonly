/*
 * ci-data.js 생성기.
 * 기존 guild-calculator.js 의 상수(장신구 DB·기본 스탯·젬·정령 수치·타입·속성)를 읽기 전용으로 꺼내
 * 그대로 JSON 으로 옮깁니다. 값을 손으로 옮겨 적지 않으므로 식별자와 수치가 기존 코드와 같습니다.
 * 실행: node combat-index-test/tools/build-data.cjs   (testonly-main 폴더에서)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const o = require('./original.cjs');

const g = o.guildData();
const c = o.calculatorData();

// 정령 계산기(calculator.html)는 7.0/8.0/9.0 만, 길드전 계산기는 진각까지 사용합니다.
const DATA = {
  source: 'guild-calculator.js / calculator.html (읽기 전용 추출)',
  ACC_DB: g.ACC_DB,
  IMG_PEND: g.IMG_PEND,
  ACC_TYPE_ORDER: g.ACC_TYPE_ORDER,
  ENC_ORDER: g.ENC_ORDER,
  BASE_GUILD: g.BASE,
  BASE_SINGLE: c.BASE,
  SINGLE_GRADES: Object.keys(c.BASE),
  GEM: g.GEM,
  GEM_NAME: g.GEM_NAME,
  FALLBACK_GEM_LV: g.FALLBACK_GEM_LV,
  FALLBACK_GEM_COUNT: g.FALLBACK_GEM_COUNT,
  SP_PLUS: g.SP_PLUS,
  SP_PCT: g.SP_PCT,
  SP_BONUS: g.SP_BONUS,
  SP_PRESETS: g.SP_PRESETS,
  DTYPES: g.DTYPES,
  DCOLORS: g.DCOLORS,
  SK: g.SK,
  SKEYS: g.SKEYS,
  DRAGON_CATS: g.DRAGON_CATS,
  EL_ICON: g.EL_ICON,
  EL_DOT: g.EL_DOT,
  // 기존 계산 코드에 숫자로 직접 쓰인 값 (spirit-simulator.js / guild-calculator.js 참고)
  POTION: { hp: 24, atk: 6, def: 6 },      // calcStat(base, gem, 24|6|6, ...)
  ENCHANT_PCT: 0.21,                       // acc.hp + (enc==='hp' ? .21 : 0)
  BUFF_RATE: 0.2,                          // Math.floor(count * base * .2)
  FULL_COLLECTION: { hp: 240, atk: 60, def: 60 }, // setFullCollection()
  GEM_SLOTS: 5,
};

const out = '/* 자동 생성 파일 — tools/build-data.cjs 로 다시 만들 수 있습니다. 직접 수정하지 마세요.\n' +
  ' * 출처: ' + DATA.source + '\n */\n' +
  '(function(root){\'use strict\';root.CI_DATA=Object.freeze(' + JSON.stringify(DATA) + ');})(typeof globalThis!==\'undefined\'?globalThis:this);\n';
fs.writeFileSync(path.join(__dirname, '..', 'ci-data.js'), out);
console.log('ci-data.js 생성 완료 · 장신구', DATA.ACC_DB.length, '종 · 등급', Object.keys(DATA.BASE_GUILD).join('/'));
