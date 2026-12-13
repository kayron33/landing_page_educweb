(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobileMenu = matchMedia('(max-width: 970px)');
  const header = $('#top');
  const menu = $('.menu-button');
  const links = $$('#navigation a, .pillbar .download');
  const sections = links.map(link => $(link.hash));
  const animate = () => !reduced.matches && window.gsap;

  function menuOpen(open) {
    header.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open ? 'Fechar menu' : 'Abrir menu');
  }
  menu.addEventListener('click', () => {
    const open = !header.classList.contains('open');
    menuOpen(open);
    if (open && menu.matches(':focus-visible')) links[0].focus();
  });
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) menuOpen(false);
  });
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) menuOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('open')) {
      menuOpen(false);
      menu.focus();
    }
  });
  mobileMenu.addEventListener('change', () => menuOpen(false));

  const salesChat = $('.sales-chat');
  function placeContact() {
    const rect = salesChat.getBoundingClientRect();
    if (!rect.width) return;
    const covered = [rect.left + 5, rect.left + rect.width / 2].some(x =>
      [rect.top + 5, rect.top + rect.height / 2, rect.bottom - 5].some(y =>
        document.elementsFromPoint(x, y).some(el =>
          !salesChat.contains(el) && el.closest('button,a,input,label,select,summary,video,.cash-panel'))));
    salesChat.classList.toggle('obstructing', covered);
  }
  let active = -1, pending = false;
  function trackSection() {
    pending = false;
    header.classList.toggle('scrolled', window.scrollY > 34);
    placeContact();
    let at = 0;
    const mark = Math.min(innerHeight * .34, 270);
    sections.forEach((section,i) => { if (section.getBoundingClientRect().top <= mark) at = i; });
    if (window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3) at = sections.length - 1;
    if (active === at) return;
    active = at;
    links.forEach((link,i) => i === active ? link.setAttribute('aria-current','location') : link.removeAttribute('aria-current'));
  }
  function update() {
    if (!pending) { pending = true; requestAnimationFrame(trackSection); }
  }
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',update);
  window.addEventListener('pageshow',update);
  trackSection();

  const film = $('#school-film');
  const filmPlay = $('.film-play');
  // Quando o site é aberto do disco, o navegador pode bloquear a leitura do VTT.
  if (location.protocol === 'file:') {
    const captions = $('#legendas-locais');
    const track = film.querySelector('track');
    if (captions && track) {
      track.src = URL.createObjectURL(new Blob([captions.textContent], {type: 'text/vtt'}));
    }
  }
  const contact = $('.film-demo');
  for (const link of $$('.film-demo, .sales-chat, .compare-demo')) {
    link.href = $('.schedule-demo').href;
  }
  film.controls = false;
  filmPlay.hidden = false;
  function playFilm() {
    const bounds = film.getBoundingClientRect();
    const headerBottom = header.getBoundingClientRect().bottom;
    if (bounds.top < headerBottom || bounds.bottom > innerHeight) {
      const section = $('#filme');
      const target = section.offsetHeight + headerBottom + 24 > innerHeight ? film : section;
      target.scrollIntoView({block:'center', behavior:'instant'});
    }
    filmPlay.hidden = true;
    film.controls = true;
    film.focus({preventScroll:true});
    film.play().catch(() => { /* Os controles nativos continuam disponíveis. */ });
  }
  filmPlay.addEventListener('click', playFilm);
  $$('a[href^="https://wa.me/"]').forEach(link => link.addEventListener('click', () => film.pause()));
  if ('IntersectionObserver' in window) {
    const visibility = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && !document.fullscreenElement && !document.pictureInPictureElement) film.pause();
    });
    visibility.observe(film);
  }
  film.addEventListener('ended', () => {
    if (animate()) gsap.fromTo(contact, {scale:.97}, {scale:1, duration:.55, ease:'back.out(3)'});
  });

  // A galeria e o visualizador ampliado compartilham a mesma seleção.
  const picks = $$('.picker button');
  const view = $('.view-options');
  const pages = [...view.options].map(option => ({
    name:option.textContent.trim(), text:option.dataset.info, role:option.dataset.role,
    image:'assets/telas/' + option.value
  }));
  const dialog = $('#zoom');
  const mainScreen = $('.current');
  const left = $('.back.left');
  const right = $('.back.right');
  const caption = $('.caption');
  const viewerImage = $('.large img');
  const wrap = i => (i + pages.length) % pages.length;
  let current = 0;
  function select(index, direction) {
    index = wrap(index);
    if (current === index) return;
    direction ??= index > current ? 1 : -1;
    current = index;
    const page = pages[index];
    const alt = 'Tela de ' + page.name + ' do EducWeb';
    const large = dialog.open;
    picks.forEach(pick => pick.setAttribute('aria-pressed',String(pick.dataset.role === page.role)));
    view.selectedIndex = index;
    $('h3',caption).textContent = page.name;
    $('p',caption).textContent = page.text;
    mainScreen.setAttribute('aria-label','Ampliar tela de ' + page.name);
    const img = $('img',mainScreen);
    img.alt = viewerImage.alt = alt;
    img.src = viewerImage.src = page.image;
    $('img',left).src = pages[wrap(index-1)].image;
    $('img',right).src = pages[wrap(index+1)].image;
    $('.large strong').textContent = page.name;
    if (animate()) {
      gsap.fromTo(large ? viewerImage : mainScreen,
        { x: 17 * direction, rotation: 1.6 * direction, scale:.96, opacity:.65 },
        { x:0,rotation:0,scale:1,opacity:1,ease:'power3.out',duration:.45,overwrite:true });
      if (!large) {
        gsap.fromTo([left,right],{scale:.96},{scale:1,ease:'power3.out',duration:.46,overwrite:'auto'});
        gsap.fromTo(caption,{opacity:.45,y:7},{opacity:1,y:0,duration:.32,overwrite:true});
      }
    }
  }
  function change(direction) { select(current + direction,direction); }
  const chooseRole = button => select(pages.findIndex(page => page.role === button.dataset.role));
  picks.forEach(button => button.addEventListener('click',()=>chooseRole(button)));
  view.addEventListener('change',()=>select(view.selectedIndex));
  $$('.next,.right').forEach(el => el.addEventListener('click',()=>change(1)));
  $$('.prev,.left').forEach(el => el.addEventListener('click',()=>change(-1)));
  for (const region of [$('.tour'),dialog]) {
    region.addEventListener('keydown', event => {
      if (event.target === view || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const direction = event.key === 'ArrowLeft' ? -1 : 1;
      if (!picks.includes(event.target)) return change(direction);
      const button = picks[(picks.indexOf(event.target) + direction + picks.length) % picks.length];
      chooseRole(button);
      button.focus({preventScroll:true});
    });
  }

  // Os atalhos do telefone levam às capturas correspondentes.
  $('.handset').addEventListener('click',event=>{
    const tapped=event.target.closest('.shortcuts span, .cover, .notice, .dock span');
    if (!tapped) { select(view.querySelector('[value="recados.webp"]').index); return; }
    const dest=tapped.matches('.cover') ? 'agenda' : tapped.matches('.notice') ? 'notas' : tapped.textContent.trim().toLowerCase();
    const i=pages.findIndex(page=>page.image.endsWith('/'+dest+'.webp'));
    select(i<0?view.querySelector('[value="recados.webp"]').index:i);
  });

  function openScreen(){
    dialog.showModal();
    if (animate()) gsap.fromTo($('.large'),{scale:.93,opacity:.75},{scale:1,opacity:1,duration:.32,overwrite:true,ease:'power3.out'});
  }
  [mainScreen,$('.expand')].forEach(el=>el.addEventListener('click',openScreen));
  $('.close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click', event=>{if(event.target===dialog) dialog.close()});

  function swipe(area) {
    let start, suppressClick = false;
    area.addEventListener('pointerdown',event=>{
      if(!event.isPrimary || event.button !== 0) return;
      start = [event.clientX,event.clientY];
      suppressClick = false;
    });
    area.addEventListener('pointercancel',()=>{start=null});
    area.addEventListener('pointerup', event=>{
      if(!start || !event.isPrimary) return;
      const dx=event.clientX-start[0],dy=event.clientY-start[1];
      start=null;
      if(Math.abs(dx) > 36 && Math.abs(dx)>Math.abs(dy)*1.35) {
        change(dx>0?-1:1);
        suppressClick=true;
      }
    });
    area.addEventListener('click',event=>{
      if(suppressClick && event.detail>0) {
        event.preventDefault();
        event.stopPropagation();
        suppressClick=false;
      }
    },true);
  }
  swipe($('.deck'));
  swipe(viewerImage);
  $$('.screenshot img').forEach(img => img.draggable=false);

  const assistant = $('#ia');
  const scene = $('.ai-scene', assistant);
  const features = $$('.ai-options button', assistant);
  const examples = features.map(button => document.getElementById(button.getAttribute('aria-controls')));

  function showExample(selected) {
    if (!examples[selected].hidden) return;
    features.forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index === selected));
      examples[index].hidden = index !== selected;
    });
    scene.dataset.feature = examples[selected].id.slice(3);
    if (animate()) {
      gsap.fromTo(examples[selected], {opacity:.4, y:9}, {
        opacity:1, y:0, duration:.35, overwrite:true, ease:'power2.out'
      });
      gsap.fromTo($('.ai-robot img'), {rotation:-5, y:-9}, {
        rotation:0, y:0, duration:.65, overwrite:true, ease:'back.out(2)'
      });
    }
  }
  features.forEach((button, index) => {
    button.addEventListener('click', () => showExample(index));
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const step = event.key === 'ArrowRight' ? 1 : -1;
      const next = (index + step + features.length) % features.length;
      features[next].focus({preventScroll:true});
      showExample(next);
    });
  });

  function markChoice(buttons, index) {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  }

  // A animação usa as mesmas etapas que o visitante pode escolher manualmente.
  const steps = $$('.journey button');
  const playSteps = $('.enroll-play');
  const enrollment = $('.steps');
  let timer;
  function showStep(index) {
    markChoice(steps, index);
    enrollment.dataset.stage = index + 1;
    for (const selector of ['.journey-info p', '.enroll-status > div']) {
      $$(selector).forEach((item, i) => item.hidden = i !== index);
    }
    if (animate()) {
      gsap.fromTo('.enroll-status', {rotationY:45, y:38, opacity:0, scale:.68},
        {rotationY:0, y:0, opacity:1, scale:1, duration:.7, ease:'back.out(1.5)', overwrite:true});
      gsap.fromTo('.school img', {y:10, rotation: index === 1 ? 3 : -3},
        {y:0, rotation:0, duration:.8, ease:'power2.out', overwrite:true});
    }
  }
  function stopSteps() {
    clearTimeout(timer);
    timer = null;
    playSteps.textContent = 'Ver animação';
    playSteps.setAttribute('aria-pressed','false');
  }
  function runStep(index) {
    showStep(index);
    if (index === steps.length - 1) return stopSteps();
    playSteps.textContent = 'Parar animação';
    playSteps.setAttribute('aria-pressed','true');
    timer = setTimeout(() => runStep(index + 1), 3500);
  }
  steps.forEach((button, index) => button.addEventListener('click', () => {
    stopSteps();
    showStep(index);
  }));
  playSteps.addEventListener('click', () => {
    if (timer) return stopSteps();
    if (mobileMenu.matches) playSteps.scrollIntoView({block:'center'});
    runStep(0);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopSteps(); });

  const permits = $$('.permits button');
  permits.forEach((button, index) => button.addEventListener('click', () => {
    markChoice(permits, index);
    $$('.permit-stories ol').forEach((story, i) => story.hidden = i !== index);
  }));

  // Exemplo local. Os valores pendentes ficam fora do fluxo de caixa realizado.
  const months = $$('.months button');
  const ledger = [
    {in:[9700,8200,4300,2400],out:[5500,7200,3400,2900],receive:3150,pay:1700},
    {in:[11000,6200,5100,3400],out:[4600,9300,3500,2400],receive:2400,pay:1360},
    {in:[12000,8400,5400,3600],out:[6800,7800,3800,2500],receive:1950,pay:1250}
  ];
  const reais = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
  const sum = values => values.reduce((a,b) => a+b, 0);
  const maxFlow = Math.max(...ledger.flatMap(month => [...month.in,...month.out]));
  function showMoney(index) {
    markChoice(months, index);
    const data = ledger[index];
    const start = ledger.slice(0,index).reduce((balance,m) => balance + sum(m.in) - sum(m.out), 5200);
    const totals = {start, end:start+sum(data.in)-sum(data.out), in:sum(data.in), out:sum(data.out),
      pay:data.pay, receive:data.receive};
    for (const [key,value] of Object.entries(totals)) $('#cash-'+key).textContent = reais.format(value);
    const bars = $('.bars');
    const description = [];
    bars.replaceChildren();
    data.in.forEach((value,i) => {
      const group = document.createElement('div');
      const label = document.createElement('span');
      label.textContent = ['1–7','8–14','15–21','22–fim'][i];
      group.title = 'Dias '+label.textContent+', entradas de '+reais.format(value)+' e saídas de '+reais.format(data.out[i]);
      description.push(group.title);
      for (const amount of [value,data.out[i]]) {
        const bar = document.createElement('i');
        bar.style.height = (amount/maxFlow * 100)+'%';
        group.append(bar);
      }
      group.append(label);
      bars.append(group);
    });
    bars.setAttribute('aria-label',description.join('. '));
  }
  months.forEach((button, i) => button.addEventListener('click', () => showMoney(i)));
  showMoney(2);

  const nameInput = $('#brand-name');
  const logoFile = $('#brand-logo');
  const logo = $('#example-logo');
  const defaultLogo = logo.src;
  const help = $('#brand-help');
  const hint = help.textContent;
  function updateSchoolName() {
    $('#example-name').textContent = nameInput.value.trim() || nameInput.placeholder;
  }
  nameInput.addEventListener('input', updateSchoolName);
  function setLogo(src) {
    if (logo.src.startsWith('blob:')) URL.revokeObjectURL(logo.src);
    logo.src = src;
  }
  let version = 0;
  logoFile.addEventListener('change', async () => {
    const file = logoFile.files[0];
    if (!file) return;
    const id = ++version;
    logoFile.value = '';
    if (file.size > 2*1024*1024 || !['image/png','image/jpeg','image/webp'].includes(file.type)) {
      help.textContent = 'Escolha uma imagem PNG, JPG ou WebP de até 2 MB.';
      return;
    }
    const preview = new Image();
    preview.src = URL.createObjectURL(file);
    try {
      await preview.decode();
      if (version !== id) return URL.revokeObjectURL(preview.src);
      setLogo(preview.src);
      help.textContent = hint;
    } catch {
      URL.revokeObjectURL(preview.src);
      if (version === id) help.textContent = 'Não foi possível abrir a imagem. Escolha outra.';
    }
  });
  $('.brand-reset').addEventListener('click', () => {
    version++;
    nameInput.value = '';
    updateSchoolName();
    setLogo(defaultLogo);
    help.textContent = hint;
  });

  // Os controles continuam funcionando mesmo sem a biblioteca de animação.
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const media = gsap.matchMedia();
  const hero = $('.hero');
  const journey = $('.steps');
  const refresh = () => { ScrollTrigger.refresh(); update(); };
  $$('details').forEach(item=>item.addEventListener('toggle',refresh));
  document.fonts.ready.then(refresh);
  media.add('(prefers-reduced-motion: no-preference)',()=>{
    const floating = $$('.float');
    gsap.from('.intro > *',{y:23,opacity:0,stagger:.08,duration:.7,ease:'power3.out',clearProps:'opacity,transform'});
    gsap.from('.stage',{scale:.92,opacity:.1,rotation:-4,y:25,duration:.94,ease:'power3.out',clearProps:'transform,opacity'});
    gsap.from('.swash svg',{scaleX:0,transformOrigin:'left bottom',delay:.5,duration:.48,ease:'power2.out'});
    const loops = floating.map((el,i) => gsap.to(el,{
      yPercent: i % 2 ? 5 : -5, rotation:[4, -3, -5, 3][i],
      duration:2.5 + .33*i, ease:'sine.inOut', repeat:-1, yoyo:true,
    }));
    loops.push(gsap.to('.stage .shine',{scale:.55,opacity:.4,duration:2.2,ease:'sine.inOut',repeat:-1,yoyo:true,stagger:.34}));
    loops.push(gsap.to('.flight .trail',{strokeDashoffset:-96,duration:7,ease:'none',repeat:-1}));
    const animateHero = on => loops.forEach(loop=>loop.paused(!on));
    ScrollTrigger.create({trigger:hero,start:'top bottom',end:'bottom top',onToggle:self=>animateHero(self.isActive)});
    const linked = {trigger:hero,start:'top top',end:'bottom top',scrub:.7};
    gsap.to('.handset',{rotationZ:-4,yPercent:10,ease:'none',scrollTrigger:linked});
    gsap.to('.plane',{yPercent:-89,xPercent:29,ease:'none',scrollTrigger:linked});
    gsap.to('.bell',{yPercent:44,rotation:-22,ease:'none',scrollTrigger:linked});
    gsap.to('.books',{yPercent:-53,rotation:17,ease:'none',scrollTrigger:linked});
    gsap.to('.chat',{yPercent:-65,rotation:18,ease:'none',scrollTrigger:linked});
    gsap.from('.deck',{y:52,ease:'none',scrollTrigger:{trigger:'.screens',start:'top bottom',end:'center 64%',scrub:.55}});
    gsap.from('.pool',{scale:.72,ease:'none',scrollTrigger:{trigger:'.screens',start:'top bottom',end:'center 60%',scrub:.5}});
    gsap.from('.school',{scale:.82,yPercent:10,ease:'none',scrollTrigger:{trigger:'.campus',start:'top bottom',end:'center 60%',scrub:.6}});
    gsap.fromTo('.school-plane',{xPercent:-62,yPercent:47,rotation:-7},{xPercent:24,yPercent:-13,rotation:22,ease:'none',scrollTrigger:{trigger:journey,start:'top bottom',end:'bottom 35%',scrub:.7}});
    gsap.from(scene, {
      rotation:-7, scale:.86, y:38, ease:'none',
      scrollTrigger:{trigger:assistant, start:'top bottom', end:'center 62%', scrub:.55}
    });
    gsap.to('.ai-prop', {
      yPercent:-9, rotation:5, stagger:.35, repeat:-1, yoyo:true, duration:2.6, ease:'sine.inOut',
      scrollTrigger:{trigger:assistant, start:'top bottom', end:'bottom top', toggleActions:'play pause resume pause'}
    });
    gsap.from('.app-tile',{rotationZ:-26,y:40,ease:'none',scrollTrigger:{trigger:'.get',start:'top bottom',end:'center 65%',scrub:.4}});
    gsap.from('.end-a',{x:-50,rotation:10,ease:'none',scrollTrigger:{trigger:'.get',start:'top bottom',end:'center 65%',scrub:.4}});
    gsap.from('.end-b',{x:48,y:65,rotation:-16,ease:'none',scrollTrigger:{trigger:'.get',start:'top bottom',end:'center 65%',scrub:.4}});
  });

  // Movimentos independentes do aparelho e de cada plano em resposta ao cursor e ao toque.
  media.add('(prefers-reduced-motion: no-preference)',()=>{
    const speed = {duration:.82,ease:'power3.out'};
    const clamp = gsap.utils.clamp(-1,1);
    const listeners=[];
    const tilt = (el,axes) => {
      const move=axes.map(([prop,factor,base=0])=>{
        const set=gsap.quickTo(el,prop,speed);
        return t=>set(base+factor*t);
      });
      return (x,y)=>{move[0](x);move[1](y)};
    };
    function respond(area,handlers){
      function reset(){ handlers.forEach(run=>run(0,0)); }
      function pointer(event) {
        const r=area.getBoundingClientRect();
        const x=clamp(2*(event.clientX-r.left)/r.width-1);
        const y=clamp(2*(event.clientY-r.top)/r.height-1);
        handlers.forEach(run=>run(x,y));
      }
      area.addEventListener('pointermove',pointer,{passive:true});
      area.addEventListener('pointerdown',pointer,{passive:true});
      area.addEventListener('pointerleave',reset);
      area.addEventListener('pointercancel',reset);
      listeners.push(()=>{
        area.removeEventListener('pointermove',pointer);
        area.removeEventListener('pointerdown',pointer);
        area.removeEventListener('pointerleave',reset);
        area.removeEventListener('pointercancel',reset);
      });
    }
    const follow=tilt($('.device'),[['rotationY',7,-11],['rotationX',-6,4]]);
    const objects=$$('[data-depth]').map(obj=>{
      const factor=Number(obj.dataset.depth);
      return tilt(obj,[['x',factor*10],['y',factor*8]]);
    });
    respond(hero,[follow,...objects]);
    respond($('#pagamentos'),[tilt($('.payment-art img'),[['rotationY',10],['rotationX',-7]])]);
    respond($('#seguranca'),[tilt($('.shield img'),[['rotationY',12],['rotationX',-8]])]);
    respond(journey,[tilt($('.school'),[['rotationY',8],['rotationX',-6]])]);
    respond(assistant,[
      tilt($('.ai-robot'),[['rotationY',10],['rotationX',-8]]),
      tilt($('.ai-sky'),[['x',-9],['y',-7]]),
      ...$$('.ai-prop').map((prop,index) => tilt(prop,[['x',13-index*2],['y',8+index*2]]))
    ]);
    respond($('.get'),[tilt($('.app-tile'),[['rotationY',24],['rotationX',-18,12]])]);
    return ()=>listeners.forEach(off=>off());
  });
})();
