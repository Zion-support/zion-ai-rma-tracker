const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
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
      await page.route('**/*', route => {
        const u = new URL(route.request().url());
        if (u.origin !== origin) return route.abort();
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
      assert.equal(await page.locator('#plans').getAttribute('href'),origin+'/en/plans/');
      assert.equal(await page.locator('#discovery').getAttribute('href'),'mailto:commercial@ziontechgroup.com?subject=RMA Tracker — Demo request');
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
check(files,chromium).catch(e=>{console.error(e);process.exitCode=1;});
