'use strict'
const $ = (selector, root = document) => root.querySelector(selector)
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)]
const rtl = document.documentElement.dir === 'rtl'
const menu = $('#nav'), toggle = $('#toggle'), lang = $('#language'), list = $('#languages')
const slides = $$('.slide'), dots = $$('.dot'), games = $$('dialog')
let current = 0
function showLanguage(open) {
  list.hidden = !open
  lang.setAttribute('aria-expanded', open)
}
function showMenu(open) {
  menu.classList.toggle('open', open)
  toggle.setAttribute('aria-expanded', open)
}
lang.addEventListener('click', () => {showMenu(false);showLanguage(list.hidden)})
toggle.addEventListener('click', () => {showLanguage(false);showMenu(!menu.classList.contains('open'))})
document.addEventListener('click', event => {
  if (!event.target.closest('.switcher')) showLanguage(false)
  if (!event.target.closest('#toggle')) showMenu(false)
})
document.addEventListener('focusin', event => {
  if (!event.target.closest('.switcher')) showLanguage(false)
  if (!event.target.closest('#nav,#toggle')) showMenu(false)
})
const sectionLinks = $$('nav a')
const positions = sectionLinks.map(a=>$(a.hash))
function highlight() {
  const end = window.innerHeight + scrollY >= document.documentElement.scrollHeight-4
  const active = end ? 2 : Math.max(0,positions.findLastIndex(section=>section.getBoundingClientRect().top<=window.innerHeight*.36))
  sectionLinks.forEach((a,i)=>{
    if (i===active) a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  })
}
window.addEventListener('scroll',highlight,{passive:true})
window.addEventListener('resize',highlight)
window.addEventListener('pageshow',()=>{showLanguage(false);showMenu(false);highlight()})
highlight()
function feature(n){
  current=(n+slides.length)%slides.length
  slides.forEach((el,i)=>{
    el.hidden=i!==current
    el.classList.toggle('showing',i===current)
    dots[i].setAttribute('aria-pressed',i===current)
  })
}
function controls(el,step){
  $('.previous',el).addEventListener('click',()=>step(-1))
  $('.next',el).addEventListener('click',()=>step(1))
  let point
  el.addEventListener('pointerdown',e=>{point=e.isPrimary?[e.clientX,e.clientY]:null})
  el.addEventListener('pointercancel',()=>point=null)
  el.addEventListener('pointerup',e=>{
    if(!point)return
    const dx=e.clientX-point[0],dy=e.clientY-point[1]
    point=null
    if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.6){
      step((rtl?1:-1)*Math.sign(dx))
    }
  })
}
controls($('.hero'),d=>feature(current+d))
const albums = new Map()
for(const dialog of games){
  const area=$('.gallery',dialog)
  if(!area) continue
  const thumbs=$$('.thumb',area), frame=$('.frame',area)
  let photo=0
  function select(index){
    photo=(index+thumbs.length)%thumbs.length
    const source=$('img',thumbs[photo])
    frame.src=source.src
    frame.alt=source.alt
    thumbs.forEach((btn,i)=>btn.setAttribute('aria-pressed',i===photo))
  }
  const step = delta=>select(photo+delta)
  albums.set(dialog,{select,step})
  controls($('.viewer',area),step)
  thumbs.forEach((el,i)=>el.addEventListener('click',()=>select(i)))
}
dots.forEach((el,i)=>el.addEventListener('click',()=>feature(i)))

$$('[data-game]').forEach(btn=>btn.addEventListener('click',()=>{
  const dialog=games[Number(btn.dataset.game)]
  albums.get(dialog)?.select(0)
  dialog.showModal()
  dialog.scrollTop=0
}))
games.forEach(dialog=>{
  $('.close',dialog).addEventListener('click',()=>dialog.close())
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(!list.hidden){showLanguage(false);lang.focus()}
    else if(menu.classList.contains('open')){showMenu(false);toggle.focus()}
    return
  }
  if(e.key==='ArrowDown' && e.target===lang){
    e.preventDefault();showLanguage(true);$('a',list).focus();return
  }
  if(list.contains(e.target) && ['ArrowDown','ArrowUp'].includes(e.key)){
    e.preventDefault()
    const options=$$('a',list)
    options[(options.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+options.length)%options.length].focus()
    return
  }
  if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowRight','ArrowLeft'].includes(e.key))return
  const step=(e.key==='ArrowRight'?1:-1)*(rtl?-1:1)
  const album=albums.get(games.find(x=>x.open))
  if(album){e.preventDefault();album.step(step)}
  else if(!games.some(x=>x.open) && list.hidden && !menu.classList.contains('open') && $('.hero').getBoundingClientRect().bottom>window.innerHeight*.4){
    e.preventDefault()
    const focus=e.target.closest('.promo,.pagination')
    feature(current+step)
    if(focus)dots[current].focus({preventScroll:true})
  }
})
// Keep the selected game or section when switching to another localized page.
$$('[data-locale]').forEach(option=>option.addEventListener('click',()=>{
  const url = new URL(option.href)
  if(url.protocol==="file:" && url.pathname.endsWith("/"))url.pathname+="index.html"
  if(current)url.searchParams.set('game', ['alvaro-land','alvaro-land-2','canine-clash'][current])
  if(location.hash && positions.some(x=>'#'+x.id===location.hash))url.hash=location.hash
  option.href=url.href
}))
const initial=['alvaro-land','alvaro-land-2','canine-clash'].indexOf(new URLSearchParams(location.search).get('game'))
if(initial>0)feature(initial)

