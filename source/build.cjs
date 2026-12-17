'use strict';
// node build.cjs [output.html] from any working directory. No dependency install.
const path=require('path'),fs=require('fs');
const src=__dirname;
const output=process.argv[2]?path.resolve(process.argv[2]):path.join(src,'Corsairs.html');
if(output.toLowerCase()===path.join(src,'index.html').toLowerCase())throw new Error('Choose a different destination to preserve the source entry point.');
const load=s=>fs.readFileSync(path.join(src,s),'utf8');
const sprite=[null,1,2,3,4].map(n=>n?'data:image/png;base64,'+fs.readFileSync(path.join(src,'art',n+'.png')).toString('base64'):null);
const style='<style>\n'+load('style.css')+'\n</style>';
const html=load('index.html').replace('<link rel="stylesheet" href="style.css">',()=>style)
  .replace('<link rel="stylesheet" href="voyage.css">',()=>'<style>\n'+load('voyage.css')+'\n</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,s)=>{
    let text=load(s).replace(/<\/script/gi,'<\\/script');
    const license=s.startsWith('vendor/')?'/*\n'+load('vendor/LICENSE-three.txt')+'\n*/\n':'';
    if(s==='src/game.js')text=text.replace("for(let n=1;n<=4;n++)sprites[n]='art/'+n+'.png';",()=> 'Object.assign(sprites,'+JSON.stringify(sprite)+');');
    return '<script>\n'+license+text+'\n</script>';
  });
if(html.includes('<script src=')||html.includes('<link rel="stylesheet"')||!html.includes('data:image/png;base64,'))throw new Error('Unresolved resource');
fs.writeFileSync(output,html);
console.log('Corsairs · '+Buffer.byteLength(html)+' bytes');


