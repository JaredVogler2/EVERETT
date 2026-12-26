// What a mouth does with a line of text: which of its fourteen shapes, when, and
// how firmly, worked out from the letters. This is no dictionary. It knows the
// rules of plain English spelling, a list of common words that break them, which
// words of a sentence are leant on, and where somebody has to breathe. It is run
// once for a line, and whoever speaks reads along in it.
import { clamp } from './rig.ts';

/** The shapes, in the order in which mind.ts plays them: six that open, eight that close. */
export const SHAPES = ['aa_02', 'ao_03', 'ey_eh_uh_04', 'er_05', 'y_iy_ih_ix_06', 'w_uw_07', 'l_14', 's_z_15', 'sh_ch_jh_zh_16', 'th_dh_17', 'f_v_18', 'd_t_n_19', 'k_g_ng_20', 'p_b_m_21'] as const;
export const VOWEL_SHAPES = 6, SHUT = 13;

/** One letter for each sound: shape, how firmly, how far the jaw drops, how long. P is p, b and m; F f and v; T th; D d, t and n; s s and z; S sh, ch and j; k k, g and ng. */
const SOUND: Record<string, readonly (readonly [number, number, number, number])[]> = {
  a: [[0, .78, .85, 1.25]], A: [[0, .62, .66, 1]], o: [[1, .95, .72, 1.25]], e: [[2, .90, .58, 1]], U: [[5, .45, .30, .85]], '@': [[2, .35, .28, .5]], R: [[3, .90, .38, 1.15]], I: [[4, .70, .30, .8]], i: [[4, 1, .22, 1.2]], u: [[5, 1, .20, 1.2]],
  E: [[2, .90, .55, .95], [4, .70, .25, .6]], Y: [[0, .74, .80, 1.05], [4, .70, .28, .6]], O: [[1, .90, .62, .95], [5, .85, .25, .65]], W: [[0, .76, .80, 1], [5, .80, .28, .65]], J: [[1, .95, .65, .95], [4, .75, .28, .65]],
  P: [[SHUT, 1, 0, .66]], F: [[10, .95, .08, .72]], T: [[9, .85, .14, .6]], D: [[11, .60, .12, .5]], s: [[7, .75, .06, .75]], S: [[8, .95, .10, .8]], k: [[12, .40, .22, .55]], l: [[6, .70, .22, .55]], r: [[3, .60, .18, .5]], w: [[5, .90, .12, .55]], y: [[4, .70, .14, .4]], h: [[-1, 0, .22, .35]],
};
const isVowel = (c: string) => 'aAoeU@RIiuEYOWJ'.includes(c);

/** Words that are not said the way they are written. */
const ODD: Record<string, string> = Object.fromEntries((
  'the:T@ a:@ an:AD of:@F to:D@ too:Du two:Du do:Du does:DAs doesnt:DAsD done:DAD dont:DOD go:kO so:sO no:DO who:hu whos:hus whose:hus what:wAD whats:wADs was:wAs wasnt:wAsD were:wR where:wer there:Ter theres:Ters their:Ter they:TE theyre:Ter them:TeP that:TAD thats:TADs this:TIs these:Tis those:TOs one:wAD ones:wADs once:wADs you:yu your:yor youre:yor yours:yors youve:yuF youll:yul i:Y im:YP id:YD ive:YF ' +
  'said:seD says:ses have:hAF havent:hAFD has:hAs had:hAD been:PID be:Pi he:hi hes:his she:Si shes:Sis we:wi weve:wiF well:wel me:Pi my:PY by:PY buy:PY why:wY eye:Y eyes:Ys are:ar arent:arD our:Wr or:or for:For from:FrAP some:sAP come:kAP coming:kAPIk comes:kAPs something:sAPTIk someone:sAPwAD somebody:sAPPaDi sometimes:sAPDYPs anything:eDiTIk nothing:DATIk everything:eFriTIk everybody:eFriPaDi everyone:eFriwAD every:eFri very:Feri any:eDi anybody:eDiPaDi anyone:eDiwAD many:PeDi people:PiP@l ' +
  'could:kUD couldnt:kUDD would:wUD wouldnt:wUDD should:SUD shouldnt:SUDD good:kUD look:lUk looks:lUks looking:lUkIk book:PUk took:DUk foot:FUD stood:sDUD wood:wUD put:PUD push:PUS pull:PUl full:FUl enough:iDAF though:TO through:Tru thought:ToD tough:DAF rough:rAF cough:koF bought:PoD brought:PrOD caught:koD taught:DoD daughter:DoDR laugh:lAF know:DO knows:DOs known:DOD knew:Du now:DW how:hW hows:hWs down:DWD town:DWD brown:PrWD crown:krWD own:OD show:SO water:woDR ' +
  'again:@keD against:@keDsD great:krED break:PrEk bread:PreD dead:DeD head:heD ready:reDi heavy:heFi already:olreDi weather:weTR leather:leTR breath:PreT instead:IDsDeD death:DeT meant:PeDD friend:FreD friends:FreDs sure:SUr machine:P@SiD hour:Wr hours:Wrs honest:aDIsD island:YlAD half:hAF talk:Dok walk:wok wear:wer bear:Per tear:Der heart:harD heard:hRD earth:RT early:Rli learn:lRD four:For fours:Fors move:PuF love:lAF above:@PAF give:kIF giving:kIFIk live:lIF living:lIFIk gone:koD lose:lus whole:hOl only:ODli both:POT most:POsD almost:olPOsD ' +
  'child:SYlD children:SIlDrID wild:wYlD mild:PYlD kind:kYDD find:FYDD mind:PYDD behind:PihYDD busy:PIsi business:PIsDIs women:wIPID woman:wUPID pretty:PrIDi minute:PIDID minutes:PIDIDs money:PADi month:PADT monday:PADDE son:sAD won:wAD front:FrADD wonder:wADDR other:ATR mother:PATR brother:PrATR another:@DATR cover:kAFR father:FaTR young:yAk country:kADDri couple:kAP@l double:DAP@l trouble:DrAP@l touch:DAS soup:suP group:krup blood:PlAD flood:FlAD school:skul shoe:Su shoes:Sus because:PikAs here:hir heres:hirs evening:iFDIk clothes:klOs iron:YRD engine:eDSID tired:DYRD ' +
  'yes:yes yeah:yeA okay:OkE ok:OkE oh:O ah:a hm:P hmm:P mm:P uh:A huh:hA mr:PIsDR mrs:PIsIs dr:DakDR st:sED isnt:IsD didnt:DIDD wont:wOD cant:kAD lets:leDs its:IDs it:ID is:Is in:ID on:aD if:IF as:As at:AD us:As up:AP not:DaD and:AD but:PAD with:wIT his:hIs her:hR him:hIP then:TeD than:TAD when:weD more:Por'
).split(' ').map(x => x.split(':') as [string, string]));
/** Endings and beginnings and what lies between, longest first. ^ is the start of a word, $ its end. */
const RULES: readonly (readonly [string, string])[] = ('^kn=D ^gn=D ^wr=r ^ps=s ^wh=w tion=S@D sion=S@D cian=S@D ture=S@ dge=S tch=S sch=sk ight=YD eigh=E igh=Y augh=o ough=o all$=ol alls$=ols alk=ok old=OlD olk=Ok alm=aP mb$=P ing$=Ik ings$=Iks ous$=@s ment$=P@DD ments$=P@DDs ful$=F@l age$=IS ck=k ng=k nk=k ph=F gh= ch=S sh=S th=T qu=kw wor=wR war=wor wa=wa wh=w ' +
  'eau=O air=er are$=er ear=ir eer=ir oor=or our=or oar=or ore=or ire$=YR ure$=ur ai=E ay=E ea=i ee=i ei=i eye=Y ey$=i ey=E ie=i oa=O oe$=O oi=J oy=J oo=u ou=W ow$=O ows$=Os ow=W au=o aw=o ew=u ue$=u ui=u ar=ar er=R ir=R ur=R or=or ss=s ll=l').split(' ').map(x => x.split('=') as [string, string]);
const LONG: Record<string, string> = { a: 'E', e: 'i', i: 'Y', o: 'O', u: 'u', y: 'Y' }, SHORT: Record<string, string> = { a: 'A', e: 'e', i: 'I', o: 'a', u: 'A', y: 'I' }, LAST: Record<string, string> = { a: '@', i: 'i', o: 'O', u: 'u' };
const PLAIN: Record<string, string> = { b: 'P', p: 'P', m: 'P', f: 'F', v: 'F', d: 'D', t: 'D', n: 'D', s: 's', z: 's', k: 'k', q: 'k', l: 'l', r: 'r', w: 'w', j: 'S', x: 'ks' }, vowelLetter = (c: string | undefined) => !!c && 'aeiouy'.includes(c);

/** The sounds of one word, a letter each. */
export function sounds(word: string): string {
  const w = word.toLowerCase().replace(/[’']/g, ''); if (!w) return ''; if (/[’']ll$/i.test(word) && ODD[w.slice(0, -2)]) return ODD[w.slice(0, -2)] + 'l'; if (/^i[’']ll$/i.test(word)) return 'Yl'; const known = ODD[w]; if (known !== undefined) return known; let out = '', i = 0; const n = w.length, some = () => /[aAoeU@RIiuEYOWJ]/.test(out);
  outer: while (i < n) {
    const c = w[i], rest = n - i;
    // The endings that are not letters.
    if (i > 0 && rest === 2 && w.endsWith('ed') && some()) { out += /[td]/.test(w[i - 1]) ? 'ID' : 'D'; break; } if (i > 0 && rest === 2 && w.endsWith('es') && some()) { out += /[sxz]|ch|sh|[cg]/.test(w.slice(Math.max(0, i - 2), i)) ? 'Is' : 's'; break; } if (i > 1 && rest === 2 && w.endsWith('le') && !vowelLetter(w[i - 1])) { out += '@l'; break; } if (i > 1 && rest === 3 && /l[e][sd]$/.test(w) && !vowelLetter(w[i - 1])) { out += w.endsWith('s') ? '@ls' : '@lD'; break; } if (rest === 1 && c === 'e' && some()) break; if (c === 'y' && rest === 1) { out += some() ? 'i' : 'Y'; break; } if (c === 'y' && i === 0) { out += 'y'; i++; continue; }
    // An e at the end that makes the vowel before it long.
    if (vowelLetter(c) && !vowelLetter(w[i + 1]) && w[i + 1] !== 'r' && w[i + 1] !== 'x' && w[i + 1] !== 'w' && !vowelLetter(w[i - 1]) && (/^e(s|d|r|rs|ly|ment)?$/.test(w.slice(i + 2)) || /^ing$/.test(w.slice(i + 2)) || w.slice(i + 1) === 'the' || w.slice(i + 1) === 'ste')) { out += LONG[c]; i++; continue; }
    if (w.slice(i) === 'ie' || w.slice(i) === 'ies') { out += some() ? 'i' : 'Y'; if (w.endsWith('s')) out += 's'; break; }
    for (const [p, s] of RULES) { const start = p[0] === '^', end = p.endsWith('$'), t = p.slice(start ? 1 : 0, end ? -1 : undefined); if (start && i || end && i + t.length !== n || !w.startsWith(t, i)) continue; out += s; i += t.length; continue outer; }
    if (w[i + 1] === c && !vowelLetter(c)) { i++; continue; }
    if (vowelLetter(c)) { out += rest === 1 && LAST[c] ? LAST[c] : (c === 'o' || c === 'u') && !vowelLetter(w[i + 1]) && w[i + 1] !== undefined && vowelLetter(w[i + 2]) ? LONG[c] : SHORT[c]; i++; continue; }
    if (c === 'c') out += /[eiy]/.test(w[i + 1] ?? '') ? 's' : 'k'; else if (c === 'g') out += /[eiy]/.test(w[i + 1] ?? '') && (i > 0 || /^(gen|gia|gin|gem|gym|ger)/.test(w)) ? 'S' : 'k'; else if (c === 'h') out += vowelLetter(w[i + 1]) ? 'h' : ''; else out += PLAIN[c] ?? ''; i++;
  } return some() || out ? out : 'P';
}

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = 'oh ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const count = (n: number): string => n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '') : n < 1000 ? ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + count(n % 100) : '') : n >= 1100 && n < 2100 && n % 1000 >= 10 ? count(Math.floor(n / 100)) + ' ' + (n % 100 ? n % 100 < 10 ? 'oh ' + ONES[n % 10] : count(n % 100) : 'hundred') : n < 1e6 ? count(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + count(n % 1000) : '') : 'million';
/** Figures as they are read out. */
export const spoken = (text: string): string => text.replace(/\$\s?(\d+(?:,\d{3})*)/g, '$1 dollars').replace(/(\d{1,2}):(\d\d)/g, (_, h: string, m: string) => count(Number(h)) + ' ' + (m === '00' ? 'o’clock' : m[0] === '0' ? 'oh ' + ONES[Number(m[1])] : count(Number(m)))).replace(/\d+(?:,\d{3})*/g, d => ' ' + count(Math.min(1e6, Number(d.replace(/,/g, '')))) + ' ').replace(/%/g, ' percent').replace(/&/g, ' and ');

const LIGHT = new Set('a an the of to for in on at by with from as and or but if then than that this it its is am are was were be been do does did have has had i im ive id me my you your youre he his him she her hers we us our they them their there so just got get can could would will shall should ill well thats theres whats'.split(' '));
const LATE = /^(a(?=[bcdfglmnpqrstw]{1,2}[aeiou])|be|re|de|un|in|con|com|pre|ex|en|dis|mis|for|per|pro|sur|to)[a-z]{3,}/;
/** What a word does to whoever says it: 0 glad, 1 sad, 2 cross, 3 afraid. */
const MEANS: Record<string, number> = {}; ('thank thanks love lovely happy glad wonderful beautiful darling sweetheart birthday ha haha funny laugh proud perfect|sorry died dead death funeral goodbye lost alone miss missed cry crying hurt never gone buried|damn hell hate stupid liar shut fool nonsense blame|afraid scared careful worry worried danger help hurry trouble wrong').split('|').forEach((l, k) => { for (const x of l.split(' ')) MEANS[x] = k; });
/** Small answers of the head: 1 it is shaken, 2 it nods. */
const SAYS: Record<string, number> = { no: 1, nope: 1, never: 1, not: 1, nothing: 1, nobody: 1, none: 1, dont: 1, cant: 1, wont: 1, yes: 2, yeah: 2, yep: 2, sure: 2, right: 2, okay: 2, exactly: 2, of_course: 2 };

export interface Talk {
  /** how many movements */ n: number; at: Float32Array; len: Float32Array; /** -1 when the lips have nothing to do */ shape: Int8Array; firm: Float32Array; jaw: Float32Array; /** how hard the syllable is leant on, on the movement that opens it, else 0 */ stress: Float32Array;
  /** Pauses: when, how long, and what kind: 1 a comma, 2 a full stop, 3 a question, 4 a shout. */ stops: { at: number; len: number; kind: number }[];
  /** Heads that nod or shake with a word. */ nods: { at: number; kind: number; k: number }[];
  /** When the first sound comes, after a breath, and when the last one is over. */ lead: number; end: number; words: number; asks: boolean; shouts: boolean; /** glad, sad, cross, afraid: what the words themselves do to a face, 0..1 */ tone: [number, number, number, number];
}

/** Work a line out. seconds: how long there is. pace: over 1 for people who take their time. */
export function utter(text: string, seconds: number, pace = 1, energy = 0.6): Talk {
  const at: number[] = [], len: number[] = [], shape: number[] = [], firm: number[] = [], jaw: number[] = [], stress: number[] = [], stops: Talk['stops'] = [], nods: Talk['nods'] = [], tone: [number, number, number, number] = [0, 0, 0, 0]; let t = 0, words = 0, asks = false, shouts = false; const unit = 0.083 * pace;
  // Words and the pauses between them.
  const bits: { w: string; stop: number; wait: number }[] = []; for (const m of spoken(text).replace(/\.\.\./g, '…').matchAll(/([\p{L}][\p{L}’']*)|(\s*[—–…]|\s-\s|[,;:.!?]+)/gu)) { if (m[1]) { bits.push({ w: m[1], stop: 0, wait: 0 }); continue; } const last = bits[bits.length - 1]; if (!last) continue; const s = m[2], stop = s.includes('!') ? 4 : s.includes('?') ? 3 : /[.…]/.test(s) ? 2 : 1, wait = stop > 1 ? s.includes('…') ? 0.52 : 0.40 : /[—–-]/.test(s) ? 0.30 : /[;:]/.test(s) ? 0.28 : 0.20; if (/^(mr|mrs|dr|st)$/i.test(last.w) && s === '.') continue; last.stop = Math.max(last.stop, stop); last.wait = Math.max(last.wait, wait); if (stop === 3) asks = true; if (stop === 4) shouts = true; }
  for (let i = 0; i < bits.length; i++) {
    const { w } = bits[i], key = w.toLowerCase().replace(/[’']/g, ''), code = sounds(w), light = LIGHT.has(key); words++; let ends = i === bits.length - 1 || bits[i].stop > 0, focus = false; if (!light) { focus = true; for (let k = i + 1; k < bits.length && !ends; k++) { if (!LIGHT.has(bits[k].w.toLowerCase().replace(/[’']/g, ''))) { focus = false; break; } if (bits[k].stop) break; } } void ends; ends = i === bits.length - 1 || bits[i].stop > 0;
    let beats = 0; for (const c of code) if (isVowel(c)) beats++; const main = beats < 2 ? 0 : /(S@D|S@DD)s?$/.test(code) ? beats - 2 : LATE.test(key) ? 1 : 0, lean = light ? 0.32 : focus ? 1 : 0.74; let b = -1, was = '';
    if (MEANS[key] !== undefined) tone[MEANS[key]] += 0.7; if (SAYS[key]) nods.push({ at: t, kind: SAYS[key], k: key === 'no' || key === 'yes' || key === 'never' || SAYS[key] === 2 ? 1 : 0.5 });
    for (const c of code) {
      const q = SOUND[c]; if (!q) continue; const v = isVowel(c); if (v) b++; if (c === was && !v) { len[len.length - 1] += unit * 0.2; t += unit * 0.2; continue; } was = c; const s = v ? b === main ? lean : lean * 0.42 : 0, last = ends && b === beats - 1;
      q.forEach((x, k) => { const l = unit * x[3] * (v ? 0.72 + 0.55 * s : 0.94 + 0.12 * lean) * (last ? 1.24 : 1); at.push(t); len.push(l); shape.push(x[0]); firm.push(x[1] * (v ? 0.55 + 0.45 * Math.min(1, s + 0.25) : 0.80 + 0.20 * lean)); jaw.push(x[2] * (v ? 0.45 + 0.55 * s : 1)); stress.push(v && k === 0 ? s : 0); t += l; });
    }
    if (bits[i].stop) { const wait = i === bits.length - 1 ? 0 : bits[i].wait; stops.push({ at: t, len: wait, kind: bits[i].stop }); if (wait) { at.push(t); len.push(wait); shape.push(-1); firm.push(0); jaw.push(0); stress.push(0); t += wait; } }
  }
  // There is so much time. Whoever has more of it than they need does not drawl; whoever has less hurries, and first of all over the pauses.
  const hush = stops.reduce((s, x) => s + x.len, 0), talk = t - hush, want = words > 8 || seconds > 2.7 ? 0.36 : words > 3 ? 0.20 : 0.10, lead = Math.min(want, seconds * 0.16), room = Math.max(0.12, seconds - lead - 0.06); let q = 1, h = 1; if (t > room) { h = clamp((room - talk) / Math.max(1e-6, hush), 0.42, 1); q = clamp((room - hush * h) / Math.max(1e-6, talk), 0.02, 1); } else if (t > 0) { const free = room - t; q = 1 + Math.min(0.20, free * 0.6 / talk); h = hush > 0 ? 1 + Math.min(0.7, (room - talk * q - hush) * 0.7 / hush) : 1; }
  let from = 0, to = lead, s = 0, k = 0; for (let i = 0; i < at.length; i++) { const quiet = shape[i] === -1 && jaw[i] === 0, l = len[i] * (quiet ? h : q); while (k < nods.length && nods[k].at <= from + 1e-6) nods[k++].at = to; if (quiet && s < stops.length) { while (s < stops.length - 1 && stops[s].len === 0) stops[s++].at = to; stops[s].at = to; stops[s++].len = l; } from += len[i]; at[i] = to; len[i] = l; to += l; } while (k < nods.length) nods[k++].at = to; for (; s < stops.length; s++) { stops[s].at = to; stops[s].len = 0; }
  void energy; return { n: at.length, at: Float32Array.from(at), len: Float32Array.from(len), shape: Int8Array.from(shape), firm: Float32Array.from(firm), jaw: Float32Array.from(jaw), stress: Float32Array.from(stress), stops, nods, lead, end: at.length ? to : 0, words, asks, shouts, tone: tone.map(x => Math.min(1, x)) as Talk['tone'] };
}
