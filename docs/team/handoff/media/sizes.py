"""sizes.py <graded.png> <name> t|w : the full picture and its smaller sizes, scaled whole. ImageMagick here ignores webp quality; Pillow does not."""
import sys
from PIL import Image
src,name,way=sys.argv[1:]; im=Image.open(src).convert('RGB')
full,ws=(90,(640,828)) if way=='t' else (81,(1280,1920))
im.save(name+'.webp',quality=full,method=6)
for w in ws: im.resize((w,round(im.height*w/im.width)),Image.LANCZOS).save(f'{name}-{w}.webp',quality=86,method=6)
