/* HammerTime, the site mascot: a Norse war hammer with Mr Hammersley's face, and the bank of friendly things it says.
   HT.svg(size, mood) draws it (mood: happy, wink or thinking). HT.say(moment, vars) picks a random line for a moment and fills in {name}, {topic} etc.
   HT.speak(mood, text, size) builds the mascot with a speech bubble. HT.pop(mood, text) shows it briefly at the bottom of the screen. */
(function(){
'use strict';
const PAL = { ink: { h1: '#8C9BFF', h2: '#4B38D8', band: '#231A7A', handle: '#6E4426', wrap: '#3F2414', glass: '#16123A' } };
let n = 0;
function svg(size, mood, opts){
  mood = mood || 'happy'; opts = opts || {}; const c = PAL.ink, think = mood === 'thinking';
  const v = { w: size, h: Math.round(size * 1.31), uid: 'ht' + (++n), c, line: c.band, nose: c.band, beard: '#2A201B', brow: '#2A201B', zap: !!opts.zap,
    eyesOpen: mood === 'happy', eyesWink: mood === 'wink', eyesThink: think, grin: !think, smile: think,
    browL: think ? 'M62 58 Q74 50 92 56' : 'M60 60 Q72 46 92 54', browR: think ? 'M108 50 Q126 38 140 50' : 'M108 54 Q128 46 140 60' };
  return `<svg viewBox="0 0 200 262" width="${v.w}" height="${v.h}" aria-hidden="true" focusable="false"> <defs> <linearGradient id="mt${v.uid}" x1="0" y1="0" x2="0" y2="1"> <stop offset="0" stop-color="${v.c.h1}"></stop> <stop offset="1" stop-color="${v.c.h2}"></stop> </linearGradient> </defs> <ellipse class="ht-shadow" cx="100" cy="254" rx="42" ry="5" fill="#000" opacity=".12"></ellipse> <g class="ht-sway"> <rect x="88" y="118" width="24" height="112" rx="4" fill="${v.c.handle}"></rect> <path d="M88 178 L112 190 M88 192 L112 204 M88 206 L112 218 M88 220 L112 230" stroke="${v.c.wrap}" stroke-width="4.5"></path> <rect x="80" y="226" width="40" height="14" rx="5" fill="url(#mt${v.uid})" stroke="${v.c.band}" stroke-width="2.5"></rect> <path d="M100 240 C 86 246, 90 260, 100 258 C 110 256, 112 246, 104 241" fill="none" stroke="${v.c.wrap}" stroke-width="4" stroke-linecap="round"></path> <rect x="2" y="20" width="196" height="114" rx="12" fill="url(#mt${v.uid})" stroke="${v.c.band}" stroke-width="3"></rect> <rect x="2" y="20" width="12" height="114" rx="6" fill="${v.c.band}" opacity=".45"></rect> <rect x="186" y="20" width="12" height="114" rx="6" fill="${v.c.band}" opacity=".45"></rect> <path d="M36 24 L36 130 M164 24 L164 130" stroke="${v.c.band}" stroke-width="3" opacity=".55"></path> <path d="M40 24 L40 130 M160 24 L160 130" stroke="#fff" stroke-width="2" opacity=".35"></path> <path d="M20 44 L28 54 L20 64 L28 74 L20 84 L28 94 L20 104 L28 114 M180 44 L172 54 L180 64 L172 74 L180 84 L172 94 L180 104 L172 114" stroke="${v.c.band}" stroke-width="2.5" fill="none" stroke-linejoin="round" opacity=".7"></path> <rect x="70" y="130" width="60" height="12" rx="3" fill="url(#mt${v.uid})" stroke="${v.c.band}" stroke-width="2.5"></rect> ${v.zap?` <path class="ht-zap" d="M12 0 L26 0 L20 10 L30 10 L10 25 L16 14 L7 14 Z" fill="#FFD23F" stroke="#B88900" stroke-width="1.5" stroke-linejoin="round"></path> <path class="ht-zap ht-zap2" d="M174 0 L188 0 L182 10 L192 10 L172 25 L178 14 L169 14 Z" fill="#FFD23F" stroke="#B88900" stroke-width="1.5" stroke-linejoin="round"></path> `:''} <ellipse cx="88" cy="30" rx="40" ry="6" fill="#fff" opacity=".75"></ellipse> <ellipse cx="140" cy="30" rx="8" ry="3.5" fill="#fff" opacity=".75"></ellipse> <path d="M72 42 Q100 37 128 42 M78 48 Q100 44 122 48" stroke="${v.line}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".45"></path> <circle cx="60" cy="98" r="9" fill="#EE7F6E" opacity=".3"></circle> <circle cx="140" cy="98" r="9" fill="#EE7F6E" opacity=".3"></circle> <path d="${v.browL}" stroke="${v.brow}" stroke-width="8" stroke-linecap="round" fill="none"></path> <path d="${v.browR}" stroke="${v.brow}" stroke-width="8" stroke-linecap="round" fill="none"></path> ${v.eyesOpen?` <g class="ht-blink"> <circle cx="79" cy="77" r="9.5" fill="#fff"></circle> <circle cx="121" cy="77" r="9.5" fill="#fff"></circle> <circle cx="80" cy="77" r="6" fill="#5A3A22"></circle> <circle cx="120" cy="77" r="6" fill="#5A3A22"></circle> <circle cx="80" cy="77" r="3" fill="#15110E"></circle> <circle cx="120" cy="77" r="3" fill="#15110E"></circle> <circle cx="82" cy="75" r="1.6" fill="#fff"></circle> <circle cx="122" cy="75" r="1.6" fill="#fff"></circle> </g> `:''} ${v.eyesWink?` <path d="M71 79 Q79 72 87 79" stroke="#15110E" stroke-width="3.5" fill="none" stroke-linecap="round"></path> <g class="ht-blink"> <circle cx="121" cy="77" r="9.5" fill="#fff"></circle> <circle cx="120" cy="77" r="6" fill="#5A3A22"></circle> <circle cx="120" cy="77" r="3" fill="#15110E"></circle> <circle cx="122" cy="75" r="1.6" fill="#fff"></circle> </g> `:''} ${v.eyesThink?` <g class="ht-blink"> <circle cx="79" cy="77" r="9.5" fill="#fff"></circle> <circle cx="121" cy="77" r="9.5" fill="#fff"></circle> <circle cx="82" cy="73.5" r="6" fill="#5A3A22"></circle> <circle cx="124" cy="73.5" r="6" fill="#5A3A22"></circle> <circle cx="82" cy="73.5" r="3" fill="#15110E"></circle> <circle cx="124" cy="73.5" r="3" fill="#15110E"></circle> <circle cx="84" cy="71.5" r="1.6" fill="#fff"></circle> <circle cx="126" cy="71.5" r="1.6" fill="#fff"></circle> </g> `:''} <circle cx="79" cy="77" r="16" fill="#fff" fill-opacity=".18" stroke="${v.c.glass}" stroke-width="3.5"></circle> <circle cx="121" cy="77" r="16" fill="#fff" fill-opacity=".18" stroke="${v.c.glass}" stroke-width="3.5"></circle> <path d="M95 75 Q100 70 105 75 M63 75 L42 70 M137 75 L158 70" stroke="${v.c.glass}" stroke-width="3.5" fill="none" stroke-linecap="round"></path> <path d="M97 84 Q93 96 96 99 Q100 102 104 99 Q107 96 103 84" fill="${v.nose}" opacity=".75"></path> <path d="M42 82 Q38 136 58 158 Q76 174 100 174 Q124 174 142 158 Q162 136 158 82 Q152 108 140 114 Q122 104 100 106 Q78 104 60 114 Q48 108 44 88 Z" fill="${v.beard}"></path> <path d="M54 122 Q57 138 66 150 M74 144 Q78 156 86 166 M100 150 Q100 160 100 168 M126 144 Q122 156 114 166 M146 122 Q143 138 134 150" stroke="#fff" stroke-width="2" opacity=".12" fill="none" stroke-linecap="round"></path> <path d="M60 140 L62 146 M90 160 L91 166 M112 160 L110 166 M140 140 L138 146 M80 154 L82 160" stroke="#A9A39D" stroke-width="2" opacity=".7" stroke-linecap="round"></path> ${v.grin?` <path d="M74 116 Q100 108 126 116 Q122 142 100 144 Q78 142 74 116 Z" fill="#7A2A2A"></path> <path d="M76 117 Q100 110 124 117 L122 126 Q100 121 78 126 Z" fill="#FFFDF7"></path> <path d="M88 113 L88 124 M100 111 L100 123 M112 113 L112 124" stroke="#E7DFD2" stroke-width="1.5"></path> <path d="M84 136 Q100 132 116 136 Q110 142 100 143 Q90 142 84 136 Z" fill="#D9707A"></path> `:''} ${v.smile?` <path d="M80 118 Q100 134 120 118" stroke="#7A2A2A" stroke-width="4.5" fill="none" stroke-linecap="round"></path> `:''} <path d="M66 116 Q82 100 100 106 Q118 100 134 116 Q118 110 100 113 Q82 110 66 116 Z" fill="${v.beard}"></path> </g> </svg>`;
}
const LINES = {
"login": [
"Log in and get hammering.",
"Ready when you are.",
"It’s hammer time.",
"Physics won’t revise itself. Let’s go!",
"Good to see you. Pop your PIN in.",
"Small steps, big marks."
],
"wrongPin": [
"Hmm, that PIN didn’t work. Have another go.",
"Not quite. Check your student number and PIN.",
"Forgotten your PIN? Your teacher can reset it in seconds."
],
"morning": [
"Morning {name}! Fresh brain, perfect for physics.",
"Morning {name}. Let’s make today count.",
"Welcome back, {name}!",
"{name}! Great to see you again."
],
"afternoon": [
"Afternoon {name}! Got 20 minutes for some physics?",
"Hey {name}, it’s hammer time.",
"Welcome back, {name}!",
"Let’s pick up where you left off, {name}."
],
"evening": [
"Evening {name}. A quick session before you switch off?",
"Hi {name}! Little and often beats one big cram.",
"Welcome back, {name}!",
"{name}! Great to see you again."
],
"dueSoon": [
"{topic} is due {day}. Plenty of time if you start now.",
"Starting early makes {topic} feel a lot smaller.",
"New homework: {topic}. Due {day}."
],
"dueTomorrow": [
"{topic} is due tomorrow. You’ve got this.",
"Tomorrow’s the day for {topic}. One question at a time."
],
"dueToday": [
"{topic} is due today. Nearly there!",
"Last call for {topic}. Do what you can and hand it in."
],
"overdue": [
"{topic} is still waiting for you. Better late than never!",
"Missed the deadline for {topic}? It’s not too late to have a go.",
"Stuck on {topic}? Have a go and bring your questions to the next lesson."
],
"halfway": [
"Halfway through {topic}. Keep the momentum!",
"{n} questions done. You’re on a roll."
],
"nothingDue": [
"All clear! No homework due. Fancy some revision?",
"Nothing due. A perfect time to get ahead."
],
"handedIn": [
"Handed in! Nice work, {name}.",
"Done and dusted."
],
"handedHigh": [
"{score}%! You absolutely nailed it.",
"{score}%. That’s a smash.",
"Top work! Your brain is fully charged."
],
"handedMid": [
"{score}%, solid work. Check the feedback to push it higher.",
"Good effort! A couple of tweaks and you’re flying."
],
"handedLow": [
"Thanks for handing it in. Let’s look at what tripped you up.",
"Every mark you missed is a mark you can learn. Check the feedback.",
"Tricky one! Try the revision for {topic} next."
],
"reviseStart": [
"Let’s do {topic}!",
"{topic}: let’s go. Flashcards first, then questions."
],
"subDone": [
"Sub-topic done! {n} to go in {topic}.",
"Ticked off. On to the next one."
],
"topicDone": [
"{topic} complete! Hammer time.",
"You’ve revised all of {topic}. Brilliant."
],
"m10": [
"10 sub-topics revised. You’re warming up!"
],
"m25": [
"A quarter of the course revised. Great going."
],
"m50": [
"Halfway there! That’s huge."
],
"m75": [
"Three quarters done. The finish line is in sight."
],
"m100": [
"The whole course revised! Absolute legend."
],
"weak": [
"{topic} is your trickiest area right now. Let’s fix that.",
"A bit of {topic} today will pay off in the exam.",
"{topic} needs some love. Ten minutes is plenty to start."
],
"back": [
"Welcome back, {name}! Let’s ease back in.",
"Long time no see! Start with something you know.",
"Back in action! Pick a topic and go."
],
"exam": [
"Test coming up on {day}. A little revision each day helps.",
"Exam season! Steady and consistent wins.",
"Practice questions are the best prep. Shall we?"
],
"saveErr": [
"Hmm, couldn’t save that. Check your internet and try again.",
"Your answers are safe on this device. We’ll sync them when you’re back online.",
"Something went wobbly. Refresh the page and try again."
],
"tSummary": [
"{n} of {total} handed in {topic} so far.",
"Here’s how {class} is getting on."
],
"tNudge": [
"{names} could do with a nudge: {topic} is overdue.",
"{names} haven’t handed in {topic} yet."
],
"tCelebrate": [
"Everyone in {class} handed in {topic}!",
"{class} average on {topic}: {score}%. Great teaching!"
],
"tClear": [
"Nothing needs your attention. Put the kettle on.",
"All caught up. Nice one."
],
"pun.hammer": [
"Nailed it!",
"You hit the nail on the head.",
"Smashing work!",
"Bang on.",
"You’re really forging ahead.",
"Let’s hammer home the key points.",
"Thor-oughly impressive.",
"Mighty effort! You’re worthy of the hammer.",
"I’m floored. In a good way.",
"I may be a tool, but I’m a helpful one.",
"Don’t forget your units. I’m a hammer, not a mind-reader."
],
"pun.mech": [
"You’re gaining momentum.",
"An object in motion stays in motion. Keep going!",
"Your progress is a vector: big magnitude, right direction.",
"Terminal velocity? No chance. You’re still accelerating.",
"No friction, all action.",
"Work done: force times distance. You’ve done both.",
"Plenty of stress, but no breaking point. Nice and elastic!"
],
"pun.elec": [
"You’re fully charged.",
"Current-ly smashing it.",
"Watt a result!",
"That was electrifying.",
"Ohm my, you’re doing well.",
"Resistance is futile. Well, about 8 Ω.",
"High-voltage effort today."
],
"pun.waves": [
"You’re on the right wavelength.",
"Good vibes, high frequency.",
"That really resonates.",
"Totally in phase with the mark scheme.",
"Constructive interference: every answer adds up.",
"What a bright spark. Total internal brilliance."
],
"pun.fields": [
"You’ve got real potential, and it’s not just electric.",
"I sense a strong field of talent.",
"Opposites attract, and so do good marks.",
"Store it up like a capacitor, then release it in the exam."
],
"pun.quantum": [
"That’s a quantum leap.",
"Stay positive, like a proton.",
"Never trust an atom, they make up everything. But you can trust your revision.",
"Feeling neutral, like a neutron? Let’s add some charge.",
"Half-life? No, full effort.",
"That’s a chain reaction of right answers."
],
"pun.thermal": [
"Things are really heating up.",
"Absolute zero worries.",
"Keep calm and conserve energy.",
"Little and often. Energy is conserved, so don’t waste yours."
],
"pun.astro": [
"Out of this world!",
"You’re in orbit now.",
"Escape velocity reached!",
"Gravity can’t keep you down.",
"Your progress is astronomical."
],
"pun.maths": [
"Significant figures? You’re a significant figure round here.",
"That answer was spot on, to 3 s.f.",
"Rearranged like a pro."
]
};
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => vars && vars[k] != null ? vars[k] : m);
function say(moment, vars){
  const list = LINES[moment] || [];
  const ok = list.filter(s => (s.match(/\{(\w+)\}/g) || []).every(m => vars && vars[m.slice(1, -1)] != null && vars[m.slice(1, -1)] !== ''));
  const pool = ok.length ? ok : list.filter(s => !/\{/.test(s));
  return pool.length ? fill(pool[Math.floor(Math.random() * pool.length)], vars) : '';
}
// a pun about one visit in five; topic puns when the topic is known
function pun(group){
  if (Math.random() > 0.2) return '';
  const g = group && LINES['pun.' + group] ? 'pun.' + group : ['pun.hammer', 'pun.mech', 'pun.elec', 'pun.waves', 'pun.fields', 'pun.quantum', 'pun.thermal', 'pun.astro', 'pun.maths'][Math.floor(Math.random() * 9)];
  return say(g, {});
}
const escH = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function speak(mood, text, size, opts){
  return `<div class="ht-say${opts && opts.cls ? ' ' + opts.cls : ''}">${svg(size || 96, mood, opts)}<p class="ht-bubble">${escH(text)}</p></div>`;
}
let popT = null;
function pop(mood, text){
  if (!text) return;
  let el = document.getElementById('ht-pop');
  if (!el){ el = document.createElement('div'); el.id = 'ht-pop'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.innerHTML = speak(mood, text, 64);
  el.className = 'ht-pop show';
  clearTimeout(popT); popT = setTimeout(() => { el.className = 'ht-pop'; }, 6000);
  el.onclick = () => { el.className = 'ht-pop'; };
}
// homework titles carry extras after ' · ' (length, pack): the hammer just says the topic part
window.htShort = t => String(t || '').split(' · ')[0];
window.HT = { svg, say, pun, speak, pop, LINES };
})();
