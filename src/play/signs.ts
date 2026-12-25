// The marks that stand for ways of paying attention. Each was somebody's
// object once. They are drawn with one pencil, small, and never explained.
const NS = 'http://www.w3.org/2000/svg';
const MARKS: Readonly<Record<string, string>> = {
  // A pair of work boots, one in front, going somewhere.
  listen: 'M11.2 3.6h4.9l.3 7.2c.2 1.4 4.7 1.9 4.7 5v1.5H10.6l.6-13.7Z M10.8 14.9h10.1 M8.1 6.1 5.6 7l1.3 10.3 M3.2 19.9h5.6 M12.4 20.2h8.4',
  // A folded card with times down both sides.
  ask: 'M12 5.2 4.2 3.7v15.2l7.8 1.5 7.8-1.5V3.7L12 5.2v15.2 M6.7 8.3l2.6.5 M6.7 11.6l2.6.5 M6.7 14.9l2.6.5 M17.3 8.3l-2.6.5 M17.3 11.6l-2.6.5 M17.3 14.9l-2.6.5',
  // A glass of water with something small going on in it.
  quiet: 'M5.8 3.4h12.4l-1.7 17.2H7.5L5.8 3.4Z M6.6 10.4c1.8-1.3 3.4 1.1 5.4 0s3.6 1.1 5.4 0 M9.6 14.6c.9-.6 1.6.5 2.4 0s1.5.5 2.4 0',
  // A knocker on its plate.
  answer: 'M12 2.9a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8Z M10.1 7.1A6.6 6.6 0 1 0 13.9 7.1 M9.7 18.6h4.6v2.3H9.7Z',
  // Four, and one across.
  tally: 'M6 4.6v14.6 M10 4.9v14.4 M14 4.5v14.8 M18 5v14.1 M3.2 16.6 20.9 7.3',
  // Somebody's name, with a pencil ring round it that doesn't quite meet.
  hands: 'M15.7 5.4C10 3.4 3 6 3 11.8c0 5 4.7 7.7 9.7 7.5 4.7-.2 8.5-3 8.3-7.4-.2-4-3.7-6.7-8.4-6.7 M8.1 12.9c1.2-2.3 1.9-2.2 2 0 .9-1.7 1.7-1.7 1.9 0 .8-1.2 2.3-1.3 4 0',
};
export function sign(habit: string): SVGSVGElement {
  const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'sign'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
  p.setAttribute('d', MARKS[habit] ?? 'M12 6a6 6 0 1 0 .01 0'); s.append(p); return s;
}
