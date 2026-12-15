// Optional offline build. Run with Node from any directory.
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname,file));
const uri = (type,file) => 'data:'+type+';base64,'+read(file).toString('base64');
const logos = Object.fromEntries(fs.readdirSync(path.join(__dirname,'logos'))
  .filter(file=>file.endsWith('.webp')).map(file=>[path.parse(file).name,uri('image/webp','logos/'+file)]));
const css = read('style.css').toString()
  .replace(/url\((fonts\/[a-z]+\.woff2)\)/g,(_,file)=>'url('+uri('font/woff2',file)+')')
  .replace('url(states.svg)','url('+uri('image/svg+xml','states.svg')+')');
const html = read('index.html').toString()
  .replace('"apple-touch-icon.png"','"'+uri('image/png','apple-touch-icon.png')+'"')
  .replaceAll('"mark.svg"','"'+uri('image/svg+xml','mark.svg')+'"')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace(/ *<script defer .+<\/script>\s*/g,'')
  .replace('</body>',()=>'<script>window.embeddedLogos='+JSON.stringify(logos)+';</script>\n'+
    ['data.js','model.js','calendar.js','season.js','schedule.js','app.js'].map(file=>'<script>'+read(file)+'</script>').join('\n')+
    '\n<!--\n'+read('fonts/barlow-LICENSE.txt')+'\n'+read('fonts/inter-LICENSE.txt')+'\n-->\n</body>');
fs.writeFileSync('CFB-Realign.html',html);
