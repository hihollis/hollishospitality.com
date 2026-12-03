/* Hollis analytics consent (GA4, basic Consent Mode).
   Nothing from Google Analytics loads and no cookie is set until the visitor clicks Accept.
   The choice is kept in localStorage ("hollis-consent" = granted | denied).
   window.hollisCookieSettings() reopens the banner; window.hollisTrack(name, params) sends
   an event only when analytics is on. GA_ID is filled in by make_deploy.py from seo.py. */
(function(){
  var GA_ID = 'G-NLN2BL29ST', KEY = 'hollis-consent', loaded = false;
  if(!GA_ID || GA_ID.indexOf('{{') === 0) { window.hollisTrack = function(){}; window.hollisCookieSettings = function(){}; return; }
  window.dataLayer = window.dataLayer || [];
  function gtag(){ dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('consent', 'default', {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});

  function get(){ try { return localStorage.getItem(KEY); } catch(e){ return null; } }
  function set(v){ try { localStorage.setItem(KEY, v); } catch(e){} }

  function load(){
    if(loaded) return; loaded = true;
    gtag('consent', 'update', {analytics_storage:'granted'});
    var s = document.createElement('script'); s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', GA_ID);
  }
  function clearGa(){
    var host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function(c){
      var n = c.split('=')[0].trim();
      if(/^_ga/.test(n)) ['', '.' + host, host].forEach(function(d){
        document.cookie = n + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }

  var css = '#hc{position:fixed;left:0;right:0;bottom:0;z-index:90;background:#113A35;color:#F3F4F0;border-top:1px solid #B8934D;'
    + 'font:15px/1.5 Inter,system-ui,-apple-system,sans-serif;padding:18px max(20px,env(safe-area-inset-left,0px)) calc(18px + env(safe-area-inset-bottom,0px))}'
    + '#hc .in{max-width:1180px;margin:0 auto;display:flex;flex-wrap:wrap;gap:14px 28px;align-items:center;justify-content:space-between}'
    + '#hc p{margin:0;max-width:46em;color:rgba(243,244,240,.86)}#hc a{color:#F3F4F0;text-decoration:underline;text-underline-offset:3px}'
    + '#hc .b{display:flex;gap:10px;flex-wrap:wrap}#hc button{font:600 14px/1 Inter,system-ui,sans-serif;border:0;border-radius:999px;padding:12px 22px;cursor:pointer}'
    + '#hc .y{background:#D4F53C;color:#0A2B28}#hc .n{background:#F3F4F0;color:#0A2B28}#hc button:focus-visible{outline:2px solid #D4F53C;outline-offset:3px}';

  function banner(){
    if(document.getElementById('hc')) return;
    if(!document.getElementById('hc-css')){ var st = document.createElement('style'); st.id = 'hc-css'; st.textContent = css; document.head.appendChild(st); }
    var d = document.createElement('div'); d.id = 'hc'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Cookie choice');
    d.innerHTML = '<div class="in"><p>We’d like to use Google Analytics cookies to see how visitors use this site. '
      + 'They stay off unless you accept. <a href="/privacy#6-cookies-and-similar-technologies">Privacy Policy</a></p>'
      + '<div class="b"><button type="button" class="n">Decline</button><button type="button" class="y">Accept</button></div></div>';
    d.querySelector('.y').onclick = function(){ set('granted'); d.remove(); load(); };
    d.querySelector('.n').onclick = function(){
      var was = loaded; set('denied'); d.remove(); clearGa();
      if(was) location.reload();
    };
    document.body.appendChild(d);
  }

  window.hollisTrack = function(name, params){ if(loaded) gtag('event', name, params || {}); };
  window.hollisCookieSettings = function(){ banner(); var b = document.querySelector('#hc .n'); if(b) b.focus(); };
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('[data-cookie-settings]');
    if(a){ e.preventDefault(); window.hollisCookieSettings(); }
  });

  var c = get();
  if(c === 'granted') load();
  else if(c !== 'denied'){
    if(document.body) banner(); else document.addEventListener('DOMContentLoaded', banner);
  }
})();
