import {plan} from './hangar.mjs';
import {timeline,butterfly} from './butterfly.mjs';
import {create, choose, fork, read} from './crossing.mjs';
import {mountTide} from './tide.mjs';

const $ = selector => document.querySelector(selector);
const scene = $('#scene');
const sound = $('#sound');
const water = $('#water');
const note = 'everett.bellwether.study.v1';
let background;
try { background = mountTide(water); }
catch (error) { console.info('Using the still sky.', error.message); }

let branch = create(), previous = null, shift = null, anchor = null;
let page = 'game', targets = [], lockPast = false, candidate = 0;
try {
  const saved = JSON.parse(localStorage.getItem(note));
  const valid = read(saved);
  branch = valid.actions.reduce(choose,create());
  if (Array.isArray(saved.shift)) shift = plan(branch,saved.shift).moves;
  if (saved.anchor) anchor = timeline(saved.anchor).actions;
} catch { /* First visit or storage unavailable. Play in memory. */ }

let audio;
let audible = false;
function chime(index) {
  if (!audible || !audio) return;
  const now = audio.currentTime;
  const faces = [[293.66,440,587.33],[220,329.63,440],[246.94,369.99,493.88],[293.66,440,587.33,739.99]];
  faces[index].forEach((frequency,beat) => {
    const start = now + [0,.16,.53,1.08][beat];
    for (const [octave,volume] of [[1,.042],[2.007,.009],[3.02,.004]]) {
      const tone = audio.createOscillator(), level = audio.createGain();
      tone.frequency.value = frequency * octave;
      level.gain.setValueAtTime(.0001,start);
      level.gain.exponentialRampToValueAtTime(volume,start+.012);
      level.gain.exponentialRampToValueAtTime(.0001,start+1.75);
      tone.connect(level).connect(audio.destination);
      tone.start(start);
      tone.stop(start+1.8);
    }
  });
}
sound.addEventListener('click',async () => {
  try {
    if (audible) { audible=false; await audio.close(); audio=null; }
    else {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      await audio.resume();
      audible=true;
      chime(branch.actions.length);
    }
    sound.setAttribute('aria-pressed', String(audible));
    sound.querySelector('span').textContent = audible ? 'Sound on' : 'Sound off';
  } catch { sound.hidden = true; }
});
const arrow = '<svg viewBox="0 0 26 15" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M1 7.5h23M17 1l7 6.5-7 6.5"/></svg>';
const alternate = {sail:'wait',wait:'sail',give:'keep',keep:'give',hold:'leave',leave:'hold'};
const labels = {sail:'Sail at 6:10',wait:'Wait four minutes',keep:'Keep the token',give:'Give it to Jo',leave:'Leave at 6:20',hold:'Hold until 6:23'};
const stamp = minutes => '6:' + String(minutes).padStart(2,'0');
function tell(s) {
  switch (s.step) {
    case 0: return ['Nell · Ferry pilot','6:10 pm','Two figures on the pier.',
      'Six riders need the 6:20 bus on the far bank. The crossing takes nine minutes. Two mechanics are running from the hangar. One seat left. They need four minutes.'];
    case 1: return ['Kit · Aircraft mechanic','6:14 pm',s.late ? 'She waited for you.' : 'You can still hear the bell.',
      (s.late ? 'The last seat gets you in at 6:23.' : 'The ferry’s gone. One seat on the launch gets you in at 6:32.') +
      ' One token. At 6:25 Jo’s club shows its robot. Your little girl expects a story and a wind-up bird you 3D printed. One of you sleeps at work.'];
    case 2: return ['Ruth · Bus driver','6:18 pm','Three tickets in the mirror.',
      'Leave on time and all three riders catch the train. Wait and you can take six off the ferry, even if it’s late. Nell’s boy Ari will be here at 6:22 for his first night shift.'];
    default: {
      const heading = s.kitOnTime ? 'She kept the light on.' : s.joOnTime ? 'The robot plays one note.' :
        s.tokenTo==='Kit' ? 'The book is on her pillow.' : 'The club went on without her.';
      const stayed = s.kitHomeTonight ? 'Jo' : 'Kit';
      const result = s.kitOnTime ? 'Wren makes Dad wind the little heron again.' : s.joOnTime ? 'Jo helps the kids steer their robot to the piano.' :
        s.kitHomeTonight ? 'His daughter is asleep.' : 'The robot made its debut without her.';
      const rider = s.tokenTo+' reaches town at '+stamp(s.rideAt)+'. '+result+' '+stayed+' sleeps at the yard.';
      const bus = (s.transfers ? 'All six make the bus. ' : 'Six reach the stop three minutes late. ') +
        (s.ariAboard ? 'Ari gets to work. ' : 'Ari misses his ride. ') +
        (s.trainMade ? 'Three catch the train.' : 'Three miss the train by two minutes.');
      return ['Bellwether Cut','That evening',heading,rider,bus];
    }
  }
}
function crossingScreen() {
  const s = read(branch);
  const [person,time,heading,story,aftermath] = tell(s);
  const finished = s.step===3;
  const moves = finished ? s.actions.map(action => alternate[action]) : s.options;
  const buttons = moves.map((action,i) => '<button type="button" class="choice" data-index="'+i+
    '" data-action="'+action+'">'+labels[action]+arrow+'</button>').join('');
  const marks = [0,1,2].map(i => '<i class="'+(i<=s.step?'on':'')+'"></i>').join('');
  scene.classList.toggle('end',finished);
  scene.innerHTML = '<p class="kicker"><span aria-hidden="true" class="sequence">'+marks+
    '</span>'+person+'<span class="time">'+time+'</span></p><h1 tabindex="-1">'+heading+'</h1>'+
    '<p class="story">'+story+'</p>'+(finished ? '<p class="aftermath">'+aftermath+'</p>'+
    '<p class="past">Change one choice · Keep the other two</p>' : '')+
    '<div class="choices">'+buttons+'</div>'+(finished && previous ?
    '<button type="button" class="switch">Compare with the last crossing</button>' : '');
  background?.setScene({view:['pilot','worker','driver','memory'][s.step],late:!!s.late,
    departed:s.step>=2 || (s.step===1 && !s.late),dusk:finished});
  if (finished) scene.innerHTML = scene.innerHTML + '<button type="button" class="next" data-action="future">Eighteen years later'+arrow+'</button>';
}
function show(initial=false,refocus='') {
  water.className=shift===null?'':'flight';
  if (shift===null) crossingScreen();
  else nextScreen();
  if (!initial) {
    try { localStorage.setItem(note,JSON.stringify({...branch,shift,anchor})); } catch { /* Session-only play. */ }
    const target=refocus && scene.querySelector?.('[data-action="'+refocus+'"]');
    if (target) target.focus({preventScroll:true});
    else { $('h1').focus({preventScroll:true}); window.scrollTo(0,0); }
    chime(shift===null ? branch.actions.length : shift.length);
    if (!refocus && scene.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      scene.animate([{opacity:.18,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:340,easing:'ease-out'});
  }
}
scene.addEventListener('click',event => {
  const el = event.target.closest('button');
  if (!el || !scene.contains(el)) return;
  const action = el.dataset.action;
  if (action==='future') { shift=[]; previous=null; page='game'; }
  else if (shift!==null) { selectShift(action); }
  else if (el.classList.contains('switch')) [previous,branch] = [branch,previous];
  else if (branch.actions.length===3) {
    previous = branch;
    branch = fork(branch, Number(el.dataset.index), el.dataset.action);
  } else branch = choose(branch,el.dataset.action);
  show(false,action==='lock'||action?.startsWith('goal-') ? action : '');
});
$('#restart').addEventListener('click',() => { branch=create(); previous=null; shift=null; anchor=null; page='game'; show(); });

const moveText={...labels,freight:'Cargo first',show:'Airshow first',workshop:'Bird workshop first',
  kitCargo:'Prep cargo',kitShow:'Prep the show plane',coach:'Coach the apprentice',home:'Go to the contest',stay:'Stay until close'};
const factText={freight:'Cargo on time',show:'Airshow on time',apprentice:'Apprentice trained',child:'At the contest',
  story:'Story with Dad',robotics:'Jo at the demo',ari:'Ari’s first shift',train:'Three catch the train',bus:'Six catch the bus',
  freightReady:'Cargo plane released',showReady:'Show plane released',workshop:'Workshop finished',kitHome:'Kit home tonight',joHome:'Jo home tonight'};
const scheduleNames={freight:'cargo',show:'show plane',workshop:'workshop'};
const originText={kit:'Dad showed you the heron’s gears before bed.',jo:'Jo’s robot got you into the club. She taught you gears.',
  book:'Dad got in late. You learned gears from a sketch he left in your book.',own:'Dad slept at the yard. You taught yourself to build the bird.'};
const clock=m=>(3+Math.floor(m/60))+':'+String(m%60).padStart(2,'0');
const paragraph=str=>'<p class="story">'+str+'</p>';
const control=(key,txt,style='choice')=>'<button type="button" data-action="'+key+'" class="'+style+'">'+txt+
  (style==='choice'||style==='next'?arrow:'')+'</button>';
const row=buttons=>'<div class="choices">'+buttons.join('')+'</div>';
const band=(key,label,on)=>'<button type="button" data-action="'+key+'" class="tag" aria-pressed="'+on+'">'+(on?'✓ ':'+ ')+label+'</button>';
const journey=()=>[...branch.actions,...shift];
function nextScreen() {
  const w=plan(branch,shift), done=w.step===3;
  const actions=journey();
  const night=read(branch);
  const boarding=night.transfers ? 'The six who met on the bus started a van pool. Your trip takes 25 minutes.' :
    'Six riders missed the bus. No van pool formed. It takes 40 minutes to get there.';
  const legacy=w.ari?'Ari made his first shift. Now he saves you ten minutes on cargo.':
    'A passenger caught the train and landed a tooling deal. The show plane takes 15 minutes less.';
  const planText=w.jobs.map(j=>scheduleNames[j.id]+' '+clock(j.finish)).join(' · ');
  let label='Wren · Air Works', time='18 years later', headline='',body='';
  const choices=()=>row(w.options.map(a=>control(a,moveText[a])));
  scene.classList.toggle('end',true);
  background?.setScene({view:'flight',late:false,departed:false,dusk:done});
  if(w.step===0){
    headline='You’re the girl with the bird.';
    body=paragraph('First shift as a planner. One fixture, three jobs. Cargo is due at 5:00, the show plane at 5:15. Your own kid flies a mechanical bird at 6:00.')+
      paragraph('The two planes share a rig with your apprentice’s bird workshop. The order cycles cargo → show → workshop. Where do you start?')+choices()+control('back','Back to the Cut','switch');
  } else if(w.step===1) {
    headline='Twenty minutes to spare.';
    time='3:00 pm';
    body=paragraph(originText[w.pattern]+' '+legacy)+
      paragraph('One prep bench can save 20 minutes on one job. Coaching saves that time on the workshop and can qualify a new builder.')+
      '<p class="past">Fixture time · '+w.order.map(j=>scheduleNames[j]+' '+w.durations[j]+'m').join(' / ')+'</p>'+choices()+
      control('back','Change the order','switch');
  } else if(w.step===2) {
    headline='“You’re turning the crank, right?”';
    time='End of shift';
    body=paragraph(boarding+' Leave by '+clock(w.homeBy)+' for your kid’s flight. Anything unfinished waits until tomorrow.')+
      '<p class="past">Projected finishes with checks</p>'+paragraph(planText)+choices()+control('back','Change the prep','switch');
  } else if(page==='goals') {
    label='Butterfly Effect'; time=lockPast?'18 plans':'144 histories';
    headline='What must survive?';
    body=paragraph('Pick one or more goals. Include anything you refuse to lose.')+
      '<div class="tags">'+Object.keys(factText).slice(0,9).map(k=>band('goal-'+k,factText[k],targets.includes(k))).join('')+'</div>'+
      band('lock','Keep the ferry evening fixed',lockPast)+
      (targets.length?control('search','Find the smallest change','next'):'')+control('done','Return to this life','switch');
  } else if(page==='answer'){
    const found=butterfly(actions,targets,{lockPast});
    const win=found.wins[candidate];
    label='Butterfly Effect'; time=found.checked+' checked';
    headline=win ? found.distance===0?'You’re already there.':found.distance===1?'Change one decision.':'Change '+found.distance+' decisions.':'Something has to give.';
    body=paragraph(targets.map(k=>factText[k]).join(' · '));
    if(!win)body+=paragraph('No plan meets all of those goals '+(lockPast?'with that evening fixed.':'in these two chapters.')+' Which promise could you let go?');
    else if(found.distance){
      const edits=win.edits.map(i=>['Nell','Kit','Ruth','Wren','Wren','Wren'][i]+' · '+moveText[actions[i]]+' → '+moveText[win.other.actions[i]]);
      body+='<p class="past">Plan '+(candidate+1)+' of '+found.wins.length+' equally small</p>'+paragraph(edits.join('<br>'))+
        paragraph('<em>Gained</em> · '+win.gains.map(k=>factText[k]).join(', '))+
        paragraph('<em>Lost</em> · '+(win.losses.map(k=>factText[k]).join(', ')||'No tracked goal'))+
        row([control('adopt','Live this version'),...(found.wins.length>1?[control('another','Next solution')]:[])]);
    }
    body+=control('revise','Change my goals','switch')+control('done','Leave it as it was','switch');
  } else if(page==='trace'){
    label='Butterfly Effect'; time='Two evenings';
    headline='The people inside the plan.';
    body=paragraph(originText[w.pattern]+' The workshop starts at '+({kit:45,jo:50,book:55,own:60})[w.pattern]+' minutes before prep.')+
      paragraph(legacy+' '+boarding)+paragraph('The shared fixture feeds one reviewer. Checks add 25 minutes for cargo, 20 for the show plane and 15 for the workshop. Next fitting can start during review.')+
      '<p class="past">Projected finishes · '+planText+'</p>'+control('goals','Try another history','next')+control('done','Back to the result','switch');
  } else {
    const f=timeline(actions).facts;
    headline=w.atFlight?'Two taps. A pause. One more.':'An empty folding chair.';
    label='Wren · The contest'; time='6:00 pm';
    const evening=w.atFlight?'Your kid nudges the crank your way. A little heron knocks on the wood. You remember the first time you heard it.':
      'You’re still at the hangar. In the video someone sends, the bird bows to the chair your kid saved you.';
    const line=(name,ready,ontime,at)=>name+(!ready?' waits until tomorrow.':ontime?' makes its slot at '+clock(at)+'.':' is late at '+clock(at)+'.');
    body=paragraph(evening)+paragraph(line('Cargo',w.freightReleased,f.freight,w.freightAt)+' '+line('The show plane',w.showReleased,f.show,w.showAt)+
      (w.trained?' Your apprentice can run the workshop now.':w.workshopDone?' The workshop still needs you.':' The workshop rolls over.'))+
      row([control('trace','Trace the causes'),control('goals','Butterfly Effect')])+
      (anchor?control('compare','Switch to the previous history','switch'):'')+control('replan','Replay the shift','switch');
  }
  scene.innerHTML='<p class="kicker">'+label+'<span class="time">'+time+'</span></p><h1 tabindex="-1">'+headline+'</h1>'+body;
}
function revisit(actions){
  const saved=journey();
  branch=actions.slice(0,3).reduce(choose,create());
  shift=actions.slice(3);
  anchor=saved; page='game';
}
function selectShift(a){
  if(a==='back')shift=shift.length?shift.slice(0,-1):null;
  else if(a==='replan'){anchor=journey();shift=[];}
  else if(a==='done')page='game';
  else if(a==='goals'||a==='revise'){
    if(a==='goals'){targets=[];lockPast=false;}
    page='goals';
  } else if(a==='trace')page='trace';
  else if(a==='lock')lockPast=!lockPast;
  else if(a.startsWith('goal-')){
    const key=a.slice(5);
    targets=targets.includes(key)?targets.filter(t=>t!==key):[...targets,key];
  } else if(a==='search'){candidate=0;page='answer';}
  else if(a==='another')candidate=(candidate+1)%butterfly(journey(),targets,{lockPast}).wins.length;
  else if(a==='adopt')revisit(butterfly(journey(),targets,{lockPast}).wins[candidate].other.actions);
  else if(a==='compare')revisit(anchor);
  else shift=plan(branch,[...shift,a]).moves;
}
show(true);
