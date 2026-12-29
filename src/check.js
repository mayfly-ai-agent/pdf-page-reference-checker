// PDF.js text positions and annotation rectangles use the same PDF coordinates.
// Within one text item approximate character positions using average advance.
export function references(items) {
  let text = '', positions = [], prev
  for (const item of items) {
    if (!item.str) continue
    const [a,b,,,x,y] = item.transform
    if (item.dir === 'rtl' || a <= 0 || Math.abs(b) > .01*a || !item.width) {
      text += '|'
      positions.push(null)
      prev = null
      continue
    }
    const size = item.height || a
    if (prev) {
      const dx = x - prev.end, dy = Math.abs(prev.y - y)
      const gap = dy > size*1.6 || (dy < size*.4 && (dx > size*3 || dx < -size)) ? '|'
        : dy > size*.4 || dx > .16*size ? ' ' : ''
      if (gap) {text += gap; positions.push(null)}
    }
    text += item.str
    const step = item.width/item.str.length
    for (let i=0; i<item.str.length; i++) {
      positions.push([x+(i+.5)*step, y+.32*size])
    }
    prev = {end:x+item.width, y}
  }
  const refs = []
  const pattern = /\b(?:pages?\s+|pp?\.\s*)(\d{1,5}|X{2,5}|\?{1,4})(?![\w.]*[\w])/gi
  for (const match of text.matchAll(pattern)) {
    const start = match.index, end = start+match[0].length
    const before = text.slice(Math.max(start-65,0),start).split('|').at(-1)
    const after = text.slice(end,end+50).split('|')[0]
    refs.push({
      label:match[0], context:(before+match[0]+after).replace(/\s+/g,' ').trim(),
      number:Number(match[1]) || (match[1]==='0'?0:null),
      points:positions.slice(end-match[1].length,end).filter(Boolean)
    })
  }
  return refs
}

export function linkTargets(ref,links) {
  const targets = new Set()
  for (const {rect:[x1,y1,x2,y2],target} of links) {
    if (ref.points.some(([x,y])=>x>=x1-1 && x<=x2+1 && y>=y1-1 && y<=y2+1)) {
      targets.add(target)
    }
  }
  return [...targets]
}

export function verdict(ref,count,offset) {
  const expected = ref.number===null ? null : ref.number+offset
  const actual = ref.targets[0]
  if (expected===null) return ['Review','Placeholder',null]
  if (expected<1 || expected>count) return ['Review','Outside PDF',expected]
  if (!ref.targets.length) return ['Unlinked','No link on number',expected]
  if (ref.targets.length>1) return ['Review','Overlapping links',expected]
  if (!Number.isInteger(actual)) return ['Review','Other or unresolved link',expected]
  if (actual!==expected) return ['Review','Different page',expected]
  return ['Match','Page matches',expected]
}
