import re,sys
src=open(sys.argv[1] if len(sys.argv)>1 else 'web/index.html').read()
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
open('app/index.html','w').write(s);print('app/index.html',len(s))
