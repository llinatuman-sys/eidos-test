/* EIDOS loading screen: a motorcycle rides from the left edge to the right edge,
   under it "Момент, доставляю твій результат".
   test.html shows it while the answers go out; index.html shows it until the result page is drawn.
   The ride starts on test.html and goes on from the same place on index.html (start time kept in sessionStorage),
   and the result page waits until the bike has crossed the screen at least once. */
(function(){
  var T=4500; /* one ride across the screen, ms */
  var CSS='@media screen{'+
  '.moto-wrap{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:#131313;color:#ece8e2;transition:opacity .45s ease;overflow:hidden}'+
  '.moto-wrap::before{content:"";position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 40%,#1b1b1b 0%,#131313 55%,#0d0d0d 100%)}'+
  '.moto-wrap.out{opacity:0;pointer-events:none}'+
  '.moto-mid{position:relative;width:100%;display:grid;justify-items:center;gap:26px}'+
  '.moto-road{position:relative;width:100%;height:118px}'+
  '.moto-road::after{content:"";position:absolute;left:0;right:0;bottom:6px;height:1px;background:repeating-linear-gradient(90deg,rgba(236,232,226,.22) 0 18px,transparent 18px 34px)}'+
  '.moto-ride{position:absolute;left:0;bottom:6px;width:190px;animation:moto-x '+T+'ms linear infinite}'+
  '.moto-ride svg{display:block;width:100%;height:auto;overflow:visible;animation:moto-bump .32s ease-in-out infinite alternate}'+
  '.moto-spin{transform-box:fill-box;transform-origin:center;animation:moto-spin .32s linear infinite}'+
  '.moto-wind line{animation:moto-wind .5s linear infinite}'+
  '.moto-wind line:nth-child(2){animation-delay:-.17s}.moto-wind line:nth-child(3){animation-delay:-.34s}'+
  '.moto-hair{transform-box:fill-box;transform-origin:100% 0;animation:moto-hair .4s ease-in-out infinite alternate}'+
  '.moto-text{margin:0;padding:0 24px;text-align:center;font:500 clamp(18px,2vw,26px)/1.25 Montserrat,Arial,Helvetica,sans-serif;letter-spacing:-.01em}'+
  '@keyframes moto-x{from{transform:translateX(-210px)}to{transform:translateX(100vw)}}'+
  '@keyframes moto-bump{to{transform:translateY(-1.5px) rotate(-.6deg)}}'+
  '@keyframes moto-spin{to{transform:rotate(360deg)}}'+
  '@keyframes moto-wind{from{transform:translateX(14px);opacity:0}40%{opacity:.7}to{transform:translateX(-26px);opacity:0}}'+
  '@keyframes moto-hair{to{transform:rotate(-7deg)}}'+
  'html.moto-on{background:#131313}html.moto-on body{visibility:hidden}html.moto-on #moto{visibility:visible}'+
  '@media (max-width:600px){.moto-ride{width:150px}.moto-road{height:96px}}'+
  '@media (prefers-reduced-motion:reduce){.moto-ride{animation-duration:'+(T*2)+'ms}.moto-ride svg,.moto-spin,.moto-wind line,.moto-hair{animation:none}}'+
  '}@media print{.moto-wrap{display:none!important}}';

  /* side view of a modern naked roadster, rider sitting upright; ink lines, orange tank */
  var wheel=function(cx,disc){return '<g><circle cx="'+cx+'" cy="92" r="21" fill="none" stroke="#ece8e2" stroke-width="6.5"/>'+
    '<g class="moto-spin"><circle cx="'+cx+'" cy="92" r="15" fill="none" stroke="rgba(236,232,226,.7)" stroke-width="1.8"/>'+
    (disc?'<circle cx="'+cx+'" cy="92" r="9.5" fill="none" stroke="rgba(236,232,226,.35)" stroke-width="2.2"/>':'')+
    [0,72,144,216,288].map(function(a){var r=a*Math.PI/180;return '<line x1="'+cx+'" y1="92" x2="'+(cx+14.5*Math.sin(r)).toFixed(1)+'" y2="'+(92-14.5*Math.cos(r)).toFixed(1)+'" stroke="#ece8e2" stroke-width="2.6"/>'}).join('')+'</g>'+
    '<circle cx="'+cx+'" cy="92" r="3.4" fill="#ece8e2"/></g>'};
  var SVG='<svg viewBox="0 0 220 120" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">'+
    '<g class="moto-wind" stroke="rgba(236,232,226,.45)" stroke-width="1.6"><line x1="-8" y1="36" x2="12" y2="36"/><line x1="-16" y1="58" x2="4" y2="58"/><line x1="-6" y1="80" x2="10" y2="80"/></g>'+
    wheel(44,false)+wheel(172,true)+
    /* swingarm, shock */
    '<path d="M44 92L98 78L99 84Z" fill="#ece8e2" stroke="#ece8e2" stroke-width="3"/>'+
    '<path d="M90 58L72 84" stroke="rgba(236,232,226,.55)" stroke-width="3.2"/>'+
    /* frame */
    '<path d="M147 40L118 50L98 66L98 80M147 42L134 58" stroke="#ece8e2" stroke-width="3.2"/>'+
    /* engine, radiator, short exhaust under the engine */
    '<path d="M100 62L128 58L135 74L126 90H102L95 80Z" fill="#1d1d1d" stroke="#ece8e2" stroke-width="2.2"/>'+
    '<path d="M106 66l20-3M107 71l21-3M108 76l22-3" stroke="rgba(236,232,226,.4)" stroke-width="1.3"/>'+
    '<rect x="136" y="54" width="6" height="22" rx="1.5" fill="rgba(236,232,226,.25)" stroke="rgba(236,232,226,.6)" stroke-width="1.2"/>'+
    '<path d="M134 76C134 88 124 95 116 95" stroke="rgba(236,232,226,.7)" stroke-width="2.6"/>'+
    '<rect x="88" y="91" width="30" height="8" rx="4" fill="#ece8e2"/>'+
    /* seat, rider seat and pillion step, short upswept tail */
    '<path d="M102 50L78 52L62 46L28 38L34 47L60 55L80 57L102 56Z" fill="#ece8e2"/>'+
    '<path d="M32 46L26 62" stroke="rgba(236,232,226,.55)" stroke-width="2"/>'+
    /* angular tank with a side panel */
    '<path d="M100 51L111 39L139 36L151 42L143 56L104 58Z" fill="#FF7847"/>'+
    '<path d="M141 52L153 45L149 61Z" fill="rgba(236,232,226,.75)"/>'+
    /* upside-down fork, short front fender, compact headlight, flat bar */
    '<path d="M148 38L160 64" stroke="#ece8e2" stroke-width="6.5"/>'+
    '<path d="M160 64L172 92" stroke="#ece8e2" stroke-width="3.6"/>'+
    '<path d="M157 72Q170 64 183 72" stroke="#ece8e2" stroke-width="3"/>'+
    '<path d="M153 40L162 37L165 47L156 51Z" fill="#ece8e2"/>'+
    '<path d="M137 29L152 27M146 29L149 38" stroke="#ece8e2" stroke-width="3.4"/>'+
    /* rider sitting upright: leg on the peg, torso, arm to the bar, helmet, hair */
    '<path d="M84 46L114 54L104 78" stroke="#ece8e2" stroke-width="8.5"/>'+
    '<path d="M84 44L104 20" stroke="#ece8e2" stroke-width="12"/>'+
    '<path d="M104 22L124 32L139 29" stroke="#ece8e2" stroke-width="6"/>'+
    '<path class="moto-hair" d="M100 10C90 10 82 16 72 14C80 20 90 20 98 16" fill="#ece8e2" stroke="#ece8e2" stroke-width="2"/>'+
    '<circle cx="111" cy="8" r="11.5" fill="#ece8e2"/>'+
    '<path d="M115 3C120 3 124 6 124 10L115 11Z" fill="#131313"/>'+
    '</svg>';

  function style(){if(document.getElementById("moto-css"))return;var s=document.createElement("style");s.id="moto-css";s.textContent=CSS;(document.head||document.documentElement).appendChild(s)}
  function started(fresh){
    var now=Date.now(),t=0;
    try{t=Number(sessionStorage.getItem("motoStart"))||0}catch(e){}
    if(fresh||!t||now-t>20000){t=now;try{sessionStorage.setItem("motoStart",String(t))}catch(e){}}
    return t}
  var t0=0;
  function show(fresh){
    style();var w=document.getElementById("moto");if(w)return w;
    t0=started(fresh);
    w=document.createElement("div");w.id="moto";w.className="moto-wrap";w.setAttribute("role","status");
    w.innerHTML='<div class="moto-mid"><div class="moto-road"><div class="moto-ride">'+SVG+'</div></div><p class="moto-text">Момент, доставляю твій результат</p></div>';
    /* carry on from where the bike was on the previous page */
    w.querySelector(".moto-ride").style.animationDelay=(-((Date.now()-t0)%T))+"ms";
    (document.body||document.documentElement).appendChild(w);return w}
  function hide(){var w=document.getElementById("moto");if(!w)return;w.classList.add("out");setTimeout(function(){w.remove()},500)}
  /* index.html?result=...: cover the page until the result is drawn (at most 12 s) */
  function untilResult(){
    if(!/[?&]result=/.test(location.search))return;
    var root=document.documentElement;root.classList.add("moto-on");style();
    /* came here from the test a moment ago: let the bike finish its ride. A result link opened later: no waiting */
    var fromTest=false;try{fromTest=Date.now()-(Number(sessionStorage.getItem("motoStart"))||0)<20000}catch(e){}
    var put=function(){if(document.body){show();return true}return false};
    if(!put()){var mo=new MutationObserver(function(){if(put())mo.disconnect()});mo.observe(root,{childList:true})}
    var begin=Date.now(),iv=setInterval(function(){
      var d=document.querySelector(".notionResultDocument"),ready=d&&d.textContent.length>300;
      /* hide once the result is drawn (and, after the test, once the bike has crossed the screen); never wait more than 15 s */
      if((ready&&(!fromTest||Date.now()-(t0||begin)>=T))||Date.now()-begin>15000){clearInterval(iv);root.classList.remove("moto-on");hide()}},120)}
  window.addEventListener("pageshow",function(e){if(e.persisted)hide()});
  window.EidosMoto={show:show,hide:hide,untilResult:untilResult};
})();
