// Orthographic construction guide for the cookie tin works. Each world axis has a projected unit of 48.
const unit = 48
const dx = unit * Math.sqrt(3) / 2
const dy = unit / 2
const point = (x, y, z = 0) => [832 + dx * (x - y), 212 + dy * (x + y) - z * unit]
const svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="1664" height="936" viewBox="0 0 1664 936">']
function polygon(points, color, edge = '#2c3334', thickness = 1.5) {
  const shape = points.map(p => point(...p).map(n => n.toFixed(3)).join(',')).join(' ')
  svg.push('<polygon points="' + shape + '" fill="' + color + '" stroke="' + edge + '" stroke-linejoin="round" stroke-width="' + thickness + '"/>')
}
function tile(x,y,z,w,d,color,edge,weight) {
  polygon([[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],color,edge,weight)
}
function box(x,y,z,w,d,h,top,light,dark,edge,weight) {
  polygon([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],light,edge,weight)
  polygon([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],dark,edge,weight)
  tile(x,y,z+h,w,d,top,edge,weight)
}
function disc(x,y,z,rx,ry,color) {
  const [u,v] = point(x,y,z)
  svg.push('<ellipse cx="'+u+'" cy="'+v+'" rx="'+rx+'" ry="'+ry+'" fill="'+color+'" stroke="#2b3030" stroke-width="1.5"/>')
}
const brick = ['#e7b384','#bc6447','#884735']
const metal = ['#879999','#536665','#37474b']
const glass = ['#d3e6e2','#add4d4','#739aa3']
const timber = ['#e2af6f','#b47a44','#865337']
const red = ['#ff6f4a','#d33e2c','#993c2e']
const brass = ['#ffdb6c','#efa627','#bd6e1d']
const enamel = ['#87b394','#54805e','#376251']
const tin = ['#edf0e3','#adbbba','#75878c']

// A continuous tile grid runs under all plots, buildings, yards and roads.
for(let x=-18;x<28;x++) for(let y=-18;y<28;y++) {
  const [u,v] = point(x,y)
  if (u < -50 || u > 1714 || v < -60 || v > 946) continue
  const road = (y>=15 && y<18) || (x>=16 && x<19)
  const indoor = x>=0 && x<13 && y>=0 && y<10
  const apron = x>=-6 && x<16 && y>=-1 && y<15
  const odd = (x+y)%2
  const color = road ? '#656c70' : indoor ? (odd ? '#d4c7aa' : '#dbcfb3') : apron ? (odd ? '#bcb1a0' : '#c8bca7') : (odd ? '#97a956' : '#a4b35e')
  tile(x,y,0,1,1,color,road ? '#4f575e' : indoor ? '#847b6d' : apron ? '#827d72' : '#738446',1.25)
  if (y===16 && x%2===0 && (x<16||x>18)) tile(x,y+.44,.01,1,.12,'#fcf2cf','none')
  if (x===17 && y%2===0 && (y<15||y>17)) tile(x+.44,y,.01,.12,1,'#fcf2cf','none')
}

// A timber yard, chimney and spare plot behind the works.
for(let i=0;i<4;i++) for(let j=0;j<2;j++) {
  box(i-5,j+4,0,.94,.94,1+(i%2)*.4,...timber)
}
box(-3,1,0,1,1,2.1,...brick)
box(-3.06,.94,2.08,1.12,1.12,.16,...metal)
tile(-2.87,1.13,2.25,.74,.74,'#343439')
for(let i=0;i<7;i++) {
  box(3+i,-4,0,.1,.1,.5,...timber)
  box(3+i,-4,.32,1,.04,.05,...timber)
}

// The two back walls share a vertex. Mullions, lintels and floor edges use the same axes.
box(0,0,0,.18,10,3,...brick)
box(0,0,0,13,.18,3,...brick)
for(let i=0;i<10;i+=2) {
  box(.18,i+.26,1.08,.04,1.48,1.6,...glass)
  box(.22,i+.965,1.08,.03,.07,1.6,...metal)
  box(.22,i+.26,1.85,.03,1.48,.06,...metal)
}
for(let i=0;i<12;i+=2) {
  box(i+.26,.18,1.08,1.48,.04,1.6,...glass)
  box(i+.965,.22,1.08,.07,.03,1.6,...metal)
  box(i+.26,.22,1.85,1.48,.03,.06,...metal)
}
box(0,0,3,.22,10,.08,...metal)
box(0,0,3,13,.22,.08,...metal)

// One elevated glass office, a short stair and racks of finished tins.
for(const x of [6,8.85]) for(const y of [.25,2.65]) box(x,y,0,.14,.14,2,...metal)
box(6,.2,2,3,2.6,.18,...metal)
box(6,.2,2.18,3,2.6,1.54,...glass)
for(let x=6;x<9.01;x+=.75) box(x,2.8,2.18,.05,.04,1.54,...metal)
for(let y=.2;y<2.81;y+=.65) box(9,y,2.18,.05,.04,1.54,...metal)
box(5.9,.1,3.72,3.2,2.8,.12,...metal)
for(let i=0;i<9;i++) box(9.06,.4+i*.35,0,.95,.35,2.18-i*.234,...metal)
for(let level=0;level<3;level++) {
  box(10.3,.3,level*.7,2.55,1,.1,...timber)
  for(let i=0;i<6;i++) box(10.4+i*.4,.65,level*.7+.1,.33,.53,.46,...red)
}

// Isometric press modules occupy two by two tiles. Leave space for an operator on the aisle.
function press(x,y) {
  tile(x,y,.01,2,2,'#b4ae95','#f9be2e',4)
  box(x+.16,y+.14,0,1.6,1.72,.22,...metal)
  box(x+.25,y+.22,.22,1.3,1.52,.62,...enamel)
  box(x+.25,y+.22,.84,.42,1.52,1.04,...enamel)
  box(x+.66,y+.52,1.46,.74,.85,.39,...tin)
  box(x+.25,y+.22,1.85,1.32,1.52,.56,...enamel)
  box(x+.55,y+.49,2.41,.7,1,.18,...enamel)
  box(x+1.57,y+.37,.84,.12,1.2,.09,...brass)
  box(x+1.57,y+.37,.84,.12,.08,.54,...brass)
  box(x+1.57,y+1.49,.84,.12,.08,.54,...brass)
  disc(x+1.06,y+.15,1.93,19,25,'#d49524')
  disc(x+1.06,y+.15,1.93,10,15,'#375d4a')
}
function worker(x,y,cap='#254467',shirt='#516c88') {
  disc(x,y,0,14,7,'#8c8370')
  for(const a of [-.09,.09]) box(x+a-.06,y-.07,0,.13,.15,.57,...metal)
  box(x-.17,y-.14,.54,.34,.28,.54,shirt,shirt,shirt)
  disc(x,y,1.26,10,11,'#e5af7e')
  disc(x,y,1.43,11,5,cap)
}
press(1,3)
worker(3.43,4,'#b83826')
press(1,6)
worker(3.4,7)
box(5,.22,0,.2,4.78,1.8,...brick)
box(5,5,1.8,.2,2,.22,...metal)
box(5,7,0,.2,2,1.8,...brick)
worker(5.38,5.48,'#713620','#b18458')
worker(5.48,6.28)
box(3.5,5.42,.22,1,1,.16,...timber)
for(let i=0;i<6;i++) disc(4,5.96,.4+i*.075,16,8,'#cccfd0')
for(const x of [7,10]) {
  box(x,5,0,2,1,.8,...timber)
  for(let i=0;i<3;i++) {
    disc(x+.4+i*.59,5.5,.9,12,8,'#b22613')
    disc(x+.4+i*.59,5.5,1,12,7,'#fae4a0')
  }
  worker(x+.7,6.46)
}
for(let i=0;i<3;i++) box(10+i,8,0,.95,.95,.8,...timber)

// A red truck at the dock and the forklift use the same tile pitch as the building.
box(2,10.2,.24,1.65,3.5,.3,...metal)
box(2,10.2,.54,1.65,2.3,1.38,...timber)
box(2,12.5,.54,1.65,1.2,.71,...red)
box(2.06,12.54,1.25,1.53,.91,.53,...glass)
box(2,12.5,1.78,1.65,1.04,.1,...red)
for(const y of [10.65,13.16]) disc(3.64,y,.36,13,16,'#333539')
box(5.5,11,.17,1.15,1.6,.57,...brass)
for(const x of [5.55,6.48]) box(x,11,.74,.1,.17,1,...metal)
box(5.5,11,1.74,1.15,1.1,.09,...brass)
for(const y of [11.25,12.3]) disc(6.65,y,.26,9,11,'#333539')
worker(8,11)
worker(-.7,11,'#84552c','#7a6350')
svg.push('</svg>')
console.log(svg.join('\n'))
