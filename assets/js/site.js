const $ = selector => document.querySelector(selector);
// Set both rates so replacing a video's source keeps the same pace.
function setVideoPace(video, rate = 0.9) {
  video.defaultPlaybackRate = video.playbackRate = rate;
}

// Use hardware-efficient AV1 when available. Pass ?codec=h264 to bypass it.
const allowAV1 = new URLSearchParams(location.search).get('codec') !== 'h264';
const av1Renditions = new Map([
  ['assets/media/hero.mp4?v=smooth51', 'assets/media/hero-av1.mp4'],
  ['assets/media/overview.mp4?v=74', 'assets/media/overview-av1.mp4?v=74'],
]);
const av1Ready = new Set();
let avoidAv1 = false;
async function probeDecode(rate) {
  if (!allowAV1 || !navigator.mediaCapabilities?.decodingInfo) return;
  try {
    const codec = 'av01.0.13M.08';
    const result = await navigator.mediaCapabilities.decodingInfo({type:'file',video:{
      contentType:'video/mp4; codecs="'+codec+'"',width:3840,height:2160,framerate:rate,bitrate:20000000
    }});
    if (result.supported && result.smooth && result.powerEfficient) av1Ready.add(rate);
  } catch { /* Keep the source that already works on this browser. */ }
}
const probes = [probeDecode(40),probeDecode(60)];
const sourceWatchers = new WeakMap();
function clearSourceWatch(video) {
  sourceWatchers.get(video)?.abort();
  sourceWatchers.delete(video);
}
// Keep the 4K fallback files outside the Pages size budget.
const remoteClips = new Set([
  "assets/media/real/hang-the-towel.mp4",
  "assets/media/real/insert-the-marker-into-the-mug.mp4",
  "assets/media/real/move-the-green-grapes-from-the-white-plate-into-the-green-bowl.mp4",
  "assets/media/real/move-the-purple-grapes-from-the-white-plate-into-the-metal-pan.mp4",
  "assets/media/real/put-the-bread-into-the-green-bowl.mp4",
  "assets/media/real/put-the-bread-into-the-metal-pan.mp4",
  "assets/media/real/put-the-green-bottle-into-the-green-bowl.mp4",
  "assets/media/real/put-the-lemon-on-the-white-plate.mp4",
  "assets/media/real/put-the-orange-on-the-white-plate.mp4",
  "assets/media/real/put-the-screwdriver-on-the-white-plate.mp4",
  "assets/media/real/stack-the-blue-bowl-on-the-green-bowl.mp4"
]);
function selectSource(video, original, rate) {
  clearSourceWatch(video);
  const candidate = av1Renditions.get(original);
  if (remoteClips.has(original.split('?')[0])) {
    original = 'https://raw.githubusercontent.com/the-labone/dreamone/ef2d3f4d7cc0fce221bbc4d9fc6bffe59ff528bc/' + original;
  }
  if (!candidate || avoidAv1 || !av1Ready.has(rate)) {
    video.src = original;
    return;
  }
  const watcher = new AbortController();
  sourceWatchers.set(video,watcher);
  const opts = {signal:watcher.signal};
  let last, badWindows = 0, resumeAt = 0;
  function fallback() {
    if (watcher.signal.aborted) return;
    const t = video.currentTime || resumeAt;
    const resume = !video.paused || !!video.error;
    avoidAv1 = true;
    clearSourceWatch(video);
    video.src = original;
    if (t > 0) video.currentTime = t;
    if (resume) video.play().catch(()=>{});
  }
  video.addEventListener('error',fallback,opts);
  video.addEventListener('seeking',()=>{ last = null; badWindows = 0; },opts);
  video.addEventListener('timeupdate',()=>{
    resumeAt = video.currentTime;
    if (!video.getVideoPlaybackQuality || video.paused || video.seeking || document.hidden) {
      last = null;
      return;
    }
    const q = video.getVideoPlaybackQuality();
    if (!last) {last = q; return;}
    const count = q.totalVideoFrames - last.totalVideoFrames;
    if (count < rate * 2) return;
    const loss = (q.droppedVideoFrames - last.droppedVideoFrames) / count;
    last = q;
    badWindows = loss > .025 ? badWindows + 1 : 0;
    if (badWindows >= 2) fallback();
  },opts);
  video.src = candidate;
}

const reel = $('#reel');
const demo = $('#demo');
const dialog = $('dialog');
const player = $('dialog video');
const list = $('.list');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Success percentages for Cosmos3-Nano and DreamOne, from the Franka results table.
const tasks = {
  real: [
    ['put-the-towel-on-the-plate', 'Towel to plate', 40, 90, 'Unseen'],
    ['close-the-microwave', 'Close microwave', 60, 100, 'Seen'],
    ['move-the-green-grapes-from-the-blue-bowl-into-the-black-tray', 'Grapes to tray', 20, 60, 'Unseen'],
    ['close-the-top-drawer', 'Close drawer', 80, 90, 'Seen'],
    ['put-the-bread-into-the-metal-pan', 'Bread to pan', 30, 90, 'Unseen'],
    ['move-the-green-grapes-from-the-white-plate-into-the-green-bowl', 'Grapes to bowl', 50, 90, 'Unseen'],
    ['put-the-lemon-on-the-white-plate', 'Lemon to plate', 10, 40, 'Unseen'],
    ['move-the-purple-grapes-from-the-white-plate-into-the-metal-pan', 'Grapes to pan', 30, 80, 'Unseen'],
    ['put-the-bread-into-the-green-bowl', 'Bread to bowl', 40, 80, 'Unseen'],
    ['put-the-green-bottle-into-the-green-bowl', 'Bottle to bowl', 10, 30, 'Unseen'],
    ['put-the-orange-on-the-white-plate', 'Orange to plate', 60, 90, 'Unseen'],
    ['put-the-screwdriver-on-the-white-plate', 'Screwdriver to plate', 20, 60, 'Unseen'],
    ['hang-the-towel', 'Hang towel', 60, 60, 'Seen'],
    ['stack-the-blue-bowl-on-the-green-bowl', 'Stack bowls', 80, 80, 'Seen'],
    ['insert-the-marker-into-the-mug', 'Insert marker', 80, 100, 'Seen']
  ],
  sim: [
    ['sim-put-the-cream-cheese-in-the-basket', 'Cream cheese', 'Goal'],
    ['sim-put-the-orange-juice-on-the-plate', 'Orange juice', 'Spatial'],
    ['sim-pick-up-the-bbq-sauce-and-place-it-in-the-basket', 'BBQ sauce', 'Object'],
    ['sim-put-the-tomato-sauce-on-top-of-the-cabinet', 'Tomato sauce', 'Goal'],
    ["sim-put-the-butter-on-the-plate", "Butter to plate", "Spatial"],
    ["sim-pick-up-the-cream-cheese-and-place-it-in-the-basket", "Cream cheese to basket", "Object"],
    ["sim-pick-up-the-butter-and-place-it-in-the-basket", "Butter to basket", "Object"],
    ["sim-put-the-wine-bottle-on-the-plate", "Wine to plate", "Goal"],
    ["sim-put-the-cream-cheese-on-the-stove", "Cheese to stove", "Goal"]
  ]
};

function instruction(slug) {
  const words = slug.replace(/^sim-/, '').replaceAll('-', ' ').replace('bbq', 'BBQ');
  return words[0].toUpperCase() + words.slice(1) + '.';
}

const hero = $('.hero');
const stories = [$('#method'), $('#pipeline')];
const sequence = $('.sequence');
const visible = new Set();
const paused = new Set(reduced ? [demo, hero, ...stories] : []);
const highlights = ['put-the-towel-on-the-plate', 'close-the-top-drawer',
  'move-the-green-grapes-from-the-blue-bowl-into-the-black-tray', 'close-the-microwave'];
let scene = 0;

// Playback timing is baked into the native-resolution exports.
function realSource(slug) {
  return 'assets/media/real/' + slug;
}

// The two pilot files keep their published URLs. All other real tasks use the task slug.
for (const [slug] of tasks.real) {
  const name = slug === 'put-the-towel-on-the-plate' ? 'towel'
    : slug === 'close-the-microwave' ? 'microwave' : slug;
  av1Renditions.set(realSource(slug) + '.mp4?v=smooth51', 'assets/media/real/' + name + '-av1.mp4');
}

function allowed(element) {
  return !dialog.open && !document.hidden && visible.has(element) && !paused.has(element);
}
function sync(video) {
  if (allowed(video)) video.play().catch(() => {});
  else video.pause();
}
function syncAll() {
  sync(demo);
  animations.forEach(control => control.sync());
  if (allowed(hero) && !visible.has(demo)) reel.play().catch(updatePause);
  else reel.pause();
  for (const row of trialRows) row.sync();
}
for (const video of [demo]) {
  video.onpause = () => {
    if (video.paused && allowed(video) && video.readyState >= 2) paused.add(video);
  };
  video.onplay = () => paused.delete(video);
}

const segments = highlights.map((slug, index) => {
  const button = document.createElement('button');
  button.setAttribute('aria-label', instruction(slug));
  button.onclick = () => showScene(index);
  $('.timeline').append(button);
  return button;
});
// First presentation timestamp of each shot in this particular export.
const cuts = [0, 14.14515, 25.74117, 40.83599, 54.006];
reel.addEventListener('loadedmetadata', () => {
  const times = reel.currentSrc.includes('hero-av1.mp4')
    ? [14.15, 25.74998, 40.82498] : [14.14515, 25.74117, 40.83599];
  cuts.splice(1,4,...times,reel.duration);
});
const hold = document.createElement('canvas');
hold.className = 'clip reel-hold';
hold.setAttribute('aria-hidden','true');
reel.after(hold);
let held = false, pending = null, fading = null;
function captureFrame() {
  if (reduced || held || reel.readyState < 2 || !reel.videoWidth) return;
  const scale = Math.min(1,Math.max(reel.clientWidth/reel.videoWidth,reel.clientHeight/reel.videoHeight)*devicePixelRatio);
  const w = Math.round(reel.videoWidth*scale), h = Math.round(reel.videoHeight*scale);
  if (hold.width !== w || hold.height !== h) {
    hold.width = w;
    hold.height = h;
  }
  const ctx = hold.getContext('2d', {alpha:true});
  // Preserve the displayed composite when the viewer clicks again mid-fade.
  const opacity = fading ? Number(getComputedStyle(hold).opacity) : 0;
  ctx.globalAlpha = 1 - opacity;
  ctx.drawImage(reel,0,0,hold.width,hold.height);
  ctx.globalAlpha = 1;
  if (fading) fading.cancel();
  hold.style.opacity = '.995';
  held = true;
}
function displayScene(index) {
  scene = index;
  const caption = $('#scene');
  caption.textContent = instruction(highlights[index]);
  if (held) {
    held = false;
    // The outgoing frame stays opaque until the new frame has actually painted.
    hold.style.opacity = '0';
    fading = hold.animate([{opacity:.995},{opacity:0}],
      {delay:34,fill:'backwards',duration:560,easing:'cubic-bezier(.37,0,.25,1)'});
  }
  segments.forEach((button, position) => {
    button.setAttribute('aria-current', position === index);
    button.style.setProperty('--progress', position < index ? 1 : 0);
  });
}
function followReel(time) {
  if (reel.seeking || reel.readyState < 2) return;
  let index = 0;
  while (index + 1 < highlights.length && time + .0001 >= cuts[index + 1]) index++;
  if (pending !== null && index !== pending) return;
  if (index !== scene || pending !== null) displayScene(index);
  pending = null;
  const remaining = cuts[index + 1] - time;
  if (remaining < .095 && remaining > .018 && !reel.paused) captureFrame();
  segments[index].style.setProperty('--progress', Math.min(1,(time - cuts[index]) / (cuts[index+1] - cuts[index])));
}
function seekRequestedScene() {
  if (pending === null || reel.readyState < 1) return;
  // Seek inside the incoming shot so rounding cannot show the previous last frame.
  reel.currentTime = cuts[pending] + .055;
}
function showScene(index) {
  captureFrame();
  pending = (index + highlights.length) % highlights.length;
  seekRequestedScene();
  syncAll();
}
// A click can arrive before the first source or the fallback has metadata.
reel.addEventListener('loadedmetadata', seekRequestedScene);
reel.onseeked = () => {
  // A paused decoder may not send a frame callback. Ignore stale seeks.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (pending !== null && !reel.seeking) followReel(reel.currentTime);
  }));
};
if (reel.requestVideoFrameCallback) {
  function presented(_, frame) {
    followReel(frame.mediaTime);
    reel.requestVideoFrameCallback(presented);
  }
  reel.requestVideoFrameCallback(presented);
} else {
  let tick;
  const watch = () => {
    followReel(reel.currentTime);
    if (!reel.paused) tick = requestAnimationFrame(watch);
  };
  reel.addEventListener('playing', () => {
    cancelAnimationFrame(tick);
    watch();
  });
}
reel.onplay = reel.onpause = updatePause;
reel.loop = true;
setVideoPace(reel, 1); // Already paced at 2× in the source.
function startReel() {
  selectSource(reel, 'assets/media/hero.mp4?v=smooth51', 40);
  syncAll();
}
if (allowAV1) Promise.race([probes[0], new Promise(resolve=>setTimeout(resolve,250))]).then(startReel);
else reel.src = 'assets/media/hero.mp4?v=smooth51';
function updatePause() {
  const stopped = reel.paused;
  $('#pause').textContent = stopped ? '▶' : 'Ⅱ';
  $('#pause').setAttribute('aria-label', (stopped ? 'Play' : 'Pause') + ' background video');
}
$('#back').onclick = () => showScene((pending ?? scene) - 1);
$('#forward').onclick = () => showScene((pending ?? scene) + 1);
$('#pause').onclick = () => {
  if (reel.paused) paused.delete(hero);
  else paused.add(hero);
  syncAll();
};

// Drive the timeline from the media clock without seeking during playback.
function makeTimeline(label, lead, length) {
  const bar = $('#timeline-template').content.firstElementChild.cloneNode(true);
  const toggle = bar.querySelector('.play-toggle');
  const replay = bar.querySelector('.replay');
  const scrub = bar.querySelector('input');
  const elapsed = bar.querySelector('.elapsed');
  const duration = bar.querySelector('.duration');
  const stamp = seconds => seconds.toFixed(1) + 's';
  scrub.max = length;
  scrub.setAttribute('aria-label', label + ' progress');
  replay.title = 'Replay ' + label;
  replay.setAttribute('aria-label',replay.title);
  function setPaused(stopped) {
    toggle.dataset.paused = stopped;
    toggle.title = (stopped ? 'Play ' : 'Pause ') + label;
    toggle.setAttribute('aria-label',toggle.title);
  }
  function paint(time) {
    const t = Math.min(time, +scrub.max);
    scrub.value = t;
    scrub.style.setProperty('--progress', (100*t/scrub.max)+'%');
    const text = stamp(t);
    if (elapsed.textContent !== text) {
      elapsed.textContent = text;
      scrub.setAttribute('aria-valuetext',text+' of '+duration.textContent);
    }
  }
  let frame;
  function tick() {
    paint(lead.currentTime);
    if (!lead.paused) frame = requestAnimationFrame(tick);
  }
  lead.addEventListener('playing', () => {cancelAnimationFrame(frame);tick()});
  lead.addEventListener('pause', () => cancelAnimationFrame(frame));
  lead.addEventListener('loadedmetadata', () => {
    scrub.max = lead.duration;
    duration.textContent = stamp(lead.duration);
    paint(lead.currentTime);
  });
  scrub.addEventListener('input', () => paint(+scrub.value));
  duration.textContent = stamp(length);
  paint(0);
  return {bar,toggle,replay,scrub,paint,setPaused};
}
const trials = Array.from({length:6}, (_, i) => {
  const video = document.createElement('video');
  setVideoPace(video);
  video.muted = video.loop = video.playsInline = true;
  video.preload = 'none';
  const source = `assets/media/transfer/trial${i}.mp4`;
  if (i < 3 || !allowAV1) video.src = source;
  else {
    av1Renditions.set(source, `assets/media/transfer/trial${i}-av1.mp4`);
    probes[0].then(() => {
      selectSource(video, source, 40);
      if (visible.has(sequence)) trialRows[1].sync();
    });
  }
  video.poster = 'assets/media/transfer/trial' + i + '.jpg';
  video.setAttribute('aria-label', (i < 3 ? 'Milk' : 'Lemon') + ' · ' + ['Base policy','Dream','DreamOne'][i % 3]);
  if (i % 3 === 0) {
    const task = document.createElement('div');
    task.className = 'trial-task';
    task.innerHTML = i ? 'Lemon on a plate <span>Real world</span>' : 'Milk on a plate <span>Simulation</span>';
    sequence.append(task);
  }
  const tile = document.createElement('div');
  tile.className = 'trial-video';
  if (i >= 3) {
    // Keep the original camera crop independent of the outcome overlay.
    tile.classList.add('camera-crop');
    video.addEventListener('loadeddata', () => tile.classList.add('decoded'), {once:true});
  }
  // Outcomes of these six examples in the paper, not aggregate task rates.
  const success = i % 3 === 2;
  const badge = document.createElement('span');
  badge.className = 'outcome ' + (success ? 'success' : 'failure');
  badge.textContent = success ? 'Success' : 'Failure';
  tile.append(video, badge);
  sequence.append(tile);
  return video;
});
// Keep each task at its original pace. The shorter lemon row loops independently.
const trialRows = [trials.slice(0,3), trials.slice(3)].map((clips,row) => {
  const lead = clips[0];
  const ui = makeTimeline(row ? 'lemon task' : 'milk task', lead, row ? 6.4 : 9);
  clips[2].closest('.trial-video').after(ui.bar);
  let stopped = reduced;
  function sync() {
    ui.setPaused(stopped);
    for (const clip of clips) {
      if (!stopped && allowed(sequence)) clip.play().catch(() => {});
      else clip.pause();
    }
  }
  lead.ontimeupdate = () => {
    if (stopped || !allowed(sequence)) return;
    for (const clip of clips.slice(1)) {
      if (!clip.seeking && Math.abs(clip.currentTime - lead.currentTime) > .18) {
        clip.currentTime = lead.currentTime;
      }
    }
  };
  function seek(t) {
    ui.paint(t);
    for (const clip of clips) {clip.preload = 'auto'; clip.currentTime = t;}
  }
  ui.scrub.oninput = () => {stopped = true; sync(); seek(+ui.scrub.value);};
  ui.toggle.onclick = () => {stopped = !stopped; sync();};
  ui.replay.onclick = () => {seek(0); stopped = false; sync();};
  ui.setPaused(stopped);
  return {sync};
});

// The overview and each close-up share the original paper illustration.
function setupIllustration(root) {
  const heading = root.querySelector('.story-head');
  const card = heading.firstElementChild;
  const diagram = root.querySelector('.drawing');
  const track = root.querySelector('.track');
  const play = root.querySelector('.play-story');
  const compact = matchMedia('(max-width: 700px)');
  const pages = [
    [card.querySelector('.kicker').textContent, '', '', [0,0,820,447]],
    ['The problem', 'Policies succeed on seen tasks ', 'but can fail on unseen ones.', [0,34,246,361]],
    ['Video dreaming', 'We elicit successful dreams ', 'even when the policy fails.', [37,22,482,365]],
    ['Learning from dreams', 'Successful dreams improve the policy ', 'without new action data.', [40,29,653,365]],
    ['Beyond one task', 'The same approach extends ', 'to a broader range of tasks.', [426,48,392,380]]
  ];
  const overviewMs = 3000, stepMs = 5000;
  let page = 0, running = false, remaining = overviewMs, started, timer, pan;
  const cards = pages.map(([label,first,last], j) => {
    const node = j ? card.cloneNode(true) : card;
    if (j) {
      node.querySelector('.kicker').textContent = label;
      const title = node.querySelector('h2');
      title.removeAttribute('id');
      const accent = document.createElement('span');
      accent.textContent = last;
      title.replaceChildren(first,accent);
      heading.append(node);
    }
    node.setAttribute('aria-hidden',j !== 0);
    return node;
  });
  const buttons = pages.map(([label], j) => {
    const button = document.createElement('button');
    button.title = j ? label : 'Overview';
    button.setAttribute('aria-label',button.title);
    button.onclick = () => select(j);
    track.append(button);
    return button;
  });
  function frameDiagram(animate) {
    cancelAnimationFrame(pan);
    const target = pages[compact.matches ? page : 0][3];
    const from = diagram.getAttribute('viewBox').split(' ').map(Number);
    if (!animate || reduced || !compact.matches) {
      diagram.setAttribute('viewBox',target.join(' '));
      return;
    }
    const start = performance.now();
    function move(now) {
      const t = Math.min(1,Math.max(0,(now-start)/880));
      const u = t*t*(3-2*t);
      diagram.setAttribute('viewBox',target.map((v,i)=>from[i]+u*(v-from[i])).join(' '));
      if (t<1) pan=requestAnimationFrame(move);
    }
    pan=requestAnimationFrame(move);
  }
  const groups = [...diagram.querySelectorAll('[data-point]')];
  function render(next) {
    const previous = page;
    page = next;
    remaining = page === 0 ? overviewMs : stepMs;
    root.style.setProperty('--illustration-duration', remaining + 'ms');
    root.dataset.step = page ? String(page-1) : 'overview';
    cards.forEach((node,j)=>{
      node.classList.toggle('leaving',j===previous && j!==page);
      node.setAttribute('aria-hidden',j!==page);
      buttons[j].setAttribute('aria-pressed',j===page);
    });
    groups.forEach((group,j)=>group.classList.toggle('current-part',j===page-1));
    frameDiagram(previous!==page);
  }
  function sync() {
    const active = allowed(root);
    const stopped = paused.has(root);
    play.textContent = stopped ? '▶' : 'Ⅱ';
    play.setAttribute('aria-label',stopped ? 'Play animation' : 'Pause animation');
    if (active === running) return;
    running = active;
    root.classList.toggle('running',active);
    clearTimeout(timer);
    if (!active) {
      remaining = Math.max(0,remaining - (performance.now()-started));
      return;
    }
    started = performance.now();
    timer = setTimeout(()=>{
      running = false;
      render((page+1)%pages.length);
      sync();
    },remaining);
  }
  function select(j) {
    paused.add(root);
    sync();
    render(j);
  }
  groups.forEach((node,j)=>node.onclick=()=>select(j+1));
  play.onclick=()=>{
    if (paused.has(root)) paused.delete(root);
    else paused.add(root);
    sync();
  };
  compact.addEventListener('change',()=>frameDiagram(false));
  render(0);
  sync();
  return {sync};
}

const animations = stories.map((root, i) => {
  if (i === 0) return setupIllustration(root);
  const track = root.querySelector('.track');
  const steps = [
    ['Imagine','The model expands the instruction into detailed descriptions and imagines several possible futures.'],
    ['Evaluate','The model applies its video understanding capabilities to evaluate whether the robot manipulates the right object and achieves the intended goal. It discards the failed attempt.'],
    ['Train','Training combines expert demonstrations of seen tasks with selected dreams. No action data is needed for unseen tasks.'],
    ['Act','Learning from its own dreams improves the model’s action generalization to unseen tasks.']
  ];
  let step = 0, timer, running;
  const play = document.createElement('button');
  play.className = 'play-story';
  const viewport = root.querySelector('.viewport');
  viewport.addEventListener('pointerdown', () => {
    paused.add(root);
    sync();
  });
  const controls = steps.map(([label], j) => {
    const button = document.createElement('button');
    button.textContent = '0' + (j+1) + '  ' + label;
    button.onclick = () => {
      paused.add(root);
      render(j);
      sync();
    };
    track.append(button);
    return button;
  });
  track.append(play);
  // Share a grid cell so the tallest caption sets the height before playback.
  const captions = [];
  const note = root.querySelector('.story-controls p');
  const phrases = ['possible futures', 'video understanding capabilities',
    'No action data is needed for unseen tasks', 'action generalization to unseen tasks'];
  steps.forEach(([,copy], j) => {
    const line = document.createElement('span');
    const [before, after] = copy.split(phrases[j]);
    const emphasis = document.createElement('em');
    emphasis.textContent = phrases[j];
    line.append(before, emphasis, after);
    line.setAttribute('aria-hidden', String(j !== 0));
    note.append(line);
    captions.push(line);
  });
  function render(index) {
    step = index;
    root.dataset.step = step;
    const drawing = viewport.querySelector('.drawing');
    const focus = [.25,.27,.75,.75][step];
    viewport.scrollTo({left:drawing.clientWidth*focus - viewport.clientWidth/2,
      behavior: reduced || !visible.has(root) ? 'instant' : 'smooth'});
    root.querySelectorAll('[data-point]').forEach(node => {
      node.classList.toggle('current-part', Number(node.dataset.point) === step);
      node.classList.toggle('upcoming', Number(node.dataset.point) > step);
    });
    captions.forEach((line,j) => line.setAttribute('aria-hidden', String(j !== step)));
    controls.forEach((button,j) => button.setAttribute('aria-pressed', j === step));
  }
  function sync() {
    if (running === allowed(root) && play.textContent) {
      updateLabel();
      return;
    }
    running = allowed(root);
    clearInterval(timer);
    root.classList.toggle('running', allowed(root));
    if (allowed(root)) timer = setInterval(() => render((step+1)%steps.length), 4500);
    updateLabel();
  }
  function updateLabel() {
    play.textContent = paused.has(root) ? '▶' : 'Ⅱ';
    play.setAttribute('aria-label', paused.has(root) ? 'Play animation' : 'Pause animation');
  }
  play.onclick = () => {
    if (paused.has(root)) paused.delete(root);
    else paused.add(root);
    sync();
  };
  root.querySelectorAll('.drawing [data-point]').forEach(node => {
    node.onclick = () => controls[Number(node.dataset.point)].click();
  });
  render(0);
  return {sync};
});
displayScene(0);
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.intersectionRatio >= (entry.target === stories[0] ? .6 : .2)) {
      visible.add(entry.target);
      if (entry.target.matches('.charts')) entry.target.classList.add('entered');
    } else visible.delete(entry.target);
  }
  syncAll();
}, {threshold:[.2,.6]});
[hero, demo, ...stories, sequence, $('.charts')].forEach(element => observer.observe(element));
document.addEventListener('visibilitychange', syncAll);

$('#film').onclick = () => {
  $('#caption').textContent = 'DreamOne';
  dialog.showModal();
  syncAll();
  setVideoPace(player, 1);
  selectSource(player, 'assets/media/overview.mp4?v=74', 60);
  player.play().catch(() => player.focus());
};
$('dialog button').onclick = () => dialog.close();
dialog.onclose = () => {
  clearSourceWatch(player);
  player.pause();
  player.removeAttribute('src');
  player.load();
  syncAll();
};

let group = 'real';
let current = 0;
// Preserve the outgoing frame while the new task loads, including on slow networks.
const still = document.createElement('canvas');
still.className = 'task-still';
still.setAttribute('aria-hidden', 'true');
demo.after(still);
let taskChange = 0;
function bridgeTask() {
  const id = ++taskChange;
  if (reduced || !visible.has(demo)) { still.hidden = true; return; }
  if (demo.readyState >= 2 && demo.videoWidth) {
    still.width = Math.min(demo.videoWidth, 1920);
    still.height = Math.round(still.width * demo.videoHeight / demo.videoWidth);
    still.getContext('2d').drawImage(demo, 0, 0, still.width, still.height);
    still.getAnimations().forEach(effect => effect.cancel());
    still.hidden = false;
  }
  const clear = () => {
    demo.removeEventListener('loadeddata', clear);
    demo.removeEventListener('error', clear);
    clearTimeout(timeout);
    if (id !== taskChange || still.hidden) return;
    const fade = still.animate([{opacity:1}, {opacity:0}], {duration:380, easing:'ease-in-out'});
    fade.onfinish = () => { if (id === taskChange) still.hidden = true; };
  };
  demo.addEventListener('loadeddata', clear, {once:true});
  demo.addEventListener('error', clear, {once:true});
  const timeout = setTimeout(clear, 2200);
}
still.hidden = true;
function choose(index, userAction = true) {
  const count = tasks[group].length;
  current = (index + count) % count;
  const [slug, label, base, adapted] = tasks[group][current];
  $('#count').textContent = (current + 1) + ' / ' + count;
  $('#instruction').textContent = instruction(slug);
  $('#context').textContent = group === 'sim' ? 'Simulation · ' + base + ' OOD' : 'Real world · ' + tasks.real[current][4] + ' task';
  const scores = $('#scores');
  if (group === 'sim') {
    scores.textContent = 'Successful DreamOne rollout in simulation. Explore the ' + base.toLowerCase() + ' split in the results below.';
  } else {
    scores.innerHTML = '<div class="score">Cosmos3-Nano <b>' + base + '%</b></div>' +
      '<div class="score">DreamOne <b>' + adapted + '%</b></div>' +
      '<small>Success rate over 10 trials per policy.</small>';
  }
  const source = group === 'sim' ? 'assets/media/simulation/' + slug : realSource(slug);
  if (group === 'real' && demo.src.includes('/media/real/')) bridgeTask();
  else { ++taskChange; still.hidden = true; }
  demo.poster = source + '.jpg';
  // Real-world clips already average 2× with Smooth timing. Keep the original timing.
  setVideoPace(demo, group === 'real' ? 1 : 0.9);
  const file = source + (group === 'real' ? '.mp4?v=smooth51' : '.mp4');
  if (allowAV1 && !demo.hasAttribute('src') && av1Renditions.has(file)) {
    const initialTask = current;
    Promise.race([probes[0], new Promise(resolve=>setTimeout(resolve,250))]).then(()=>{
      if (group !== 'real' || current !== initialTask || demo.hasAttribute('src')) return;
      selectSource(demo,file,40);
      sync(demo);
    });
  } else selectSource(demo,file,40);
  demo.setAttribute('aria-label', label);
  if (userAction) paused.delete(demo);
  sync(demo);
  Array.from(list.children).forEach((button, position) => {
    button.setAttribute('aria-pressed', position === current);
  });
  const active = list.children[current];
  list.scrollLeft += active.getBoundingClientRect().left - list.getBoundingClientRect().left -
    (list.clientWidth - active.offsetWidth) / 2;
}
const filters = document.querySelectorAll('[data-group]');
function renderGroup(key, index = 0, userAction = true) {
  group = key;
  $('#demos').classList.toggle('simulation', key === 'sim');
  filters.forEach(button => button.setAttribute('aria-pressed', button.dataset.group === key));
  list.replaceChildren();
  tasks[key].forEach(([slug, label], position) => {
    const button = document.createElement('button');
    const image = document.createElement('img');
    image.alt = '';
    image.src = (key === 'real' ? 'assets/media/real/thumbnails/' + slug : 'assets/media/simulation/' + slug) + '.jpg';
    const name = document.createElement('span');
    name.textContent = label;
    button.append(image, name);
    if (key === 'real') {
      const split = document.createElement('small');
      split.textContent = tasks.real[position][4];
      button.append(split);
    }
    button.onclick = () => choose(position);
    list.append(button);
  });
  choose(index, userAction);
}
filters.forEach(button => button.onclick = () => renderGroup(button.dataset.group));
$('#prev').onclick = () => choose(current - 1);
$('#next').onclick = () => choose(current + 1);
$('#lemon').onclick = () => {
  renderGroup('real', tasks.real.findIndex(([slug]) => slug.includes('lemon')));
  $('.stage').scrollIntoView({block:'center'});
};
renderGroup('real', 0, false);

function chart(selector, target, labels, series) {
  const options = $(selector);
  const bars = labels.map(label => {
    const bar = document.createElement('div');
    bar.className = 'bar';
    bar.innerHTML = '<span>' + label + '</span><i></i><b></b>';
    $(target).append(bar);
    return bar;
  });
  for (const [key, values] of Object.entries(series)) {
    const button = document.createElement('button');
    button.textContent = key;
    button.onclick = () => {
      Array.from(options.children).forEach(item => item.setAttribute('aria-pressed', item === button));
      values.forEach((value, index) => {
        const bar = bars[index];
        bar.style.setProperty('--rate', value + '%');
        bar.querySelector('b').textContent = value.toFixed(1) + '%';
      });
    };
    options.append(button);
  }
  options.firstElementChild.click();
}
chart('#suite', '#simchart', ['Cosmos3-Nano','Iteration 1','Iteration 2'], {
  Average:[5,25.1,38.3], Spatial:[7.2,34.4,38.4], Object:[0,1.4,10.4], Goal:[7.8,39.6,66]
});
chart('#split', '#realchart', ['π₀.₅','DreamZero','Cosmos3-Nano','DreamOne'], {
  '11 unseen tasks':[31.8,36.4,29.1,69.1], '5 seen tasks':[80,72,72,86]
});

$('#copy').onclick = async event => {
  const button = event.currentTarget;
  try {
    await navigator.clipboard.writeText($('pre').textContent);
    button.textContent = 'Copied ✓';
  } catch {
    window.getSelection().selectAllChildren($('pre'));
    button.textContent = 'Text selected';
  }
  setTimeout(() => button.textContent = 'Copy BibTeX', 2200);
};

// The same outline drives the desktop margin and the mobile menu.
const contents = $('#contents');
const contentsToggle = $('#contents-toggle');
const outline = [...contents.querySelectorAll('a')];
const sections = outline.map(link => $(link.hash));
const primary = [...document.querySelectorAll('header nav a')];
const desktop = matchMedia('(min-width: 1160px)');
function setMenu(open) {
  contents.classList.toggle('open', open);
  contentsToggle.setAttribute('aria-expanded', String(open));
}
contentsToggle.onclick = () => setMenu(!contents.classList.contains('open'));
document.addEventListener('click', e => {
  if (!contentsToggle.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && contents.classList.contains('open')) {
    setMenu(false);
    contentsToggle.focus();
  }
});
document.addEventListener('focusin', e => {
  if (!contents.contains(e.target) && !contentsToggle.contains(e.target)) setMenu(false);
});
let lastChapter = -2;
function markSection() {
  const tops = sections.map(section => section.getBoundingClientRect().top);
  const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const chapter = bottom ? sections.length-1 : tops.findLastIndex(t => t <= innerHeight*.34);
  const onPaper = i => i>=0 && !sections[i].classList.contains('dark');
  $('header').classList.toggle('on-paper',onPaper(tops.findLastIndex(t => t <= 62)));
  contents.classList.toggle('visible',chapter>=0);
  if (desktop.matches) {
    outline.forEach(link => {
      const box=link.getBoundingClientRect();
      link.classList.toggle('on-paper',onPaper(tops.findLastIndex(t=>t<=box.top+box.height/2)));
    });
  }
  if(chapter===lastChapter) return;
  lastChapter=chapter;
  let parent=chapter;
  while(parent>=0 && outline[parent].classList.contains('sub')) parent--;
  primary.forEach(link=>link.classList.toggle('active',link.hash===outline[parent]?.hash));
  outline.forEach((link,i)=>{
    if(i===chapter) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
    link.classList.toggle('chapter',i===parent);
  });
}
let pendingFrame = false;
function queueSection() {
  if(pendingFrame) return;
  pendingFrame=true;
  requestAnimationFrame(()=>{pendingFrame=false;markSection()});
}
desktop.addEventListener('change',()=>{setMenu(false);queueSection()});
window.addEventListener('scroll',queueSection,{passive:true});
window.addEventListener('resize',queueSection);
window.addEventListener('load',queueSection);
markSection();

if (!reduced) {
  const title = $('.cover'), shade = $('.shade'), reelbar = $('.reelbar');
  let lastFade;
  function fadeCover() {
    const t = Math.min(1, Math.max(0, scrollY / (innerHeight * .32)));
    const p = t*t*(3-2*t);
    if (p === lastFade) return;
    lastFade = p;
    hero.classList.toggle('resting', p === 0);
    hero.style.setProperty('--open', p.toFixed(4));
    title.style.opacity = Math.max(0, 1 - 1.45*p);
    title.style.transform = 'translateY(' + (-7*p) + 'vh)';
    shade.style.opacity = 1-.88*p;

    title.inert = p >= .69;

  }
  addEventListener('scroll',fadeCover,{passive:true});
  addEventListener('resize',fadeCover);
  fadeCover();
}

// Animate headings once at entry. Content remains visible without this enhancement.
if (!reduced) {
  const entrance = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) {
      e.target.classList.add('in-view');
      entrance.unobserve(e.target);
    }
  }, {threshold:.12});
  document.querySelectorAll('.story-head,.case-copy,.finding,#results h2,#demos h2,#efficiency h2,.bib')
    .forEach(node=>entrance.observe(node));
}
