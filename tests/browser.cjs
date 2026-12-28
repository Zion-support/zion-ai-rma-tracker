const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const discoveryLabels = {"en":"Explore free online Discovery","pt-BR":"Explorar o Discovery online gratuito","es":"Explorar el Discovery gratuito en línea","fr":"Explorer le Discovery gratuit en ligne","de":"Kostenloses Online-Discovery erkunden"};
const planLabels = {en:'Plans & pricing (English)','pt-BR':'Planos e preços',es:'Planes y precios (en inglés)',fr:'Offres et tarifs (en anglais)',de:'Tarife und Preise (auf Englisch)'};
const origin = 'https://ziontechgroup.com';
const matcherLabels = {en:'Spare Parts Matcher','pt-BR':'Comparador de peças de reposição',es:'Comparador de repuestos',fr:'Comparateur de pièces de rechange',de:'Ersatzteilvergleich'};
const resourceLabels = {en:'Related resources (in English)','pt-BR':'Recursos relacionados (demais links em inglês)',es:'Recursos relacionados (otros enlaces en inglés)',fr:'Ressources associées (autres liens en anglais)',de:'Verwandte Ressourcen (weitere Links auf Englisch)'};
const triageLabels = {"en":"Ticket triage guide: record unconfirmed scope and impact","pt-BR":"Guia de triagem de chamados: registre escopo e impacto não confirmados","es":"Guía de triaje de incidencias: registra el alcance y el impacto sin confirmar","fr":"Guide de tri des demandes : noter le périmètre et l’impact non confirmés","de":"Leitfaden zur Ticketeinstufung: unbestätigten Umfang und Auswirkungen festhalten"};
const triageFor = lang => origin + '/ticket-triage-ai/' + (lang==='en'?'':'index-'+lang.toLowerCase()+'.html') + '#triage-example';
const legacyRelated = [["https://ziontechgroup.com/","Home"],["https://ziontechgroup.com/en/plans/","Plans & Pricing"],["https://ziontechgroup.com/zion-ai-quote-builder/","AI Quote Builder"],["https://ziontechgroup.com/zion-ai-field-dispatch-optimizer/","Field Dispatch Optimizer"],["https://ziontechgroup.com/zion-sla-cost-calculator/","SLA Cost Calculator"],["https://ziontechgroup.com/zion-ai-agent-marketplace/","Agent Marketplace"]];
const matcherFor = lang => origin + '/zion-ai-spare-parts-matcher/' + (lang==='en'?'':'index-'+lang.toLowerCase()+'.html');
const plansFor = lang => origin + (lang === 'pt-BR' ? '/plans/' : '/en/plans/');
const plansLanguage = lang => lang === 'pt-BR' ? 'pt-BR' : 'en';
const discoveryFor = lang => origin + '/' + (lang === 'pt-BR' ? 'pt' : lang) + '/discovery/';
function checkFooter(files) {
  const readme = fs.readFileSync(path.join(__dirname,'..','README.md'),'utf8');
  assert.ok(readme.includes('read-only, fictional RMA handoff checklist'));
  assert.ok(!readme.includes('AI status prediction'));
  assert.ok(!readme.includes('Discovery call:'));
  for (const lang of Object.keys(discoveryLabels)) assert.ok(readme.includes(discoveryFor(lang)+'#dq'));
  for(const [lang,label] of Object.entries(discoveryLabels)) {
    const file = lang==='en'?'index.html':'index-'+lang.toLowerCase()+'.html';
    const html = files[file];
    const direct = [...html.matchAll(/<a id="discovery" href="([^"]+)" hreflang="([^"]+)">([^<]+)<\/a>/g)];
    assert.deepEqual(direct.map(([,href,language,text])=>[href,language,text]), [[discoveryFor(lang)+'#dq',lang,label]],lang);
    const plans = [...html.matchAll(/<a id="plans" href="([^"]+)" hreflang="([^"]+)">([^<]+)<\/a>/g)];
    assert.deepEqual(plans.map(([,href,language,text])=>[href,language,text.replaceAll('&amp;','&')]),[[plansFor(lang),plansLanguage(lang),planLabels[lang]]],lang);
    assert.equal((html.match(/href="mailto:commercial@ziontechgroup\.com"/g)||[]).length,1,lang);
    assert.equal((html.match(/href="https:\/\/ziontechgroup\.com\/en\/plans\/" lang="en"/g)||[]).length,1,lang);
    assert.ok(!html.includes('RMA Tracker — Demo request'),lang);
    assert.ok(html.includes('<section><h2>'+resourceLabels[lang]+'</h2><ul>'),lang);
    const matcher = [...html.matchAll(/<a href="(https:\/\/ziontechgroup\.com\/zion-ai-spare-parts-matcher\/[^"]*)"([^>]*)>([^<]+)<\/a>/g)];
    assert.deepEqual(matcher.map(([,href,attrs,text])=>[href,attrs,text]),[[matcherFor(lang),' lang="'+lang+'"'+(lang==='en'?'':' hreflang="'+lang+'"'),matcherLabels[lang]]],lang);
    const references = html.split('<section><h2>'+resourceLabels[lang]+'</h2><ul>')[1].split('</ul></section>')[0];
    assert.equal((references.match(/\slang="en"/g)||[]).length,lang==='en'?8:6,lang);
    assert.deepEqual([...references.matchAll(/<a id="triage-related" href="([^"]+)" lang="([^"]+)" hreflang="([^"]+)">([^<]+)<\/a>/g)].map(([,href,language,hreflang,text])=>[href,language,hreflang,text]),[[triageFor(lang),lang,lang,triageLabels[lang]]],lang);
    assert.ok(!references.includes('/zion-ai-ticket-triage/'),lang);
    const oldRefs = [...references.matchAll(/<a href="([^"]+)" lang="en">([^<]+)<\/a>/g)].filter(([,url])=>url !== matcherFor('en')).map(([,url,text])=>[url,text.replaceAll('&amp;','&')]);
    assert.deepEqual(oldRefs,legacyRelated,lang);
  }
  console.log('Five direct Discovery, Plans and Matcher contracts; Commercial contact and other English references preserved');
}
async function check(files, chromium, launchOptions = {}) {
  const assert = require('node:assert/strict');
  const origin = 'https://ziontechgroup.com';
  const prefix = '/zion-ai-rma-tracker/';
  const entries = [['en','','en'],['pt-BR','pt-br','pt'],['es','es','es'],['fr','fr','fr'],['de','de','de']];
  const filename = suffix => suffix ? 'index-' + suffix + '.html' : 'index.html';
  const href = suffix => origin + prefix + (suffix ? filename(suffix) : '');
  const browser = await chromium.launch(launchOptions);
  try {
    for (const width of [390,1366]) for (const [lang,suffix,dir] of entries) {
      const page = await browser.newPage({viewport:{width,height:768}});
      const guide = origin + '/zion-app-network/asset-return-verification-guide' + (suffix && '-' + suffix) + '.html#split-custody';
      const directory = origin + '/zion-app-network/directory-' + dir + '.html';
      const warranty = origin + '/warranty-lens/' + (suffix ? filename(suffix) : '') + '#warranty-example';
      const matcher = matcherFor(lang);
      const triage = triageFor(lang);
      const plans = plansFor(lang);
      const discovery = discoveryFor(lang);
      const requests = [];
      await page.route('**/*', route => {
        const u = new URL(route.request().url());
        requests.push([route.request().method(),u.href]);
        if (u.origin !== origin || route.request().method() !== 'GET') return route.abort();
        // Separately verified public routes; deterministic fixtures perform no external requests.
        if (u.href === triage.split('#')[0]) return route.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="'+lang+'"><head><link rel="canonical" href="'+triage.split('#')[0]+'"></head><main><h1 id="triage-example" tabindex="-1">Read-only triage evidence fixture</h1></main></html>'});
        if (u.href === matcher) return route.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="'+lang+'"><head><link rel="canonical" href="'+matcher+'"></head><main><h1>Matcher fixture</h1></main></html>'});
        if (u.href === plans) return route.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="'+plansLanguage(lang)+'"><head><link rel="canonical" href="'+plans+'"></head><main><h1>Plans fixture</h1></main></html>'});
        if (u.href === discovery) return route.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="'+lang+'"><head><link rel="canonical" href="'+discovery+'"></head><main><h1>Discovery fixture</h1><section id="dq"><h2>Priorities</h2></section></main></html>'});
        if (u.href === warranty.split('#')[0]) {
          return route.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="'+lang+'"><main><h1 id="warranty-example" tabindex="-1">Warranty fixture</h1></main></html>'});
        }
        if (u.pathname.startsWith(prefix)) {
          const name = u.pathname.slice(prefix.length) || 'index.html';
          if (files[name]) return route.fulfill({contentType:'text/html; charset=utf-8',body:files[name]});
        }
        if (u.href === guide.split('#')[0]) {
          const body = '<!doctype html><html lang="'+lang+'"><main><section id="split-custody" tabindex="-1"><h1>Split return evidence fixture</h1><a href="'+href(suffix)+'#rma-example">RMA example</a></section></main></html>';
          return route.fulfill({contentType:'text/html; charset=utf-8',body});
        }
        if (u.href === directory) {
          return route.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html lang="'+lang+'"><main><h1 id="before-work">Reference fixture</h1></main></html>'});
        }
        return route.abort();
      });
      const response = await page.goto(href(suffix) + '#rma-example');
      assert.equal(response.status(),200);
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      assert.equal(await page.locator('#rma-example').getAttribute('tabindex'),'-1');
      await page.waitForFunction(() => document.activeElement?.id === 'rma-example', undefined, {timeout:5000});
      assert.equal(await page.locator('#rma-example').evaluate(el => el === el.ownerDocument.activeElement),true);
      console.log(lang+' '+width+'px: native fragment focus OK');
      assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),href(suffix));
      assert.equal(await page.locator('form, input, select, textarea, button, script, iframe').count(),0);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),true);
      const scenario=await page.locator('.example p').first().innerText();
      assert.match(scenario,/RMA-014/);
      assert.equal(await page.locator('#rma-example ~ ol > li').count(),3);
      const warrantyLink = page.locator('section[aria-labelledby="rma-example"] #warranty-checklist');
      assert.equal(await warrantyLink.count(),1);
      assert.equal(await page.locator('a[href^="'+origin+'/warranty-lens/"]').count(),1);
      assert.ok((await warrantyLink.innerText()).trim());
      assert.equal(await page.locator('#plans').getAttribute('href'),plans);
      assert.equal(await page.locator('#plans').getAttribute('hreflang'),plansLanguage(lang));
      assert.equal(await page.locator('#plans').innerText(),planLabels[lang]);
      assert.equal(await page.locator('#discovery').getAttribute('href'),discovery+'#dq');
      assert.equal(await page.locator('#discovery').getAttribute('hreflang'),lang);
      assert.equal(await page.locator('#discovery').innerText(),discoveryLabels[lang]);
      assert.equal(await page.locator('footer a[href="mailto:commercial@ziontechgroup.com"]').count(),1);
      assert.equal(await page.locator('nav [aria-current="page"]').getAttribute('hreflang'),lang);
      for (const [l,s] of entries) {
        assert.equal(await page.locator('nav a[hreflang="'+l+'"]').evaluate(e=>e.href),href(s));
        assert.equal(await page.locator('link[rel=alternate][hreflang="'+l+'"]').getAttribute('href'),href(s));
      }
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('id'),'asset-return-guide');
      assert.equal(await page.locator(':focus').getAttribute('hreflang'),lang);
      assert.equal(await page.locator(':focus').getAttribute('href'),guide);
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('id'),'warranty-checklist');
      assert.equal(await page.locator(':focus').getAttribute('hreflang'),lang);
      assert.equal(await page.locator(':focus').getAttribute('href'),warranty);
      await Promise.all([page.waitForURL(warranty),page.keyboard.press('Enter')]);
      await page.waitForFunction(() => document.activeElement?.id === 'warranty-example', undefined, {timeout:5000});
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      await page.goto(href(suffix) + '#rma-example');
      await page.waitForFunction(() => document.activeElement?.id === 'rma-example', undefined, {timeout:5000});
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('id'),'asset-return-guide');
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('id'),'warranty-checklist');
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('id'),'directory-return');
      assert.equal(await page.locator(':focus').getAttribute('hreflang'),lang);
      assert.equal(await page.locator(':focus').getAttribute('href'),directory);
      await Promise.all([page.waitForURL(directory),page.keyboard.press('Enter')]);
      await page.goBack();
      await page.goto(href(suffix));
      await page.goto(href(suffix) + '#rma-example');
      await page.waitForFunction(() => document.activeElement?.id === 'rma-example', undefined, {timeout:5000});
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('id'),'asset-return-guide');
      assert.ok((await page.locator(':focus').innerText()).trim());
      await Promise.all([page.waitForURL(guide),page.keyboard.press('Enter')]);
      await page.waitForFunction(() => document.activeElement?.id === 'split-custody', undefined, {timeout:5000});
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('href'),href(suffix) + '#rma-example');
      await Promise.all([page.waitForURL(href(suffix) + '#rma-example'),page.keyboard.press('Enter')]);
      await page.waitForFunction(() => document.activeElement?.id === 'rma-example', undefined, {timeout:5000});
      console.log(lang+' '+width+'px: native split-custody focus and same-language RMA return OK');
      await page.locator('#plans').press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('id'),'discovery');
      await Promise.all([page.waitForURL(discovery+'#dq'),page.keyboard.press('Enter')]);
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),discovery);
      assert.equal(await page.locator('#dq').count(),1);
      assert.equal(await page.locator('#dq').isVisible(),true);
      await page.goto(href(suffix));
      await page.locator('#plans').press('Enter');
      await page.waitForURL(plans);
      assert.equal(await page.locator('html').getAttribute('lang'),plansLanguage(lang));
      assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),plans);
      await page.goto(href(suffix));
      await page.goto(href(suffix) + '#rma-example');
      await page.waitForFunction(() => document.activeElement?.id === 'rma-example', undefined, {timeout:5000});
      const resources = page.locator('main > section:last-of-type ul a');
      assert.equal(await resources.count(),8);
      const matcherLink = resources.nth(3);
      assert.equal(await matcherLink.getAttribute('href'),matcher);
      assert.equal(await matcherLink.getAttribute('lang'),lang);
      assert.equal(await matcherLink.getAttribute('hreflang'),lang==='en'?null:lang);
      assert.equal(await matcherLink.innerText(),matcherLabels[lang]);
      for (const id of ['asset-return-guide','warranty-checklist','directory-return']) {
        await page.keyboard.press('Tab');
        assert.equal(await page.locator(':focus').getAttribute('id'),id);
      }
      for (let n=0;n<4;n++) {
        await page.keyboard.press('Tab');
        assert.equal(await resources.nth(n).evaluate(a=>a===document.activeElement),true);
      }
      await Promise.all([page.waitForURL(matcher),page.keyboard.press('Enter')]);
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),matcher);
      console.log(lang+' '+width+'px: native Matcher destination and language');
      await page.goto(href(suffix)+'#rma-example');
      await page.waitForFunction(() => document.activeElement?.id === 'rma-example', undefined, {timeout:5000});
      assert.equal(await resources.nth(5).getAttribute('id'),'triage-related');
      assert.equal(await resources.nth(5).getAttribute('href'),triage);
      assert.equal(await resources.nth(5).getAttribute('lang'),lang);
      assert.equal(await resources.nth(5).getAttribute('hreflang'),lang);
      assert.equal(await resources.nth(5).innerText(),triageLabels[lang]);
      for (let n=0;n<3;n++) await page.keyboard.press('Tab');
      for (let n=0;n<6;n++) {
        await page.keyboard.press('Tab');
        assert.equal(await resources.nth(n).evaluate(a=>a===document.activeElement),true);
      }
      assert.equal(await resources.nth(5).evaluate(a=>getComputedStyle(a).outlineStyle),'solid');
      await Promise.all([page.waitForURL(triage),page.keyboard.press('Enter')]);
      await page.waitForFunction(() => document.activeElement?.id === 'triage-example', undefined, {timeout:5000});
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),triage.split('#')[0]);
      assert.equal(await page.locator('form, input, select, textarea, button, script, iframe').count(),0);
      await page.goBack();
      assert.equal(page.url(),href(suffix)+'#rma-example');
      assert.equal(await page.locator('.example p').first().innerText(),scenario);
      assert.equal(await resources.count(),8);
      assert.equal(await page.locator('form, input, select, textarea, button, script, iframe').count(),0);
      console.log(lang+' '+width+'px: native read-only triage destination, focus and Back preserve RMA evidence');
      await page.goto(href(suffix));
      assert.ok(requests.every(([method,url])=>method==='GET' && (url.startsWith(origin+prefix)||[guide.split('#')[0],warranty.split('#')[0],directory,plans,discovery,matcher,triage.split('#')[0]].includes(url))));
      console.log(lang+' '+width+'px: direct native Discovery #dq and Plans language; no email send');
      const [nextLang,nextSuffix] = entries[(entries.findIndex(x=>x[0]===lang)+1)%entries.length];
      await page.locator('nav a[hreflang="'+nextLang+'"]').press('Enter');
      await page.waitForURL(href(nextSuffix));
      assert.equal(await page.locator('html').getAttribute('lang'),nextLang);
      console.log(lang+' '+width+'px: keyboard, language, warranty link and legacy links OK');
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
const names = ['index.html','index-pt-br.html','index-es.html','index-fr.html','index-de.html'];
const files = Object.fromEntries(names.map(name => [name,fs.readFileSync(path.join(__dirname,'..',name),'utf8')]));
checkFooter(files);
for (const replacement of ['/zion-ai-ticket-triage/','/ticket-triage-ai/#triage-example']) {
  const mutation = {...files,'index-pt-br.html':files['index-pt-br.html'].replace(triageFor('pt-BR'),origin+replacement)};
  assert.throws(()=>checkFooter(mutation));
}
assert.throws(()=>checkFooter({...files,'index-pt-br.html':files['index-pt-br.html'].replace(triageLabels['pt-BR'],'Classifica e encaminha chamados automaticamente')}));
console.log('Localized triage legacy URL / wrong-language route / unsupported automation mutations rejected');
if(!process.argv.includes('--static-only')) {
  const {chromium} = require('playwright');
  check(files,chromium).catch(e=>{console.error(e);process.exitCode=1;});
}
