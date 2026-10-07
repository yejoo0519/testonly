/*
 * 기존 사이트 파일을 "읽기 전용"으로 열어 상수와 함수 원본을 꺼냅니다.
 * 기존 파일은 절대 수정하지 않습니다. (fs.readFileSync 만 사용)
 * build-data.cjs 와 verify.cjs 가 함께 사용합니다.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function between(src, startMarker, endMarker) {
  const a = src.indexOf(startMarker);
  if (a < 0) throw new Error('시작 표시를 찾지 못했습니다: ' + startMarker);
  const b = src.indexOf(endMarker, a);
  if (b < 0) throw new Error('끝 표시를 찾지 못했습니다: ' + endMarker);
  return src.slice(a, b);
}

/** `function name(` 로 시작하는 함수 원본을 중괄호 짝으로 잘라냅니다. */
function fnSource(src, name) {
  // 'async function', 기본값이 있는 매개변수(onProgress=()=>{}) 도 처리
  const re = new RegExp('(?:async\\s+)?function\\s+' + name + '\\s*\\(');
  const m = re.exec(src);
  if (!m) throw new Error('함수를 찾지 못했습니다: ' + name);
  let i = m.index + m[0].length - 1, depth = 0;
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === '(') depth++;
    else if (c === ')') { depth--; if (depth === 0) break; }
  }
  i = src.indexOf('{', i); depth = 0;
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return src.slice(m.index, i + 1); }
  }
  throw new Error('함수 끝을 찾지 못했습니다: ' + name);
}

function stubContext(extra) {
  return vm.createContext(Object.assign({
    DV1_DRAGON_VIEWS: { imageNumbers: () => ({}), allowed: () => ({}), savedNameMap: () => ({}) },
    location: { pathname: '/pvp.html' },
    window: {}, globalThis: {}, console,
  }, extra || {}));
}

/** guild-calculator.js 의 데이터 상수 (실행 없이 상수 구간만 평가) */
function guildData() {
  const src = read('guild-calculator.js');
  const head = between(src, 'const TEM_BASE', '// 상태 관리');
  const el = between(src, 'const EL_ICON', 'const EL_IMG_BASE');
  const ctx = stubContext();
  return vm.runInContext(head + '\n' + el + '\n;({ACC_DB,IMG_PEND,ACC_TYPE_ORDER,ENC_ORDER,BASE,GEM,GEM_NAME,FALLBACK_GEM_LV,FALLBACK_GEM_COUNT,SP_PLUS,SP_PCT,SP_BONUS,SP_PRESETS,DTYPES,DCOLORS,SK,SKEYS,DRAGON_CATS,EL_ICON,EL_DOT})', ctx);
}

/** calculator.html(정령 계산기) 의 데이터 상수 */
function calculatorData() {
  const html = read('calculator.html');
  const head = between(html, 'const TEM_BASE', '// 상태 관리');
  const ctx = stubContext();
  return vm.runInContext(head + '\n;({ACC_DB,IMG_PEND,BASE,GEM,GEM_NAME,FALLBACK_GEM_LV,FALLBACK_GEM_COUNT,SP_PLUS,SP_PCT,SP_BONUS,SP_PRESETS,DTYPES,SKEYS})', ctx);
}

/** 기존 계산 함수 원본을 그대로 실행 가능한 형태로 돌려줍니다. */
function guildFunctions(S) {
  const src = read('guild-calculator.js');
  const head = between(src, 'const TEM_BASE', '// 상태 관리');
  const names = ['calcStat', 'procSpiritFrom', 'calcPendPct', 'getPends', 'genAllocs', 'buildPool',
    'receivesWeeklyEffect', 'getDragonBuffCounts', 'getDragonDebuffCounts', 'normalizeDragonCards'];
  const intLine = /const INT=x=>Math\.floor\(x\+1e-9\);/.exec(src)[0];
  const body = head + '\n' + intLine + '\n' + names.map(n => fnSource(src, n)).join('\n') +
    '\n;({calcStat,procSpiritFrom,calcPendPct,getPends,genAllocs,buildPool,getDragonBuffCounts,getDragonDebuffCounts,normalizeDragonCards,BASE,GEM,INT})';
  const ctx = stubContext({ S });
  return vm.runInContext(body, ctx);
}

function calculatorFunctions(S) {
  const html = read('calculator.html');
  const head = between(html, 'const TEM_BASE', '// 상태 관리');
  const names = ['calcStat', 'procSpirit', 'getBufCombos', 'getPends', 'calcPendPct', 'genAllocs', 'buildPool'];
  const intLine = /const INT=x=>Math\.floor\(x\+1e-9\);/.exec(html)[0];
  const body = head + '\n' + intLine + '\n' + names.map(n => fnSource(html, n)).join('\n') +
    '\n;({calcStat,procSpirit,getBufCombos,getPends,calcPendPct,genAllocs,buildPool,BASE,GEM,INT})';
  const ctx = stubContext({ S });
  return vm.runInContext(body, ctx);
}

/** spirit-simulator.js 의 핵심 반복문(버프 가산, 인챈트 +21%, 포션 24/6/6) 원문을 확인용으로 반환 */
function spiritSimulatorSource() { return read('spirit-simulator.js'); }
function guildSource() { return read('guild-calculator.js'); }

module.exports = { ROOT, read, fnSource, guildData, calculatorData, guildFunctions, calculatorFunctions, spiritSimulatorSource, guildSource };
