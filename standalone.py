"""Build the single-file offline edition using bundled dependencies."""
from pathlib import Path
from base64 import b64encode
import sys,json
d=Path('docs')
page=(d/'index.html').read_text()
css=(d/'style.css').read_text().replace('title.woff2','data:font/woff2;base64,'+b64encode((d/'title.woff2').read_bytes()).decode())
css=css.replace('title-ru.woff2','data:font/woff2;base64,'+b64encode((d/'title-ru.woff2').read_bytes()).decode())
page=page.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
for name in ['three.min.js','sim.js','world.js','photos.js','app.js']:
 js=(d/name).read_text()
 if name=='photos.js':
  images=['data:image/webp;base64,'+b64encode((d/'photos'/f'{i}.webp').read_bytes()).decode() for i in range(8)]
  js=js.replace("'photos/'+id+'.webp'",json.dumps(images)+'[id]')
 page=page.replace('<script src="'+name+'"></script>','<script>'+js.replace('</script','<\\/script')+'</script>')
for name in ['THREE-LICENSE.txt','FONT-LICENSE.txt','FONT-RU-LICENSE.txt']:
 page+='\n<!--'+(d/name).read_text()+'-->'
Path(sys.argv[1]).write_text(page)
