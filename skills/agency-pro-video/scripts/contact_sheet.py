"""Usage: python3 contact_sheet.py shot_*.jpg  -> sheet.jpg (look at it before any full render)"""
import sys
from PIL import Image
files = sorted(sys.argv[1:], key=lambda f: float(f.split('_')[-1].rsplit('.', 1)[0]) if '_' in f else 0)
W = 240
ims = [Image.open(f) for f in files]
H = int(W * ims[0].height / ims[0].width)
sheet = Image.new('RGB', (W * len(ims), H))
for i, im in enumerate(ims):
    sheet.paste(im.resize((W, H)), (i * W, 0))
sheet.save('sheet.jpg')
print('sheet.jpg', len(ims), 'frames')
