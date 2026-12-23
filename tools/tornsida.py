# Tornsidan med före och efter (omritningen).   python tools/tornsida.py
import os, html
from PIL import Image
IN = 'tools/out/omritning/'; UT = 'D:/GamesProjects/kontrolltorn/app/rapporter/pizzeria-omritning/'
os.makedirs(UT + 'b', exist_ok=True)
G = [('gatan', 'Gatan och startskärmen', [('start-ny', 'Första gången'), ('start-inredd', 'Med inredning'), ('start-jul', 'Med julpyntet'), ('start-meny', 'Menyn'), ('start-idag', 'I dag'), ('start-fler', 'Fler spel'), ('start-sprak', 'Språk'), ('flerspelare', 'Spela ihop')]),
 ('halet', 'Hålet i väggen', [('halet-dag', 'Mitt på dagen'), ('halet-guide', 'Guiden'), ('halet-brand', 'Bränd pizza'), ('halet-guld', 'Guldugnen')]),
 ('kvarter', 'Kvarterspizzerian', [('kvarter-dag', 'Mitt på dagen'), ('kvarter-hemkorning', 'Hemkörning'), ('kvarter-guld', 'Guldugnen'), ('dag-paus', 'Paus'), ('dag-recept', 'Receptkortet'), ('dag-stangt', 'Stängt'), ('bygge-gatan', 'Bygget utifrån'), ('bygge-klart', 'Ny lokal')]),
 ('trattoria', 'Trattorian', [('trattoria-dag', 'Mitt på dagen')]),
 ('kvall', 'Kvällen', [('kvall-dagen', 'Dagens resultat'), ('kvall-grossist', 'Grossisten'), ('kvall-meny', 'Menyn'), ('kvall-lokal', 'Lokalen'), ('kvall-inredning', 'Inredning'), ('kvall-anstall', 'Anställ'), ('kvall-personal', 'Personalen'), ('kvall-receptbok', 'Receptboken'), ('kvall-erbjudande', 'Startpaketet')]),
 ('designern', 'Pizzadesignern', [('designer', 'Ny pizza'), ('designer-extra', 'Extra pålägg'), ('designer-panel', 'Provsmakning'), ('designer-tavling', 'Veckans tävling')]),
 ('butiken', 'Butiken', [('butik', 'Köpen'), ('butik-alla', 'Med köpta saker')])]
def jpg(src, namn):
    a = Image.open(src).convert('RGB'); 
    if a.width > 1300: a = a.resize((1266, round(a.height * 1266 / a.width)), Image.LANCZOS)
    a.save(UT + 'b/' + namn + '.jpg', quality=86)
par = lambda f, e, t: f'<div class="par"><figure><img loading="lazy" src="b/{f}.jpg" alt="Före"><figcaption>Före</figcaption></figure><figure><img loading="lazy" src="b/{e}.jpg" alt="Efter"><figcaption class="e">Efter</figcaption></figure><p class="bas">{html.escape(t)}</p></div>'
kropp, nav, n = '', '', 0
for gid, titel, sc in G:
    nav += f'<a href="#{gid}">{titel}</a> '; kropp += f'<section id="{gid}"><h2>{titel} <span>{len(sc)} vyer</span></h2>'
    for s, t in sc:
        for k in ('fore', 'efter'): jpg(f'{IN}{s}-{k}.png', f'{s}-{k}')
        kropp += par(f'{s}-fore', f'{s}-efter', t); n += 1
    kropp += '</section>'
X = 'app/ios/App/App/Assets.xcassets/'; G0 = 'tools/out/orig/' + X
ik = ''
for f, namn, t in [('AppIcon.appiconset/AppIcon-512@2x.png', 'ikon', 'Appikonen'), ('AppIcon-Bagare.appiconset/AppIcon-Bagare.png', 'ikon-bagare', 'Bagarikonen i App Store-testet')]:
    for r, k in ((G0, 'fore'), (X, 'efter')): Image.open(r + f).convert('RGB').resize((512, 512), Image.NEAREST).save(UT + f'b/{namn}-{k}.jpg', quality=92)
    ik += par(f'{namn}-fore', f'{namn}-efter', t)
Image.open('tools/out/folk.png').convert('RGB').save(UT + 'b/folk.jpg', quality=90)
css = open('D:/GamesProjects/kontrolltorn/app/rapporter/pixelcity-omritning/index.html', encoding='utf8').read().split('<style>')[1].split('</style>')[0]
sida = f'''<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pixel Pizza – omritningen, före och efter</title>
<style>{css}</style></head><body>
<header><h1>Pixel Pizza – hela spelet omritat</h1><p>{n} vyer, före till vänster och efter till höger. Lokalerna, ugnarna, gatan, figurerna, pizzorna, knapparna, tavlorna och ikonerna är nya, och allt har samma pixelstorlek. Ute som självuppdatering 0.9.0 sedan 23 december.</p></header>
<nav><a href="#folk" style="color:#8fd16a">Figurerna</a> <a href="#ikon" style="color:#8fd16a">Appikonen</a> {nav}</nav><main>
<section id="folk"><h2>Figurerna <span>helt nya</span></h2><p style="color:#cfc4ad;margin:0 0 8px">De gamla figurerna var samma som i Cafe Tycoon. Pizzerian har nu eget folk med egna ansikten, frisyrer, kläder och gångstil.</p><img loading="lazy" src="b/folk.jpg" alt="Alla figurer"></section>
<section id="ikon"><h2>Appikonen <span>följer med nästa version i App Store</span></h2>{ik}</section>{kropp}</main></body></html>'''
open(UT + 'index.html', 'w', encoding='utf8').write(sida); print(n, 'vyer')
