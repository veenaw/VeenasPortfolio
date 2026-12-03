const stopWords = new Set('a about an and are can did do does for has have how i in is it me of on or she tell that the to veena was what when where which who with work you her experience'.split(' '));

function searchTerms(text) {
  return new Set((text.toLowerCase().match(/[a-z0-9]+/g) || [])
    .filter(word => word.length > 1 && !stopWords.has(word))
    .map(word => word === 'golang' ? 'go' : word));
}

function findResumeMatches(entries, question) {
  const terms = [...searchTerms(question)];
  return entries
    .filter(entry => entry.id !== 'links')
    .map(entry => {
      const title = searchTerms(entry.title);
      const sentences = entry.text.split(/(?<=\.)\s+/).map(text => {
        const words = searchTerms(text);
        return { text, score: terms.filter(term => words.has(term)).length };
      }).sort((a, b) => b.score - a.score);
      const words = searchTerms(entry.text);
      const score = terms.reduce((sum, term) => sum + Number(words.has(term)) + 2 * Number(title.has(term)), 0);
      const excerpt = sentences.filter(sentence => sentence.score > 0).slice(0, 2).map(sentence => sentence.text).join(' ');
      return { ...entry, score, excerpt: excerpt || sentences[0].text };
    })
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

function initChat(doc, win) {
  const form = doc.querySelector('#chat-form');
  if (!form || form.dataset.initialized) return;
  form.dataset.initialized = 'true';

  const input = doc.querySelector('#chat-question');
  const results = doc.querySelector('#chat-log');
  const status = doc.querySelector('#chat-status');
  const buttons = [form.querySelector('button'), ...doc.querySelectorAll('[data-question]')];
  let knowledge;
  let busy = false;

  async function search(question) {
    if (busy) return;
    if (!question) {
      status.textContent = 'Enter a question or choose a topic.';
      return;
    }

    busy = true;
    buttons.forEach(button => { button.disabled = true; });
    results.replaceChildren();
    status.textContent = 'Searching the résumé…';
    try {
      if (!knowledge) {
        const response = await win.fetch('backend/knowledge.json');
        if (!response.ok) throw new Error('Résumé unavailable');
        knowledge = await response.json();
      }
      const matches = findResumeMatches(knowledge, question);
      for (const match of matches) {
        const article = doc.createElement('article');
        article.className = 'chat-message';
        const heading = doc.createElement('h3');
        heading.textContent = match.title.replace(/^Résumé: /, '');
        const excerpt = doc.createElement('p');
        excerpt.textContent = match.excerpt;
        const details = doc.createElement('details');
        const label = doc.createElement('summary');
        label.textContent = 'Read full résumé entry';
        const source = doc.createElement('p');
        source.textContent = match.text;
        details.append(label, source);
        article.append(heading, excerpt, details);
        results.append(article);
      }
      if (matches.length) {
        status.textContent = `Found ${matches.length} matching résumé ${matches.length === 1 ? 'entry' : 'entries'}.`;
      } else {
        const contact = doc.createElement('a');
        contact.href = '#contact';
        contact.textContent = 'contact Veena';
        status.replaceChildren('No matching résumé entries. Try one of the topics above or ', contact, '.');
      }
    } catch {
      status.textContent = 'Could not load the résumé. Please try again.';
    } finally {
      busy = false;
      buttons.forEach(button => { button.disabled = false; });
    }
  }

  for (const button of buttons.slice(1)) {
    button.addEventListener('click', () => {
      input.value = button.dataset.question;
      search(input.value);
    });
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    search(input.value.trim());
  });
}

if (typeof module !== 'undefined') module.exports = { initChat };
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initChat(document, window));
  else initChat(document, window);
}
