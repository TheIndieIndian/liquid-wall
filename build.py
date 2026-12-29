"""Joins src/ into the single-file app, index.html. Run: python build.py"""
r=lambda f:open('src/'+f,encoding='utf-8').read()
html='''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Liquid Wall</title>
<meta name="claude:search" content="A 3D wallpaper generator with a built-in path tracer. It renders glass, satin and metal forms with real refraction and soft shadows, at random, from a word or from a picture, and saves a PNG up to 8K. Dark interface with a side panel and a large preview you drag to look around.">
<style>
:root{color-scheme:dark}*{box-sizing:border-box;margin:0;padding:0}
body{background:#08090c;color:#e9ebf2;font:14px/1.4 system-ui,"Segoe UI",sans-serif;display:flex;height:100vh;overflow:hidden}
aside{width:296px;flex:none;padding:18px;overflow-y:auto;background:#111319;border-right:1px solid #20232d;display:flex;flex-direction:column;gap:12px}
h1{font-size:19px;letter-spacing:-.02em}label{display:block;font-size:12px;color:#9aa0b2;margin-bottom:5px}
select,input[type=text],button{width:100%;background:#1a1d26;color:inherit;border:1px solid #2b2f3d;border-radius:9px;padding:9px 10px;font:inherit}
input[type=range]{width:100%;accent-color:#8aa4ff}button{cursor:pointer}button:hover{border-color:#5a6485}:focus-visible{outline:2px solid #8aa4ff;outline-offset:1px}
button.go{background:#e9ebf2;color:#0b0c10;font-weight:600;border:0}
.tabs{display:flex;gap:4px;background:#1a1d26;padding:4px;border-radius:11px}.tabs button{border:0;background:none;padding:7px 0}.tabs button.on{background:#343a4e}
#drop{border:1px dashed #3b4156;border-radius:11px;padding:14px;text-align:center;cursor:pointer;color:#9aa0b2}#drop.over{border-color:#8aa4ff}
#info{font-size:12px;color:#9aa0b2}.sw{display:inline-block;width:22px;height:22px;border-radius:6px;margin:8px 4px 4px 0;border:1px solid #ffffff22}
main{flex:1;display:flex;flex-direction:column;min-width:0;min-height:0}
#stage{flex:1;display:flex;align-items:center;justify-content:center;padding:22px;min-height:0;min-width:0}
#view{border-radius:12px;box-shadow:0 20px 70px #000a;display:block;cursor:grab;touch-action:none}#view:active{cursor:grabbing}
#gallery{display:flex;gap:8px;overflow-x:auto;padding:4px 22px 16px;flex:none}
#gallery button{flex:none;width:148px;padding:5px;font-size:11px;background:none;border-color:transparent}#gallery button.on{border-color:#8aa4ff;background:#1a1d26}
#gallery canvas{width:136px;height:76px;border-radius:6px;display:block;margin-bottom:4px;background:#1a1d26}
#msg{font-size:12px;color:#9aa0b2;min-height:17px}#bar{height:4px;background:#242836;border-radius:2px;overflow:hidden}#fill{height:100%;width:0;background:#8aa4ff}.hide{display:none!important}
@media(max-width:720px){body{flex-direction:column-reverse}aside{width:100%;height:52vh}main{height:48vh;flex:none}#stage{padding:10px}#gallery{padding:0 10px 8px}#gallery canvas{height:52px}}
</style>
</head>
<body>
<aside>
 <h1>Liquid Wall</h1>
 <div class="tabs" id="tabs"><button data-m="random" class="on">Random</button><button data-m="text">Text</button><button data-m="image">Image</button></div>
 <div id="textBox" class="hide"><label for="text">Word</label><input type="text" id="text" value="WIN" maxlength="14"><label for="tstyle" style="margin-top:12px">Look</label><select id="tstyle"><option value="caps">Glass capsules</option><option value="tube">Liquid letters</option><option value="flute">Behind ribbed glass</option></select></div>
 <div id="imgBox" class="hide"><div id="drop">Drop an image, click, or paste</div><input type="file" id="file" accept="image/*" class="hide"><div id="info"></div></div>
 <div id="styleBox"><label for="style">Look</label><select id="style"><option value="auto">Surprise me</option><option value="caps">Glass capsules</option><option value="tube">Liquid tubes</option><option value="silk">Folded silk</option><option value="fan">Fan blades</option><option value="orbs">Glass lenses</option><option value="flute">Ribbed glass</option></select></div>
 <div><label for="pal">Colours</label><select id="pal"><option value="auto">Auto</option></select></div>
 <div><label for="mat">Material</label><select id="mat"><option value="-1">Auto</option><option value="0">Satin</option><option value="1">Clear glass</option><option value="2">Anodised metal</option></select></div>
 <div><label for="detail">Detail</label><input type="range" id="detail" min="0.6" max="1.8" step="0.05" value="1"></div>
 <div><label for="light">Light direction</label><input type="range" id="light" min="-180" max="180" step="5" value="0"></div>
 <div><label for="ex">Brightness</label><input type="range" id="ex" min="-1" max="1" step="0.05" value="0"></div>
 <button id="shuffle">Shuffle</button>
 <div><label for="size">Export size</label><select id="size"><option value="1920x1080">Full HD 1920×1080</option><option value="2560x1440">QHD 2560×1440</option><option value="3840x2160" selected>4K 3840×2160</option><option value="5120x2880">5K 5120×2880</option><option value="7680x4320">8K 7680×4320</option><option value="2880x1800">Laptop 16:10 2880×1800</option><option value="1206x2622">iPhone 17 Pro 1206×2622</option><option value="2048x2732">Tablet portrait 2048×2732</option></select></div>
 <div><label for="quality">Export quality</label><select id="quality"><option value="96">Fast (96 samples)</option><option value="256" selected>High (256 samples)</option><option value="640">Max (640 samples)</option></select></div>
 <button id="save" class="go">Render and download</button>
 <div id="bar" class="hide"><div id="fill"></div></div>
 <div id="msg" role="status"></div>
</aside>
<main><div id="stage"><canvas id="view" width="16" height="9" title="Drag to look around, double-click to reset"></canvas></div><div id="gallery" class="hide"></div></main>
<script type="x-shader" id="pt">
'''+r('pt.glsl')+'''</script>
<script>
"use strict";
const $=id=>document.getElementById(id);
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mkc=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c};
/* letter shapes */
'''+r('letters.js')+'\n'+r('capsule-letters.js')+'\n/* picture analysis */\n'+r('distance.js')+'\n'+r('analyse.js')+'\n'+r('engine.js')+r('scenes.js')+r('ui.js')+'</script>\n</body>\n</html>\n'
open('index.html','w',encoding='utf-8',newline='\n').write(html);print(len(html))
