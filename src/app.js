const $ = id=>document.getElementById(id)
const decode = s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0))
const moduleURL = s=>URL.createObjectURL(new Blob([decode(s)],{type:'text/javascript'}))
let engine, report, filter, shown, grouped
const blank = $('status').textContent

async function scan(data) {
  if (!engine) {
    engine=await import(moduleURL('__PDFJS__'))
    engine.GlobalWorkerOptions.workerSrc=moduleURL('__WORKER__')
  }
  const task=engine.getDocument({data, useWorkerFetch:false, useWasm:false,
    disableFontFace:true, isEvalSupported:false, verbosity:0})
  task.onPassword=()=>{task.destroy().catch(()=>{}); $('status').textContent='Use a PDF without password protection.'}
  try {
    const pdf=await task.promise
    if (pdf.numPages>500) throw new RangeError()
    const rows=[], previews=[''], unreadable=[]
    async function resolve(dest) {
      try {
        if(typeof dest==='string') dest=await pdf.getDestination(dest)
        if(!Array.isArray(dest) || dest[0]==null) return null
        const n=Number.isInteger(dest[0])?dest[0]:await pdf.getPageIndex(dest[0])
        return n>=0 && n<pdf.numPages ? n+1 : null
      } catch {return null}
    }
    for (let source=1; source<=pdf.numPages; source++) {
      if(source===1 || source%10===0) $('status').textContent='Reading page '+source+' of '+pdf.numPages+'…'
      const page=await pdf.getPage(source)
      const {items}=await page.getTextContent()
      const preview=items.map(x=>x.str).join(' ').replace(/\s+/g,' ').trim().slice(0,115)
      previews.push(preview)
      if(!preview) unreadable.push(source)
      const refs=references(items)
      if(refs.length){
        const links=[]
        for(const a of await page.getAnnotations()){
          if(a.subtype==='Link' && a.rect) links.push({rect:a.rect,target:await resolve(a.dest)})
        }
        for(const ref of refs) {
          const {label,context,number}=ref
          rows.push({source,label,context,number,targets:linkTargets(ref,links)})
        }
      }
      page.cleanup()
    }
    return {rows,previews,unreadable,count:pdf.numPages}
  } finally {await task.destroy()}
}

function node(tag,text,parent) {
  const item=document.createElement(tag)
  item.textContent=text
  parent.append(item)
  return item
}
function detailsFor(row) {
  const expected=row.expected, lines=[]
  if(expected>0 && expected<=report.count) {
    lines.push('Expected PDF page '+expected+' · '+(report.previews[expected]||'No extractable text'))
  }
  for(const n of row.targets) {
    if(n===null) lines.push('Cannot verify an internal page destination here.')
    else if(n!==expected) lines.push('Opens PDF page '+n+' · '+(report.previews[n]||'No extractable text'))
  }
  return lines
}
function download() {
  const data=['See Page | '+report.count+' PDF pages | offset '+$('offset').value,
    $('info').textContent,'Verify the topic manually. A match checks only the destination page.','']
  for(const row of grouped.All) {
    data.push('PDF '+row.source+' | '+row.label+' | '+row.reason,row.context,...detailsFor(row),'')
  }
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([data.join('\n')],{type:'text/plain;charset=utf-8'}))
  a.download='page-reference-report.txt'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function render() {
  for(const button of $('filters').querySelectorAll('[data-group]')) {
    button.setAttribute('aria-pressed',String(filter===button.dataset.group))
  }
  const list=grouped[filter]
  const end=Math.min(shown,list.length)
  $('summary').textContent=list.length ? 'Showing '+end+' of '+list.length+'. Verify the topic manually, even for matching pages.' :
    (grouped.All.length?'No entries in this group.':'No supported references found. Check the format and make sure you can select the text.')
  $('rows').replaceChildren()
  for (const row of list.slice(0,end)) {
    const card=node('article','',$('rows'))
    card.className=row.group
    const line=node('div','',card)
    line.className='row'
    node('h3','PDF '+row.source+' · '+row.label,line)
    node('strong',row.reason,line)
    node('p',row.context,card)
    for (const detail of detailsFor(row)) node('small',detail,card)
  }
  $('more').hidden=end>=list.length
}
function classify(reset=false) {
  if(!report || !$('offset').checkValidity())return
  const offset=Number($('offset').value)
  grouped={Review:[],Unlinked:[],Match:[],All:[]}
  for(const r of report.rows) {
    const [group,reason,expected]=verdict(r,report.count,offset)
    const row={...r,group,reason,expected}
    grouped[group].push(row)
    grouped.All.push(row)
  }
  if(reset) filter=grouped.Review.length?'Review':'All'
  $('filters').replaceChildren()
  for(const [name,list] of Object.entries(grouped)) {
    const b=node('button',name+' '+list.length,$('filters'))
    b.dataset.group=name
    b.onclick=()=>{filter=name; shown=40;render()}
  }
  if(grouped.All.length) {
    const b=node('button','Save all as text',$('filters'))
    b.id='save'
    b.onclick=download
  }
  shown=40
  render()
}
function clear(){
  report=grouped=null
  $('results').hidden=$('clear').hidden=true
  $('rows').replaceChildren()
  $('filters').replaceChildren()
  $('info').textContent=$('summary').textContent=''
  $('file').value=''
  $('status').textContent=blank
  $('offset').value=0
}
async function run(file) {
  clear()
  if(file?.size>100*1024*1024){$('status').textContent='Choose a file up to 100 MiB.';return}
  $('demo').disabled=$('pick').disabled=true
  $('status').textContent='Opening PDF…'
  try {
    report=await scan(file?new Uint8Array(await file.arrayBuffer()):decode('__EXAMPLE__'))
    const {rows,count,unreadable}=report
    $('status').textContent=file?'Checked on this device. Your PDF has not been changed.':'Sample · The Lamp House. One link says page 3 but opens page 4.'
    $('info').textContent=count+' PDF pages · '+rows.length+' references found.'+
      (unreadable.length?' '+unreadable.length+' pages had no readable text.':'')
    $('results').hidden=$('clear').hidden=false
    classify(true)
  } catch(e) {
    if(!$('status').textContent.includes('password')) $('status').textContent=e instanceof RangeError ?
      'Try a smaller PDF with 500 pages or fewer.' :
      'Could not read the file. Try an unprotected text PDF in an up-to-date Chromium browser.'
  } finally {
    $('demo').disabled=$('pick').disabled=false
  }
}
$('offset').required=true
$('offset').oninput=()=>{
  if(!$('offset').checkValidity()) {
    $('summary').textContent='Enter a whole number between −9999 and 499.'
    $('rows').replaceChildren()
    $('filters').replaceChildren()
    $('more').hidden=true
  }else classify()
}
$('demo').onclick=()=>run(null)
$('pick').onclick=()=>$('file').click()
$('file').onchange=()=>{const file=$('file').files[0]; if(file) run(file)}
$('clear').onclick=()=>{clear(); $('pick').focus()}
$('more').onclick=()=>{shown+=40;render()}
document.querySelector('a[href="#licenses"]').onclick=()=>$('licenses').open=true
