const $ = id => document.getElementById(id)
const tabs = [...document.querySelectorAll('nav button')]
const form = document.querySelector('form')
const node = (tag, text, cls='') => {
  const el = document.createElement(tag)
  el.className = cls
  el.textContent = text
  return el
}
function link(text, video, seconds, cls) {
  const a = node('a', text, cls)
  a.href = 'https://www.bilibili.com/video/'+video.bv+'/?p='+video.page+'&t='+seconds
  a.target = '_blank'
  // Bilibili can show a missing-video page for GitHub Pages referrers.
  a.rel = 'noopener noreferrer'
  a.title = video.title+' · P'+video.page
  return a
}
function clock(t) {
  return [Math.floor(t/3600), Math.floor(t/60)%60, t%60].map(n=>String(n).padStart(2,'0')).join(':')
}
const photos = [
  ['shanghai','上海 · 收官现场','2026.09.26','5350333875229863','50% 15%'],
  ['stage','上海 · 舞台','2026.09.26','5350333875229863','50% 55%'],
  ['poster','上海 · 收官海报','2026.09.26','5335930531481081'],
  ['guangzhou','广州 · 生日特别场','2026.06.07','5303941376248073'],
  ['beijing','北京 · 演出海报','2026.04.25','5281505282890514'],
  ['changsha','长沙 · 首场排练','2025.12.06','5240880606744305','50% 35%']
]
photos.forEach(([photo,city,date,post,position],index)=>{
  const button=node('button','')
  button.title=city
  const thumb=node('img','')
  thumb.src=photo+'.jpg'
  thumb.alt=city
  thumb.style.objectPosition=position || 'center'
  button.append(thumb)
  $('gallery').append(button)
  button.onclick=()=>{
    for (const item of $('gallery').children) item.setAttribute('aria-pressed',item===button)
    $('scene').src=thumb.src
    $('scene').alt='易嘉爱 GIFT '+city
    $('scene').style.objectPosition=thumb.style.objectPosition
    $('hero').classList.toggle('poster',!position)
    $('credit').href='https://www.sina.cn/news/detail/'+post+'.html'
    $('credit').textContent='GIFT　'+city+'　 /　'+date+' ↗'
  }
  if (!index) button.click()
})
let rows = [], grouped = false, page = 1
const artists = new Set()
function render(reset=true) {
  if (reset) page = 1
  const words = $('query').value.trim().toLowerCase().split(/\s+/)
  const artist = $('artist').value.trim()
  const start = $('start').value, end = $('end').value
  const sort = $('sort').selectedIndex
  const matched = rows.filter(({v, singer, search}) =>
    (!start || v.day >= start) && (!end || v.day <= end) &&
    (artists.has(artist) ? singer === artist : singer.toLowerCase().includes(artist.toLowerCase())) &&
    words.every(w => search.includes(w)))
  matched.sort((a,b) => (sort===2 && a.name.localeCompare(b.name,'zh')) ||
    (sort===1 ? 1 : -1)*a.v.day.localeCompare(b.v.day) ||
    a.v.index-b.v.index || a.t-b.t)
  const groups = new Map()
  if (grouped) for (const r of matched) {
    if (!groups.has(r.v)) groups.set(r.v, [])
    groups.get(r.v).push(r)
  }
  const items = grouped ? [...groups.values()] : matched
  const size = grouped ? 5 : 40
  const total = Math.ceil(items.length/size)
  $('heading').textContent = grouped ? '直播回放' : '歌曲列表'
  $('count').textContent = (grouped ? groups.size+' 个分 P · ' : '') + matched.length.toLocaleString()+' 条'
  const list = $('list')
  list.replaceChildren()
  $('pages').replaceChildren()
  if (!total) {
    list.append(node('div',end && start>end ? '起始日期不能晚于结束日期' : '没有匹配的歌曲，试试其他关键词或重置筛选。','group'))
    return
  }
  const head = node('div','','row labels')
  for (const title of ['歌曲','歌手','专辑','直播日期','跳转播放'])
    head.append(node('div',title,title==='专辑'?'album':''))
  list.append(head)
  function add({v,t,name,singer,album}) {
    const row = node('div','','row')
    const date = node('small','')
    date.append(link(v.day,v,0))
    row.append(node('b',name),node('div',singer || '未知歌手'),node('div',album,'album'),date,link('▶ '+clock(t),v,t,'play'))
    list.append(row)
  }
  for (const item of items.slice((page-1)*size,page*size)) {
    if (!grouped) add(item)
    else {
      const v = item[0].v
      list.append(link(v.title+' · P'+v.page+' · '+item.length+' 条 ↗',v,0,'group'))
      item.forEach(add)
    }
  }
  for (const n of new Set([1,page-1,page,page+1,total].filter(n=>n>0 && n<=total))) {
    const btn = node('button',n,n===page?'active':'')
    btn.onclick = () => {
      page = n
      render(false)
      form.scrollIntoView()
    }
    $('pages').append(btn)
  }
}
tabs.forEach((tab,i)=>tab.onclick=()=>{
  grouped = Boolean(i)
  tabs.forEach(t=>t.classList.toggle('active',t===tab))
  $('sort').options[2].disabled = grouped
  if (grouped && $('sort').selectedIndex===2) $('sort').selectedIndex=0
  render()
})
form.oninput = ()=>render()
form.onsubmit = event=>event.preventDefault()
form.onreset = ()=>{ $('sort').selectedIndex=0; setTimeout(render,0) }
$('sort').onchange = ()=>render()
fetch('songs.json').then(response=>response.json()).then(videos=>{
  videos.forEach((v,index)=>{
    v.index = index
    for (const [t,name,singer,album] of v.songs) {
      if (singer) artists.add(singer)
      rows.push({v,t,name,singer,album,search:[name,singer,album,v.title,v.bv].join(' ').toLowerCase()})
    }
  })
  for (const artist of [...artists].sort(new Intl.Collator('zh').compare))
    $('artists').append(new Option(artist,artist))
  $('stats').replaceChildren(node('b',rows.length.toLocaleString()),' 条记录　',node('b',new Set(videos.map(v=>v.bv)).size),' 个视频',node('small','截至 '+videos.map(v=>v.day).sort().pop()))
  render()
}).catch(()=>{ $('stats').textContent='歌单加载失败，请刷新重试' })
