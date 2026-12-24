(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = selector => document.querySelectorAll(selector);
  const node = (tag, text) => {
    const n = document.createElement(tag);
    n.textContent = text;
    return n;
  };
  const size = bytes => (bytes / 1048576).toFixed(1) + ' MiB';
  const date = value => {
    const d = new Date(value + 'T12:00:00Z');
    return isNaN(d) ? value : d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  };
  all('.theme').forEach(button => {
    function apply(light) {
      document.documentElement.classList.toggle('light',light);
      button.textContent = light ? '☾' : '☼';
      button.setAttribute('aria-label',light?'Use dark theme':'Use light theme');
    }
    let light = matchMedia('(prefers-color-scheme: light)').matches;
    try {
      const saved=localStorage.getItem('konnect-theme');
      if(saved) light=saved==='light';
    } catch {}
    apply(light);
    button.onclick=()=>{
      light=!light; apply(light);
      try { localStorage.setItem('konnect-theme',light?'light':'dark'); } catch {}
    };
  });
  if (!$('download')) return;
  const menu = $('menu');
  if(menu.addEventListener){
    const toggle = open => {
      document.querySelector('.nav').classList.toggle('open',open);
      menu.setAttribute('aria-expanded',String(open));
    };
    menu.onclick=()=>toggle(menu.getAttribute('aria-expanded')!=='true');
    all('header a').forEach(a=>a.addEventListener('click',()=>toggle(false)));
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape' && menu.getAttribute('aria-expanded')==='true'){toggle(false);menu.focus();}
    });
  }

  function gallery(shots) {
    if(!$('shots').addEventListener || !shots.length) return;
    let index=0;
    const dialog=$('zoom');
    function show(i) {
      index=(i+shots.length)%shots.length;
      const shot=shots[index];
      $('screen').src=shot.src;
      $('screen').alt=shot.alt;
      $('caption').textContent=shot.label || shot.alt;
      if(dialog.open){$('full').src=shot.src;$('full').alt=shot.alt;}
    }
    function enlarge(i){
      if(!dialog.open) dialog.showModal();
      show(i);
    }
    $('shots').onclick=()=>enlarge(index);
    $('prev').onclick=()=>show(index-1);
    $('next').onclick=()=>show(index+1);
    $('close').onclick=()=>dialog.close();
    dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
    all('[data-show]').forEach(b=>b.onclick=()=>enlarge(Number(b.dataset.show)));
    for(const box of [$('shots-section'),dialog]){
      box.onkeydown=e=>{
        if(e.key==='ArrowRight')show(index+1);
        if(e.key==='ArrowLeft')show(index-1);
      };
      let x;
      box.ontouchstart=e=>{x=e.touches[0].clientX;};
      box.ontouchend=e=>{
        const delta=e.changedTouches[0].clientX-x;
        if(Math.abs(delta)>55)show(index+(delta<0?1:-1));
      };
    }
    show(0);
  }
  const previews=['Dashboard','History','Focus','Limits','Schedule','Lock'].map(label=>({
    label,src:'assets/screenshots/'+label.toLowerCase()+'.png',alt:'Konnect 2.0 — '+label
  }));
  gallery(previews);
  const btn=$('download'), meta=$('latest-meta');
  // A file:// preview cannot fetch sibling JSON. Production always uses the live manifest.
  const local = typeof location !== 'undefined' && location.protocol === 'file:';
  const manifest = local ? Promise.resolve().then(()=>JSON.parse($('offline-release').content.textContent))
    : fetch('releases.json',{cache:'no-cache'}).then(r=>{
    if(r.ok===false) throw Error();
    return r.json();
  });
  manifest.then(d=>{
    if(!/^[\w.-]+\/[\w.-]+$/.test(d.repository) || !/^[\w.-]+\.apk$/.test(d.asset) || !Array.isArray(d.releases)) throw Error();
    const repo='https://github.com/'+d.repository;
    const latest=d.releases[0];
    if(!latest){
      for(const a of [btn,$('apk')]){
        a.textContent='First release coming soon';
        a.setAttribute('aria-disabled','true');a.removeAttribute('href');
      }
      $('history-empty').hidden=false;
      meta.textContent='No version has been published yet.';
      return;
    }
    if(d.releases.some(r=>!/^\d+\.\d+\.\d+$/.test(r.version) || !/^[\w.-]+\.apk$/.test(r.apk)
       || !Number.isFinite(r.size) || r.size<=0 || !r.sha256 || !r.minAndroid || !Array.isArray(r.notes))) throw Error();
    btn.href=$('apk').href=repo+'/releases/latest/download/'+d.asset;
    $('cta').textContent='Download for Android';
    $('apk').textContent='Download '+latest.version+' APK ↓';
    meta.textContent='Stable v'+latest.version+'  ·  '+size(latest.size)+'  ·  Android '+latest.minAndroid+'+';
    if(parseInt(latest.version,10)>=2){
      $('edition').textContent='Konnect '+latest.version;
      $('preview').hidden=true;
    }
    for(const [key,value] of Object.entries({version:latest.version,date:date(latest.date),size:size(latest.size),android:latest.minAndroid+'+'}))
      $('fact-'+key).textContent=value;
    $('facts').hidden=false;
    $('verify-sha').textContent=latest.sha256;
    $('fp').textContent=latest.signerSha256||d.signerSha256||'See the release notes';
    $('verify').hidden=false;
    d.releases.forEach(r=>{
      const article=node('article','');
      article.appendChild(node('h3','Konnect '+r.version+' · '+date(r.date)));
      const list=node('ul','');
      r.notes.forEach(note=>list.appendChild(node('li',note)));
      article.appendChild(list);
      const link=node('a',r.apk+' · '+size(r.size));
      link.href=repo+'/releases/download/v'+r.version+'/'+r.apk;
      article.appendChild(link);
      article.appendChild(node('code','SHA-256 '+r.sha256));
      $('history').appendChild(article);
    });
    all('[data-issues]').forEach(a=>a.href=repo+'/issues');
    all('[data-releases]').forEach(a=>a.href=repo+'/releases');
    const shots=(d.screenshots||[]).filter(s=>/^assets\/screenshots\/[\w.-]+\.(png|jpe?g|webp)$/i.test(s.src));
    if(shots.length)gallery(shots);
  }).catch(()=>{
    meta.textContent='Could not load release details. Check GitHub Releases before installing.';
    $('history-empty').hidden=false;
    $('history-empty').textContent='Release details unavailable.';
  });
})();