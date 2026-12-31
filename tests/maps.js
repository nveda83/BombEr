const fs=require('fs');new Function(fs.readFileSync('src/engine.js','utf8')+`;
for(const m of MAPS)for(const z of 'kng'){const f=fitMap(m,z),e=checkMap(f),w=f.rows[0].length,h=f.rows.length;let bad=e?[e]:[];if(w!==SIZES[z][0]||h!==SIZES[z][1])bad.push('size '+w+'x'+h);if(f.rows.some(r=>r.length!==w))bad.push('ragged');
sized(f,()=>{const s=f.rows.join(''),q=[s.indexOf('1')],seen=new Set(q);for(const c of q)for(const d of 'udlr'){const x=c%W+DIR[d][0],y=(c/W|0)+DIR[d][1];if(inside(x,y)&&!'#h=|j'.includes(s[at(x,y)])&&!seen.has(at(x,y))&&!tunnelWall(s,c%W,c/W|0,x,y)){seen.add(at(x,y));q.push(at(x,y))}}for(const k of '234')if(!seen.has(s.indexOf(k)))bad.push('unreachable '+k)});
const kinds=x=>[...new Set(x.rows.join('').replace(/[.#?x1-5]/g,'').replace(/[()nu=|]/g,'(').replace(/[LRUD]/g,'R'))].sort().join('');if(kinds(f)!==kinds(m))bad.push('lost '+kinds(m)+' -> '+kinds(f));if(bad.length)console.log(m.id,z,bad.join('; '))}console.log(MAPS.length,'maps checked');
`)();
