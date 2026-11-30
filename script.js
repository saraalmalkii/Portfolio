(function(){
  var root=document.documentElement, btn=document.getElementById('themeBtn');
  function isDark(){
    var t=root.getAttribute('data-theme');
    if(t) return t==='dark';
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function label(){ btn.textContent = isDark() ? 'الوضع الفاتح ☀️' : 'الوضع الداكن 🌙'; }
  try{ var saved=localStorage.getItem('theme'); if(saved) root.setAttribute('data-theme',saved); }catch(e){}
  label();
  btn.addEventListener('click',function(){
    var next=isDark()?'light':'dark';
    root.setAttribute('data-theme',next);
    try{ localStorage.setItem('theme',next); }catch(e){}
    label();
  });
})();

(function(){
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
  var toast=document.getElementById('toast');
  document.getElementById('copyBtn').addEventListener('click',function(){
    var email='saraatiahalmalki@gmail.com';
    function done(ok){
      toast.textContent=ok?'تم نسخ البريد':email;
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
})();

(function(){
  var link=document.getElementById('mailBtn');
  var email='saraatiahalmalki@gmail.com';
  var web='https://mail.google.com/mail/?view=cm&fs=1&to='+email;
  link.addEventListener('click',function(e){
    e.preventDefault();
    var opened=false;
    function mark(){opened=true}
    window.addEventListener('blur',mark,{once:true});
    document.addEventListener('visibilitychange',mark,{once:true});
    window.location.href='mailto:'+email;
    setTimeout(function(){
      window.removeEventListener('blur',mark);
      document.removeEventListener('visibilitychange',mark);
      if(!opened&&!document.hidden){window.open(web,'_blank','noopener')}
    },1500);
  });
})();
