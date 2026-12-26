const $ = id => document.getElementById(id);
const ALL = 117.5e9, LIVING = 8.3e9, BACK = ALL - LIVING;
const fmt = n => Math.round(n).toLocaleString('en-US');
const big = n => n >= 1e9 ? (n / 1e9).toFixed(1) + ' billion' : fmt(n);
let step = 0, score = 0, timers = [], v = {}, won = false;

function button(text, box, fn) {
  const b = document.createElement('button');
  b.textContent = text; b.onclick = () => fn(b); box.append(b); return b;
}
function add(html) { const d = document.createElement('div'); d.innerHTML = html; $('play').append(d); return d; }
function points(p) { score = Math.max(0, score + p); $('score').textContent = 'Score ' + score; }
function say(t) { $('out').textContent = t; }
function next(label = 'Next') {
  if (!$('nav').children.length) button(label, $('nav'), () => { step++; load(); scrollTo(0, 0); });
}
function win(met) {
  if (met && !won) { won = true; points(15); next(); }
  return won ? '\n✅ Challenge done!' : '';
}
function guess(q, options, answer, then) {
  const d = add(`<p><b>${q}</b></p>`);
  let done = false;
  const all = options.map((o, i) => button(o, d, b => {
    if (done) return;
    done = true;
    b.className = i === answer ? 'right' : 'wrong'; all[answer].className = 'right';
    if (i === answer) points(10);
    then();
  }));
}
function sliders(list, draw) {
  const box = add(''), output = add('');
  const redraw = () => draw(output);
  list.forEach(([id, label, min, max, val, inc = 1]) => {
    const l = document.createElement('label');
    l.innerHTML = `${label}: <output>${val}</output><input type="range" min="${min}" max="${max}" step="${inc}" value="${val}">`;
    v[id] = val;
    l.querySelector('input').oninput = e => { v[id] = +e.target.value; l.querySelector('output').textContent = v[id]; redraw(); };
    box.append(l);
  });
  redraw();
}
const meter = (name, value, limit) => `<div class="meter ${value > limit ? 'over' : ''}">${name}<i style="width:${Math.max(value / limit * 100, .5)}%"></i></div>`;

const chapters = [
  ['The return', 'Today 8.3 billion people are alive. Hold your breath and bring back everyone else.', () => {
    guess('How many times bigger will the population become?', ['About 2 times', 'About 14 times', 'About 100 times'], 1, () => {
      const counter = add(`<p class="big">${fmt(LIVING)}</p>`).firstChild;
      let n = LIVING;
      button('Bring them back (keep tapping)', $('play'), b => {
        n = Math.min(ALL, n + BACK / 12);
        counter.textContent = fmt(n);
        if (n >= ALL - 1) { b.remove(); say('109.2 billion people just arrived. Now find them somewhere to stand.'); next(); }
      });
    });
  }],
  ['Standing room', 'Give each person a patch of ground. Challenge: make everyone fit inside Rajasthan while giving each at least 2.5 square metres.', () => {
    sliders([['m', 'Space per person (m²)', 0.5, 20, 1, 0.5]], o => {
      const km = ALL * v.m / 1e6;
      o.innerHTML = meter('Rajasthan (342,239 km²)', km, 342239) + meter('India (3.29 million km²)', km, 3287263);
      say(`Land needed: ${fmt(km)} km²` + win(km <= 342239 && v.m >= 2.5));
    });
  }],
  ['Housing rush', 'Five people share a house, so you need 23.5 billion houses. Tap to build for 20 seconds, then set the speed of a whole construction army.', () => {
    button('Start building', $('play'), b => {
      let n = 0, left = 20;
      b.textContent = '🔨 Build a house';
      b.onclick = () => { n++; say(`Houses: ${n}. Time left: ${left}s`); };
      timers.push(setInterval(() => {
        say(`Houses: ${n}. Time left: ${--left}s`);
        if (left) return;
        timers.forEach(clearInterval); b.remove(); points(Math.min(20, Math.floor(n / 5)));
        const rate = Math.max(n / 20, .1);
        add(`<p>You built ${n}. Alone at that pace you’d need <b>${fmt(23.5e9 / rate / 31536000)} years</b>. Now challenge yourself: finish in under 2 years.</p>`);
        sliders([['r', 'Houses built per second', 50, 600, 100, 10]], () => {
          const years = 23.5e9 / v.r / 31536000;
          say(`Finished in ${years.toFixed(1)} years` + win(years < 2));
        });
      }, 1000));
    });
  }],
  ['Feed them all', 'Set the daily ration for 117.5 billion people.', () => {
    guess('At 500 g each, how much food is that per day?', ['5.8 million tonnes', '58.75 million tonnes', '587 million tonnes'], 1, () => {
      sliders([['f', 'Food per person (g)', 200, 2000, 500, 50], ['w', 'Water per person (litres)', 1, 10, 3, .5]], () => {
        say(`Food: ${(ALL * v.f / 1e12).toFixed(2)} million tonnes a day\nDrinking water: ${fmt(ALL * v.w / 1e9)} billion litres a day\nThat is ${fmt(ALL * v.w / 2.5e6)} Olympic pools, every day.`);
        next();
      });
    });
  }],
  ['Meet the returned', 'Alexander, Ashoka, Akbar, Napoleon, Newton and Einstein are all back. Choose at least three to visit.', () => {
    const people = { Alexander: 'Ask why his army turned back in India.', Ashoka: 'Ask what really happened at Kalinga. His own edicts speak of deep regret.', Akbar: 'Ask what was argued in his Ibadat Khana debates.', Napoleon: 'Ask what went wrong in Russia in 1812.', Newton: 'Ask about the apple, then show him a smartphone.', Einstein: 'Let him explain relativity, then ask what he thinks of GPS.' };
    const seen = new Set(), row = add('');
    Object.keys(people).forEach(name => button(name, row, b => {
      b.className = 'right';
      if (!seen.has(name)) { seen.add(name); points(5); }
      say(`${name}: ${people[name]}`);
      if (seen.size >= 3) next();
    }));
  }],
  ['Spot the living', 'For every person alive today, about 13 have come back. In each crowd of 14, only one is from today: find the phone. Win 5 rounds.', () => {
    const grid = add('<div class="crowd"></div>').firstChild;
    let found = 0;
    const round = () => {
      grid.textContent = '';
      const real = Math.floor(Math.random() * 14);
      for (let i = 0; i < 14; i++) {
        const b = button(i === real ? '📱' : ['🏺', '📜', '🪔', '🛡️'][Math.floor(Math.random() * 4)], grid, () => {
          if (found >= 5) return;
          if (i !== real) { points(-2); return say('That one is from the past.'); }
          points(4); found++; say(`Found ${found} of 5`);
          if (found < 5) round(); else { say('You found them. Modern humans are only about 7% of this new world.'); next(); }
        });
        b.setAttribute('aria-label', i === real ? 'Person with a phone' : 'Person from the past');
      }
    };
    round();
  }],
  ['Run the new world', 'Homes and farms must fit on Earth’s habitable land, about 104 million km². Find a plan where everyone fits.', () => {
    sliders([['farm', 'Farmland per person (m²)', 100, 3000, 2000, 50], ['home', 'Home size for five (m²)', 30, 300, 150, 10], ['floors', 'Floors per building', 1, 20, 1]], o => {
      const farms = ALL * v.farm / 1e12, homes = ALL / 5 * v.home / v.floors / 1e12, total = farms + homes;
      o.innerHTML = meter('Land used', total, 104);
      say(`Farms ${farms.toFixed(1)} + homes ${homes.toFixed(2)} = ${total.toFixed(1)} million km²` + win(total <= 104));
    });
  }]
];

function load() {
  timers.forEach(clearInterval); timers = []; v = {}; won = false;
  $('play').textContent = $('out').textContent = $('nav').textContent = '';
  $('tabs').innerHTML = chapters.map((_, i) => `<span class="${i <= step ? 'on' : ''}"></span>`).join('');
  if (step === chapters.length) {
    $('title').textContent = score >= 130 ? 'Ruler of All Ages' : score >= 90 ? 'Chief Census Officer' : 'New Recruit';
    $('story').textContent = `Your final score is ${score}. You housed, fed and met 117.5 billion people. The population figure is a scientific estimate, and the rest is simplified for fun.`;
    button('Play again', $('nav'), () => { step = score = 0; points(0); load(); });
    return;
  }
  const [title, story, run] = chapters[step];
  $('title').textContent = title; $('story').textContent = story; run();
}
load();