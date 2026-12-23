# Kontaktkarta: python tools/omritning-ark.py ut.jpg kolumner bredd fil fil …
import sys
from PIL import Image
ut, kol, br, *f = sys.argv[1:]
kol, br = int(kol), int(br)
b = [Image.open(x).convert('RGB') for x in f]
b = [i.crop((int(i.width*.108), int(i.height*.035), int(i.width*.892), int(i.height*.965))) if i.width == 2532 else i for i in b]
b = [i.resize((br, round(i.height*br/i.width)), Image.LANCZOS) for i in b]
h = max(i.height for i in b); r = -(-len(b)//kol)
a = Image.new('RGB', (kol*(br+6), r*(h+6)), (90, 90, 90))
for n, i in enumerate(b): a.paste(i, ((n % kol)*(br+6), (n//kol)*(h+6)))
a.save(ut, quality=90)
