// Independent media and shapes from DreamOne_teaser_paper_codex, slides 2 and 13.
// Coordinates are in figure space. All type, paths, tokens, and frames are live SVG.
function buildFigures() {
  const ink = '#303a3b', green = '#638654', blue = '#5688a8', red = '#ae5749';
  const colors = ['#CABB9F','#94BDCF','#A5BD88'];
  const repeat = (n, draw) => Array.from({length:n},(_,i)=>draw(i)).join('');
  const point = (x,y) => ' translate('+x+' '+y+')';
  const group = (n,body,extra='') => '<g data-point="'+n+'" '+extra+'>'+body+'</g>';
  const rect = (x,y,w,h,r,fill,border='none') =>
    '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+border+'"/>';
  function label(x,y,text,size=14,color=ink,weight=430,italic=false) {
    return '<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+color+'" font-size="'+size+'" font-weight="'+weight+'" font-style="'+(italic?'italic':'normal')+'">'+text+'</text>';
  }
  function image(name,x,y,w,h,fit='meet',extra='') {
    return '<image href="assets/figures/'+name+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="'+(fit==='none'?'none':'xMidYMid '+fit)+'" '+extra+'/>';
  }
  function line(d,color=ink,arrow=true,dash=false) {
    return '<path class="edge" d="'+d+'" fill="none" stroke="'+color+'" stroke-width="1.8" stroke-linecap="round" pathLength="1" '+(dash?'stroke-dasharray=".024 .02" ':'')+(arrow?'marker-end="url(#tip)"':'')+'/>';
  }
  // Fractional picture crops from the editable objects on slides 2 and 13.
  const crops = {"base": [0.19857, 0.1548, 0.21381, 0.2438], "improved": [0.2241, 0.13319, 0.21143, 0.2891], "known": [0.18451, 0.10981, 0.22744, 0.28835], "bread": [0.33822, 0.26056, 0.23611, 0.30379], "grapes": [0.0, 0.12499, 0.14566, 0.00045], "orange": [0.08183, 0.08357, 0.04595, 0.02357], "approach": [0.20072, 0.14835, 0.22909, 0.26809], "grasp": [0.19807, 0.13187, 0.22093, 0.2735], "lift": [0.20295, 0.12355, 0.20065, 0.26606], "reach": [0.35, 0.0, 0.05, 0.1], "raise": [0.35, 0.0, 0.05, 0.1], "completed": [0.35, 0.0, 0.05, 0.1], "missed": [0.35, 0.0, 0.05, 0.1], "open-a": [0.3, 0.1, 0.02, 0.03], "open-b": [0.3, 0.1, 0.02, 0.03], "open-c": [0.3, 0.1, 0.02, 0.03]};
  let clipIndex = 0;
  function framed(name,x,y,w,h,r=0) {
    const [l,t,right,bottom] = crops[name];
    const iw = name.startsWith('open-') ? 1.5 : ['reach','raise','completed','missed'].includes(name) ? 16/9 : 4/3;
    const scale = Math.max(w/((1-l-right)*iw),h/(1-t-bottom));
    const id = 'frame'+(++clipIndex);
    return '<clipPath id="'+id+'">'+rect(x,y,w,h,r,'white')+'</clipPath>'+
      image(name+'.webp',x+w/2-scale*iw*(1+l-right)/2,y+h/2-scale*(1+t-bottom)/2,
        scale*iw,scale,'none','clip-path="url(#'+id+')"');
  }
  function film(names,x,y,w,h,round=6) {
    const large = w>200, gutter=large?3:1.8, margin=large?5:3.6, rail=large?9:6;
    const count = Math.floor(w/10), cell=(w-2*margin-2*gutter)/3;
    return '<g transform="'+point(x,y)+'">'+rect(0,0,w,h,round,'#747c77','#525b56')+
      repeat(count,i=>[rail/2,h-rail/2].map(d=>rect((i+.5)*w/count-1.7,d-1.2,3.4,2.4,.55,'#f7f4ea')).join(''))+
      names.map((name,j)=>{
        const left=margin+j*(cell+gutter);
        return '<g class="tile" style="--i:'+j+'">'+rect(left,rail,cell,h-2*rail,1,'white')+
          framed(name,left,rail,cell,h-2*rail,1)+'</g>';
      }).join('')+'</g>';
  }
  function card(name,x,y,w,title,caption,color) {
    const h=(w-10)*.766;
    return '<g transform="'+point(x,y)+'" class="photo-node">'+label(w/2,-8,title,14.5,color,600)+
      rect(0,0,w,h+25,12,'#fcf6ea','#dfd3bf')+framed(name,5,5,w-10,h,8)+
      label(w/2,h+17.5,caption,w>140?11.9:9.7,ink,500)+'</g>';
  }
  function tokens(x,y,n=9,size=5.6,pitch=7.7) {
    return repeat(n,j=>'<g class="token" style="--i:'+j+'">'+rect(x+j*pitch,y,size,size,1.3,colors[Math.floor(3*j/n)])+'</g>');
  }
  function wam(x,y) {
    return '<g transform="'+point(x,y)+'" class="wam">'+rect(0,0,77,55,6,'#E1EDF1','#739fd8')+
      tokens(5,-8)+tokens(5,57)+label(38.5,22,'Unified',15.5,ink,600)+label(38.5,41,'WAM',15.5,ink,600)+'</g>';
  }
  const tree = image('ppt-42.png',21.2,-8,799.6,467.6,'none');
  const defs = '<defs><marker id="tip" markerWidth="4.4" markerHeight="4.4" refX="4" refY="2.2" orient="auto"><path d="M0 0L4.4 2.2L0 4.4Z" fill="context-stroke"/></marker></defs>';
  // Native PowerPoint layers and soft masks from the manuscript export of slide 2.
  // Blend the blue-gray comparison panel with the warm paper and use the page color behind labels.
  const paper = getComputedStyle(document.querySelector('#method')).backgroundColor;
  const tint = (id,color,opacity=1) => `<filter id="${id}" color-interpolation-filters="sRGB">
    <feFlood flood-color="${color}" flood-opacity="${opacity}"/><feComposite in2="SourceAlpha" operator="in"/>
  </filter>`;
  const plate = (id,x,y,w,h) => image('ppt-'+id+'.png',x-2,y-8,w,h,'none',
    'filter="url(#'+(id===43 ? 'blueShadow' : id===45 ? 'warmShadow' : 'paperMask')+')"');
  const vector = name => image(name+'.svg?v=labels54',0,0,820,447,'none','pointer-events="none"');
  // Share the Seen → Unseen dash motion, keeping the slide's open arrowheads fixed.
  const flowArrow = (route, tip) => `
    <g fill="none" stroke="#789572" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path class="edge loop-arrow" d="${route}" pathLength="1" stroke-dasharray=".044 .044"/>
      <path d="${tip}"/>
    </g>`;
  // Fade just the connector and trim both the fill and shadow at the model edge.
  const coverageMask = `<linearGradient id="coverageFade" gradientUnits="userSpaceOnUse" x1="207" x2="231">
    <stop stop-color="white"/><stop offset="1" stop-color="white" stop-opacity=".62"/>
  </linearGradient>
  <mask id="coverageTrim" maskUnits="userSpaceOnUse" x="0" y="0" width="279.82" height="447">
    <rect width="279.82" height="447" fill="url(#coverageFade)"/>
  </mask>`;
  const distribution =
    // Remove the white page from the exported tree before it is composited.
    '<defs>'+coverageMask+tint('paperMask',paper,0.65)+tint('blueShadow','#607881')+tint('warmShadow','#725a40')+'<filter id="treeInk" color-interpolation-filters="sRGB" x="0%" y="0%" width="100%" height="100%">'+
    '<feColorMatrix type="matrix" values="1.65 0 0 0 -.65  0 1.65 0 0 -.65  0 0 1.65 0 -.65  -2 -2 -2 6 0"/>'+
    '</filter><clipPath id="canopy">'+rect(0,0,820,445,0,'white')+'</clipPath><clipPath id="learned"><circle cx="326" cy="399" r="555"/></clipPath></defs>'+
    '<g class="tree" filter="url(#treeInk)" clip-path="url(#canopy)"><g class="dormant">'+tree+'</g><g clip-path="url(#learned)">'+tree+'</g></g>'+
    label(326,434,'Robot task distribution',14,ink,600)+
    group(0,'<g class="seen-context"><g mask="url(#coverageTrim)">'+plate(43,39.6,40.9,300.4,369.4)+vector('coverage')+'</g>'+
      line('M29 294V150','#82979b',true,true)+
      label(29,141,'Unseen',13.5,'#5e736b',650,true)+label(29,314,'Seen',13.5,blue,650,true)+
      card('known',59,251,146.6,'Policy succeeds','Seen: Close drawer',blue)+
      label(244,258,'Without',12,ink,430,true)+label(244,272,'DreamOne',12,ink,430,true)+'</g>'+
      card('base',59,68.5,146.6,'Policy fails','Unseen: Remove towel',red))+
    group(1,plate(45,278,216.1,192.6,113.6)+vector('model')+
      ['Text','Video','Action'].map((t,j)=>label(314+j*58,229,t,12,['#99876d',blue,green][j],600)).join('')+
      repeat(3,j=>[236,294].map(y=>repeat(4,k=>rect(290+j*58+k*12.4,y,10.5,11,2.1,colors[j]))).join(''))+
      label(372,276,'Unified WAMs',17.5,ink,600)+
      '<g class="dream-strip">'+flowArrow('M278 227.4H253Q243.8 227.4 243.8 218V171','M240.8 175L243.8 170.2L246.8 175')+
      plate(76,225.9,201.3,43.5,21.4)+label(245,206,'Dream',12,ink,430,true)+
      label(368,68,'Dreaming succeeds',14.5,ink,600)+film(['approach','grasp','lift'],228,78,280,91,9)+'</g>')+
    group(2,'<g class="update-path">'+flowArrow('M498.9 171V218Q498.9 227.4 490 227.4H466','M470 224.4L465.3 227.4L470 230.4')+
      plate(78,481.1,197.3,43.5,23.7)+label(499,206,'Update',12,ink,430,true)+
      label(372,194,'Video-only finetuning',13,ink,430,true)+
      '</g>'+plate(47,308.5,338.2,126.8,38.1)+label(370,354,'DreamOne',20,green,600)+
      card('improved',528,68.5,146.6,'Policy succeeds','Unseen: Remove towel',green))+
    group(3,plate(74,558.1,220.5,118.1,43.5)+
      label(613,228,'Generalize to',14,green,600)+label(613,245,'multiple tasks',14,green,600)+
      '<g class="tile" style="--i:0">'+card('bread',679,163,128,'','Unseen: Place bread',green)+'</g>'+
      '<g class="tile" style="--i:1">'+card('grapes',489,274,133,'','Unseen: Move grapes to tray',green)+'</g>'+
      '<g class="tile" style="--i:2">'+card('orange',643,297,133,'','Unseen: Put orange on plate',green)+'</g>');
  const success = ['reach','raise','completed'];
  function loss(x,y,action=false) {
    return '<g transform="'+point(x,y)+'"><circle r="20" fill="#fffdf7" stroke="#42504f" stroke-width="1.6"/>'+
      (action?line('M-12 6L-5 -3L2 2L11 -7',blue,false):repeat(3,j=>rect(-12+8*j,-7,7,14,.5,'none',ink)))+'</g>';
  }
  const lossLabel = (y, text) => label(781,y,text,14,ink,500);
  const training =
    group(0,rect(12,13,116,48,7,'#faf8ed','#8e9997')+label(70,33,'Put the butter')+label(70,50,'on the plate')+
      image('initial.webp',11,85,115,67)+label(69,182,'Unseen task',15)+
      line('M130 35H145')+label(188,33,'Instruction',14,ink,430,true)+label(188,51,'augmentation',14,ink,430,true)+
      line('M184 57V82')+line('M126 117H142')+wam(146,90)+line('M226 117H272')+label(248,108,'Dream',13,ink,430,true)+
      film(success,276,43,159,64)+film(['reach','raise','missed'],276,131,159,64))+
    group(1,line('M438 76H451Q460 76 460 88V95')+line('M438 164H451Q460 164 460 154V141')+
      label(447,66,'✓',21,green,600)+label(447,186,'✗',21,red,600)+
      label(497,57,'Self-',14,ink,430,true)+label(497,74,'reward',14,ink,430,true)+wam(459,90)+
      line('M497 155V206Q497 218 485 218H196Q184 218 184 206V156',ink,true,true)+
      line('M537 118H544Q551 118 551 126V175Q551 182 562 182',green))+
    '<path d="M556 10V226" stroke="#9d9e94" stroke-dasharray="4 5"/>'+
    group(2,label(642,32,'Seen demos',15)+film(['open-a','open-b','open-c'],566,43,155,64)+
      label(642,140,'Selected dreams',15)+film(success,566,151,155,64)+
      line('M725 75H735V53H756',blue)+line('M735 75V118H756',blue)+line('M725 183H756',green)+
      loss(781,53)+loss(781,118,true)+loss(781,183)+lossLabel(24,'Video loss')+lossLabel(154,'Action loss')+
      lossLabel(222,`Video loss <tspan fill="${red}" font-family="Exo, Outfit, sans-serif" font-style="italic">only</tspan>`)+
      line('M806 53H811Q818 53 818 62V174Q818 183 806 183',ink,false)+line('M818 118H829')+
      wam(832,90)+label(871,174,'Test-time',14,ink,430,true)+label(871,191,'update',14,ink,430,true))+
    group(3,line('M914 118H933')+image('result.webp',936,85,115,67)+label(993,181,'Improved',15)+label(993,199,'policy',15))+
    label(277,259,'(a) Self-Rewarded Video Dreaming',18,ink,500)+label(805,259,'(b) Self-Improving Unified Models',18,ink,500);
  document.querySelector('#method .drawing').innerHTML = defs + distribution;
  const pipeline = document.querySelector('#pipeline .drawing');
  pipeline.innerHTML = training;
  // SVG markers paint even at zero dash length. Give each tip its own reveal.
  pipeline.querySelectorAll('.edge[marker-end]').forEach(edge => {
    const length = edge.getTotalLength();
    const end = edge.getPointAtLength(length);
    const prev = edge.getPointAtLength(length - .2);
    const angle = Math.atan2(end.y-prev.y,end.x-prev.x)*180/Math.PI;
    const tip = document.createElementNS('http://www.w3.org/2000/svg','path');
    tip.setAttribute('class','edge-tip');
    tip.setAttribute('fill',edge.getAttribute('stroke'));
    tip.setAttribute('d','M0.7 0L-6.8 -3.8V3.8Z');
    tip.setAttribute('transform',`translate(${end.x} ${end.y}) rotate(${angle})`);
    edge.removeAttribute('marker-end');
    edge.after(tip);
  });
}
buildFigures();
