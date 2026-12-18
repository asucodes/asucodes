from pathlib import Path
import math
import cairosvg
from PIL import Image, ImageDraw

ROOT = Path(__file__).parent
ASSETS = ROOT / 'assets'
ASSETS.mkdir(exist_ok=True)

# Each district is a small, original vector vignette in the same visual language as the hero.
tiles = {
'signal-tower': {
    'title':'THE SIGNAL TOWER', 'sub':'Trust boundaries · OpenIntercept',
    'art': '''<g transform="translate(370 15)" stroke="#8ab9bb" stroke-width="4" stroke-linejoin="round">
      <path d="M-90 270L-62 125H62L90 270Z" fill="#315567"/><path d="M-70 170H70M-80 220H80" opacity=".35" fill="none"/>
      <path d="M0 125V70M-25 97L0 70 25 97M0 70V38" fill="none" stroke="#e4d5a8"/>
      <path d="M-40 145h18v20h-18zm62 0h18v20H22zm-62 42h18v20h-18zm62 0h18v20H22z" fill="#f3d18d" stroke="none"/>
      <circle cx="0" cy="38" r="8" fill="#f3d18d" stroke="none"/>
      <path d="M-120 75Q-175 20-225 75M120 75Q175 20 225 75M-155 38Q-220 -28-285 38M155 38Q220 -28 285 38" fill="none" stroke="#61cbd2" opacity=".65"/>
    </g>'''
},
'apiary': {
    'title':'THE APIARY', 'sub':'Opportunity intelligence · honeybe',
    'art': '''<g transform="translate(370 25)" stroke="#f1d39a" stroke-width="3">
      <path d="M-250 275Q-180 215-90 250Q0 185 95 248Q185 205 260 275Z" fill="#34594f" stroke="none"/>
      <g fill="#d5a568"><path d="M-155 245V165L-115 138-75 165v80Z"/><path d="M-42 250V150L0 122 42 150v100Z"/><path d="M80 245V174L115 150 150 174v71Z"/></g>
      <g stroke="#8d6949" stroke-width="5"><path d="M-145 190h60m-60 22h60m-60 22h60M-32 178h64m-64 23h64m-64 23h64M90 192h50m-50 20h50"/></g>
      <g fill="#f5da9b" stroke="none"><circle cx="-215" cy="240" r="5"/><circle cx="-195" cy="222" r="4"/><circle cx="196" cy="238" r="5"/><circle cx="220" cy="214" r="4"/><circle cx="-5" cy="92" r="4"/></g>
      <g fill="none" stroke="#f4c96c" stroke-width="2"><path d="M-190 100l14-8 14 8v16l-14 8-14-8Z"/><path d="M165 112l14-8 14 8v16l-14 8-14-8Z"/></g>
    </g>'''
},
'underworks': {
    'title':'THE UNDERWORKS', 'sub':'Filesystem accounting · HousemanFS',
    'art': '''<g transform="translate(370 5)" fill="none" stroke-linecap="round">
      <path d="M-290 170Q-170 65-40 170T210 170T330 170" stroke="#718d85" stroke-width="44" opacity=".5"/>
      <path d="M-290 170Q-170 65-40 170T210 170T330 170" stroke="#132c38" stroke-width="30"/>
      <path d="M-290 170Q-170 65-40 170T210 170T330 170" stroke="#42b9ca" stroke-width="5" stroke-dasharray="8 24"/>
      <path d="M-230 265Q-110 205 20 265T260 260" stroke="#d5a96f" stroke-width="8" stroke-dasharray="3 18"/>
      <g stroke="#9ab6aa" stroke-width="3" fill="#31515b"><path d="M-150 150v-65h90v65Z"/><path d="M-130 105h15v20h-15zm30 0h15v20h-15z" fill="#f2d18d" stroke="none"/><path d="M100 150V70h92v80Z"/><path d="M120 92h15v20h-15zm30 0h15v20h-15z" fill="#f2d18d" stroke="none"/></g>
    </g>'''
},
'broadcast-pier': {
    'title':'THE BROADCAST PIER', 'sub':'Real-time WebRTC · streamit',
    'art': '''<g transform="translate(370 8)" stroke="#8ab9bb" stroke-width="4" stroke-linejoin="round" fill="none">
      <path d="M-190 270H210" stroke="#577c79" stroke-width="14"/>
      <path d="M-45 265L0 105 45 265Z" fill="#31596a"/><path d="M0 105V35M-28 75L0 35 28 75" stroke="#e5d6ac"/>
      <path d="M0 35Q-85 -35-155 35M0 35Q85 -35 155 35M0 35Q-125 -92-225 20M0 35Q125 -92 225 20" stroke="#65d1d4" opacity=".72"/>
      <path d="M-130 264V200H130V264Z" fill="#294d5e"/><path d="M-90 220h25v25h-25zm55 0h25v25h-25zm55 0h25v25H20z" fill="#f1ce8a" stroke="none"/>
      <path d="M-260 285Q-180 265-100 285T60 285T220 285" stroke="#4ac0cf" stroke-width="5" opacity=".8"/>
    </g>'''
}
}

for slug, item in tiles.items():
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="740" height="330" viewBox="0 0 740 330" role="img" aria-label="{item['title']}">
<defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="#102436"/><stop offset="1" stop-color="#244654"/></linearGradient><radialGradient id="halo"><stop stop-color="#3a7581" stop-opacity=".36"/><stop offset="1" stop-color="#183442" stop-opacity="0"/></radialGradient></defs>
<rect width="740" height="330" rx="16" fill="url(#bg)"/><ellipse cx="370" cy="160" rx="310" ry="180" fill="url(#halo)"/>
<g fill="#d8e7df" opacity=".55"><circle cx="64" cy="48" r="2"/><circle cx="145" cy="91" r="1.5"/><circle cx="625" cy="60" r="2"/><circle cx="685" cy="130" r="1.5"/></g>
{item['art']}
<path d="M28 286H712" stroke="#7da5a5" stroke-opacity=".35"/>
<g font-family="Arial,sans-serif"><text x="34" y="42" fill="#94c5c7" font-size="12" letter-spacing="3">DISTRICT RECORD</text><text x="34" y="315" fill="#f0eadb" font-size="17" letter-spacing="2">{item['title']}</text><text x="706" y="315" text-anchor="end" fill="#9bb9bd" font-size="12">{item['sub']}</text></g>
<rect x="1" y="1" width="738" height="328" rx="15" fill="none" stroke="#89b1b2" stroke-opacity=".38"/>
</svg>'''
    (ASSETS / f'district-{slug}.svg').write_text(svg)

# Render the 1600x760 SVG to a compact GIF. Moving luminous dashes trace the underground river.
svg_path = ASSETS / 'city-beneath-interface.svg'
base_png = cairosvg.svg2png(url=str(svg_path), output_width=1100, output_height=523)
from io import BytesIO
base = Image.open(BytesIO(base_png)).convert('RGB')
W,H = base.size
# Sample the river's cubic path, in original SVG coordinate space.
def bezier(p0,p1,p2,p3,t):
    u=1-t
    return (u**3*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t**3*p3[0], u**3*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t**3*p3[1])
segments = [((0,655),(190,590),(265,735),(465,688)),((465,688),(665,641),(745,595),(905,665)),((905,665),(1065,735),(1210,735),(1370,675)),((1370,675),(1450,645),(1510,640),(1600,655))]
pts=[]
for seg in segments:
    for i in range(100):
        pts.append(bezier(*seg, i/100))
pts.append((1600,655))
scaled=[(int(x*W/1600),int(y*H/760)) for x,y in pts]
# Cumulative path length for evenly spaced highlights.
dist=[0.0]
for a,b in zip(scaled,scaled[1:]):
    dist.append(dist[-1]+math.hypot(b[0]-a[0],b[1]-a[1]))
length=dist[-1]
def point_at(d):
    d%=length
    lo=0
    while lo+1<len(dist) and dist[lo+1]<d: lo+=1
    if lo+1>=len(dist): return scaled[-1]
    span=dist[lo+1]-dist[lo]
    t=0 if span==0 else (d-dist[lo])/span
    return (scaled[lo][0]*(1-t)+scaled[lo+1][0]*t, scaled[lo][1]*(1-t)+scaled[lo+1][1]*t)
frames=[]
for frame_no in range(12):
    fr=base.copy().convert('RGBA')
    overlay=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(overlay)
    for j in range(22):
        x,y=point_at((j*length/22 + frame_no*length/36))
        r=2.0 if j%3 else 3.0
        alpha=135 if j%3 else 205
        d.ellipse((x-r*2,y-r*2,x+r*2,y+r*2), fill=(112,245,239,alpha//3))
        d.ellipse((x-r,y-r,x+r,y+r), fill=(205,255,247,alpha))
    fr=Image.alpha_composite(fr,overlay).convert('RGB')
    # A fixed palette keeps the profile GIF reasonably small.
    fr=fr.quantize(colors=160, method=Image.Quantize.MEDIANCUT)
    frames.append(fr)
gif_path=ASSETS/'city-beneath-interface.gif'
frames[0].save(gif_path, save_all=True, append_images=frames[1:], duration=150, loop=0, optimize=True, disposal=2)
# Static preview image for quick inspection and the download bundle.
preview=Image.open(BytesIO(base_png)).convert('RGB')
preview.save(ROOT/'preview.png', quality=92)
print('Generated', gif_path, gif_path.stat().st_size, 'bytes')
