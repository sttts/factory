'use strict'

// Synthesise short sounds on actual state transitions. Silence is the default until the user opts in.
let audio=null
let audible=false
let previousSound=null

function toggleSound() {
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio) return announce(state,'Dieser Browser unterstützt keine Tonausgabe.')
  if(!audio) audio=new Audio()
  audible=!audible
  if(audible) audio.resume()
  else audio.suspend()
  const button=document.querySelector('#audio')
  button.textContent=tr(audible?'Ton an':'Ton aus')
  button.setAttribute('aria-pressed',String(audible))
  button.classList.toggle('active',audible)
  if(audible) note(7,4,650,510,.09,.04)
}

function note(x,y,frequency,end,duration,level,shape='sine',delay=0) {
  if(!audible||document.hidden) return
  const [u,v]=iso(x,y)
  const distance=Math.hypot(u-camera.u,v-camera.v)
  const volume=level*Math.min(1,camera.zoom)/(1+(distance*camera.zoom/480)**2)
  if(volume<.001) return
  const at=audio.currentTime+delay
  const osc=audio.createOscillator()
  const gain=audio.createGain()
  const pan=audio.createStereoPanner()
  osc.type=shape
  osc.frequency.setValueAtTime(frequency,at)
  osc.frequency.exponentialRampToValueAtTime(end,at+duration)
  gain.gain.setValueAtTime(.0001,at)
  gain.gain.exponentialRampToValueAtTime(volume,at+.005)
  gain.gain.exponentialRampToValueAtTime(.0001,at+duration)
  pan.pan.value=Math.max(-1,Math.min(1,(u-camera.u)*camera.scale*1.6/camera.width))
  osc.connect(gain).connect(pan).connect(audio.destination)
  osc.start(at)
  osc.stop(at+duration+.01)
}

function soundFrame(s) {
  if(!audible||!speed) return
  const previous=previousSound
  const time=motionTime(s),phases=s.presses.map(p=>motionPhase(p.phase))
  previousSound={time,phases,lift:s.lift.load,receipt:s.lastReceipt,ship:s.lastShipment,news:s.month}
  if(!previous||time<=previous.time||time-previous.time>1) return
  if(s.incident?.kind==='Stromausfall') {
    if(Math.floor(previous.time)<Math.floor(time)) note(3,0,1210,680,.075,.09,'triangle')
    return
  }
  for(const [i,p] of s.presses.entries()) {
    if(previous.phases[i]<.5&&phases[i]>=.5&&p.state==='Läuft') {
      note(p.x,p.y,139-i*23,36,.24,.14,'triangle')
      note(p.x,p.y,910+i*120,360,.11,.036,'square',.012)
      if(p.health<40) note(p.x,p.y,1343,616,.17,.028,'sawtooth',.09)
    }
  }
  if(s.lift.load&&!previous.lift) note(10,10,208,513,.36,.044,'triangle')
  if(s.lastReceipt!==previous.receipt||s.lastShipment!==previous.ship) {
    for(const f of [350,440]) note(2,12,f,f*.985,.36,.043,'square')
  }
  if(s.month!==previous.news) {
    note(7,2,740,740,.35,.046)
    note(7,2,970,970,.4,.04,'sine',.085)
  }
}

// Three short, high-passed noise envelopes mimic the rustling of newsprint.
function rustle() {
  if(!audible) return
  const noise=audio.createBuffer(1,Math.floor(audio.sampleRate*.32),audio.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++) {
    const t=i/data.length
    const amplitude=(.6+.4*Math.sin(t*18))*Math.sin(t*Math.PI)
    data[i]=(Math.random()*2-1)*amplitude*.055
  }
  const page=audio.createBufferSource()
  const tone=audio.createBiquadFilter()
  tone.type='highpass'
  tone.frequency.value=1630
  page.buffer=noise
  page.connect(tone).connect(audio.destination)
  page.start()
}
