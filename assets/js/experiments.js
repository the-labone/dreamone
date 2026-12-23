const comparisons = [
  {id:'S08', name:'Bowl to cabinet', suite:'Spatial', title:'Put the bowl at the center of the table on the cabinet.'},
  {id:'S00', name:'Butter to plate', suite:'Spatial', title:'Put the butter on the plate.'},
  {id:'O03', name:'BBQ sauce to basket', suite:'Object', title:'Pick up the BBQ sauce and place it in the basket.'},
  {id:'G05', name:'Wine to plate', suite:'Goal', title:'Put the wine bottle on the plate.'},
  {id:'G03', name:'Tomato sauce to cabinet', suite:'Goal', title:'Put the tomato sauce on top of the cabinet.'},
  {id:'S03', name:'Orange juice to plate', suite:'Spatial', title:'Put the orange juice on the plate.'},
  {id:'O01', name:'Cream cheese to basket', suite:'Object', title:'Pick up the cream cheese and place it in the basket.'},
  {id:'G08', name:'Cream cheese to stove', suite:'Goal', title:'Put the cream cheese on the stove.'},
  {id:'S02', name:'Milk to plate', suite:'Spatial', title:'Put the milk on the plate.'}
];

// Both cameras share a frame. Keep each quartet at its recorded speed.
(() => {
  const grid = $('.quad');
  let inView = false, stopped = reduced;
  const videos = ['base_dream','ours_dream','base_act','ours_act'].map((file,index) => {
    const tile = document.createElement('div');
    tile.className = 'tile-video';
    const video = document.createElement('video');
    setVideoPace(video, 1);
    video.muted = video.playsInline = true;
    video.preload = 'none';
    video.dataset.file = file;
    video.setAttribute('aria-label', (index%2 ? 'DreamOne' : 'Cosmos3-Nano') + (index<2 ? ' prediction' : ' execution'));
    const result = document.createElement('span');
    result.className = 'outcome ' + (index % 2 ? 'success' : 'failure');
    result.textContent = index % 2 ? 'Success' : 'Failure';
    tile.append(video, result);
    grid.append(tile);
    return video;
  });
  // DreamOne's dream outlasts its rollout in each quartet. End with it,
  // preserving both results without waiting for the longer baseline.
  const lead = videos[1];
  const ui = makeTimeline('comparison', lead, 11.55);
  const {toggle,scrub,replay} = ui;
  toggle.id = 'play-comparison';
  replay.id = 'restart';
  $('.compare-tools').append(ui.bar);
  function playing() { return inView && !stopped && !document.hidden && !dialog.open; }
  function syncGrid() {
    ui.setPaused(stopped);
    const run = playing() && videos.every(v => v.readyState >= 2);
    videos.forEach(v => {
      if (run && v.currentTime < v.duration) { if (v.paused) v.play().catch(()=>{}); }
      else v.pause();
    });
  }
  const buttons = comparisons.map((item,index) => {
    const button=document.createElement('button');
    button.textContent=item.name;
    button.onclick=()=>select(index);
    $('.picker').append(button);
    return button;
  });
  function select(index) {
    const item=comparisons[index];
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',index===j));
    $('#compare-title').textContent=item.title;
    $('#compare-note').textContent = `Simulation · ${item.suite} · Compare what each model imagines with what the robot does.`;
    ui.paint(0);
    for(const v of videos) {
      v.pause();
      const path='assets/media/comparison/'+item.id+'/'+v.dataset.file;
      v.poster=path+'.jpg';
      v.preload=inView ? 'auto' : 'none';
      v.src=path+'.mp4';
    }
    syncGrid();
  }
  videos.forEach(v=>v.addEventListener('canplay',syncGrid));
  function seekTogether(t) {
    for (const v of videos) {
      if (Number.isFinite(v.duration)) v.currentTime=Math.min(t,v.duration);
    }
  }
  lead.ontimeupdate=()=>{
    if(!playing() || lead.seeking) return;
    for (const v of videos) {
      if (v===lead || v.readyState<2 || v.seeking) continue;
      const t=Math.min(lead.currentTime,v.duration);
      if (Math.abs(v.currentTime-t)>.15) v.currentTime=t;
    }
  };
  lead.onended=()=>{
    if (stopped) return;
    seekTogether(0);
    syncGrid();
  };
  toggle.onclick=()=>{stopped=!stopped;if (!stopped && lead.ended) seekTogether(0);syncGrid()};
  scrub.oninput=()=>{
    stopped=true;
    syncGrid();
    seekTogether(+scrub.value);
  };
  replay.onclick=()=>{
    ui.paint(0);
    seekTogether(0);
    stopped=false;syncGrid();
  };
  select(0);
  new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting;
    if(inView) videos.forEach(v=>v.preload="auto");
    syncGrid();
  },{threshold:.15}).observe(grid);
  document.addEventListener('visibilitychange',syncGrid);
  new MutationObserver(syncGrid).observe(dialog,{attributes:true,attributeFilter:['open']});
})();

// The four controlled studies use expert videos, separate from DreamOne's own dreams.
(() => {
  const observer = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) {
      e.target.classList.add('entered');
      if (!reduced) {
        const counters = e.target.querySelectorAll('[data-count]');
        const start = performance.now();
        const tick = now => {
          let running = false;
          for (const node of counters) {
            const t = Math.max(0, Math.min(1, (now - start - Number(node.dataset.delay || 0))/1150));
            const value = Number(node.dataset.count);
            node.textContent = (value * (1-(1-t)**3)).toFixed(1);
            if (t < 1) running = true;
          }
          if (running) requestAnimationFrame(tick);
        };
        if (counters.length) tick(start);
      }
      observer.unobserve(e.target);
    }
  }, {threshold:.22});
  observer.observe($('.training-cost'));
  const sizeValues = new ResizeObserver(entries => {
    for (const { target, contentRect } of entries) {
      const width = contentRect.width;
      if (!width) continue;
      const px = Math.min(16, 5 + width * .018);
      target.style.setProperty('--value-size', px + 'px');
      for (const svg of target.querySelectorAll('.single-plot, .scaling, .model-plot svg')) {
        const scale = svg.getScreenCTM()?.a;
        if (scale > 0) svg.style.setProperty('--value-size', px / scale + 'px');
      }
    }
  });
  function study(topic, title, copy, graphic, caption) {
    const row = document.createElement('article');
    row.className='study';
    row.id=topic.toLowerCase().replaceAll(' ', '-');
    row.innerHTML='<div class="finding"><div class="kicker">'+topic+'</div><h3>'+title+'</h3><p>'+copy+'</p></div>'+
      '<figure><div class="eff-chart">'+graphic+'</div>'+(caption?'<figcaption>'+caption+'</figcaption>':'')+'</figure>';
    $('.studies').append(row);
    const chart = row.querySelector('.eff-chart');
    observer.observe(chart);
    sizeValues.observe(chart);
  }
  const legend = (a,b) => '<div class="plot-key"><span>'+a+'</span><span>'+b+'</span></div>';
  const pct = n => n.toFixed(1)+'%';
  const count = (n,delay=0) => `<span data-count="${n.toFixed(1)}" data-delay="${delay}">${n.toFixed(1)}</span>`;
  const single = [['Spatial-OOD',7.2,53.8],['Object-OOD',0,37.4],['Goal-OOD',7.8,40.8],['Avg. OOD',5,44]];
  const barBaseline = 216;
  const level = v=>barBaseline-3.05*v;
  // Match the manuscript's labels, precision and hatch directions.
  const hatches = ['#55758c','#48745e'].map((color,i)=>`
    <pattern id="hatch${i}" patternUnits="userSpaceOnUse" width="10" height="10" patternTransform="rotate(${i ? -45 : 45})">
      <rect width="10" height="10" fill="${color}" opacity=".08"/>
      <path d="M5 0V10" stroke="${color}" stroke-width="1.5" opacity=".82"/>
    </pattern>`).join('');
  const bars = single.map(([name,a,b],i)=>{
    const x=123+i*132, top=level(b), base=level(a);
    return `<g class="suite-pair" tabindex="0" transform="translate(${x},0)" style="--i:${i}">
      <title>${name} · ${pct(a)} → ${pct(b)}</title>
      <rect class="suite-wash" x="-61" y="5" width="122" height="${barBaseline+30}" rx="6" fill="url(#suite-wash)"/>
      ${[a,b].map((v,j)=>{
        const l=j?7.5:-46.5, r=l+39, t=level(v);
        return `<g class="bar-mark">
          <rect x="${l}" y="${t}" width="${r-l}" height="${barBaseline-t}" fill="url(#wash-bar${j})"/>
          <path fill="url(#hatch${j})" stroke="${j?'#48745e':'#55758c'}" stroke-width="1.4" stroke-linejoin="round"
          d="M${l} ${barBaseline}V${t}H${r}V${barBaseline}Z"/></g>`;
      }).join('')}
      <g class="plot-note" transform="translate(-27 0)">
        <path class="ink-stem" d="M0 ${base-5}V${top+6}" stroke-dasharray="6 6"/>
        <path class="ink-head" pathLength="1" d="M-5.5 ${top+14} L0 ${top+5} L5.5 ${top+14}"/>
        <path class="ink-rule" pathLength="1" d="M-19.5 ${top}H73.5"/>
        <text x="27" y="${top-9}">+${(b-a).toFixed(1)}%</text>
      </g>
      <text class="suite-name" y="${barBaseline+27}">${name}</text></g>`;
  }).join('');
  study('One-shot learning','One video per task improves the success rate from 5.0% to 44.0%',
    'We finetune Cosmos3-Nano on 21 expert videos, one per task. Even with a single example of each task, the policy improves across all three LIBERO-OOD suites.',
    legend('Base','One-Shot Video Tuning')+`<svg class="single-plot" viewBox="0 0 598 ${barBaseline+36}" role="img" aria-label="Success rate (%). ${single.map(([label,a,b])=>label+' '+pct(a)+' to '+pct(b)).join('. ')}.">
      <defs>${hatches}<linearGradient id="suite-wash" x2="0" y2="1"><stop stop-color="#48745e" stop-opacity="0"/><stop offset="1" stop-color="#48745e" stop-opacity=".15"/></linearGradient></defs>
      <text transform="translate(16 ${(barBaseline+33)/2}) rotate(-90)">Success Rate (%)</text>
      <g class="guides">${[0,20,40,60].map(v=>`<path d="M58 ${level(v)}H587"/><text x="49" y="${level(v)+5}">${v}</text>`).join('')}</g>${bars}</svg>`,
    'One video per task for 21 tasks, evaluated on all 30 LIBERO-OOD tasks.');

  // All three series share a 0–100% success-rate axis.
  const series = [
    ['Seen tasks', [94.4,95.7,95.2,95.3]],
    ['Unseen tasks', [13.1,39.8,58.1,67.2]],
    ['Held-out tasks', [4.2,30.2,33.7,32.9]]
  ];
  const levels=[3,9,15,21];
  const x=i=>75+122*i, y=value=>246-2.2*value;
  const grid=[0,25,50,75,100].map(v=>`<path d="M60 ${y(v)}H458"/><text x="51" y="${y(v)+5}">${v}</text>`).join('');
  const traces=series.map(([,values],k)=>`<g class="line${k}">
    <polyline pathLength="1" points="${values.map((v,i)=>x(i)+','+y(v)).join(' ')}"/>
    ${values.map((v,i)=>`<g class="dot" style="--i:${i}">
      <circle class="point-aura" cx="${x(i)}" cy="${y(v)}" r="11"/>
      <circle class="point-core" cx="${x(i)}" cy="${y(v)}" r="4.8"/>
      <text x="${x(i)}" y="${y(v)+(k===2?22:-13)}">${v.toFixed(1)}</text></g>`).join('')}</g>`).join('');
  study('Task diversity','Cross-task generalization emerges as task diversity increases',
    'As supervision expands from 3 to 21 tasks, average LIBERO-OOD success improves from <strong>13.1% to 67.2%</strong>. On held-out tasks, which receive no video supervision, success jumps from <strong>4.2% to 30.2%</strong> when the number of supervised tasks increases from 3 to 9. Cross-task generalization remains limited with sparse video supervision, but emerges sharply once task diversity reaches sufficient scale.',
    `<svg class="scaling" viewBox="0 0 600 315" role="group" aria-label="LIBERO-OOD success rates by number of video-supervised tasks">
    <defs>
      <pattern id="diversity-ink" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <path d="M0 0V8" stroke="#406f55" stroke-width="2" opacity=".42"/>
      </pattern>
      <linearGradient id="transfer-tone" x2="0" y2="1">
        <stop stop-color="#406f55" stop-opacity=".17"/><stop offset="1" stop-color="#406f55" stop-opacity=".025"/>
      </linearGradient>
    </defs>
    <g class="guides">${grid}</g>
    <g class="level-washes">${levels.map((n,i)=>`<rect x="${x(i)-28}" y="1" width="56" height="284" rx="6"/>`).join('')}</g>
    <g class="transfer-wash">
      <path fill="url(#transfer-tone)" d="M${series[2][1].map((v,i)=>x(i)+' '+y(v)).join('L')}V246H${x(0)}Z"/>
      <path fill="url(#diversity-ink)" d="M${x(0)} ${y(4.2)}L${x(1)} ${y(30.2)}V246H${x(0)}Z"/>
    </g>
    ${traces}
    <g class="curve-labels">${series.map(([label,values],k)=>`<g class="line${k}" transform="translate(472 ${y(values[3])})" role="button" aria-label="Highlight ${label}" aria-pressed="false" tabindex="0">
      <rect x="-10" y="-20" width="137" height="40" rx="6" fill="transparent"/>
      <text y="6">${label}</text></g>`).join('')}</g>
    ${levels.map((n,i)=>`<text x="${x(i)}" y="280">${n}</text>`).join('')}
    <text x="258" y="309">Number of video-supervised tasks</text>
    <text transform="translate(12 136) rotate(-90)" class="success-unit">Success Rate (%)</text>
    ${levels.map((n,i)=>`<rect class="level-hit" tabindex="0" role="img" aria-label="${n} tasks. ${series.map(([label,values])=>label+' '+pct(values[i])).join('. ')}" x="${x(i)-46}" y="1" width="92" height="285" fill="transparent"/>`).join('')}</svg>`);

  const keys = [...document.querySelectorAll('.curve-labels [role=button]')];
  const curves = [...document.querySelectorAll('.scaling > g[class^=line]')];
  keys.forEach((button,index) => {
    button.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        button.onclick();
      }
    };
    button.onclick = () => {
      const focus = button.getAttribute('aria-pressed') !== 'true';
      keys.forEach((key,i) => key.setAttribute('aria-pressed',focus && index === i));
      $('.transfer-wash').classList.toggle('secondary',focus && index!==2);
      curves.forEach((line,i) => line.classList.toggle('secondary',focus && index !== i));
    };
  });

  // Highlight all three measurements at the same number of training tasks.
  const washes = document.querySelectorAll('.level-washes rect');
  const highlightLevel = index => {
    washes.forEach((wash,i)=>wash.classList.toggle('active',i===index));
    curves.forEach(line=>line.querySelectorAll('.dot').forEach((dot,i)=>dot.classList.toggle('active',i===index)));
  };
  // A touch pointer can leave immediately after focus. Keep its selected level visible.
  const levelsHit = [...document.querySelectorAll('.level-hit')];
  levelsHit.forEach((area,i)=>{
    area.onfocus = () => highlightLevel(i);
    area.onblur = () => highlightLevel(-1);
    // Scrolling a focused chart under a stationary pointer also fires pointerenter.
    // Only an actual mouse move should override its keyboard selection.
    area.onpointermove = event => {
      if (event.pointerType === 'mouse' && matchMedia('(hover:hover)').matches)
        highlightLevel(i);
    };
    area.onpointerleave = () => highlightLevel(levelsHit.indexOf(document.activeElement));
    area.onclick = () => {
      area.focus({preventScroll:true});
      highlightLevel(i);
    };
  });

  const suites=['Spatial','Object','Goal','Average'];
  const supervision=[['Video only',[68.2,48,85.4,67.2]],['Video + action',[67.8,54,81.2,67.7]]];
  const ticks = Array.from({length:40},(_,i)=>
    `<path d="M43 0V${i%10===0?3.8:1.65}" transform="rotate(${i*9} 43 43)"/>`).join('');
  const rings=supervision.map(([name,values],k)=>`<div class="ring-row group${k}"><b>${name}</b>${values.map((v,i)=>`
    <div class="ring" style="--i:${i}"><svg aria-hidden="true" viewBox="-1 -1 88 88"><g class="ticks">${ticks}</g><circle cx="43" cy="43" r="35"/><circle cx="43" cy="43" r="35" pathLength="100" stroke-dasharray="${v} 100"/><g class="dial-tip" style="--angle:${v*3.6}deg"><circle cx="78" cy="43" r="3.1"/></g></svg><strong>${count(v,i*150)}%</strong></div>`).join('')}</div>`).join('');
  study('Action supervision','Similar generalization with or without action labels',
    'After training on paired videos and actions from the same robot and environment, we finetune the model on videos from 21 tasks. On unseen tasks, video-only finetuning achieves <strong>67.2%</strong> average success, compared with <strong>67.7%</strong> for video-action finetuning.',
    `<div class="rings"><div class="ring-row"><b></b>${suites.map(label=>'<span>'+label+'</span>').join('')}</div>${rings}</div>`,
    'Success on unseen tasks with the same expert videos in both training runs.');

  const models=[['OpenWAM-α',22.4,67.7],['Fast-WAM-Joint',8.9,69.7],['Fast-WAM-IDM',5.7,73.1],['Fast-WAM',10.2,21.7]];
  // All four small multiples use the same 0–80% scale and the same two endpoints.
  const slopes=models.map(([name,a,b],i)=>{
    const top=v=>127-1.25*v;
    const path=`M36 ${top(a)}C105 ${top(a)} 155 ${top(b)} 224 ${top(b)}`;
    return `<div class="model-plot" style="--i:${i}">
      <h4>${name}</h4>
      <svg viewBox="0 0 260 149" role="img" aria-label="${name}, ${pct(a)} before and ${pct(b)} after video-only finetuning">
        <defs><linearGradient id="wash${i}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#629175" stop-opacity=".27"/><stop offset="1" stop-color="#629175" stop-opacity="0"/></linearGradient>
        <linearGradient id="ramp${i}"><stop stop-color="#6184a0"/><stop offset="1" stop-color="#3c7959"/></linearGradient></defs>
        <path class="plot-rule" d="M15 27H245M15 77H245M15 127H245"/>
        <path class="slope-fill" fill="url(#wash${i})" d="${path}V132H36Z"/>
        <path class="slope-line" stroke="url(#ramp${i})" pathLength="1" d="${path}"/>
        <circle cx="36" cy="${top(a)}" r="4.6" fill="#f7f3e8" stroke="#466883" stroke-width="2"/>
        <text x="36" y="${top(a)-12}" fill="#466883">${pct(a)}</text>
        <g class="endpoint"><circle cx="224" cy="${top(b)}" r="10" fill="#406f55" opacity=".13"/><circle cx="224" cy="${top(b)}" r="5" fill="#406f55" stroke="#fffaf0" stroke-width="1.2"/>
        <text x="224" y="${top(b)-12}" fill="#315c45">${pct(b)}</text></g>
      </svg></div>`;
  }).join('');
  study('Model architecture','Why video-conditioned action prediction matters',
    'All four models generalize better after video-only finetuning. The two Fast-WAM variants that explicitly generate future video benefit the most. These results suggest that conditioning action prediction on future video helps translate visual supervision into better robot policies.',
    legend('Base model','Video-only finetuning')+'<div class="model-plots">'+slopes+'</div>',
    'Unseen-task success before and after finetuning.');
})();

// Preserve the literal citation for both selection and clipboard copy.
const citation = $('.bib pre');
const rawBib = citation.textContent;
citation.replaceChildren();
for (const [index, line] of rawBib.split('\n').entries()) {
  if (index) citation.append('\n');
  const row = document.createElement('span');
  const field = line.match(/^(\s*)(title|author|year)(\s*=\s*)(.*)$/);
  if (field) {
    const name = document.createElement('span');
    name.className = 'field';
    name.textContent = field[2];
    const value = document.createElement('span');
    value.className = 'bib-value';
    value.textContent = field[4];
    row.append(field[1], name, field[3], value);
  } else {
    row.className = 'key';
    row.textContent = line;
  }
  citation.append(row);
}
