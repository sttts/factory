'use strict'

// A square projects to an 83.138 × 48 diamond. Height has the same unit length as a ground axis.
const unit = 48
const dx = unit * Math.sqrt(3) / 2
const dy = unit / 2
const ink = '#172d38'
const steel = ['#e7efec','#a6bbc3','#677e8b']
const darkSteel = ['#758c91','#405665','#263c4b']
const gold = ['#ffed86','#ffb526','#d77920']
const wood = ['#ffdc92','#d99851','#ab5e38']
const red = ['#ff8250','#e53730','#a52229']
const green = ['#b3dc7d','#66ac69','#337862']
const brick = ['#f6b688','#ed9662','#bb5e43']
let ctx
function iso(x,y,z=0) { return [(x-y)*dx, (x+y)*dy-z*unit] }
function unproject(u,v) { return [(v/dy+u/dx)/2, (v/dy-u/dx)/2] }

function setup(context) {
  ctx = context
  ctx.lineJoin = ctx.lineCap = 'round'
}

function local(x,y,fn) {
  ctx.save()
  ctx.translate(x,y)
  fn()
  ctx.restore()
}

function at(x,y,z,fn) { local(...iso(x,y,z),fn) }

// Map the local drawing surface onto a vertical wall or a horizontal tile.
function face(x,y,z,sign,fn) {
  at(x,y,z,() => {
    ctx.transform(dx/unit,sign*.5,0,1,0,0)
    fn()
  })
}

function floor(x,y,z,fn) {
  at(x,y,z,() => {
    ctx.transform(dx/unit,.5,-dx/unit,.5,0,0)
    fn()
  })
}

function paint(fill,edge,width) {
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (edge) {
    ctx.lineWidth = width
    ctx.strokeStyle = edge
    ctx.stroke()
  }
}

function path(points) {
  ctx.beginPath()
  ctx.moveTo(points[0],points[1])
  for (let i=2;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1])
}

function poly(points,fill,edge=ink,width=1.6) {
  path(points)
  ctx.closePath()
  paint(fill,edge,width)
}

function line(points,color=ink,width=1.6) {
  path(points)
  paint(null,color,width)
}

function rect(x,y,w,h,fill,edge=ink,width=1.5,r=0) {
  ctx.beginPath()
  if (r) ctx.roundRect(x,y,w,h,r)
  else ctx.rect(x,y,w,h)
  paint(fill,edge,width)
}

function oval(x,y,rx,ry,fill,edge=ink,width=1.6) {
  ctx.beginPath()
  ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI)
  paint(fill,edge,width)
}

function dot(x,y,r,fill,edge=ink,width=1.5) { oval(x,y,r,r,fill,edge,width) }

function gradient(x1,y1,x2,y2,...colors) {
  const g = ctx.createLinearGradient(x1,y1,x2,y2)
  colors.forEach((c,i) => g.addColorStop(i / (colors.length-1),c))
  return g
}

function tile(x,y,z,w,d,color,edge=ink,width=1.35) {
  poly([...iso(x,y,z),...iso(x+w,y,z),...iso(x+w,y+d,z),...iso(x,y+d,z)],color,edge,width)
}

function block(x,y,z,w,d,h,colors,edge=ink,width=1.35) {
  const [u,v] = iso(x+w,y+d,z)
  const l = w*dx, r = d*dx, t = h*unit, a = w*dy, b = d*dy
  poly([u,v,u-l,v-a,u-l,v-a-t,u,v-t],colors[1],edge,width)
  poly([u,v,u+r,v-b,u+r,v-b-t,u,v-t],colors[2],edge,width)
  tile(x,y,z+h,w,d,colors[0],edge,width)
}

function randomStream(seed) {
  return () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0
    return seed / 4294967296
  }
}

// Visiting every factory must leave room for the current view. Count the pixels of the cached canvases.
const touchGraphics=typeof window!=='undefined'&&matchMedia('(pointer:coarse)').matches
const compactGraphics=typeof window!=='undefined'&&(touchGraphics||navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4)
class SpriteCache extends Map {
  pixels=0
  limit=(compactGraphics?12:16)*1024*1024

  get(key) {
    const canvas=super.get(key)
    if(canvas) {
      super.delete(key)
      super.set(key,canvas)
    }
    return canvas
  }
  set(key,canvas) {
    const size=canvas.width*canvas.height
    if(size>this.limit) return this
    if(this.has(key)) this.delete(key)
    while(this.pixels+size>this.limit) this.delete(this.keys().next().value)
    this.pixels+=size
    return super.set(key,canvas)
  }
  delete(key) {
    const canvas=super.get(key)
    if(!canvas) return false
    this.pixels-=canvas.width*canvas.height
    canvas.width=0
    return super.delete(key)
  }
  clear() {
    for(const key of this.keys()) this.delete(key)
  }
}
const layers=new SpriteCache()
function cached(id,left,top,w,h,draw,scale=1.5) {
  // Keep the visible set in memory when the first neighbouring halls enter the frame.
  // Stable resolution bands let adjacent zoom steps reuse the same canvases.
  if(ctx.canvas===world&&camera.zoom<1.8&&w*h*scale*scale>85000) {
    const wide=camera.zoom<.65||camera.zoom<1.15&&(compactGraphics||reduceEffects)
    const limit=wide?.75:compactGraphics||camera.zoom<1.15?1:1.25
    if(scale>limit) {
      id=limit+':'+id
      scale=limit
    }
  } else if(compactGraphics&&w*h>120000) scale=Math.min(1,scale)
  let img = layers.get(id)
  if (!img) {
    const target = ctx
    img = document.createElement('canvas')
    img.width = Math.ceil(w*scale)
    img.height = Math.ceil(h*scale)
    setup(img.getContext('2d'))
    ctx.scale(scale,scale)
    ctx.translate(-left,-top)
    draw()
    setup(target)
    layers.set(id,img)
  }
  ctx.drawImage(img,left,top,w,h)
}

function shade(x,y,w,d) {
  tile(x+.05,y+.03,0,w+.12,d+.12,'#29335031',null)
  tile(x+.22,y+.07,0,w+.16,d+.05,'#29335021',null)
}

function pipe(points,r=4) {
  line(points,ink,r*2+2)
  line(points,'#718190',r*2)
  const hi = points.map(n=>n-r*.34)
  line(hi,'#d7e5df',r)
  line(hi,'#fffada',r*.3)
}
