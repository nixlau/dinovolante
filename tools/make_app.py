import re,sys
def conv(name):
 src=open('web/'+name).read()
 s=src.replace('<link rel="preconnect" href="https://fonts.googleapis.com">\n','')
 s=s.replace('<link href="https://fonts.googleapis.com/css2?family=Bungee&family=Pixelify+Sans:wght@400;600;700&display=swap" rel="stylesheet">',
 """<style>
 @font-face{font-family:'Bungee';font-weight:400;font-display:swap;src:url(fonts/bungee-latin-400-normal.woff2) format('woff2')}
 @font-face{font-family:'Pixelify Sans';font-weight:400;font-display:swap;src:url(fonts/pixelify-sans-latin-400-normal.woff2) format('woff2')}
 @font-face{font-family:'Pixelify Sans';font-weight:600;font-display:swap;src:url(fonts/pixelify-sans-latin-600-normal.woff2) format('woff2')}
 @font-face{font-family:'Pixelify Sans';font-weight:700;font-display:swap;src:url(fonts/pixelify-sans-latin-700-normal.woff2) format('woff2')}
 </style>""")
 s=s.replace('<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>','<script src="vendor/three.min.js"></script>')
 assert 'googleapis' not in s and 'cdnjs' not in s
 for side,v in (('top','sat'),('right','sar'),('bottom','sab'),('left','sal')):
  s=s.replace('env(safe-area-inset-%s)'%side,'max(env(safe-area-inset-%s),var(--%s,0px))'%(side,v))
 s=s.replace('<head>','<head><script>try{var v=JSON.parse(localStorage.getItem("dv-sa"));if(v)for(var k in v)document.documentElement.style.setProperty(k,v[k])}catch(e){}</script>',1)
 s=s.replace('html,body{height:100%;background:#000;','html,body{height:100%;background:#000;background-color:#000;',1)
 open('app/'+name,'w').write(s);print('app/'+name,len(s))

for n in ('index.html','atto2.html','atto3.html'):conv(n)
