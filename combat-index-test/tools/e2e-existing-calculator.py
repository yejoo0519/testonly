"""
선택 검사: 실제 기존 정령 계산기 페이지(calculator.html)를 브라우저로 돌려 새 계산기와 비교합니다.
 - 필요: Python 3 + playwright (pip install playwright && playwright install chromium)
 - 먼저 testonly-main 폴더에서 정적 서버 실행:  python -m http.server 8765
 - 실행:  python combat-index-test/tools/e2e-existing-calculator.py
 - 매번 새 임시 브라우저 프로필을 쓰므로 평소 쓰는 브라우저의 저장 데이터와 무관합니다.
"""
import asyncio, json, sys
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765'
from playwright.async_api import async_playwright
SPEC={"accCards":[{"name":"악몽 수호자의 보주 (악보) 20","enchant":"atk"},{"name":"황혼 수호자의 보주 (황보) 20","enchant":"hp"},{"name":"여명 수호자의 보주 (여보) 20","enchant":"hp"},{"name":"물뿔 (체/공) 20","enchant":"atk"},{"name":"바뿔 (체/방) 20","enchant":"def"},{"name":"불뿔 (공/체) 19","enchant":"hp"},{"name":"대뿔 (방/체) 18","enchant":"none"}],
 "gems":{"hp":{"37":1,"38":0,"39":4,"40":3},"atk":{"37":0,"38":2,"39":3,"40":2},"def":{"37":2,"38":0,"39":1,"40":1}},
 "pendants":[{"type":"태양","options":[{"stat":"hp","val":6},{"stat":"atk","val":5},{"stat":"hp","val":6}]},{"type":"태양","options":[{"stat":"atk","val":6},{"stat":"atk","val":6},{"stat":"def","val":4}]},{"type":"달","options":[{"stat":"hp","val":6},{"stat":"def","val":6}]},{"type":"별","options":[{"stat":"atk","val":6}]}],
 "coll":{"hp":200,"atk":55,"def":40}}
SPIRIT={"level":1,"maxLvl":False,"opts":[{"stat":"hp","type":"%"},{"stat":"atk","type":"+"},{"stat":"def","type":"%"},{"stat":"hp","type":"+"}],"bonus":"def"}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        out={}
        for enc in ['infinite','fixed']:
          for grade in ['9.0','7.0']:
            ctx = await b.new_context()   # 깨끗한 임시 브라우저 저장소
            page = await ctx.new_page()
            await page.goto(BASE + '/calculator.html')
            await page.evaluate("([s,sp])=>{localStorage.setItem('dv1sim_spec',JSON.stringify(s));localStorage.setItem('dv1sim_calculator',JSON.stringify({spirit:sp}));}", [SPEC,SPIRIT])
            await page.reload(); await page.wait_for_timeout(800)
            await page.evaluate(f"()=>{{setGrade('{grade}');setBuf(2);document.querySelector('input[name=\"enc-mode\"][value=\"{enc}\"]').checked=true;}}")
            await page.evaluate("()=>SpiritSimulator.calculate()")
            await page.wait_for_function("()=>SpiritSimulator.getResults()", timeout=60000)
            r = await page.evaluate("()=>{const R=SpiritSimulator.getResults();const best={};R.rows.forEach(x=>{const k=x.dt+'|'+x.buf.label;if(!best[k]||x.bv>best[k].bv)best[k]={bv:x.bv,fH:x.fH,fA:x.fA,fD:x.fD,acc:x.accN,enc:x.enc};});return {best,tested:R.tested};}")
            out[enc+grade]=r
            await ctx.close()
        # 새 계산기 (같은 입력)
        ctx = await b.new_context(); page = await ctx.new_page()
        await page.goto(BASE + '/combat-index-test/combat-index-test.html')
        res={}
        for enc in ['infinite','fixed']:
          for grade in ['9.0','7.0']:
            r = await page.evaluate("""([s,sp,enc,grade])=>{const E=CIEngine,D=CI_DATA;
              const P=E.buildSingleProblem({grade,buffs:E.getBufCombos(2),spirit:sp,coll:s.coll,accCards:s.accCards,encMode:enc,pendants:s.pendants,excSun:false,gems:s.gems},D);
              const R=E.runSync({kind:'single',problem:P});const best={};
              R.groups.forEach(g=>{const x=g.topBV[0];best[g.dt+'|'+P.buffs[g.bufIdx].label]={bv:x.bv,fH:x.fH,fA:x.fA,fD:x.fD,acc:P.accClasses[x.ai].name,enc:x.enc,ci:g.topCI[0].ci};});return best;}""",[SPEC,SPIRIT,enc,grade])
            res[enc+grade]=r
        n=0;bad=0
        for k in out:
            for g,v in out[k]['best'].items():
                w=res[k][g]; n+=1
                if v['bv']!=w['bv'] or (v['fH'],v['fA'],v['fD'])!=(w['fH'],w['fA'],w['fD']):
                    bad+=1; print('DIFF',k,g,v,w)
            print(k,'기존 페이지 비교 세팅 수',out[k]['tested'])
        print('그룹',n,'개 비교 · 불일치',bad)
        sample=list(out['infinite9.0']['best'].items())[0]; print('예시', sample, res['infinite9.0'][sample[0]])
        await b.close()
asyncio.run(main())
