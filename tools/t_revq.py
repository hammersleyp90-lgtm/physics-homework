from playwright.sync_api import sync_playwright
import fake, json
U = fake.start(8802, '/home/claude/physics-homework')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); c=b.new_context(viewport={'width':1100,'height':900}); fake.attach(c); pg=c.new_page()
    pe=[]; pg.on('pageerror', lambda e: pe.append(str(e)))
    pg.goto(U+'revise.html'); pg.wait_for_timeout(1500)
    r=pg.evaluate("""() => { const out = { subs: 0, types: 0, rendered: 0, problems: [] };
      for (const T of TOPICS) for (const s of T.subs){ s.topic = s.topic || T; const E = T.engine; if (!E) continue;
        const types = s.types || E.TEMPLATES.filter(t => t.replace(/\\d+/, '') === s.code);
        if (!s.types && !types.length) continue;           // sub-topics with no question tab
        out.subs++; if (!types.length) { out.problems.push(s.code + ' has no question types'); continue; }
        for (const t of types){ out.types++;
          if (!E.TEMPLATES.includes(t)) { out.problems.push(s.code + ': type ' + t + ' is not in the bank'); continue; }
          for (let k = 0; k < 6; k++){ let q; try { q = E.makeQuestion(t, 10000 + Math.floor(Math.random() * 90000)); } catch (e) { out.problems.push(t + ' threw ' + e.message); break; }
            if (!Array.isArray(q.errors)) out.problems.push(t + ' has no errors list');
            QS[s.code] = { left: [], cur: { q, marks: {} } };
            const box = document.createElement('div');
            try { tabQuestions(s, box); out.rendered++; } catch (e) { out.problems.push(t + ' render: ' + e.message); break; }
            if (!box.querySelector('.sheet')) { out.problems.push(t + ' rendered no question'); break; }
            // open every mark scheme
            try { box.querySelectorAll('.linkbtn').forEach(b => { if (/mark scheme/i.test(b.textContent)) b.click(); }); } catch (e) { out.problems.push(t + ' mark scheme: ' + e.message); }
          } } }
      return out; }""")
    print(json.dumps({k: v for k, v in r.items() if k != 'problems'}), 'problems:', len(r['problems']))
    for x in r['problems'][:25]: print('  ', x)
    print('page errors', pe[:5])
    b.close()
