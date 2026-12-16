(function(){
  var root=document.documentElement;
  var themeBtn=document.getElementById('themeBtn');
  var langBtn=document.getElementById('langBtn');
  var toast=document.getElementById('toast');
  var items=document.querySelectorAll('[data-en]');
  var metaDesc=document.querySelector('meta[name="description"]');
  var nav=document.querySelector('nav');
  var portrait=document.querySelector('.portrait');
  var lang='ar';

  var TEXT={
    ar:{title:document.title,desc:metaDesc?metaDesc.getAttribute('content'):'',nav:nav.getAttribute('aria-label'),alt:portrait.getAttribute('alt'),dark:'الوضع الداكن 🌙',light:'الوضع الفاتح ☀️',copied:'تم نسخ البريد',switchTo:'EN',switchLabel:'English'},
    en:{title:'Sara Almalki | Computer Science Student',desc:'Personal website of Sara Atiah Almalki, a computer science student interested in web development.',nav:'Main navigation',alt:'Photo of Sara Almalki',dark:'Dark mode 🌙',light:'Light mode ☀️',copied:'Email copied',switchTo:'عربي',switchLabel:'العربية'}
  };

  items.forEach(function(n){ n.setAttribute('data-ar',n.textContent); });

  function isDark(){
    var t=root.getAttribute('data-theme');
    if(t) return t==='dark';
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function themeLabel(){
    themeBtn.textContent=isDark()?TEXT[lang].light:TEXT[lang].dark;
  }

  function applyLang(next){
    lang=next;
    root.setAttribute('lang',lang);
    root.setAttribute('dir',lang==='en'?'ltr':'rtl');
    items.forEach(function(n){ n.textContent=n.getAttribute(lang==='en'?'data-en':'data-ar'); });
    document.title=TEXT[lang].title;
    if(metaDesc) metaDesc.setAttribute('content',TEXT[lang].desc);
    nav.setAttribute('aria-label',TEXT[lang].nav);
    portrait.setAttribute('alt',TEXT[lang].alt);
    langBtn.textContent=TEXT[lang].switchTo;
    langBtn.setAttribute('aria-label',TEXT[lang].switchLabel);
    themeLabel();
  }

  try{ var savedTheme=localStorage.getItem('theme'); if(savedTheme) root.setAttribute('data-theme',savedTheme); }catch(e){}
  var savedLang='ar';
  try{ savedLang=localStorage.getItem('lang')==='en'?'en':'ar'; }catch(e){}
  applyLang(savedLang);

  themeBtn.addEventListener('click',function(){
    var next=isDark()?'light':'dark';
    root.setAttribute('data-theme',next);
    try{ localStorage.setItem('theme',next); }catch(e){}
    themeLabel();
  });

  langBtn.addEventListener('click',function(){
    var next=lang==='en'?'ar':'en';
    applyLang(next);
    try{ localStorage.setItem('lang',next); }catch(e){}
  });

  var filters=document.querySelectorAll('.filter');
  var projects=document.querySelectorAll('.project');
  filters.forEach(function(b){
    b.addEventListener('click',function(){
      filters.forEach(function(x){x.classList.remove('active')});
      b.classList.add('active');
      var f=b.getAttribute('data-filter');
      projects.forEach(function(p){
        p.classList.toggle('hide',!(f==='all'||p.getAttribute('data-category')===f));
      });
    });
  });

  document.getElementById('copyBtn').addEventListener('click',function(){
    var email='saraatiahalmalki@gmail.com';
    function done(ok){
      toast.textContent=ok?TEXT[lang].copied:email;
      toast.classList.add('show');
      setTimeout(function(){toast.classList.remove('show')},2500);
    }
    function fallback(){
      var ok=false;
      var t=document.createElement('textarea');
      t.value=email;
      t.setAttribute('readonly','');
      t.style.position='fixed';
      t.style.opacity='0';
      document.body.appendChild(t);
      t.select();
      t.setSelectionRange(0,email.length);
      try{ok=document.execCommand('copy')}catch(e){}
      document.body.removeChild(t);
      done(ok);
    }
    if(navigator.clipboard&&window.isSecureContext){
      navigator.clipboard.writeText(email).then(function(){done(true)},fallback);
    }else{
      fallback();
    }
  });

  var mail=document.getElementById('mailBtn');
  var address='saraatiahalmalki@gmail.com';
  var web='https://mail.google.com/mail/?view=cm&fs=1&to='+address;
  mail.addEventListener('click',function(e){
    e.preventDefault();
    var opened=false;
    function mark(){opened=true}
    window.addEventListener('blur',mark,{once:true});
    document.addEventListener('visibilitychange',mark,{once:true});
    window.location.href='mailto:'+address;
    setTimeout(function(){
      window.removeEventListener('blur',mark);
      document.removeEventListener('visibilitychange',mark);
      if(!opened&&!document.hidden){window.open(web,'_blank','noopener')}
    },1500);
  });
})();
