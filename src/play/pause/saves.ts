// Where the town is kept, said plainly, with a way to take it along, bring one
// in, and go back to the one before. Anything that replaces a town says so
// first, and what it replaces is still there afterwards.
import { WORDS } from '../../save/index.ts';
import { offlineState, onOffline } from '../../save/offline.ts';
import type { App } from '../app.ts';
import type { Frame } from '../host.ts';
import { button, el, id } from './edge.ts';
import type { Section } from './panel.ts';
import { ago, clockOf, placeLine } from './say.ts';
import { copyName, isCopy, seed, type Towns } from './towns.ts';
import type { Back, Entry } from './vault.ts';

/** Hand a file to the browser to put wherever this person keeps things. */
export function handOver(file: Blob, name: string) { const a = el('a'), url = URL.createObjectURL(file); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60_000); }
/** Firefox asks the player before it promises to keep anything. The others decide by themselves and say nothing. */
export const ASKS = typeof CSS !== 'undefined' && CSS.supports('-moz-appearance', 'none');

export function saves(app: App, towns: Towns, goTo: (f: Frame, fresh: boolean, note?: string) => unknown): Section {
  return { name: 'Your town', aside: () => towns.status(), fill(page, panel) {
    const now = el('p', 'status', towns.status()), told = el('p', 'told'), box = el('div', 'entries'), list = el('ul', 'copies'), kept = towns.onkept; told.setAttribute('role', 'status'); page.append(now, told, box);
    const tell = (s: string) => { told.textContent = ''; requestAnimationFrame(() => { told.textContent = s; }); }; towns.onkept = () => { kept(); now.textContent = towns.status(); };
    const arrive = (r: Back, note?: string) => { if (r.ok) panel.carryOn(() => goTo(r.frame, false, note)); else tell(r.why); };
    const take = async (slot?: string) => { const r = await towns.file(slot); if (!r.ok) { tell(r.why); return; } handOver(r.file, r.name); tell(`It is called ${r.name}. It went wherever this browser puts files.`); };

    /** One line with something to press on it. */
    const entry = (text: string, aside: string, press: (b: HTMLButtonElement) => unknown) => { const d = el('div', 'entry'), b = button('row', '', press); b.append(el('span', '', text)); if (aside) b.append(el('span', 'aside', aside)); d.append(b); box.append(d); return b; };
    /** What was pressed turns into a question in the same place, and back again. */
    const ask = (b: HTMLElement, what: HTMLElement) => { const shut = (): boolean => { panel.within(null); if (what.isConnected) what.replaceWith(b); b.focus(); return true; }; b.replaceWith(what); panel.within(shut); return shut; };
    /** Something that cannot be taken back by looking away is asked twice. */
    const twice = (b: HTMLElement, say: string[], yes: string, no: string, go: () => unknown) => {
      const q = el('div', 'twice'), ps = say.filter(Boolean).map((s, i) => el('p', i ? 'small' : '', s)), shut = ask(b, q);
      // A second Enter in the same place must never erase a copy or start over.
      const stay = button('act', no, shut), y = button('act', yes, async () => { await go(); if (q.isConnected) shut(); else panel.within(null); });
      q.append(...ps, stay, y); const about = ps.map(id).join(' '); for (const answer of [stay, y]) answer.setAttribute('aria-describedby', about);
      stay.focus();
    };

    const row = (e: Entry): HTMLElement => {
      const li = el('li'), name = copyName(e.slot), does = el('div', 'does'); li.append(el('h3', '', name), el('p', 'small', e.good ? `${placeLine(e.reminder)} Put away ${ago(e.savedAt, Date.now())}.${e.held ? ' ' + WORDS.held : ''}` : e.why ?? ''));
      if (e.good) does.append(button('act', 'Go there', async () => { const r = await towns.go(e.slot); arrive(r, r.ok ? r.note : ''); }), button('act', 'Take it with you', () => take(e.slot)));
      if (isCopy(e.slot)) does.append(button('act', 'Let it go', b => twice(b, ['A town that is let go of cannot be put back.'], 'Let it go', 'Keep it', async () => { await towns.letGo(e.slot); await draw(); tell('It is gone.'); panel.settle(list.querySelector('button') ?? first); })));
      for (const b of does.querySelectorAll('button')) b.setAttribute('aria-label', `${b.textContent}: ${name}`); li.append(does); return li;
    };
    const draw = async () => { const l = (await towns.list()).filter(e => e.slot !== 'auto' && (isCopy(e.slot) || !towns.same(e))); list.replaceChildren(...l.map(row)); };

    let first: HTMLElement | null = null; if (!towns.idle) {
      first = entry('Take it with you', 'One file, to open here again or anywhere else.', () => take()); const copy = entry('Keep a copy', 'Under a name of its own.', b => {
        const form = el('form', 'naming'), l = el('label', '', 'What should it be called?'), name = el('input'), does = el('div', 'does'), yes = el('button', 'act', 'Keep it'), shut = ask(b, form), v = app.frame?.view; yes.type = 'submit';
        name.type = 'text'; name.maxLength = 60; name.autocomplete = 'off'; name.enterKeyHint = 'done'; name.value = v ? `${app.frame!.people[v.who]?.first ?? 'Between people'}, ${clockOf(v.t)}` : 'A copy'; l.append(name); does.append(yes, button('act', 'Never mind', shut)); form.append(l, does);
        form.addEventListener('submit', e => { e.preventDefault(); void towns.copy(name.value).then(async s => { await draw(); shut(); tell(s ? `Kept as “${s}.”` : 'That copy could not be kept.'); }); }); name.focus(); name.select();
      }); copy.closest('.entry')!.after(list);
      // One from somewhere else. Looked at first, and nothing changes until somebody says yes.
      const pick = el('input'), bring = entry('Bring one in', 'From a file.', () => pick.click()); pick.type = 'file'; pick.hidden = true; pick.accept = '.everett,application/octet-stream'; pick.setAttribute('aria-label', 'A town from a file'); page.append(pick);
      pick.addEventListener('change', () => { const file = pick.files?.[0]; pick.value = ''; if (file) void towns.look(file).then(r => { if (!r.ok) { tell(r.why); return; } tell(''); twice(bring, [`${placeLine(r.reminder)} Put away ${ago(r.at, Date.now())}.`, r.note ?? '', 'The town you are in now will be the one before.'], 'Go there', 'Leave it', async () => arrive(await towns.take())); }); });
      entry('Start a new town', 'New people, on the same evening.', b => twice(b, ['The town you are in now will be the one before.'], 'Start it', 'Stay here', async () => { try { const f = await towns.leave(seed()); panel.carryOn(() => goTo(f, true)); } catch (e) { tell((e as Error).message); } })); void draw();
      // How long it stays, where somebody can do something about it.
      void towns.sizes().then(s => { if (!page.isConnected || s.staying !== false || !ASKS || towns.trouble !== 'none') return; const b = entry('Ask this browser to hold on to it', 'Otherwise it may clear the town away when the device runs short of room.', async () => { const ok = await towns.stay(); tell(ok ? 'It said yes.' : 'It would rather not. Take the town with you now and then.'); if (ok) { b.closest('.entry')!.remove(); panel.settle(null); } }); });
    }
    const off = el('p', 'small', 'It plays without a connection too.'), wire = () => { off.hidden = offlineState() !== 'ready'; }; page.append(off); wire(); const stop = onOffline(wire);
    return () => { towns.onkept = kept; stop(); };
  } };
}
