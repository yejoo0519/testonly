/*
 * 전투 지수 테스트 계산기 검증 스크립트 (Node 18+)
 * 실행: testonly-main 폴더에서  node combat-index-test/tools/verify.cjs
 *
 * 기존 사이트 파일은 읽기만 합니다. 기존 계산 함수는 원문을 그대로 꺼내 실행해 비교합니다.
 *  1. 데이터 식별자·수치가 기존 코드와 같은지
 *  2. calcStat(버림·적용 순서) 원문이 같은지 + 무작위 입력 수치 비교
 *  3. 단일 모드: 기존 정령 계산기 방식의 전체 탐색 결과와 최적값·TOP10·스탯이 같은지
 *  4. 3인조: 작은 목록에서 단순 전체 탐색(기존 길드전 함수 사용)과 최적값이 같은지
 *  5. 3인조: 장신구·펜던트 중복, 젬 수량 초과가 없는지 (큰 입력 다수)
 *  6. 3인조: 기존 길드전 계산기(doSimDeck, 근사)보다 낮은 결과가 나오지 않는지
 *  7. +21 이 전투 지수 계산에만 쓰이는지
 */
'use strict';
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const o = require('./original.cjs');
require(path.join(__dirname, '..', 'ci-data.js'));
const { CIEngine: E } = require(path.join(__dirname, '..', 'ci-engine.js'));
const D = globalThis.CI_DATA;

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; console.log('  ✗ ' + msg); } }
function section(t) { console.log('\n■ ' + t); }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// 재현 가능한 난수
let seed = 20261002;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = arr => arr[Math.floor(rnd() * arr.length)];

// ───────────────────────── 1. 데이터 ─────────────────────────
section('1. 데이터 식별자·수치');
const G = o.guildData(), C = o.calculatorData();
ok(same(D.ACC_DB, G.ACC_DB), 'ACC_DB 가 길드전 계산기와 다름');
ok(same(D.ACC_DB, C.ACC_DB), 'ACC_DB 가 정령 계산기와 다름');
ok(same(D.BASE_GUILD, G.BASE), '길드전 BASE 다름');
ok(same(D.BASE_SINGLE, C.BASE), '정령 계산기 BASE 다름');
for (const k of ['GEM', 'GEM_NAME', 'SP_PLUS', 'SP_PCT', 'SP_BONUS', 'SP_PRESETS', 'DTYPES', 'SKEYS', 'IMG_PEND', 'FALLBACK_GEM_LV', 'FALLBACK_GEM_COUNT'])
  ok(same(D[k], G[k]) && same(D[k], C[k]), k + ' 다름');
ok(same(D.DRAGON_CATS, G.DRAGON_CATS), 'DRAGON_CATS 다름');
const simSrc = o.spiritSimulatorSource(), guildSrc = o.guildSource();
ok(simSrc.includes("calcStat(base.hp,h,24,acc.hp+(enc==='hp'?.21:0)") && simSrc.includes("calcStat(base.atk,a,6,") && simSrc.includes("calcStat(base.def,d,6,"), '정령 계산기 포션 24/6/6·인챈트 .21 확인 실패');
ok(simSrc.includes('Math.floor(buf.h*base.hp*.2)'), '정령 계산기 버프 floor(단계×기본×0.2) 확인 실패');
ok(guildSrc.includes("const aH=acc.hp+(enc==='hp'?.21:0);") && guildSrc.includes('calcStat(bh,gH,24,aH,'), '길드전 포션·인챈트 확인 실패');
ok(guildSrc.includes('const bufH=Math.floor(buff.hp*bh*.2);') && guildSrc.includes('const netBufH=bufH-debufH'), '길드전 버프/디버프 확인 실패');
ok(guildSrc.includes('S.coll={hp:240,atk:60,def:60}'), '풀컬렉션 값 확인 실패');
ok(D.POTION.hp === 24 && D.POTION.atk === 6 && D.POTION.def === 6 && D.ENCHANT_PCT === 0.21 && D.BUFF_RATE === 0.2, '상수 다름');
// 계산기 폴더 안 site-files 복사본이 사이트 원본과 같은지 (원본이 있을 때)
for (const f of ['ui.css', 'theme-dark.css', 'dragons.js', 'cham-rules.js', 'dragon-views.js']) {
  const orig = path.join(o.ROOT, f), copy = path.join(__dirname, '..', 'site-files', f);
  ok(fs.existsSync(copy), 'site-files/' + f + ' 없음');
  if (fs.existsSync(orig) && fs.existsSync(copy)) ok(fs.readFileSync(orig).equals(fs.readFileSync(copy)), 'site-files/' + f + ' 가 사이트 원본과 다름 (사이트가 갱신됐으면 복사본도 바꿔 주세요)');
}
console.log('  데이터 확인 끝 (site-files 복사본 = 사이트 원본)');

// ───────────────────────── 2. calcStat ─────────────────────────
section('2. 스탯 공식(버림·적용 순서)');
const norm = s => s.replace(/\s+/g, '');
const engSrc = fs.readFileSync(path.join(__dirname, '..', 'ci-engine.js'), 'utf8');
const origCalc = norm(o.fnSource(guildSrc, 'calcStat'));
const origCalc2 = norm(o.fnSource(o.read('calculator.html'), 'calcStat'));
const engCalc = norm(o.fnSource(engSrc, 'calcStat'));
ok(origCalc === origCalc2, '길드전/정령 calcStat 원문이 서로 다름');
ok(engCalc === origCalc, 'calcStat 원문이 기존과 다름\n    기존: ' + origCalc + '\n    새것: ' + engCalc);
ok(engSrc.includes('const INT = x => Math.floor(x + 1e-9);'), 'INT 정의 다름');
const GF = o.guildFunctions({});
let diff = 0;
for (let i = 0; i < 200000; i++) {
  const args = [ri(100, 1500), ri(0, 900), pick([24, 6]), pick([0, .06, .1, .14, .2, .31, .35, .41]), pick([0, .24, .28, .4, .52, .64, .68, .92]), pick([0, .01, .06, .12, .18, .11, .17]), pick([0, 54, 120, 216, 480, 534]), pick([0, 10, 40]), ri(0, 240), ri(-400, 600)];
  if (GF.calcStat(...args) !== E.calcStat(...args)) diff++;
}
ok(diff === 0, 'calcStat 무작위 비교 불일치 ' + diff + '건');
console.log('  무작위 200,000건 비교 · 불일치 ' + diff + '건');

// ───────────────────────── 공통: 무작위 입력 ─────────────────────────
const ACC_NAMES = D.ACC_DB.map(a => a.n);
const STAT_ACCS = ACC_NAMES.filter(n => !n.startsWith('빛뿔'));
function randSpirit() {
  const opts = [0, 1, 2, 3].map(() => rnd() < 0.08 ? { stat: '', type: '' } : { stat: pick(['hp', 'atk', 'def']), type: pick(['%', '%', '+']) });
  return { opts, bonus: pick(['', 'hp', 'atk', 'def']) };
}
function randPend() {
  const type = pick(['태양', '태양', '달', '별']);
  const n = E.pendSlots(type);
  return { type, options: Array.from({ length: n }, () => ({ stat: pick(['hp', 'atk', 'def']), val: ri(1, 6) })) };
}
function randGems(maxEach, levels) {
  const g = { hp: { 37: 0, 38: 0, 39: 0, 40: 0 }, atk: { 37: 0, 38: 0, 39: 0, 40: 0 }, def: { 37: 0, 38: 0, 39: 0, 40: 0 } };
  for (const s of ['hp', 'atk', 'def']) for (const lv of levels || [37, 38, 39, 40]) if (rnd() < 0.55) g[s][lv] = ri(0, maxEach);
  return g;
}
function randAccCards(n, pool) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ name: pick(pool || STAT_ACCS), enchant: pick(['none', 'hp', 'atk', 'def']) });
  if (rnd() < 0.5 && out.length) out.push({ ...out[0] }); // 같은 장신구 2개
  return out;
}

// ───────────────────────── 3. 단일 모드 ─────────────────────────
section('3. 단일 모드: 기존 정령 계산기 방식 전체 탐색과 비교');
const singleS = {};
const CF = o.calculatorFunctions(singleS);
let singleCases = 0, singleSettings = 0;
for (let t = 0; t < 40; t++) {
  const st = {
    accCards: randAccCards(ri(1, 6), rnd() < 0.2 ? ACC_NAMES : STAT_ACCS),
    gems: randGems(ri(1, 6)),
    pendants: Array.from({ length: ri(0, 4) }, randPend),
    spirit: { level: 1, maxLvl: false, ...randSpirit() },
    coll: { hp: ri(0, 240), atk: ri(0, 60), def: ri(0, 60) },
  };
  Object.keys(singleS).forEach(k => delete singleS[k]); Object.assign(singleS, st);
  const grade = pick(['7.0', '8.0', '9.0']);
  const encMode = pick(['fixed', 'infinite']);
  const excSun = rnd() < 0.3;
  const bufMode = rnd() < 0.7 ? 'auto' : 'manual';
  const buffs = bufMode === 'auto' ? CF.getBufCombos(ri(0, 2)) : (() => { const h = ri(0, 2), a = ri(0, 2 - h), d = ri(0, 2 - h - a); return [{ h, a, d, w: 1, label: 'manual' }]; })();

  // ---- 기존 방식 전체 탐색 (spirit-simulator.js calculate() 와 같은 반복) ----
  const seen = new Set();
  const accs = st.accCards.map(c => { const a = C.ACC_DB.find(a => a.n === c.name); return a ? { ...a, enc: c.enchant || 'none' } : null; }).filter(a => {
    if (!a) return false; const k = a.n + '|' + (encMode === 'fixed' ? a.enc : 'any'); if (seen.has(k)) return false; seen.add(k); return true;
  });
  const sp = CF.procSpirit(), coll = st.coll;
  const pool = CF.buildPool(), allocs = CF.genAllocs(pool, 5);
  const pends = CF.getPends(excSun);
  const brute = new Map(); // group -> {maxBV, maxCI, perSetting: Map}
  for (const dt of D.DTYPES) {
    const base = C.BASE[grade][dt];
    for (let bi = 0; bi < buffs.length; bi++) {
      const buf = buffs[bi];
      const add = { h: Math.floor(buf.h * base.hp * .2), a: Math.floor(buf.a * base.atk * .2), d: Math.floor(buf.d * base.def * .2) };
      const g = { maxBV: -1, maxCI: -1, per: new Map() };
      for (const acc of accs) for (const enc of encMode === 'infinite' ? ['hp', 'atk', 'def'] : [acc.enc]) for (const pend of pends) {
        const pp = CF.calcPendPct(pend);
        for (const al of allocs) {
          let h = 0, a = 0, d = 0, nH = 0, nA = 0, nD = 0;
          al.forEach((k, i) => { h += k * pool[i].h; a += k * pool[i].a; d += k * pool[i].d; if (pool[i].s === 'hp') nH += k; else if (pool[i].s === 'atk') nA += k; else nD += k; });
          const fH = CF.calcStat(base.hp, h, 24, acc.hp + (enc === 'hp' ? .21 : 0), sp.pct.hp, pp.pH, sp.plus.hp, sp.bonus.hp, coll.hp, add.h);
          const fA = CF.calcStat(base.atk, a, 6, acc.atk + (enc === 'atk' ? .21 : 0), sp.pct.atk, pp.pA, sp.plus.atk, sp.bonus.atk, coll.atk, add.a);
          const fD = CF.calcStat(base.def, d, 6, acc.def + (enc === 'def' ? .21 : 0), sp.pct.def, pp.pD, sp.plus.def, sp.bonus.def, coll.def, add.d);
          const bv = fH * fA * fD, ci = fH * fA * (fD + 21);
          singleSettings++;
          if (bv > g.maxBV) g.maxBV = bv;
          if (ci > g.maxCI) g.maxCI = ci;
          const key = acc.n + '|' + enc + '|' + E.pendSignature(pend) + '|' + nH + nA + nD;
          const cur = g.per.get(key);
          if (!cur) g.per.set(key, { bv, ci }); else { if (bv > cur.bv) cur.bv = bv; if (ci > cur.ci) cur.ci = ci; }
        }
      }
      brute.set(dt + '#' + bi, g);
    }
  }
  // ---- 새 엔진 ----
  const P = E.buildSingleProblem({ grade, buffs, spirit: st.spirit, coll: st.coll, accCards: st.accCards, encMode, pendants: st.pendants, excSun, gems: st.gems }, D);
  const R = E.runSync({ kind: 'single', problem: P });
  for (const g of R.groups) {
    const b = brute.get(g.dt + '#' + g.bufIdx);
    ok(g.topBV[0].bv === b.maxBV, `단일 #${t} ${g.dt} 비밸 최적 불일치 ${g.topBV[0].bv} vs ${b.maxBV}`);
    ok(g.topCI[0].ci === b.maxCI, `단일 #${t} ${g.dt} 전투지수 최적 불일치 ${g.topCI[0].ci} vs ${b.maxCI}`);
    const perBV = [...b.per.values()].map(x => x.bv).sort((x, y) => y - x).slice(0, 10);
    const perCI = [...b.per.values()].map(x => x.ci).sort((x, y) => y - x).slice(0, 10);
    ok(same(g.topBV.map(r => r.bv), perBV), `단일 #${t} ${g.dt} 비밸 TOP10 값 불일치`);
    ok(same(g.topCI.map(r => r.ci), perCI), `단일 #${t} ${g.dt} 전투지수 TOP10 값 불일치`);
    // 각 추천 행의 스탯을 기존 calcStat 으로 다시 계산
    const base = C.BASE[grade][g.dt], buf = buffs[g.bufIdx];
    for (const r of [...g.topBV, ...g.topCI]) {
      const acc = P.accClasses[r.ai], pc = P.pendClasses[r.pi];
      const pp = CF.calcPendPct(pc.pend);
      const gemSum = si => r.gems[si].reduce((s, n, lv) => s + n * D.GEM[[36, 37, 38, 39, 40][lv]][['hp', 'atk', 'def'][si]], 0);
      ok(r.gems.every(c => c[1] + c[2] + c[3] + c[4] + c[0] >= 0) && r.gems.reduce((s, c) => s + c.reduce((x, y) => x + y, 0), 0) === 5, '젬 5칸 아님');
      for (const [si, s] of [[0, 'hp'], [1, 'atk'], [2, 'def']]) for (let lv = 1; lv <= 4; lv++) ok(r.gems[si][lv] <= (st.gems[s][35 + lv + 1] || 0), '단일 젬 보유 수량 초과');
      const fH = CF.calcStat(base.hp, gemSum(0), 24, acc.pct.hp + (r.enc === 'hp' ? .21 : 0), sp.pct.hp, pp.pH, sp.plus.hp, sp.bonus.hp, coll.hp, Math.floor(buf.h * base.hp * .2));
      const fA = CF.calcStat(base.atk, gemSum(1), 6, acc.pct.atk + (r.enc === 'atk' ? .21 : 0), sp.pct.atk, pp.pA, sp.plus.atk, sp.bonus.atk, coll.atk, Math.floor(buf.a * base.atk * .2));
      const fD = CF.calcStat(base.def, gemSum(2), 6, acc.pct.def + (r.enc === 'def' ? .21 : 0), sp.pct.def, pp.pD, sp.plus.def, sp.bonus.def, coll.def, Math.floor(buf.d * base.def * .2));
      ok(fH === r.fH && fA === r.fA && fD === r.fD, `단일 스탯 불일치 ${[fH, fA, fD]} vs ${[r.fH, r.fA, r.fD]}`);
      ok(r.bv === fH * fA * fD && r.ci === fH * fA * (fD + 21), '단일 지수 계산 불일치');
    }
  }
  singleCases++;
}
console.log(`  무작위 ${singleCases}건 · 기존 방식으로 ${singleSettings.toLocaleString()}개 세팅 전체 탐색과 비교`);

// ───────────────────────── 4~6. 3인조 ─────────────────────────
const guildS = {};
const GFx = o.guildFunctions(guildS);
function randDragon(i) {
  const dtype = pick(D.DTYPES), attr = pick(D.DRAGON_CATS), growth = pick(['강림(축복)', '강림', '진각']);
  const grade = growth === '진각' ? '진각' : pick(['7.0', '8.0', '9.0']);
  return { name: 'T' + i, attr, dtype, growth, grade, ...randSpirit() };
}
function randBuffs() {
  return {
    buff: { attr: pick(D.DRAGON_CATS), type: pick(D.DTYPES), stat1: pick(['hp', 'atk', 'def']), stat2: pick(['hp', 'atk', 'def']) },
    debuff: { attr: pick(D.DRAGON_CATS), type: pick(D.DTYPES), stat1: pick(['hp', 'atk', 'def']), stat2: pick(['hp', 'atk', 'def']) },
  };
}
/** 기존 길드전 함수로 드래곤 한 마리의 모든 선택지 값 (doSimDeck 의 계산식 그대로, 젬 0~5개 모두) */
function guildOptions(dragon, encMode, excSun, partial) {
  const ownedAcc = guildS.accCards.map((c, i) => ({ ...G.ACC_DB.find(a => a.n === c.name), _accId: i, _enc: encMode === 'infinite' ? 'none' : c.enchant })).filter(a => a.n);
  const pool = GFx.buildPool(), allocs = GFx.genAllocs(pool, 5, !!partial), pends = GFx.getPends(excSun);
  const { plus: sP, pct: sPct, bonus: sB } = GFx.procSpiritFrom(dragon);
  const bs = G.BASE[dragon.grade][dragon.dtype], bh = bs.hp, ba = bs.atk, bd = bs.def;
  const buff = GFx.getDragonBuffCounts(dragon), debuff = GFx.getDragonDebuffCounts(dragon);
  const nH = Math.floor(buff.hp * bh * .2) - Math.floor(debuff.hp * bh * .2);
  const nA = Math.floor(buff.atk * ba * .2) - Math.floor(debuff.atk * ba * .2);
  const nD = Math.floor(buff.def * bd * .2) - Math.floor(debuff.def * bd * .2);
  const coll = guildS.coll, out = [];
  for (const acc of ownedAcc) for (const enc of encMode === 'infinite' ? ['hp', 'atk', 'def'] : [acc._enc || 'none']) {
    const aH = acc.hp + (enc === 'hp' ? .21 : 0), aA = acc.atk + (enc === 'atk' ? .21 : 0), aD = acc.def + (enc === 'def' ? .21 : 0);
    for (const pend of pends) {
      const { pH, pA, pD } = GFx.calcPendPct(pend);
      for (const alloc of allocs) {
        let gH = 0, gA = 0, gD = 0;
        for (let i = 0; i < alloc.length; i++) { gH += alloc[i] * pool[i].h; gA += alloc[i] * pool[i].a; gD += alloc[i] * pool[i].d; }
        const fH = GFx.calcStat(bh, gH, 24, aH, sPct.hp, pH, sP.hp, sB.hp, coll.hp, nH);
        const fA = GFx.calcStat(ba, gA, 6, aA, sPct.atk, pA, sP.atk, sB.atk, coll.atk, nA);
        const fD = GFx.calcStat(bd, gD, 6, aD, sPct.def, pD, sP.def, sB.def, coll.def, nD);
        out.push({ accId: acc._accId, pendId: pend ? pend._pendId : -1, alloc, bv: fH * fA * fD, ci: fH * fA * (fD + 21) });
      }
    }
  }
  return { out, pool };
}
/** 단순 전체 탐색: 세 마리 선택지의 모든 조합 × 중복·수량 확인 */
function bruteTeam(dragons, encMode, excSun, metric, partial) {
  const sets = dragons.map(d => guildOptions(d, encMode, excSun, partial));
  const pool = sets[0].pool, P0 = sets[0].out, P1 = sets[1].out, P2 = sets[2].out;
  const cap = pool.map(p => p.cnt);
  let best = -1, count = 0;
  for (const a of P0) for (const b of P1) {
    if (a.accId === b.accId || (a.pendId >= 0 && a.pendId === b.pendId)) continue;
    let okAB = true;
    for (let i = 0; i < cap.length; i++) if (a.alloc[i] + b.alloc[i] > cap[i]) { okAB = false; break; }
    if (!okAB) continue;
    const vab = a[metric] + b[metric];
    for (const c of P2) {
      count++;
      if (c.accId === a.accId || c.accId === b.accId) continue;
      if (c.pendId >= 0 && (c.pendId === a.pendId || c.pendId === b.pendId)) continue;
      let fit = true;
      for (let i = 0; i < cap.length; i++) if (a.alloc[i] + b.alloc[i] + c.alloc[i] > cap[i]) { fit = false; break; }
      if (!fit) continue;
      const v = vab + c[metric];
      if (v > best) best = v;
    }
  }
  return { best, count, sizes: [P0.length, P1.length, P2.length] };
}
/** 엔진 결과가 실제로 가능한지 + 스탯이 기존 함수와 같은지 */
function checkTeamResult(R, st, dragons, metric, tag) {
  const accCount = new Map(), pendCount = new Map();
  st.accCards.forEach(c => { if (!D.ACC_DB.find(a => a.n === c.name)) return; const k = st.encMode === 'fixed' ? c.name + '|' + (['hp', 'atk', 'def'].includes(c.enchant) ? c.enchant : 'none') : c.name; accCount.set(k, (accCount.get(k) || 0) + 1); });
  st.pendants.forEach(p => { if (st.excSun && p.type === '태양') return; const k = E.pendSignature(p); pendCount.set(k, (pendCount.get(k) || 0) + 1); });
  const useA = new Map(), useP = new Map(), useG = { hp: [0, 0, 0, 0, 0], atk: [0, 0, 0, 0, 0], def: [0, 0, 0, 0, 0] };
  let total = 0;
  R.picks.forEach((p, d) => {
    useA.set(p.accKey, (useA.get(p.accKey) || 0) + 1);
    if (p.pendKey !== 'none') useP.set(p.pendKey, (useP.get(p.pendKey) || 0) + 1);
    ['hp', 'atk', 'def'].forEach((s, si) => p.gems[si].forEach((n, lv) => { useG[s][lv] += n; }));
    ok(p.gems.reduce((s, c) => s + c.reduce((x, y) => x + y, 0), 0) === 5, tag + ' 젬 5칸 아님');
    // 기존 길드전 함수로 같은 선택의 스탯을 다시 계산
    const dragon = dragons[d];
    const { plus: sP, pct: sPct, bonus: sB } = GFx.procSpiritFrom(dragon);
    const bs = G.BASE[dragon.grade][dragon.dtype];
    const buff = GFx.getDragonBuffCounts(dragon), debuff = GFx.getDragonDebuffCounts(dragon);
    const acc = G.ACC_DB.find(a => a.n === p.accName);
    const pend = p.pend ? { type: p.pend.type, options: p.pend.options } : null;
    const pp = GFx.calcPendPct(pend);
    const gsum = si => p.gems[si].reduce((s, n, lv) => s + n * G.GEM[[36, 37, 38, 39, 40][lv]][['hp', 'atk', 'def'][si]], 0);
    const nb = k => Math.floor(buff[k] * bs[k] * .2) - Math.floor(debuff[k] * bs[k] * .2);
    const fH = GFx.calcStat(bs.hp, gsum(0), 24, acc.hp + (p.enc === 'hp' ? .21 : 0), sPct.hp, pp.pH, sP.hp, sB.hp, guildS.coll.hp, nb('hp'));
    const fA = GFx.calcStat(bs.atk, gsum(1), 6, acc.atk + (p.enc === 'atk' ? .21 : 0), sPct.atk, pp.pA, sP.atk, sB.atk, guildS.coll.atk, nb('atk'));
    const fD = GFx.calcStat(bs.def, gsum(2), 6, acc.def + (p.enc === 'def' ? .21 : 0), sPct.def, pp.pD, sP.def, sB.def, guildS.coll.def, nb('def'));
    ok(fH === p.fH && fA === p.fA && fD === p.fD, `${tag} 스탯 불일치 ${[fH, fA, fD]} vs ${[p.fH, p.fA, p.fD]}`);
    ok(p.bv === fH * fA * fD && p.ci === fH * fA * (fD + 21), tag + ' 지수 계산 불일치');
    total += metric === 'ci' ? p.ci : p.bv;
  });
  ok(total === R.value, tag + ' 합계 불일치');
  for (const [k, n] of useA) ok(n <= (accCount.get(k) || 0), `${tag} 장신구 중복 사용 ${k} ${n}/${accCount.get(k) || 0}`);
  for (const [k, n] of useP) ok(n <= (pendCount.get(k) || 0), `${tag} 펜던트 중복 사용 ${k} ${n}/${pendCount.get(k) || 0}`);
  for (const s of ['hp', 'atk', 'def']) for (let lv = 1; lv <= 4; lv++) ok(useG[s][lv] <= (st.gems[s][36 + lv] || 0), `${tag} 젬 수량 초과 ${s}${36 + lv} ${useG[s][lv]}/${st.gems[s][36 + lv] || 0}`);
}

section('4. 3인조: 작은 장비 목록에서 단순 전체 탐색과 비교');
let bruteCases = 0, bruteCombos = 0;
const t4 = Date.now();
// 유형: 0 고정 인챈트+펜던트 · 1 젬 0~5개(덜 채우기 포함) · 2 인챈트 자유 · 3 같은 장신구/펜던트 2개씩
for (let t = 0; t < 20; t++) {
  const kind = t % 4;
  const encMode = kind === 2 ? 'infinite' : 'fixed';
  const partial = kind === 1;
  const gems = { hp: { 37: 0, 38: 0, 39: 0, 40: 0 }, atk: { 37: 0, 38: 0, 39: 0, 40: 0 }, def: { 37: 0, 38: 0, 39: 0, 40: 0 } };
  // 젬 경쟁이 생기도록 높은 젬을 조금만 보유
  const types = kind === 1 ? ri(1, 2) : 1;
  for (let k = 0; k < types; k++) gems[pick(['hp', 'atk', 'def'])][pick([38, 39, 40])] = ri(1, 6);
  const accCards = [0, 1, 2].map(() => ({ name: pick(STAT_ACCS), enchant: pick(['none', 'hp', 'atk', 'def']) }));
  let pendants = [];
  if (kind === 0) pendants = Array.from({ length: ri(0, 2) }, randPend);
  if (kind === 3) { accCards.push({ ...accCards[0] }); const p = randPend(); pendants = [p, JSON.parse(JSON.stringify(p))]; }
  const st = { accCards, gems, pendants, coll: { hp: ri(0, 240), atk: ri(0, 60), def: ri(0, 60) }, encMode, excSun: kind === 0 && rnd() < 0.3, settingBuffs: randBuffs() };
  Object.keys(guildS).forEach(k => delete guildS[k]); Object.assign(guildS, st);
  const dragons = [0, 1, 2].map(randDragon);
  const P = E.buildTeamProblem({ ...st, dragons }, D);
  const R = E.runSync({ kind: 'team', problem: P });
  for (const metric of ['bv', 'ci']) {
    const b = bruteTeam(dragons, encMode, st.excSun, metric, partial);
    bruteCombos += b.count;
    ok(R[metric].exact, `3인조 소형 #${t} ${metric} 정확 탐색 미완료`);
    ok(R[metric].value === b.best, `3인조 소형 #${t} ${metric} 최적 불일치 엔진 ${R[metric].value} vs 전체탐색 ${b.best} (선택지 ${b.sizes})`);
    checkTeamResult(R[metric], st, dragons, metric, `3인조 소형 #${t} ${metric}`);
  }
  bruteCases++;
}
console.log(`  ${bruteCases}건 × (비밸·전투지수) · 전체 탐색 조합 ${bruteCombos.toLocaleString()}개 · ${((Date.now() - t4) / 1000).toFixed(1)}초`);

section('5. 3인조: 큰 입력에서 중복·수량·스탯 검사');
let bigCases = 0, bigMs = 0, notExact = 0, maxMs = 0;
for (let t = 0; t < 40; t++) {
  const encMode = pick(['fixed', 'infinite']);
  const st = {
    accCards: randAccCards(t < 30 ? ri(5, 25) : ri(30, 45)), gems: randGems(ri(2, 12)), pendants: Array.from({ length: t < 30 ? ri(0, 14) : ri(20, 35) }, randPend),
    coll: { hp: 240, atk: 60, def: 60 }, encMode, excSun: rnd() < 0.2, settingBuffs: randBuffs(), timeLimitMs: 20000,
  };
  Object.keys(guildS).forEach(k => delete guildS[k]); Object.assign(guildS, st);
  const dragons = [0, 1, 2].map(randDragon);
  const P = E.buildTeamProblem({ ...st, dragons }, D);
  const t0 = Date.now();
  const R = E.runSync({ kind: 'team', problem: P });
  bigMs += Date.now() - t0; maxMs = Math.max(maxMs, Date.now() - t0);
  for (const metric of ['bv', 'ci']) {
    if (!R[metric].exact) notExact++;
    ok(R[metric].value >= R[metric].greedyValue, '탐욕 해보다 낮음');
    checkTeamResult(R[metric], st, dragons, metric, `3인조 대형 #${t} ${metric}`);
  }
  bigCases++;
}
console.log(`  ${bigCases}건 (장신구 최대 45개·펜던트 최대 35개) · 평균 ${(bigMs / bigCases / 1000).toFixed(2)}초 · 최장 ${(maxMs / 1000).toFixed(2)}초 · 정확 보장 못 한 경우 ${notExact}건`);
ok(notExact === 0, '시간 안에 정확 탐색을 끝내지 못한 경우가 있음');

(async () => {
section('6. 3인조: 기존 길드전 계산기(doSimDeck, 후보 제한 근사)와 비교');
{
  const src = guildSrc;
  const head = src.slice(src.indexOf('const TEM_BASE'), src.indexOf('// 상태 관리'));
  const names = ['calcStat', 'procSpiritFrom', 'calcPendPct', 'getPends', 'genAllocs', 'buildPool', 'getDragonBuffCounts', 'getDragonDebuffCounts',
    'doSimDeck', 'deckOptionsCompatible', 'deckCanAdd', 'findBestDeck', 'getBaselineGemLv', 'buildBaselineGemPool', 'allocRawToItems', 'compressGemItems',
    'applyGemItems', 'getUpgradeGemTokens', 'applyBestGemUpgrades', 'optKey', 'mergeOptionGroups'];
  const body = head + '\nconst INT=x=>Math.floor(x+1e-9);\n' + names.map(n => o.fnSource(src, n)).join('\n') + '\n;({doSimDeck})';
  const S2 = {};
  let encModeNow = 'infinite';
  const ctx = vm.createContext({
    DV1_DRAGON_VIEWS: { imageNumbers: () => ({}), allowed: () => ({}) }, location: { pathname: '/pvp.html' }, window: {}, console, S: S2,
    document: { querySelector: () => ({ value: encModeNow }) },
    // 사이트 버전에 따라 doSimDeck 이 async 이고 진행 표시용 함수를 씁니다
    setTimeout, performance, CalcProgress: { yield: () => Promise.resolve() },
  });
  const { doSimDeck } = vm.runInContext(body, ctx);
  let better = 0, equal = 0, cases = 0, maxGain = 0;
  for (let t = 0; t < 25; t++) {
    const encMode = pick(['fixed', 'infinite']); encModeNow = encMode;
    const st = {
      accCards: randAccCards(ri(4, 18)), gems: randGems(ri(2, 10)), pendants: Array.from({ length: ri(0, 10) }, randPend),
      coll: { hp: 240, atk: 60, def: 60 }, encMode, excSun: false, settingBuffs: randBuffs(),
    };
    Object.keys(S2).forEach(k => delete S2[k]); Object.assign(S2, st);
    Object.keys(guildS).forEach(k => delete guildS[k]); Object.assign(guildS, st);
    const dragons = [0, 1, 2].map(randDragon);
    const ownedAcc = st.accCards.map((c, i) => ({ ...G.ACC_DB.find(a => a.n === c.name), _accId: i, _enc: encMode === 'infinite' ? 'none' : c.enchant })).filter(a => a.n);
    const deck = await doSimDeck(ownedAcc, dragons.map(d => ({ ...d })), false);
    const old = deck.reduce((s, r) => s + r.bv, 0);
    const R = E.runSync({ kind: 'team', problem: E.buildTeamProblem({ ...st, dragons }, D) });
    ok(R.bv.value >= old, `기존 근사 결과가 더 높음?! #${t} ${old} > ${R.bv.value}`);
    if (R.bv.value > old) { better++; maxGain = Math.max(maxGain, (R.bv.value - old) / old); } else equal++;
    cases++;
  }
  console.log(`  ${cases}건 · 새 정확 탐색이 더 높은 경우 ${better}건 (최대 +${(maxGain * 100).toFixed(2)}%) · 같은 경우 ${equal}건 · 기존이 더 높은 경우 0건이어야 함`);
}

// ───────────────────────── 7. +21 ─────────────────────────
section('7. +21 은 전투 지수 계산에만');
{
  const lines = engSrc.split('\n').filter(l => /\b21\b/.test(l) && !/^\s*(\/\*|\*|\/\/)/.test(l));
  const allowed = lines.every(l => /CI_DEF_OFFSET = 21/.test(l) || /0\.21|\.21/.test(l));
  ok(allowed, '+21 이 다른 곳에서 쓰임:\n' + lines.join('\n'));
  ok(/function ciOf\(h, a, d\) \{ return h \* a \* \(d \+ CI_DEF_OFFSET\); \}/.test(engSrc), 'ciOf 정의 확인 실패');
  const uses = engSrc.split('\n').filter(l => /CI_DEF_OFFSET/.test(l) && !/^\s*(\/\*|\*|\/\/)/.test(l)).map(l => l.trim());
  console.log('  CI_DEF_OFFSET 사용 위치:\n    ' + uses.join('\n    '));
  console.log('  (스탯 fH/fA/fD 는 위 3·4·5 단계에서 기존 calcStat 결과와 같음을 확인 — 방어력에 21 이 더해지지 않음)');
}

console.log(`\n결과: 확인 ${checks.toLocaleString()}개 · 실패 ${fails}개`);
process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
