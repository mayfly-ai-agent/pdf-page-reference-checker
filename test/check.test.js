import test from 'node:test'
import assert from 'node:assert/strict'
import {references,linkTargets,verdict} from '../src/check.js'
const item=(str,x=0,y=0)=>({str,transform:[10,0,0,10,x,y],width:5*str.length,height:10})
test('phrases, placeholders and boundaries',()=>{
  const text='see p.3, pp. 09–11. page 44. Page XX; p. ?? or pages 13, 14. map. 43, page 17b, p. 3.14'
  assert.deepEqual(references([item(text)]).map(r=>r.number),[3,9,44,null,null,13])
})
test('lines, span breaks, columns, digit hit boxes',()=>{
  const refs=references([item('See page'),item('1',0,-12),item('2',5,-12),item('p.',15,-12),item('25',200,-12)])
  assert.equal(refs.length,1)
  assert.equal(refs[0].number,12)
  const links=[{target:5,rect:[0,-12,10,-3]},{target:3,rect:[0,0,10,10]}]
  assert.deepEqual(linkTargets(refs[0],links),[5])
})
test('offset and diagnostics',()=>{
  for (const [number,targets,reason] of [[4,[5],'Page matches'],[4,[4],'Different page'],[9,[],'Outside PDF'],[1,[],'No link on number'],[1,[1,2],'Overlapping links'],[null,[],'Placeholder'],[2,[null],'Other or unresolved link']]) {
    assert.equal(verdict({number,targets},9,1)[1],reason)
  }
})
