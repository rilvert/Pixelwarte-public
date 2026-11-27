// Run against "python3 resources/local_monitor.py --no-open" with Playwright installed.
// Usage: node tests/localization.cjs [url] [chromium|webkit]
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');

const url = process.argv[2] || 'http://127.0.0.1:8765';
const browserType = process.argv[3] === 'webkit' ? webkit : chromium;
const worlds = {
  classic: ['Night Office', 'Library', 'Cat Lounge', 'Rainy Café', 'Wizard’s Workshop'],
  neu: ['Evening Office', 'Library', 'Cat Café', 'Coffee Bar', 'Wizard’s Study', 'Lighthouse Bay'],
  kiesel: ['Loft Studio', 'Reading Room', 'Cats in the Sun', 'Sun Terrace', 'Observatory', 'Observation Car'],
  abenteuer: ['Campfire', 'Tavern', 'Wizard’s Tower', 'Guild Hall', 'Crystal Mine'],
};
const copy = {
  de: { home: 'Arbeitsplatz', history: 'Aktivität', visibility: 'Sichtbarkeit', notes: 'Notizen',
        prompt: 'Soll ich die violette Farbpalette für die Bibliothek übernehmen?', saved: 'Figurname gespeichert.',
        done: 'Fertigmeldung ausblenden', connection: 'Verbindungen', session: 'In Codex öffnen' },
  en: { home: 'Workspace', history: 'Activity', visibility: 'Visibility', notes: 'Notes',
        prompt: 'Should I use the purple palette for the library?', saved: 'Figure name saved.',
        done: 'Dismiss completion', connection: 'Connections', session: 'Open in Codex' },
};

async function prepare(browser, live = false) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 760 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(({live}) => {
    // Drive status changes explicitly so time spent inspecting layouts cannot change the demo.
    window.setInterval = () => 0;
    if (!live) return;
    window.bridgeCalls = [];
    const details = {
      codexEvents: { available: true, configured: true, message: '1 Sitzung · Statusmeldungen empfangen', count: 1 },
      claudeEvents: { available: false, message: 'Wartet auf lokale Sitzung im Code-Tab' },
      codex: { available: false, message: 'Bedienungshilfen freigeben' },
    };
    window.livePayload = {
      connected: true, trusted: false,
      sources: details,
      providers: { gpt: { available: true }, claude: { available: false, messages: [details.claudeEvents.message, 'App ist geschlossen'] } },
      agents: [
        { id: 'live1', name: 'Eigener Titel', provider: 'gpt', sourceKey: 'codexEvents', status: 'input',
          inputConfirmed: true, role: 'Codex · Sitzung', task: 'Wartet auf deine Antwort in Codex.',
          contextTokens: 51000, contextLimit: 100000, contextLimitEstimated: true },
        { id: 'live2', name: 'Unteragent · 1234', hasTitle: false, parentId: 'live1', provider: 'gpt',
          sourceKey: 'codexEvents', status: 'work', role: 'Codex · Unteragent' },
        { id: 'live3', name: 'Lokales Fenster', provider: 'gpt', sourceKey: 'chatgpt', status: 'rest',
          estimated: true, role: 'ChatGPT · Fenster', task: 'Der Nachrichteneditor ist bereit.' },
      ],
    };
    const postMessage = async body => {
      bridgeCalls.push(body);
      if (body.op === 'snapshot') return JSON.parse(JSON.stringify(livePayload));
      if (body.op === 'open-session') return { ok: true, exact: true };
      if (body.op === 'hooks') {
        return {
          codex: { ok: false, message: 'Konfiguration nicht lesbar: /tmp/Eigener Ordner' },
          claude: { ok: true, message: 'Ereignisanbindung entfernt.' },
        };
      }
      return true;
    };
    window.webkit = { messageHandlers: { pixelwarte: { postMessage } } };
  }, { live });
  await page.goto(url);
  await page.locator('.themeCard').first().waitFor();
  return { page, errors };
}

async function text(page, selector, expected) {
  assert.equal((await page.locator(selector).innerText()).trim(), expected, selector);
}

async function layout(page) {
  const overflow = await page.evaluate(() => {
    const selectors = [
      '.topinner', '.topright', '.providers', '.sceneHeader', '.sectionHead', '.dialogButtons',
      '.cardCaption', '.appearanceChoice', '.appearanceChoice > span', 'button.btn', '.visRow', '.statusBar',
      '.agentText small',
    ];
    return [...document.querySelectorAll(selectors.join(','))]
      .filter(el => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2)
      .map(el => [el.className, el.textContent.trim(), el.clientWidth, el.scrollWidth]);
  });
  assert.deepEqual(overflow, [], 'Horizontal clipping');
}

async function switchTo(page, language) {
  await page.selectOption('#language', language);
  assert.equal(await page.locator('html').getAttribute('lang'), language);
  await text(page, 'h1', copy[language].home);
}

async function close(page) {
  await page.click('#close');
  await page.locator('#dialog').waitFor({ state: 'hidden' });
}

async function matrix(page, language) {
  for (const width of [1100, 650, 320]) {
    await page.setViewportSize({width, height: width === 650 ? 480 : 760});
    for (const [design, titles] of Object.entries(worlds)) {
      await page.click('[data-design="' + design + '"]');
      assert.equal(await page.getAttribute('[data-design="' + design + '"]', 'aria-checked'), 'true');
      const cards = page.locator('.themeCard');
      assert.equal(await cards.count(), titles.length);
      for (const [index, title] of titles.entries()) {
        const card = cards.nth(index);
        if (language === 'en') assert.equal((await card.innerText()).trim(), title);
        await card.click();
        assert.equal(await card.getAttribute('aria-pressed'), 'true');
        await text(page, '#sceneTitle', (await card.innerText()).trim());
        for (const view of ['gpt', 'claude', 'split']) {
          await page.click('[data-provider="' + view + '"]');
          assert.equal(await page.getAttribute('[data-provider="' + view + '"]', 'aria-selected'), 'true');
          await layout(page);
        }
        await page.click('#expand');
        assert.equal(await page.getAttribute('#expand', 'aria-pressed'), 'true');
        await layout(page);
        await page.keyboard.press('Escape');
        assert.equal(await page.getAttribute('#expand', 'aria-pressed'), 'false');
      }
    }
  }
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.click('[data-provider="gpt"]');
}

async function appearances(page, language, german) {
  const sets = [
    ['classic', 'office'], ['classic', 'cats'], ['neu', 'office'], ['neu', 'cats'],
    ['neu', 'sea'], ['kiesel', 'office'], ['kiesel', 'cats'], ['abenteuer', 'camp'],
  ];
  for (const [design, world] of sets) {
    const key = design + '/' + world;
    await page.click('[data-design="' + design + '"]');
    await page.click('[data-theme="' + world + '"]');
    await page.locator('.agentRow[data-id="demo-0"]').click();
    await page.locator('#appearancePicker summary').click();
    const choices = page.locator('.appearanceChoice');
    await choices.first().waitFor();
    const descriptions = await choices.evaluateAll(buttons => buttons.map(button => button.title));
    if (language === 'de') german[key] = descriptions;
    else descriptions.forEach((description, i) => {
      if (description !== 'Afro') assert.notEqual(description, german[key][i], key + ' ' + description);
    });
    await page.setViewportSize({width:320,height:480});
    await layout(page);
    await page.setViewportSize({width:1100,height:760});
    for (let i = 0; i < descriptions.length; i++) {
      await choices.nth(i).click();
      assert.equal(await choices.nth(i).getAttribute('aria-pressed'), 'true');
    }
    await page.click('#automaticAppearance');
    assert.equal(await page.getAttribute('#automaticAppearance', 'aria-pressed'), 'true');
    await close(page);
  }
}

async function demoActions(page, language) {
  const labels = copy[language];
  await page.click('[data-design="classic"]');
  await page.click('[data-theme="office"]');
  for (const [selector, values] of [
    ['#timeSelect', ['', 'auto', 'tag', 'daemmerung', 'abend']],
    ['#weatherSelect', ['', 'sonne', 'regen', 'schnee', 'unwetter']],
  ]) {
    for (const value of values) {
      await page.selectOption(selector, value);
      assert.equal(await page.inputValue(selector), value);
    }
  }
  for (const selector of ['#statusSound', '#pause']) {
    const initial = await page.getAttribute(selector, 'aria-pressed');
    for (let i = 0; i < 2; i++) await page.click(selector);
    assert.equal(await page.getAttribute(selector, 'aria-pressed'), initial);
  }
  await page.click('#expand');
  await page.click('#expand');
  await page.click('#navStudio');
  for (const selector of ['#navLog', '#showLog']) {
    await page.click(selector);
    await text(page, '#dialogContent h2', labels.history);
    await close(page);
  }
  await page.click('#visibility');
  await text(page, '#dialogContent h2', labels.visibility);
  await page.selectOption('#idleLimit', '0');
  await page.selectOption('#listDays', '7');
  await page.locator('[data-allow="demo-0"]').uncheck();
  await close(page);
  await page.click('[data-show-agent="demo-0"]');
  await page.click('[data-provider="split"]');
  await page.setViewportSize({width:320,height:480});
  const figure=page.locator('#figures button[data-id="demo-0"]');
  await figure.scrollIntoViewIfNeeded();
  const bounds=await figure.boundingBox();
  const x=bounds.x+bounds.width/2, y=bounds.y+bounds.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+12,y);
  const target=page.locator('.seatSlot.swap').first();
  const seat=await target.boundingBox();
  await page.mouse.move(seat.x+seat.width/2,seat.y+seat.height/2,{steps:4});
  assert.match(await page.innerText('.seatSlot.target span'),language==='en'?/^Swap with /:/^Tauschen mit /);
  const label=await page.locator('.seatSlot.target span').boundingBox();
  const stage=await page.locator('#stage').boundingBox();
  assert(label.x >= stage.x && label.x + label.width <= stage.x + stage.width);
  await page.mouse.up();
  await page.setViewportSize({width:1100,height:760});
  await page.click('[data-provider="gpt"]');
  await page.locator('#figures button[data-id="demo-0"]').click();
  await text(page, 'label[for="noteText"]', labels.notes);
  await page.fill('#alias', 'Eigener Name');
  await page.click('#aliasForm button');
  await text(page, '#announce', labels.saved);
  await page.fill('#noteText', 'Eigene Notiz');
  await page.fill('#todoInput', 'Eigene Aufgabe');
  await page.click('#todoForm button');
  await page.locator('[data-todo="0"]').check();
  await page.click('[data-todo-del="0"]');
  await page.click('#toggleHidden');
  await page.click('[data-show-agent="demo-0"]');
  await page.click('#notice');
  await text(page, '.question', labels.prompt);
  await page.fill('#reply', 'Demo');
  await page.click('#replyForm button');
  await page.evaluate(() => {
    demo[2].status = 'input';
    demo[2].question = 'Soll ich die violette Farbpalette für die Bibliothek übernehmen?';
    render();
  });
  await page.evaluate(() => { markFinished(demo[3]); render(); });
  assert.equal(await page.getAttribute('.finishedTag[data-dismiss-finish="demo-3"]', 'title'), labels.done);
  await page.click('.finishedTag[data-dismiss-finish="demo-3"]');
  await page.evaluate(() => { markFinished(demo[3]); render(); });
  await page.click('.finishMark[data-dismiss-finish="demo-3"]');
  await page.click('#connect');
  await text(page, '#dialogContent h2', labels.connection);
  for (const selector of ['#setupHooks', '#removeHooks', '#useLive', '#grant']) {
    await page.click(selector);
    assert.match(await page.innerText('#connectMsg'), /Pixelwarte.app/);
  }
  await layout(page);
  await page.click('#useDemo');
}

async function cafeSigns(page) {
  await page.click('[data-design="neu"]');
  await page.click('[data-theme="cafe"]');
  const pixels=()=>page.locator('#scene').evaluate(canvas=>{
    const context=canvas.getContext('2d');
    const {top}=PixelStretch.layout(canvas.height);
    return [[30,29,60,13],[408,9,35,8],[129,11,32,7]]
      .map(([x,y,w,h])=>Array.from(context.getImageData(x,y+top,w,h).data));
  });
  await switchTo(page,'de');
  const german=await pixels();
  await switchTo(page,'en');
  const english=await pixels();
  english.forEach((sign,index)=>{
    assert(sign.some((pixel,i)=>pixel!==german[index][i]), 'Sign did not change: '+['coffee','menu','open'][index]);
  });
  await switchTo(page,'de');
  assert.deepEqual(await pixels(),german);
  await switchTo(page,'en');
}

async function liveActions(page, language) {
  const labels = copy[language];
  await switchTo(page, language);
  await page.click('[data-provider="split"]');
  assert.match(await page.locator('.rosterTeams').innerText(),
    language === 'en' ? /Waiting for a local session in the Code tab · App is closed/ : /Wartet auf lokale Sitzung im Code-Tab · App ist geschlossen/);
  await page.click('#notice');
  await text(page, '.dialogAgent h2', 'Eigener Titel');
  assert.match(await page.innerText('.helperList'), language === 'en' ? /Subagent · 1234/ : /Unteragent · 1234/);
  await text(page, '.openSession', labels.session);
  await page.click('.openSession');
  await page.locator('#dialog').waitFor({ state: 'hidden' });
  await page.click('#connect');
  await text(page, '#dialogContent h2', labels.connection);
  await text(page, '[data-source-status="codexEvents"]', language === 'en' ? '1 session · receiving status updates' : '1 Sitzung · Statusmeldungen empfangen');
  for (const checkbox of await page.locator('[data-source]').all()) {
    const enabled = await checkbox.isChecked();
    await checkbox.setChecked(!enabled);
    await checkbox.setChecked(enabled);
  }
  await page.click('#grant');
  assert.match(await page.innerText('#connectMsg'), language === 'en' ? /System Settings/ : /Systemeinstellungen/);
  for (const selector of ['#setupHooks', '#removeHooks']) {
    await page.click(selector);
    assert.match(await page.innerText('#connectMsg'), language === 'en' ? /Can’t read the configuration: \/tmp\/Eigener Ordner/ : /Konfiguration nicht lesbar: \/tmp\/Eigener Ordner/);
  }
  await page.click('#useLive');
  await layout(page);
  await close(page);
  const calls = await page.evaluate(() => bridgeCalls.map(call => [call.op, call.language]));
  for (const op of ['input-alerts', 'open-session', 'permission', 'hooks', 'snapshot', 'event-sources']) {
    assert(calls.some(([name]) => name === op), op);
  }
  assert(calls.some(([op, value]) => op === 'language' && value === language));
}

(async () => {
  const browser = await browserType.launch();
  try {
    const { page, errors } = await prepare(browser);
    const { page: live, errors: liveErrors } = await prepare(browser, true);
    for (const fresh of [page, live]) {
      assert.equal(await fresh.locator('html').getAttribute('lang'), 'en');
      await text(fresh, 'h1', copy.en.home);
    }
    const descriptions = {};
    for (const language of ['de', 'en']) {
      await switchTo(page, language);
      await matrix(page, language);
      await appearances(page, language, descriptions);
      await demoActions(page, language);
      await liveActions(live, language);
      console.log(browserType.name(), language, 'all 22 worlds, appearance presets, demo and live controls passed');
    }
    await cafeSigns(page);
    await page.reload();
    await text(page, 'h1', copy.en.home);
    await page.locator('.agentRow[data-id="demo-0"]').click();
    assert.equal(await page.inputValue('#noteText'), 'Eigene Notiz');
    await close(page);
    await switchTo(page, 'de');
    await page.reload();
    await text(page, 'h1', copy.de.home);
    assert.deepEqual([...errors, ...liveErrors], []);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
