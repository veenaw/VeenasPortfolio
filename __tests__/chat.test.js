const { initChat } = require('../chat');
const knowledge = require('../backend/knowledge.json');
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

describe('résumé search', () => {
  let win;
  const status = () => document.querySelector('#chat-status');
  const results = () => document.querySelector('#chat-log');

  beforeEach(() => {
    document.body.innerHTML = '<div id="chat-log"></div><p id="chat-status"></p><form id="chat-form"><textarea id="chat-question"></textarea><button>Search</button></form><button data-question="Go and distributed systems">Go</button>';
    win = { fetch: jest.fn().mockResolvedValue({ ok: true, json: async () => knowledge }) };
    initChat(document, win);
  });

  function submit(question) {
    document.querySelector('textarea').value = question;
    document.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));
  }

  test('a preset displays relevant sources immediately using local résumé data', async () => {
    document.querySelector('[data-question]').click();
    await tick();

    expect(win.fetch).toHaveBeenCalledWith('backend/knowledge.json');
    expect(results().textContent).toContain('Weave Communications');
    expect(results().querySelector('details').textContent).toContain('Read full résumé entry');
  });

  test('typed questions replace results and reuse the downloaded data', async () => {
    submit('faster-whisper');
    await tick();
    expect(results().textContent).toContain('AjnaLens');

    submit('IIT Bombay diploma');
    await tick();
    expect(results().textContent).toContain('expected 2026–2028');
    expect(results().textContent).not.toContain('AjnaLens');
    expect(win.fetch).toHaveBeenCalledTimes(1);
  });

  test('no matches offers a contact link', async () => {
    submit('Astrophysics');
    await tick();
    expect(results().children).toHaveLength(0);
    expect(status().querySelector('a').getAttribute('href')).toBe('#contact');
  });

  test('a failed load keeps the question and allows retry', async () => {
    win.fetch.mockResolvedValueOnce({ ok: false });
    submit('Go');
    await tick();
    expect(status().textContent).toContain('Please try again');
    expect(document.querySelector('textarea').value).toBe('Go');
    expect(document.querySelector('form button').disabled).toBe(false);

    submit('Go');
    await tick();
    expect(results().textContent).toContain('Weave Communications');
  });
});
