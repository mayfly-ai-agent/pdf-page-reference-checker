async page=>{
  const root = 'REPLACE_FILE_URL'
  const assert = (ok,reason)=>{if(!ok)throw new Error(reason)}
  const errors=[], requests=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('request',req=>{if(/^https?:/.test(req.url())) requests.push(req.url())})
  page.setDefaultTimeout(10000)
  await page.setViewportSize({width:360,height:720})
  await page.goto(root)
  const at=s=>page.locator(s)
  const body=()=>at('#results').innerText()
  const check=async (s)=>assert((await body()).includes(s),'Missing '+s)
  const select=async name=>{
    await at('#file').setInputFiles('test-output/'+name+'.pdf')
    await at('#pick').waitFor({state:'visible'})
    await page.waitForFunction(()=>!document.querySelector('#pick').disabled)
  }
  await at('#demo').click()
  await at('#results').waitFor()
  for(const s of ['Review 3','Unlinked 1','Match 2','Outside PDF','Placeholder','Opens PDF page 4 · The last boat']) await check(s)
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=360),'mobile overflow')
  await at('[data-group=Match]').click()
  assert(await at('article').count()===2,'match count')
  const [file]=await Promise.all([page.waitForEvent('download'),at('#save').click()])
  await file.saveAs('test-output/data.txt')
  await at('#clear').click()
  assert(!await at('#results').isVisible() && !(await at('#rows').textContent()), 'clear')
  const paper=await page.context().newPage()
  await paper.setContent(`<style>section{break-before:page}</style>
  <section>Cover</section><section id="one">Page one. Read about the harbour on <a href="#two">page 2</a>.
  <br> Review <a href="#four">p. 3</a> and check <a href="#one">p. 1</a>.
  <br>Also see page 86. And page XX.<br><a href="https://example.com/">see page 4</a></section>
  <section id="two">Harbour</section><section id="three">Market</section><section id="four">Docks</section>`)
  await paper.pdf({path:'test-output/offset.pdf'})
  await select('offset')
  await at('#offset').fill('1')
  await at('[data-group=All]').click()
  for(const s of ['Review 4','Match 2','Expected PDF page 4 · Market','Opens PDF page 5 · Docks','Other or unresolved link']) await check(s)
  await at('#offset').fill('')
  await check('Enter a whole number')
  await at('#offset').fill('1')
  await check('Match 2')
  await paper.setContent('<style>section{break-before:page}</style>'+Array.from({length:500},(_,i)=>'<section id="p'+i+'"><a href="#p'+i+'">page '+(i+1)+'</a></section>').join(''))
  await paper.pdf({path:'test-output/large.pdf'})
  await select('large')
  await check('Match 500')
  await at('#more').click()
  assert(await at('article').count()===80,'pagination')
  await paper.setContent('<h1>Introduction</h1>')
  await paper.pdf({path:'test-output/plain.pdf'})
  await select('plain')
  await check('No supported references')
  await paper.close()
  await select('broken')
  assert((await at('#status').innerText()).includes('Could not read'), 'malformed PDF')
  assert(!errors.length && !requests.length,'console or network')
  return 'Browser checks passed'
}
