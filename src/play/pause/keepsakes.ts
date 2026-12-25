// Things that kept being themselves while they went from hand to hand. Only
// the ones there are, each with the hands it has been in.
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
    return () => { left = true; shelf?.close(); };
  },
});
