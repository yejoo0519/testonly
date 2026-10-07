/*
 * ci-engine.js — 전투 지수 테스트 계산기 계산 엔진
 *
 * - DOM, localStorage, 네트워크를 사용하지 않습니다.
 * - 같은 코드가 브라우저 메인 스레드, Web Worker(Blob), Node(검증 스크립트)에서 돕니다.
 * - 최종 스탯 공식(calcStat)과 버림(INT) 은 기존 정령/길드전 계산기와 글자 그대로 같습니다.
 * - 전투 지수의 +21 은 점수 계산(scoreOf)에서만 더합니다. 스탯 값 자체에는 절대 더하지 않습니다.
 *
 * 정확성 근거(가지치기 규칙)
 *  (1) 최종 스탯은 젬 합계에 대해 감소하지 않는 함수이고, 세 스탯은 각자 자기 젬만 받습니다.
 *      → 한 스탯에 n개를 넣기로 정했으면, 그 스탯의 가장 높은 젬 n개를 쓰는 것이 항상 최선입니다.
 *  (2) 36젬은 무제한(기존 계산기와 동일)이므로 5칸을 다 채우는 배분이 항상 최선 이상입니다.
 *  (3) 3인조에서 각 스탯에 쓰는 젬 총 개수 N 이 정해지면, 보유 젬 중 가장 높은 N개를 쓰는 해가
 *      항상 최적해 중에 있습니다(안 쓰인 높은 젬과 쓰인 낮은 젬을 바꾸면 손해가 없음).
 *      → 그 N개를 세 마리에게 나누는 모든 방법을 전부 비교합니다.
 *  (4) 분기한정: 각 선택의 상한(젬 경쟁이 없다고 가정한 값)의 합이 이미 찾은 최선 이하인 가지는
 *      더 좋은 해를 포함할 수 없으므로 건너뜁니다.
 */
function CI_ENGINE_FACTORY() {
  'use strict';

  const STATS = ['hp', 'atk', 'def'];
  const CI_DEF_OFFSET = 21; // 전투 지수 전용 보정 상수. 스탯에는 더하지 않습니다.

  // ── 기존 계산기와 동일한 스탯 공식 (calculator.html / guild-calculator.js 원문과 동일) ──
  const INT = x => Math.floor(x + 1e-9);
  function calcStat(B, G, P, AP, SP, PP, SL, SB, C, BU) {
    const a = INT((B + G + P) * (1 + AP));
    const b = INT(a * (1 + SP) + SL * (1 + SP));
    const c = INT(b * (1 + PP));
    return c + SB + C + BU;
  }

  // 평가 기준. h·a·d 는 실제 최종 스탯입니다.
  function bvOf(h, a, d) { return h * a * d; }
  function ciOf(h, a, d) { return h * a * (d + CI_DEF_OFFSET); }
  function scoreOf(metric, h, a, d) { return metric === 'ci' ? ciOf(h, a, d) : bvOf(h, a, d); }
  // 곱의 각 인수에 더하는 값. 전투 지수일 때만 방어 인수에 21.
  function offsetsOf(metric) { return metric === 'ci' ? [0, 0, CI_DEF_OFFSET] : [0, 0, 0]; }

  // ── 기존 코드와 같은 입력 해석 ──
  function procSpirit(sp, D) {
    const plus = { hp: 0, atk: 0, def: 0 }, pct = { hp: 0, atk: 0, def: 0 }, bonus = { hp: 0, atk: 0, def: 0 };
    const opts = (sp && sp.opts) || [];
    for (let i = 0; i < 4; i++) {
      const o = opts[i];
      if (!o || !o.stat || !o.type || !D.SP_PLUS[o.stat]) continue;
      if (o.type === '+') plus[o.stat] += D.SP_PLUS[o.stat][i + 1];
      else if (o.type === '%') pct[o.stat] += D.SP_PCT[i + 1];
    }
    if (sp && sp.bonus && D.SP_BONUS[sp.bonus]) bonus[sp.bonus] = D.SP_BONUS[sp.bonus];
    return { plus, pct, bonus };
  }

  function pendSlots(type) { return type === '태양' ? 3 : type === '달' ? 2 : 1; }

  function calcPendPct(pend) {
    let pH = 0, pA = 0, pD = 0;
    if (pend) {
      const mo = pendSlots(pend.type);
      (pend.options || []).slice(0, mo).forEach(o => {
        if (!o || !o.stat) return;
        const v = (o.val || 0) / 100;
        if (o.stat === 'hp') pH += v; else if (o.stat === 'atk') pA += v; else pD += v;
      });
    }
    return { pH, pA, pD };
  }

  // 정령 계산기(calculator.html)의 펜던트 중복 판정 문자열과 같습니다.
  function pendSignature(p) {
    if (!p) return 'none';
    const mo = pendSlots(p.type);
    const opts = (p.options || []).slice(0, mo).map(o => `${o.stat}:${o.val || 0}`).sort().join(',');
    return `${p.type}:${opts}`;
  }

  function getBufCombos(bufLv) {
    if (bufLv === 0) return [{ h: 0, a: 0, d: 0, w: 1, label: '버프 없음' }];
    if (bufLv === 1) return [
      { h: 1, a: 0, d: 0, w: 1 / 3, label: '체' },
      { h: 0, a: 1, d: 0, w: 1 / 3, label: '공' },
      { h: 0, a: 0, d: 1, w: 1 / 3, label: '방' },
    ];
    return [
      { h: 2, a: 0, d: 0, w: 1 / 9, label: '체+체' },
      { h: 1, a: 1, d: 0, w: 2 / 9, label: '체+공' },
      { h: 1, a: 0, d: 1, w: 2 / 9, label: '체+방' },
      { h: 0, a: 2, d: 0, w: 1 / 9, label: '공+공' },
      { h: 0, a: 1, d: 1, w: 2 / 9, label: '공+방' },
      { h: 0, a: 0, d: 2, w: 1 / 9, label: '방+방' },
    ];
  }

  // 길드전 3vs3 주간 버프/디버프 (guild-calculator.js getDragonBuffCounts 와 같은 규칙)
  function weeklyCounts(dragon, cfg) {
    const counts = { hp: 0, atk: 0, def: 0 };
    if (!dragon || !cfg) return counts;
    if (dragon.attr === cfg.attr && counts[cfg.stat1] != null) counts[cfg.stat1]++;
    if (dragon.dtype === cfg.type && counts[cfg.stat2] != null) counts[cfg.stat2]++;
    return counts;
  }

  const ENC_KEYS = ['hp', 'atk', 'def'];
  function normEnc(e) { return ENC_KEYS.includes(e) ? e : 'none'; }

  /**
   * 보유 장신구 → 장신구 종류(같은 이름·같은 인챈트는 같은 종류, 개수=mult)
   * fixed: 보유 인챈트 그대로 / infinite: 체·공·방 +21% 중 자유 선택 (기존 계산기와 동일)
   */
  function buildAccClasses(accCards, encMode, D) {
    const map = new Map(), list = [];
    (accCards || []).forEach(c => {
      const a = c && D.ACC_DB.find(x => x.n === c.name);
      if (!a) return;
      const enc = normEnc(c.enchant);
      const key = encMode === 'fixed' ? a.n + '|' + enc : a.n;
      if (!map.has(key)) {
        const cls = { key, name: a.n, pct: { hp: a.hp, atk: a.atk, def: a.def }, encs: encMode === 'fixed' ? [enc] : ENC_KEYS.slice(), mult: 0 };
        map.set(key, cls); list.push(cls);
      }
      map.get(key).mult++;
    });
    return list;
  }

  /**
   * 펜던트 종류. single: 정령 계산기처럼 보유분만(없으면 '없음') · team: 길드전처럼 '없음'도 후보.
   */
  function buildPendClasses(pendants, excSun, scope) {
    const owned = (pendants || []).filter(p => p && ['태양', '달', '별'].includes(p.type));
    const filtered = excSun ? owned.filter(p => p.type !== '태양') : owned;
    const map = new Map(), list = [];
    const noneCls = { key: 'none', pend: null, pct: { hp: 0, atk: 0, def: 0 }, mult: Infinity };
    if (scope === 'team') { map.set('none', noneCls); list.push(noneCls); }
    filtered.forEach(p => {
      const key = pendSignature(p);
      if (!map.has(key)) {
        const pp = calcPendPct(p);
        const cls = { key, pend: { type: p.type, options: (p.options || []).slice(0, pendSlots(p.type)).map(o => ({ stat: o.stat, val: o.val || 0 })) }, pct: { hp: pp.pH, atk: pp.pA, def: pp.pD }, mult: 0 };
        map.set(key, cls); list.push(cls);
      }
      map.get(key).mult++;
    });
    if (!list.length) list.push(noneCls);
    return list;
  }

  /** 젬: 단계 0~4 = 36(무제한)·37·38·39·40 (저장 키 기준, 화면 표시는 36/38/40/42/44) */
  const GEM_LVS = [36, 37, 38, 39, 40];
  function buildGemModel(gems, D) {
    const val = STATS.map(s => GEM_LVS.map(lv => D.GEM[lv][s]));
    const supply = STATS.map(s => GEM_LVS.map((lv, i) => i === 0 ? Infinity : Math.max(0, parseInt(gems && gems[s] && gems[s][lv]) || 0)));
    return { val, supply, levels: GEM_LVS.slice() };
  }

  /** 한 스탯에 n개를 넣을 때 남은 공급에서 가장 높은 젬부터: [단계별 개수], 합계 */
  function topGems(sup, vals, n) {
    const cnt = [0, 0, 0, 0, 0];
    let left = n, G = 0;
    for (let lv = 4; lv >= 1 && left > 0; lv--) {
      const take = Math.min(left, sup[lv]);
      cnt[lv] = take; left -= take; G += take * vals[lv];
    }
    cnt[0] = left; G += left * vals[0];
    return { cnt, G };
  }

  /** 5칸을 체·공·방에 나누는 21가지 */
  function makeSplits(slots) {
    const out = [];
    for (let h = slots; h >= 0; h--) for (let a = slots - h; a >= 0; a--) out.push([h, a, slots - h - a]);
    return out;
  }

  // ───────────────────────────── 단일 드래곤 ─────────────────────────────
  /**
   * 입력: {grade, types, buffs, spirit(state), coll, accCards, encMode, pendants, excSun, gems}
   * 결과: 타입×버프 그룹마다 비밸 TOP10, 전투 지수 TOP10 (같은 후보 집합)
   */
  function buildSingleProblem(input, D) {
    const base = D.BASE_SINGLE[input.grade];
    if (!base) throw new Error('등급을 확인해 주세요: ' + input.grade);
    const accClasses = buildAccClasses(input.accCards, input.encMode, D);
    if (!accClasses.length) throw new Error('장신구를 1개 이상 넣어 주세요.');
    const buffs = input.buffs;
    if (!buffs || !buffs.length) throw new Error('비교할 버프를 하나 이상 선택해 주세요.');
    for (const b of buffs) if (b.h + b.a + b.d > 2 || b.h < 0 || b.a < 0 || b.d < 0) throw new Error('버프는 합계 2단계(40%)까지 선택할 수 있습니다.');
    return {
      kind: 'single', grade: input.grade, types: (input.types || D.DTYPES).slice(), base,
      buffs: buffs.map(b => ({ h: b.h, a: b.a, d: b.d, w: b.w, label: b.label })),
      sp: procSpirit(input.spirit, D), coll: { hp: +input.coll.hp || 0, atk: +input.coll.atk || 0, def: +input.coll.def || 0 },
      potion: D.POTION, encPct: D.ENCHANT_PCT, buffRate: D.BUFF_RATE,
      accClasses, pendClasses: buildPendClasses(input.pendants, input.excSun, 'single'),
      gem: buildGemModel(input.gems, D), slots: D.GEM_SLOTS,
    };
  }

  function topInsert(list, row, key, limit) {
    let lo = 0, hi = list.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (list[m][key] >= row[key]) lo = m + 1; else hi = m; }
    if (lo >= limit) return;
    list.splice(lo, 0, row); if (list.length > limit) list.pop();
  }

  function* solveSingle(P) {
    const splits = makeSplits(P.slots);
    const tops = STATS.map((s, si) => Array.from({ length: P.slots + 1 }, (_, n) => topGems(P.gem.supply[si], P.gem.val[si], n)));
    const groups = [];
    let tested = 0, order = 0;
    const totalSteps = P.types.length * P.buffs.length * P.accClasses.length;
    let step = 0;
    for (const dt of P.types) {
      const base = P.base[dt];
      for (let bi = 0; bi < P.buffs.length; bi++) {
        const buf = P.buffs[bi];
        const add = { hp: Math.floor(buf.h * base.hp * P.buffRate), atk: Math.floor(buf.a * base.atk * P.buffRate), def: Math.floor(buf.d * base.def * P.buffRate) };
        const g = { dt, bufIdx: bi, add, topBV: [], topCI: [] };
        for (let ai = 0; ai < P.accClasses.length; ai++) {
          const acc = P.accClasses[ai];
          for (const enc of acc.encs) {
            for (let pi = 0; pi < P.pendClasses.length; pi++) {
              const pc = P.pendClasses[pi];
              const val = STATS.map((s, si) => {
                const AP = acc.pct[s] + (enc === s ? P.encPct : 0);
                return tops[si].map(t => calcStat(base[s], t.G, P.potion[s], AP, P.sp.pct[s], pc.pct[s], P.sp.plus[s], P.sp.bonus[s], P.coll[s], add[s]));
              });
              for (let k = 0; k < splits.length; k++) {
                const sp = splits[k];
                const fH = val[0][sp[0]], fA = val[1][sp[1]], fD = val[2][sp[2]];
                const row = { dt, bufIdx: bi, ai, enc, pi, split: sp, fH, fA, fD, bv: bvOf(fH, fA, fD), ci: ciOf(fH, fA, fD), order: order++ };
                tested++;
                if (g.topBV.length < 10 || row.bv > g.topBV[g.topBV.length - 1].bv) topInsert(g.topBV, row, 'bv', 10);
                if (g.topCI.length < 10 || row.ci > g.topCI[g.topCI.length - 1].ci) topInsert(g.topCI, row, 'ci', 10);
              }
            }
          }
          step++;
          yield { phase: 'single', done: step, total: totalSteps, tested };
        }
        groups.push(g);
      }
    }
    // 젬 개수(단계별)를 결과에 붙입니다.
    const gemsFor = sp => STATS.map((s, si) => tops[si][sp[si]].cnt.slice());
    groups.forEach(g => [g.topBV, g.topCI].forEach(list => list.forEach(r => { r.gems = gemsFor(r.split); })));
    return { kind: 'single', exact: true, tested, groups };
  }

  // ───────────────────────────── 길드전 3인조 ─────────────────────────────
  function buildTeamProblem(input, D) {
    const dragons = (input.dragons || []).map((dg, i) => {
      const grade = dg.growth === '진각' ? '진각' : dg.grade;
      const base = D.BASE_GUILD[grade] && D.BASE_GUILD[grade][dg.dtype];
      if (!dg.name || !base) throw new Error((i + 1) + '번 드래곤의 이름·타입·등급을 확인해 주세요.');
      const bc = input.buffOn === false ? { hp: 0, atk: 0, def: 0 } : weeklyCounts(dg, input.settingBuffs && input.settingBuffs.buff);
      const dc = input.debuffOn === false ? { hp: 0, atk: 0, def: 0 } : weeklyCounts(dg, input.settingBuffs && input.settingBuffs.debuff);
      const buf = {}, plusBuf = {}, minusBuf = {};
      STATS.forEach(s => {
        plusBuf[s] = Math.floor(bc[s] * base[s] * D.BUFF_RATE);
        minusBuf[s] = Math.floor(dc[s] * base[s] * D.BUFF_RATE);
        buf[s] = plusBuf[s] - minusBuf[s];
      });
      return { name: dg.name, attr: dg.attr, dtype: dg.dtype, grade, growth: dg.growth, base, sp: procSpirit(dg, D), buffCounts: bc, debuffCounts: dc, plusBuf, minusBuf, buf };
    });
    if (dragons.length !== 3) throw new Error('드래곤 3마리를 모두 입력해 주세요.');
    const accClasses = buildAccClasses(input.accCards, input.encMode, D);
    const accTotal = accClasses.reduce((s, c) => s + c.mult, 0);
    if (accTotal < 3) throw new Error('3마리가 서로 다른 장신구를 써야 하므로 장신구를 3개 이상 넣어 주세요. (현재 ' + accTotal + '개)');
    return {
      kind: 'team', dragons, coll: { hp: +input.coll.hp || 0, atk: +input.coll.atk || 0, def: +input.coll.def || 0 },
      potion: D.POTION, encPct: D.ENCHANT_PCT, accClasses, pendClasses: buildPendClasses(input.pendants, input.excSun, 'team'),
      gem: buildGemModel(input.gems, D), slots: D.GEM_SLOTS, timeLimitMs: input.timeLimitMs || 60000,
    };
  }

  /** 한 스탯에 n개(0~5)를 넣는 모든 젬 조합(보유 수량 이내, 36젬 무제한). 젬 합계가 큰 순서. */
  function gemSubsets(sup, vals, n) {
    const out = [], x = [0, 0, 0, 0, 0];
    (function f(lv, left) {
      if (lv === 0) {
        x[0] = left;
        let G = 0; for (let i = 0; i < 5; i++) G += x[i] * vals[i];
        out.push({ cnt: x.slice(), G, packed: packUse(x) });
        x[0] = 0; return;
      }
      const mk = Math.min(left, sup[lv]);
      for (let k = mk; k >= 0; k--) { x[lv] = k; f(lv - 1, left - k); }
      x[lv] = 0;
    })(4, n);
    out.sort((a, b) => b.G - a.G);
    return out;
  }
  // 37~40 젬 사용량을 6비트 칸 4개로 묶어 한 번에 비교합니다 (한 칸 최대 15개 사용).
  function packUse(cnt) { return cnt[1] + (cnt[2] << 6) + (cnt[3] << 12) + (cnt[4] << 18); }
  const GUARD = 32 + (32 << 6) + (32 << 12) + (32 << 18);
  function packSupply(sup) { let p = 0; for (let lv = 1; lv <= 4; lv++) p += (Math.min(sup[lv], 15) + 32) << (6 * (lv - 1)); return p; }
  const gemFits = (supG, used) => ((supG - used) & GUARD) === GUARD;

  /**
   * 3인조 정확 최적화.
   *  - 드래곤마다 '선택' = (장신구 종류, 인챈트, 펜던트 종류, 체·공·방 젬 조합) 이고 점수가 정확히 정해집니다.
   *  - 탐욕 해로 하한을 얻고, 하한을 넘을 수 없는 선택은 목록에서 뺍니다(근거 (4)).
   *  - 바깥 두 마리를 정하면 세 번째는 점수 순 목록에서 '처음으로 겹치지 않는' 선택이 최선입니다.
   */
  function* solveTeam(P, metric) {
    const t0 = Date.now();
    const deadline = t0 + (P.timeLimitMs || 60000);
    const OPTION_LIMIT = P.optionLimit || 3000000;
    const off = offsetsOf(metric);
    const splits = makeSplits(P.slots);
    const A = P.accClasses, PC = P.pendClasses;
    const supG = P.gem.supply.map(packSupply);
    const subs = STATS.map((s, si) => Array.from({ length: P.slots + 1 }, (_, n) => gemSubsets(P.gem.supply[si], P.gem.val[si], n)));
    function apOf(ai, ei, si) { const a = A[ai], s = STATS[si]; return a.pct[s] + (a.encs[ei] === s ? P.encPct : 0); }

    // 드래곤·스탯·(장신구%, 펜던트%) 별로 젬 조합마다 (스탯 + 보정) 값을 캐시
    const valCache = [0, 1, 2].map(() => STATS.map(() => new Map()));
    function statVals(d, si, AP, PP) {
      const key = AP + '|' + PP;
      const m = valCache[d][si];
      let r = m.get(key);
      if (!r) {
        const dg = P.dragons[d], s = STATS[si];
        r = subs[si].map(list => list.map(sub => calcStat(dg.base[s], sub.G, P.potion[s], AP, dg.sp.pct[s], PP, dg.sp.plus[s], dg.sp.bonus[s], P.coll[s], dg.buf[s]) + off[si]));
        m.set(key, r);
      }
      return r;
    }
    function macroVals(d, ai, ei, pi) { return [0, 1, 2].map(si => statVals(d, si, apOf(ai, ei, si), PC[pi].pct[STATS[si]])); }

    // 1) 탐욕 해(하한): 6가지 순서로 한 마리씩, 남은 장비 안에서 가장 좋은 선택. 실제로 가능한 해입니다.
    function greedy(perm) {
      const remA = A.map(a => a.mult), remP = PC.map(p => p.mult);
      const remS = P.gem.supply.map(arr => arr.slice());
      const sol = [null, null, null]; let total = 0;
      for (const d of perm) {
        const tops = STATS.map((s, si) => Array.from({ length: P.slots + 1 }, (_, n) => topGems(remS[si], P.gem.val[si], n)));
        let bestV = -1, pick = null;
        for (let ai = 0; ai < A.length; ai++) {
          if (remA[ai] <= 0) continue;
          for (let ei = 0; ei < A[ai].encs.length; ei++) for (let pi = 0; pi < PC.length; pi++) {
            if (remP[pi] <= 0) continue;
            const dg = P.dragons[d];
            const sv = STATS.map((s, si) => tops[si].map(t => calcStat(dg.base[s], t.G, P.potion[s], apOf(ai, ei, si), dg.sp.pct[s], PC[pi].pct[s], dg.sp.plus[s], dg.sp.bonus[s], P.coll[s], dg.buf[s]) + off[si]));
            for (let k = 0; k < splits.length; k++) {
              const sp = splits[k];
              const v = sv[0][sp[0]] * sv[1][sp[1]] * sv[2][sp[2]];
              if (v > bestV) { bestV = v; pick = { ai, ei, pi, k }; }
            }
          }
        }
        if (!pick) return null;
        remA[pick.ai]--; if (remP[pick.pi] !== Infinity) remP[pick.pi]--;
        const sp = splits[pick.k];
        const cnt = STATS.map((s, si) => tops[si][sp[si]].cnt.slice());
        cnt.forEach((cs, si) => { for (let lv = 1; lv < 5; lv++) remS[si][lv] -= cs[lv]; });
        sol[d] = { ai: pick.ai, ei: pick.ei, pi: pick.pi, k: pick.k, cnt };
        total += bestV;
      }
      return { total, sol };
    }
    let best = -1, bestSol = null;
    for (const perm of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
      const g = greedy(perm);
      if (g && g.total > best) { best = g.total; bestSol = g.sol; }
      yield { phase: 'greedy', metric, done: 0, total: 1 };
    }
    if (!bestSol) throw new Error('장신구 중복 제한을 만족하는 3마리 조합이 없습니다.');
    const greedyValue = best;

    // 2) 드래곤별 최고 점수(경쟁 없을 때)
    const maxV = [0, 1, 2].map(d => {
      let m = -1;
      for (let ai = 0; ai < A.length; ai++) for (let ei = 0; ei < A[ai].encs.length; ei++) for (let pi = 0; pi < PC.length; pi++) {
        const mv = macroVals(d, ai, ei, pi);
        for (const sp of splits) { const v = mv[0][sp[0]][0] * mv[1][sp[1]][0] * mv[2][sp[2]][0]; if (v > m) m = v; }
      }
      return m;
    });
    const sumMax = maxV[0] + maxV[1] + maxV[2];
    yield { phase: 'prepare', metric, done: 0, total: 1 };

    // 3) 하한을 넘을 가능성이 있는 선택만 정확한 점수로 나열 (v > T_d)
    let tooMany = false, optionTotal = 0;
    const lists = [];
    for (let d = 0; d < 3; d++) {
      const T = best - (sumMax - maxV[d]);
      const L = { v: [], ai: [], ei: [], pi: [], k: [], s0: [], s1: [], s2: [], u0: [], u1: [], u2: [] };
      outerEnum:
      for (let ai = 0; ai < A.length; ai++) for (let ei = 0; ei < A[ai].encs.length; ei++) for (let pi = 0; pi < PC.length; pi++) {
        const mv = macroVals(d, ai, ei, pi);
        for (let k = 0; k < splits.length; k++) {
          const sp = splits[k];
          const VH = mv[0][sp[0]], VA = mv[1][sp[1]], VD = mv[2][sp[2]];
          const SH = subs[0][sp[0]], SA = subs[1][sp[1]], SD = subs[2][sp[2]];
          if (VH[0] * VA[0] * VD[0] <= T) continue;
          for (let i = 0; i < VH.length; i++) {
            const h = VH[i];
            if (h * VA[0] * VD[0] <= T) break;
            for (let j = 0; j < VA.length; j++) {
              const ha = h * VA[j];
              if (ha * VD[0] <= T) break;
              for (let l = 0; l < VD.length; l++) {
                const v = ha * VD[l];
                if (v <= T) break;
                L.v.push(v); L.ai.push(ai); L.ei.push(ei); L.pi.push(pi); L.k.push(k);
                L.s0.push(i); L.s1.push(j); L.s2.push(l);
                L.u0.push(SH[i].packed); L.u1.push(SA[j].packed); L.u2.push(SD[l].packed);
                if (++optionTotal > OPTION_LIMIT) { tooMany = true; break outerEnum; }
              }
            }
          }
        }
      }
      if (tooMany) break;
      const idx = Uint32Array.from({ length: L.v.length }, (_, i) => i);
      const vv = L.v;
      idx.sort((x, y) => vv[y] - vv[x] || x - y);
      L.idx = idx; L.d = d;
      lists.push(L);
      yield { phase: 'prepare', metric, done: d + 1, total: 3 };
    }

    let leaves = 0, iter = 0, aborted = false, abortBound = null;
    const kept = lists.map(L => L.v.length);
    const lag = { iters: 0, bound: sumMax, searched: [0, 0, 0] };
    if (tooMany) {
      aborted = true; abortBound = sumMax;
    } else {
      // 4) 라그랑주 상한
      //    3마리가 함께 쓰면 모자랄 수 있는 자원(3개 미만인 장신구·펜던트 종류, 15개 미만인 젬)에 가격 λ≥0 을 붙입니다.
      //    실제 합계 = Σ(점수 − 사용 자원 가격) + λ·사용량 ≤ Σ(점수 − 가격) + λ·보유량 이므로, 어떤 λ 에서도 상한입니다.
      //    λ 는 상한이 작아지도록 조정만 할 뿐, 결과의 정확성에는 영향을 주지 않습니다.
      const floors = [0, 1, 2].map(d => best - (sumMax - maxV[d])); // 목록에 없는 선택의 점수 상한
      const accR = A.map(a => a.mult < 3), pendR = PC.map(p => p.mult !== Infinity && p.mult < 3);
      const gemCap = P.gem.supply.map(arr => arr.map((c, lv) => lv === 0 ? Infinity : Math.min(c, 15)));
      const gemR = gemCap.map(arr => arr.map((c, lv) => lv > 0 && c < 15));
      const lamA = new Float64Array(A.length), lamP = new Float64Array(PC.length);
      const lamG = [0, 1, 2].map(() => new Float64Array(5));
      const subPrice = subs.map(byN => byN.map(list => new Float64Array(list.length)));
      function updateSubPrice() {
        for (let si = 0; si < 3; si++) for (let n = 0; n < subs[si].length; n++) {
          const list = subs[si][n], out = subPrice[si][n];
          for (let i = 0; i < list.length; i++) { const c = list[i].cnt; let p = 0; for (let lv = 1; lv <= 4; lv++) p += c[lv] * lamG[si][lv]; out[i] = p; }
        }
      }
      function reducedArr(L) {
        const n = L.v.length, R = new Float64Array(n);
        for (let o = 0; o < n; o++) {
          const sp = splits[L.k[o]];
          R[o] = L.v[o] - lamA[L.ai[o]] - lamP[L.pi[o]] - subPrice[0][sp[0]][L.s0[o]] - subPrice[1][sp[1]][L.s1[o]] - subPrice[2][sp[2]][L.s2[o]];
        }
        return R;
      }
      function capTerm() {
        let t = 0;
        for (let ai = 0; ai < A.length; ai++) if (lamA[ai]) t += lamA[ai] * A[ai].mult;
        for (let pi = 0; pi < PC.length; pi++) if (lamP[pi]) t += lamP[pi] * PC[pi].mult;
        for (let si = 0; si < 3; si++) for (let lv = 1; lv <= 4; lv++) if (lamG[si][lv]) t += lamG[si][lv] * gemCap[si][lv];
        return t;
      }
      function evalLag() {
        updateSubPrice();
        let total = capTerm();
        const arg = [];
        for (let d = 0; d < 3; d++) {
          const L = lists[d], R = reducedArr(L);
          let m = -Infinity, mo = -1;
          for (let o = 0; o < R.length; o++) if (R[o] > m) { m = R[o]; mo = o; }
          if (m < floors[d]) { m = floors[d]; mo = -1; }
          total += m; arg.push(mo);
        }
        return { bound: total, arg };
      }
      const snap = () => ({ a: lamA.slice(), p: lamP.slice(), g: lamG.map(x => x.slice()) });
      const restore = s => { lamA.set(s.a); lamP.set(s.p); lamG.forEach((x, i) => x.set(s.g[i])); };
      let bestBound = Infinity, bestLam = snap(), theta = 1, stall = 0;
      for (let it = 0; it < 150; it++) {
        const { bound, arg } = evalLag();
        lag.iters = it + 1;
        if (bound < bestBound) { if (bound < bestBound - Math.abs(bestBound) * 1e-7) stall = 0; else stall++; bestBound = bound; bestLam = snap(); }
        else if (++stall >= 3) { theta /= 2; stall = 0; }
        if (bestBound <= best || theta < 1e-3 || Date.now() > deadline) break;
        // 부분 기울기 g = 보유량 − 사용량
        const uA = new Float64Array(A.length), uP = new Float64Array(PC.length), uG = [0, 1, 2].map(() => new Float64Array(5));
        arg.forEach((o, d) => {
          if (o < 0) return;
          const L = lists[d], sp = splits[L.k[o]];
          uA[L.ai[o]]++; uP[L.pi[o]]++;
          [L.s0[o], L.s1[o], L.s2[o]].forEach((sx, si) => { const c = subs[si][sp[si]][sx].cnt; for (let lv = 1; lv <= 4; lv++) uG[si][lv] += c[lv]; });
        });
        let norm2 = 0;
        const gA = A.map((a, i) => accR[i] ? a.mult - uA[i] : 0);
        const gP = PC.map((p, i) => pendR[i] ? p.mult - uP[i] : 0);
        const gG = [0, 1, 2].map(si => [0, 1, 2, 3, 4].map(lv => gemR[si][lv] ? gemCap[si][lv] - uG[si][lv] : 0));
        // λ=0 이고 g>0 인 자원은 움직이지 않으므로 계산에서 제외
        gA.forEach((g, i) => { if (lamA[i] > 0 || g < 0) norm2 += g * g; else gA[i] = 0; });
        gP.forEach((g, i) => { if (lamP[i] > 0 || g < 0) norm2 += g * g; else gP[i] = 0; });
        gG.forEach((row, si) => row.forEach((g, lv) => { if (lamG[si][lv] > 0 || g < 0) norm2 += g * g; else row[lv] = 0; }));
        if (norm2 === 0) break; // 완화 해가 실제로 가능 → 더 줄일 수 없음
        const step = theta * (bound - best) / norm2;
        gA.forEach((g, i) => { lamA[i] = Math.max(0, lamA[i] - step * g); });
        gP.forEach((g, i) => { lamP[i] = Math.max(0, lamP[i] - step * g); });
        gG.forEach((row, si) => row.forEach((g, lv) => { lamG[si][lv] = Math.max(0, lamG[si][lv] - step * g); }));
        if ((it & 7) === 7) yield { phase: 'bound', metric, done: it, total: 150, best };
      }
      restore(bestLam);
      updateSubPrice();
      lag.bound = bestBound;
      const lamCap = capTerm();

      // 5) 줄어든 점수(R) 기준으로 다시 거르고 분기한정
      const Rs = lists.map(reducedArr);
      const Rmax = Rs.map((R, d) => { let m = floors[d]; for (let o = 0; o < R.length; o++) if (R[o] > m) m = R[o]; return m; });
      const sumR = Rmax[0] + Rmax[1] + Rmax[2];
      const S = lists.map((L, d) => {
        const R = Rs[d], others = sumR - Rmax[d] + lamCap;
        const keep = [];
        for (let o = 0; o < R.length; o++) if (R[o] + others > best) keep.push(o);
        const idx = Uint32Array.from(keep);
        idx.sort((x, y) => R[y] - R[x] || x - y);
        return { L, R, idx };
      });
      lag.searched = S.map(s => s.idx.length);
      const ordered = S.slice().sort((x, y) => x.idx.length - y.idx.length);
      const [X1, X2, X3] = ordered;
      const n1 = X1.idx.length, n2 = X2.idx.length, n3 = X3.idx.length;
      const M2 = n2 ? X2.R[X2.idx[0]] : -Infinity, M3 = n3 ? X3.R[X3.idx[0]] : -Infinity;
      const L1 = X1.L, L2 = X2.L, L3 = X3.L;
      const accUse = new Int32Array(A.length), pendUse = new Int32Array(PC.length);
      const pMult = PC.map(p => p.mult);
      const canUse = (ai, pi) => accUse[ai] < A[ai].mult && (pMult[pi] === Infinity || pendUse[pi] < pMult[pi]);
      outer:
      for (let a1 = 0; a1 < n1; a1++) {
        const o1 = X1.idx[a1], r1 = X1.R[o1] + lamCap;
        if (r1 + M2 + M3 <= best) break;
        const ai1 = L1.ai[o1], pi1 = L1.pi[o1], v1 = L1.v[o1];
        accUse[ai1]++; pendUse[pi1]++;
        const g10 = L1.u0[o1], g11 = L1.u1[o1], g12 = L1.u2[o1];
        for (let a2 = 0; a2 < n2; a2++) {
          const o2 = X2.idx[a2], r12 = r1 + X2.R[o2];
          if (r12 + M3 <= best) break;
          const ai2 = L2.ai[o2], pi2 = L2.pi[o2];
          if (!canUse(ai2, pi2)) continue;
          const g20 = g10 + L2.u0[o2], g21 = g11 + L2.u1[o2], g22 = g12 + L2.u2[o2];
          if (!gemFits(supG[0], g20) || !gemFits(supG[1], g21) || !gemFits(supG[2], g22)) continue;
          accUse[ai2]++; pendUse[pi2]++;
          const v12 = v1 + L2.v[o2];
          for (let a3 = 0; a3 < n3; a3++) {
            const o3 = X3.idx[a3];
            if (r12 + X3.R[o3] <= best) break;
            if ((++iter & 8191) === 0) {
              if (Date.now() > deadline) { aborted = true; abortBound = r1 + M2 + M3; break outer; }
              if ((iter & 262143) === 0) yield { phase: 'search', metric, done: a1, total: n1, leaves, best };
            }
            const v = v12 + L3.v[o3];
            if (v <= best) continue;
            if (!canUse(L3.ai[o3], L3.pi[o3])) continue;
            if (!gemFits(supG[0], g20 + L3.u0[o3]) || !gemFits(supG[1], g21 + L3.u1[o3]) || !gemFits(supG[2], g22 + L3.u2[o3])) continue;
            leaves++;
            best = v;
            bestSol = [null, null, null];
            [[L1, o1], [L2, o2], [L3, o3]].forEach(([L, o]) => {
              const sp = splits[L.k[o]];
              bestSol[L.d] = { ai: L.ai[o], ei: L.ei[o], pi: L.pi[o], k: L.k[o], cnt: [subs[0][sp[0]][L.s0[o]].cnt, subs[1][sp[1]][L.s1[o]].cnt, subs[2][sp[2]][L.s2[o]].cnt].map(c => c.slice()) };
            });
          }
          accUse[ai2]--; pendUse[pi2]--;
        }
        accUse[ai1]--; pendUse[pi1]--;
        if ((a1 & 15) === 0) yield { phase: 'search', metric, done: a1 + 1, total: n1, leaves, best };
      }
      if (aborted) abortBound = Math.min(abortBound, bestBound);
    }

    // 결과 정리 (실제 스탯은 +21 없이 계산)
    const picks = bestSol.map((s, d) => {
      const acc = A[s.ai], enc = acc.encs[s.ei], pc = PC[s.pi], dg = P.dragons[d];
      const st = STATS.map((stat, si) => {
        const G = s.cnt[si].reduce((sum, n, lv) => sum + n * P.gem.val[si][lv], 0);
        return calcStat(dg.base[stat], G, P.potion[stat], apOf(s.ai, s.ei, si), dg.sp.pct[stat], pc.pct[stat], dg.sp.plus[stat], dg.sp.bonus[stat], P.coll[stat], dg.buf[stat]);
      });
      return { d, accKey: acc.key, accName: acc.name, enc, pendKey: pc.key, pend: pc.pend, split: splits[s.k].slice(), gems: s.cnt, fH: st[0], fA: st[1], fD: st[2], bv: bvOf(st[0], st[1], st[2]), ci: ciOf(st[0], st[1], st[2]) };
    });
    const total = picks.reduce((s, p) => s + (metric === 'ci' ? p.ci : p.bv), 0);
    if (total !== best) throw new Error('내부 검산 불일치: ' + total + ' ≠ ' + best);
    return {
      kind: 'team', metric, exact: !aborted, reason: tooMany ? 'too-many' : aborted ? 'time' : '',
      value: best, upperBound: aborted ? Math.max(best, abortBound) : best,
      greedyValue, picks, stats: { kept, searched: lag.searched, lagIters: lag.iters, lagBound: lag.bound, leaves, iter, ms: Date.now() - t0, sumMax },
    };
  }

  // ───────────────────────────── 실행기 ─────────────────────────────
  /** job = {kind:'single', problem} | {kind:'team', problem}  (team 은 비밸·전투 지수 두 번 탐색) */
  function* runJob(job) {
    if (job.kind === 'single') return yield* solveSingle(job.problem);
    const out = {};
    const a = solveTeam(job.problem, 'bv');
    let r;
    while (!(r = a.next()).done) yield Object.assign({ step: 1, steps: 2 }, r.value);
    out.bv = r.value;
    const b = solveTeam(job.problem, 'ci');
    while (!(r = b.next()).done) yield Object.assign({ step: 2, steps: 2 }, r.value);
    out.ci = r.value;
    return { kind: 'team', bv: out.bv, ci: out.ci };
  }

  /** 동기 실행 (Worker 안 · Node 검증용). onProgress 는 최대 1초에 몇 번만 호출됩니다. */
  function runSync(job, onProgress, intervalMs) {
    const it = runJob(job);
    let r, last = 0;
    const gap = intervalMs || 150;
    while (!(r = it.next()).done) {
      if (onProgress) { const now = Date.now(); if (now - last >= gap) { last = now; onProgress(r.value); } }
    }
    return r.value;
  }

  return Object.freeze({
    STATS, CI_DEF_OFFSET, INT, calcStat, bvOf, ciOf, scoreOf, procSpirit, calcPendPct, pendSignature, pendSlots,
    getBufCombos, weeklyCounts, buildAccClasses, buildPendClasses, buildGemModel, topGems, makeSplits, gemSubsets,
    buildSingleProblem, buildTeamProblem, solveSingle, solveTeam, runJob, runSync,
  });
}

(function (root) {
  root.CI_ENGINE_FACTORY = CI_ENGINE_FACTORY;
  root.CIEngine = CI_ENGINE_FACTORY();
  if (typeof module !== 'undefined' && module.exports) module.exports = { CI_ENGINE_FACTORY, CIEngine: root.CIEngine };
})(typeof globalThis !== 'undefined' ? globalThis : this);
