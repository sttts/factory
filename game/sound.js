'use strict'

// One mixer per tab, one preference for all companies in this browser.
const SoundContext=window.AudioContext||window.webkitAudioContext
const soundKey=slotKey('sound',null)
const volumeKey=slotKey('soundVolume',null)
let audio=null
let audible=false
let soundVolume=100
let soundReady
let master
let masterVolume
let distanceFilter
let soundScene=null
const soundBuffers=new Map()
const effects=new Set()
const lastCue=new Map()

// A piezo sounder settles onto its pitch after a short attack. Include the quiet
// part of the cycle so the audio clock keeps the cadence even at low frame rates.
function reversingSignal() {
  const rate=audio.sampleRate
  const buffer=audio.createBuffer(1,Math.round(rate*.86),rate)
  const data=buffer.getChannelData(0)
  for(let i=0;i<rate*.35;i++) {
    const t=i/rate
    const phase=2*Math.PI*(990*t+.72*(1-Math.exp(-t*45)))
    const envelope=(1-Math.exp(-t*380))*Math.exp(-Math.max(0,t-.26)*82)
    data[i]=envelope*(.58*Math.sin(phase)+.12*Math.sin(2*phase)+.06*Math.sin(3*phase))
  }
  loopBounds.set(buffer,{loopStart:0,loopEnd:buffer.duration})
  return buffer
}

// A vibrating diaphragm with a short attack, uneven harmonics and a decaying metal bell.
function forkliftHorn() {
  const hz=audio.sampleRate
  const buffer=audio.createBuffer(1,Math.floor(hz*.43),hz)
  const data=buffer.getChannelData(0)
  let phase=0
  for(let i=0;i<data.length;i++) {
    const t=i/hz
    phase+=2*Math.PI*(374-23*Math.exp(-t*80)-10*t)/hz
    const level=(1-Math.exp(-t*160))*Math.exp(-Math.max(0,t-.21)*30)
    const buzz=Math.tanh(2.6*Math.sin(phase)+.8*Math.sin(phase*2+.4))
    data[i]=level*(.34*buzz+.3*Math.sin(phase*2)+.18*Math.sin(phase*3.012)+.09*Math.sin(phase*5))
  }
  return buffer
}

// Three knuckles on a hollow panel. The sharp attack fades before the wood stops ringing.
function doorKnock() {
  const hz=audio.sampleRate,noise=randomStream(421)
  const buffer=audio.createBuffer(1,Math.ceil(hz*.72),hz)
  const data=buffer.getChannelData(0)
  for(const [start,gain,pitch] of [[0,.82,1],[.178,.97,.96],[.405,.78,1.04]]) {
    let tap=0
    for(let i=0;i<.3*hz;i++) {
      const t=i/hz,p=2*Math.PI*pitch*t
      tap+=.35*(2*noise()-1-tap)
      const oak=.46*Math.sin(165*p)*Math.exp(-24*t)+.32*Math.sin(357*p)*Math.exp(-38*t)
      const skin=.22*Math.sin(817*p)*Math.exp(-76*t)+tap*Math.exp(-105*t)
      data[Math.floor(hz*start)+i]+=gain*(1-Math.exp(-1800*t))*(oak+skin)
    }
  }
  return buffer
}

// A wooden handle lifts, lands on the desk and returns against a felt stop.
const stampDuration=.55
function deskStamp() {
  const hz=audio.sampleRate,noise=randomStream(1276)
  const buffer=audio.createBuffer(1,Math.round(hz*stampDuration),hz)
  const data=buffer.getChannelData(0),tau=2*Math.PI

  // Each partial rings for a different length of time.
  function strike(time,volume,root,attack,modes) {
    const start=Math.round(time*hz)
    for(const [ratio,strength,decay,phase=0] of modes) {
      const gain=volume*strength,frequency=tau*root*ratio
      const stop=start+Math.ceil(7.5*decay*hz)
      for(let i=start;i<stop;i++) {
        const t=(i-start)/hz
        data[i]+=gain*(1-Math.exp(-t/attack))*Math.exp(-t/decay)*Math.sin(frequency*t+phase)
      }
    }
  }

  // Filter the brief contact noise separately from the wood's pitched response.
  function contact(time,volume,cutoff,decay) {
    const start=Math.round(time*hz),stop=start+Math.ceil(7*decay*hz)
    const fast=1-Math.exp(-tau*cutoff/hz),slow=1-Math.exp(-tau*cutoff*.18/hz)
    let top=0,bottom=0
    for(let i=start;i<stop;i++) {
      const t=(i-start)/hz
      top+=fast*(2*noise()-1-top)
      bottom+=slow*(top-bottom)
      data[i]+=volume*(top-bottom)*(1-Math.exp(-t/.0012))*Math.exp(-t/decay)
    }
  }

  for(const [start,root,volume] of [[0,638,.65],[.129,440,1]]) {
    contact(start,1.3*volume,3400,.015)
    strike(start,volume,root,.0016,[
      [.47,.53,.045],[1,.93,.042],[1.48,.21,.026,.55],[2.79,.27,.019,1.4],[4.11,.16,.012]
    ])
  }
  contact(.171,.49,2110,.018)
  strike(.165,.30,205,.001,[[1,.67,.031],[1.89,.44,.024],[4.19,.33,.017]])

  // Let the desk reflect the dry impacts, then soften the peaks and the very end.
  const dry=data.slice()
  const reflections=[[.0132,.064],[.0185,-.05],[.0312,.052],[.0368,.04],
    [.0513,-.03],[.0677,.021],[.0751,-.018],[.099,.015]]
  for(const [time,gain] of reflections) {
    const delay=Math.round(time*hz)
    for(let i=delay;i<data.length;i++) data[i]+=gain*dry[i-delay]
  }
  for(let i=0;i<data.length;i++) {
    const tail=Math.min(1,(data.length-1-i)/(.046*hz))
    data[i]=.524*Math.tanh(data[i]*.95)*tail*tail*(3-2*tail)
  }
  return buffer
}

async function loadSounds() {
  master=audio.createDynamicsCompressor()
  master.threshold.value=-16
  master.knee.value=12
  master.ratio.value=5
  master.attack.value=.005
  master.release.value=.19
  masterVolume=audio.createGain()
  masterVolume.gain.value=soundVolume/100
  master.connect(masterVolume).connect(audio.destination)

  // Only sounds in the landscape lose treble at district scale. The till stays at the player's desk.
  distanceFilter=audio.createBiquadFilter()
  distanceFilter.type='lowpass'
  distanceFilter.Q.value=-2
  distanceFilter.connect(master)

  // Local files and the single-page build use the very same MP3 data, with no network requests.
  await Promise.all(Object.entries(recordings).map(async ([name,encoded])=>{
    try {
      const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
      soundBuffers.set(name,await audio.decodeAudioData(bytes.buffer))
    } catch(error) {
      console.warn('Cannot decode '+name,error)
    }
  }))
  if(!soundBuffers.size) announce(state,'Dieser Browser unterstützt keine Tonausgabe.')
  soundBuffers.set('reverse',reversingSignal())
  soundBuffers.set('forkHorn',forkliftHorn())
  soundBuffers.set('knock',doorKnock())
  soundBuffers.set('stamp',deskStamp())
}

function resumeSound(explicit=false) {
  if(!audible||document.hidden) return
  if(!audio) {
    // If the browser blocks creation at startup, retry on the next input.
    try { audio=new SoundContext() } catch { return }
    soundReady=loadSounds()
  }
  if(explicit===true||audio.state!=='running') audio.resume()
}

function setSound(enabled) {
  const waking=enabled&&!audible
  audible=enabled
  if(audible) resumeSound(waking)
  else if(audio) {
    stopSounds()
    audio.suspend()
  }
  if(masterVolume) masterVolume.gain.setTargetAtTime(soundVolume/100,audio.currentTime,.015)
  labelSound()
}

function rememberSound() {
  try {
    localStorage.setItem(volumeKey,soundVolume)
    localStorage.setItem(soundKey,audible?'on':'off')
  } catch { /* Keep the choice for this tab. */ }
}

function toggleSound() {
  if(!SoundContext) return announce(state,'Dieser Browser unterstützt keine Tonausgabe.')
  setSound(!audible)
  rememberSound()
  if(audible) soundReady?.then(buttonSound)
}

function installSound() {
  installSoundControls()
  if(!SoundContext) return
  const restore=()=>{
    const level=Number(readSlot('soundVolume',null))
    soundVolume=Number.isInteger(level)&&level>=1&&level<=100?level:100
    setSound(readSlot('sound',null)==='on')
  }
  restore()
  window.addEventListener('storage',event=>{
    if(event.key===soundKey||event.key===volumeKey||event.key===null) restore()
  })

  // A browser may keep a restored mixer suspended until the next tap, click or key press.
  for(const event of ['pointerdown','click','keydown']) window.addEventListener(event,resumeSound,true)
  window.addEventListener('focus',resumeSound)
}

function soundActive() {
  return audible&&focused&&!document.hidden&&audio?.state==='running'
}

// Some decoders retain MP3 padding. Crossfade just inside the recorded interval once per loop.
const loopBounds=new WeakMap()
function loopRegion(buffer) {
  if(loopBounds.has(buffer)) return loopBounds.get(buffer)
  const data=buffer.getChannelData(0),rate=buffer.sampleRate
  const start=Math.round(.05*rate),end=data.length-start
  const size=Math.round(.045*rate)
  for(let i=0;i<size;i++) {
    const f=i/size
    data[end-size+i]=data[end-size+i]*(1-f)+data[start+i]*f
  }
  const bounds={loopStart:(start+size)/rate,loopEnd:end/rate}
  loopBounds.set(buffer,bounds)
  return bounds
}

function playClip(name,level,pan,rate,kind) {
  const loop=kind==='loop',world=kind!=='ui'
  const source=audio.createBufferSource(),gain=audio.createGain(),stereo=audio.createStereoPanner()
  const buffer=soundBuffers.get(name)
  source.buffer=buffer
  source.playbackRate.value=rate
  stereo.pan.value=pan
  gain.gain.value=loop?0:level
  source.connect(gain).connect(stereo).connect(world?distanceFilter:master)
  const voice={name,world,source,gain:gain.gain,pan:stereo.pan,rate:source.playbackRate}
  if(loop) {
    Object.assign(source,loopRegion(buffer))
    source.loop=true

    // Motors start out of phase. Warning signals always begin with the first note.
    const offset=name==='siren'||name==='reverse'?0:Math.random()*(source.loopEnd-source.loopStart)
    source.start(0,source.loopStart+offset)
  } else {
    effects.add(voice)
    source.onended=()=>effects.delete(voice)
    source.start()
  }
  return voice
}

// Bundle simultaneous receipts and throttle impacts at fast-forward speed.
function cue(name,level,pan=0,rate=1,interval=.08,world=false) {
  if(!soundActive()||!soundBuffers.has(name)||level<.004) return
  const now=audio.currentTime
  if(now-lastCue.get(name)<interval||world&&effects.size>=10) return
  lastCue.set(name,now)
  return playClip(name,level,pan,rate,world?'impact':'ui')
}

// Orders and supplies share the same one-shot, even when both warnings arrive together.
function stampSound() {
  if(hasControl) cue('stamp',1,0,1,stampDuration)
}

function buttonSound() {cue('click',.17,0,.98+Math.random()*.06)}
function rustle(turn=0) {
  // A broadsheet opens with both hands. A single leaf turns faster, towards the binding.
  if(turn) cue('paper',.68,turn*.22,1.24,.09)
  else if(cue('paper',.85,-.22,.84,.18)) cue('paper',.46,.28,1.12,0)
}
function cashSound(s,christmas=false) {
  if(s!==state||!hasControl) return
  const till=cue('register',.73,0,christmas?1.08:1,christmas?0:.75)
  if(!till||!christmas) return

  // Two quick brass chimes answer the till. The mixer can stop both tails on mute or blur.
  for(const [offset,hz] of [[.11,880],[.25,1318.51]]) {
    const source=audio.createOscillator(),gain=audio.createGain()
    const start=audio.currentTime+offset
    source.frequency.value=hz
    gain.gain.setValueAtTime(0,start)
    gain.gain.linearRampToValueAtTime(.094,start+.008)
    gain.gain.exponentialRampToValueAtTime(.0001,start+.54)
    source.connect(gain).connect(master)
    const voice={name:'chime',source,world:false}
    effects.add(voice)
    source.onended=()=>effects.delete(voice)
    source.start(start)
    source.stop(start+.56)
  }
}

function fadeVoice(voice) {
  voice.gain.setTargetAtTime(0,audio.currentTime,.028)
  voice.source.stop(audio.currentTime+.14)
}

// Paused games may still turn a page or make a sale. Background tabs must be silent.
function stopScene() {
  if(!soundScene) return
  for(const voice of soundScene.loops.values()) fadeVoice(voice)
  for(const voice of effects) if(voice.world) fadeVoice(voice)
  soundScene=null
}

function stopSounds() {
  if(soundScene) for(const voice of soundScene.loops.values()) voice.source.stop()
  soundScene=null
  for(const voice of effects) voice.source.stop()
  effects.clear()
  lastCue.clear()
}
window.addEventListener('blur',stopSounds)
window.addEventListener('pagehide',stopSounds)
document.addEventListener('visibilitychange',()=>document.hidden?stopSounds():resumeSound())

// Project each emitter through the actual camera. The outer edge fades out as the player scrolls.
function soundAt([x,y,z=0]) {
  const [u,v]=iso(x,y,z)
  const left=(u-camera.u)*camera.scale*2/camera.width
  const down=(v-camera.v)*camera.scale*2/camera.height
  const edge=Math.max(Math.abs(left),Math.abs(down))
  const zoom=Math.min(1.13,.09+.64*camera.zoom)
  const gain=zoom*Math.max(0,Math.min(1,(1.18-edge)*3))/(1+.77*(left*left+down*down))
  return {gain,pan:Math.max(-.94,Math.min(.94,left*.83)),visible:edge<=1}
}

function impact(name,point,level,rate=1,interval=.08) {
  const {gain,pan}=soundAt(point)
  return cue(name,level*gain,pan,rate,interval,true)
}

function sustain(key,name,point,level,rate=1) {
  const {gain,pan}=soundAt(point)
  if(gain*level<.007||!soundBuffers.has(name)) return
  soundScene.sources.push({key,name,level:gain*level,pan,rate})
}

// Follow moving emitters without restarting a sample. Prefer existing voices in a close tie.
function mixScene(scene) {
  const {sources,loops}=scene
  const now=audio.currentTime
  if(scene.zoom!==camera.zoom) {
    scene.zoom=camera.zoom
    distanceFilter.frequency.setTargetAtTime(Math.min(18000,750+4300*scene.zoom**2),now,.09)
  }

  const priority=v=>v.level*(loops.has(v.key)?1.12:1)
  sources.sort((a,b)=>priority(b)-priority(a))
  sources.length=Math.min(sources.length,compactGraphics?8:12)
  for(const [key,voice] of loops) {
    if(!sources.some(v=>v.key===key&&v.name===voice.name)) {
      fadeVoice(voice)
      loops.delete(key)
    }
  }
  for(const target of sources) {
    const {key,name,level,pan,rate}=target
    if(!loops.has(key)) loops.set(key,playClip(name,level,pan,rate,'loop'))
    const voice=loops.get(key)

    // Stationary sources should not schedule redundant automation at every repaint.
    if(voice.target?.level!==level) voice.gain.setTargetAtTime(level,now,.047)
    if(voice.target?.pan!==pan) voice.pan.setTargetAtTime(pan,now,.06)
    if(voice.target?.rate!==rate) voice.rate.setTargetAtTime(rate,now,.11)
    voice.target=target
  }
  sources.length=0
}
