import sys
from PIL import Image, ImageEnhance
D=sys.argv[1]; OUT=sys.argv[2]
src = {
 'oggi':'1796383673547-7wwssk-0f241c51','nutrizione':'1796383776645-4coyi8-93c0cffd','ricette':'1796383673549-fd4769-9f7b460b',
 'allenamento':'1796383673550-o00fdu-77d29301','corpo':'1796383673551-rk9jfh-2c1f6751','acqua':'1796383673552-a2601c-b67b872e',
 'lavoro':'1796383713698-8e5000-2a1616b7','finanze':'1796383713699-xosij4-966ea657','relax':'1796383713700-t0rnn1-288e207e',
 'vita':'1796383713701-o8vghd-b798d517','todo':'1796383713703-hpgwhq-90b1b903','pietra':'1796383776646-mqbxme-70db96fb',
}
# (tint colour, tint strength, saturation, lift) — same pastel recipe everywhere, tuned per photo
grade = {
 'oggi':('#f6c9d3',.10,.95,.10),'nutrizione':('#d7ecdd',.12,1.0,.10),'ricette':('#fcd2a8',.16,.9,.12),
 'allenamento':('#f6b4a0',.16,.9,.10),'corpo':('#f6c3cf',.30,.8,.14),'acqua':('#cfe8f8',.10,.92,.08),
 'lavoro':('#c9c0f3',.30,.45,.22),'finanze':('#bfe9df',.30,.7,.22),'relax':('#5a5aa8',.10,1.0,.04),
 'vita':('#ebc6e3',.14,.85,.12),'todo':('#fbe9a6',.22,.8,.16),'pietra':('#dfe3d4',.20,.7,.14),
}
def hx(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))
for k,f in src.items():
  im = Image.open(f'{D}/mcp-remote-browser-blob-{f}.png').convert('RGB')
  tint, a, sat, lift = grade[k]
  im = ImageEnhance.Color(im).enhance(sat)
  t = Image.new('RGB', im.size, hx(tint))
  im = Image.blend(im, t, a)
  white = Image.new('RGB', im.size, (255,255,255))
  im = Image.blend(im, white, lift)
  if k=='todo': im = im.transpose(Image.FLIP_LEFT_RIGHT)  # leaves on the left, title on the right side is free
  im = im.resize((900, int(900*im.size[1]/im.size[0])), Image.LANCZOS)
  im.save(f'{OUT}/{k}.webp', 'WEBP', quality=72, method=6)
  thumb = im.resize((360, int(360*im.size[1]/im.size[0])), Image.LANCZOS)
  thumb.save(f'{OUT}/{k}-s.webp', 'WEBP', quality=68, method=6)
