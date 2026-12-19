'use strict';
(() => {
  const $ = sel => document.querySelector(sel);
  const all = sel => [...document.querySelectorAll(sel)];
  const root=document.documentElement;
  const motionButton=$('#motion');
  const moving=()=>root.dataset.motion!=='off';
  function setMotion(value){
    root.dataset.motion=value?'on':'off';
    motionButton.setAttribute('aria-pressed',String(value));
    motionButton.title=value?'Animationen ausschalten':'Animationen einschalten';
    if(!value)document.querySelectorAll('.ripple').forEach(node=>node.remove());
  }
  setMotion(moving());
  motionButton.hidden=false;
  motionButton.addEventListener('click',()=>{
    setMotion(!moving());
    try{localStorage.setItem('vyra-motion',root.dataset.motion);}catch(e){}
  });
  // Match each poster to the 1584 × 1061 launcher capture, including at phone widths.
  const overlay=$('.demo-covers');
  for (const x of [43,296,549,802,1055,1309]) {
    const cover=document.createElement('span');
    cover.className='demo-cover';
    cover.style.left=(x/1584*100)+'%';
    cover.style.setProperty('--pos',(x/(1584-232)*100)+'%');
    cover.innerHTML='<span class="cover-art"></span><span class="cover-caption"><svg class="icon"><use href="#expand"/></svg>Vorschau</span>';
    overlay.appendChild(cover);
  }
  document.addEventListener('pointerdown',event=>{
    if(!moving()||event.button!==0)return;
    const el=event.target.closest('.button,.picker button,.motion,.toggle');
    if(!el)return;
    const bounds=el.getBoundingClientRect();
    const ripple=document.createElement('span');
    ripple.className='ripple';
    ripple.style.left=(event.clientX-bounds.left)+'px';
    ripple.style.top=(event.clientY-bounds.top)+'px';
    el.append(ripple);
    ripple.addEventListener('animationend',()=>ripple.remove(),{once:true});
    ripple.addEventListener('animationcancel',()=>ripple.remove(),{once:true});
  });
  const menu = $('#navigation'), toggle = $('.toggle');
  function openMenu(on) {
    menu.classList.toggle('visible',on);
    toggle.setAttribute('aria-expanded',String(on));
    toggle.setAttribute('aria-label',on?'Menü schließen':'Menü öffnen');
    toggle.querySelector('use').setAttribute('href',on?'#close':'#menu');
  }
  toggle.addEventListener('click',()=>openMenu(toggle.getAttribute('aria-expanded')!=='true'));
  document.addEventListener('click',e=>{
    if(menu.classList.contains('visible')&&!toggle.contains(e.target))openMenu(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && menu.classList.contains('visible')){openMenu(false);toggle.focus();}
  });

  const dialog = $('#gallery'), image = $('#large'), choices = all('[data-view]');
  const names = {
    start:'Startseite mit Beispielspielen', bibliothek:'Bibliothek als Liste mit Plattformfiltern',
    favoriten:'Favoriten in der Rasteransicht', anpassen:'Eigenes Cover, Banner und Spielname',
    einstellungen:'Einstellungen und Akzentfarben'
  };
  function present(target, name) {
    target.src='assets/'+name+'.jpg';
    target.alt='VYRA – '+names[name];
    if(moving() && target.animate)target.animate([{opacity:.34,transform:'scale(.972)'},{opacity:1,transform:'scale(1)'}],{duration:340,easing:'cubic-bezier(.16,.76,.23,1)'});
  }
  function show(name) {
    if(!Object.hasOwn(names,name))return;
    present(image,name);
    choices.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.view===name)));
  }
  all('[data-preview]').forEach(link=>link.addEventListener('click',ev=>{
    if(!dialog.showModal||ev.ctrlKey||ev.metaKey||ev.shiftKey)return;
    ev.preventDefault();show(link.dataset.preview);dialog.showModal();
  }));
  choices.forEach(btn=>btn.addEventListener('click',()=>show(btn.dataset.view)));
  $('#close-dialog').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',ev=>{
    const rect=dialog.getBoundingClientRect();
    if(ev.clientX<rect.left||ev.clientX>rect.right||ev.clientY<rect.top||ev.clientY>rect.bottom)dialog.close();
  });
  dialog.addEventListener('keydown',ev=>{
    if(!['ArrowLeft','ArrowRight'].includes(ev.key))return;
    ev.preventDefault();
    const i=choices.findIndex(b=>b.getAttribute('aria-pressed')==='true');
    const btn=choices[(i+(ev.key==='ArrowRight'?1:-1)+choices.length)%choices.length];
    show(btn.dataset.view);btn.focus();
  });
  const panels=all('[data-shot]'),screen=$('.screen');
  panels.forEach(panel=>panel.addEventListener('toggle',()=>{
    if(!panel.open)return;
    panels.forEach(other=>{if(panel!==other)other.open=false;});
    const key=panel.dataset.shot;
    if(screen.dataset.preview!==key)present($('#shot'),key);
    screen.dataset.preview=key;screen.href='assets/'+key+'.jpg';
  }));

  // Draw the light trails once per size change. No continuous render loop.
  const canvas=$('#aurora'),ctx=canvas.getContext('2d');
  if(!ctx)return;
  function paint() {
    const w=canvas.clientWidth,h=canvas.clientHeight,zoom=Math.min(window.devicePixelRatio||1,2);
    if(!w||!h)return;
    canvas.width=w*zoom;canvas.height=h*zoom;
    ctx.setTransform(w*zoom,0,0,h*zoom,0,0);
    let seed=5050;
    const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    const narrow=w<941;
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<w*h/1700;i++) {
      const x=random(),y=random(),r=random()**4*1.35+.3;
      ctx.fillStyle='rgba(182,145,255,'+((.1+.63*random())*(narrow?.6:Math.min(1,x*1.7)))+')';
      ctx.beginPath();ctx.ellipse(x,y,r/w,r/h,0,0,Math.PI*2);ctx.fill();
    }
    const ramp=ctx.createLinearGradient(0,0,1,0);
    ramp.addColorStop(0,'#6143dc00');ramp.addColorStop(.22,'#7249dc36');ramp.addColorStop(.49,'#b494ff');
    ramp.addColorStop(.73,'#7834ff');ramp.addColorStop(1,'#a374ff');
    ctx.strokeStyle=ramp;
    for(let k=0;k<2;k++) {
      const path=(t)=>{
        ctx.beginPath();
        if(k===0) {
          ctx.moveTo(-.1,1.05-.35*t);
          ctx.bezierCurveTo(.29,.50+.45*t,.36,1.38-.62*t,.7,.53+.11*t);
          ctx.bezierCurveTo(.83,.22+.18*t,.92,.16+.15*t,1.14,-.3+.64*t);
        } else {
          ctx.moveTo(.06,1.09-.12*t);
          ctx.bezierCurveTo(.56,.91-.12*t,.67,.40+.65*t,1.1,.8-.6*t);
        }
      };
      [42,13,4].forEach((blur,i)=>{
        ctx.globalAlpha=(k===0?.34:.17)/(i+1);
        ctx.shadowColor='#8040ff';ctx.shadowBlur=blur*zoom;ctx.lineWidth=(i===0?10:1)/w;
        path(.51);ctx.stroke();
      });
      ctx.shadowBlur=0;
      for(let j=0;j<68;j++) {
        const t=j/67;
        ctx.globalAlpha=(k===0?.24:.12)*Math.sin(t*Math.PI)*(random()*.8+.28);
        ctx.lineWidth=(.6+random()*.8)/w;path(t);ctx.stroke();
      }
    }
    ctx.globalAlpha=1;
  }
  paint();
  let tick=0;
  window.addEventListener('resize',()=>{cancelAnimationFrame(tick);tick=requestAnimationFrame(paint);});
})();
