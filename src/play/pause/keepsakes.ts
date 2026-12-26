// Things that kept being themselves while they went from hand to hand. Only
// the ones there are, each with the hands it has been in. After them, whatever
// has been found out at the table: a bus transfer each, punched.
import type { App } from '../app.ts';
import { el } from './edge.ts';
import type { Section } from './panel.ts';
import { thingName, trailLines } from './say.ts';
import { Shelf } from './shelf.ts';

export const keepsakes = (app: App): Section => ({
  name: 'Keepsakes',
  fill(page) {
    let left = false; const box = el('ul', 'things'), shelf = app.drawn ? new Shelf(app) : null; page.append(box);
    void app.link.ask({ k: 'keepsakes' }).then(list => {
      if (left) return; if (!list.length) { page.append(el('p', '', 'Nothing has changed hands yet.')); return; }
      // The last one that came along is the one somebody is likely to be looking for.
      for (const k of list.reverse()) {
        const li = el('li'), said = el('div'); said.append(el('h3', '', thingName(k.name))); for (const l of trailLines(k)) { const p = el('p'); p.append(el('b', '', l.who)); if (l.how) p.append(' ', el('span', 'small', l.how)); said.append(p); }
        const look = shelf?.show(k.id); if (look) li.append(look); li.append(said); box.append(li);
      }
    });
    void app.link.ask({ k: 'punched' }).then(list => {
      if (left || !list.length) return; const all = el('ul', 'things'); page.append(el('h3', 'of', 'Punched transfers'), all);
      for (const f of list.reverse()) {
        const li = el('li'), said = el('div'), where = f.here ? '' : f.gone ? 'About a history you let go of.' : f.history ? `About “${f.history}.”` : 'About another history.';
        said.append(el('h3', '', f.first ? `${f.first}’s question` : 'Your question'), el('p', '', `“${f.ask}”`), el('p', 'small', f.say)); if (where) said.append(el('p', 'small', where));
        const look = shelf?.show('transfer', { who: f.hand, text: f.ask, punched: 1 }); if (look) li.append(look); li.append(said); all.append(li);
      }
    });
    return () => { left = true; shelf?.close(); };
  },
});
