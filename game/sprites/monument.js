'use strict'

// Stone steps, flower garlands and the fountain share the contact ellipse of the sculpted plinth.
function pedestal(radius,wreath,fountain) {
  const rim=gradient(-radius,0,radius,0,'#806653','#ffecba','#be9674','#61473d')
  oval(12,6,radius*1.07,radius*.45,'#3f2a245c',null)
  oval(0,0,radius,radius*.49,rim,ink,1.8)
  oval(0,-6,radius,radius*.49,'#ecd8b7','#523526',1.8)
  oval(0,-6,radius-4,radius*.49-3,fountain?'#52bfc3':'#ad8966','#826441',1.3)
  for(let i=0;i<20;i++) {
    const a=i*Math.PI/10,x=Math.cos(a),y=Math.sin(a)*.49
    line([(radius-4)*x,-6+(radius-4)*y,radius*x,-6+radius*y],'#846245',1)
    if(y>=0) line([radius*x,-6+radius*y,radius*x,radius*y],'#654734',1)
  }
  if(!wreath) return
  for(let i=0;i<26;i++) {
    const a=i*Math.PI/13,x=Math.cos(a)*(radius-4),y=Math.sin(a)*.49*(radius-4)-6
    local(x,y,()=>{
      ctx.rotate(a*3)
      oval(0,2,7,3.8,'#38572c','#213827',1)
      oval(-3,-2,5,2.4,'#86a53e','#274628',.8)
      for(let j=0;j<5;j++) {
        ctx.rotate(2*Math.PI/5)
        dot(0,-3,2.45,i%3?'#da3327':'#fff4bf',i%3?'#8f221d':'#ce8447',.7)
      }
      dot(0,0,1.95,'#ffd43f',null)
    })
  }
}

// Coins follow two ballistic arcs into the basin. These are ornaments and create no bookings.
function coinFountain(t,radius) {
  for(const sign of [-1,1]) {
    const a=sign*radius
    for(let i=0;i<17;i++) {
      const f=(t*.84+i/17)%1
      const x=a*(.42+.45*f),y=-19-237*f*(1-f)+f*16
      line([x,y,x+.72*sign,y-4*(1-2*f)],'#c6fbffbd',2)
      if(i%2) oval(x,y,3.4,1+2*Math.abs(Math.cos(t*7+i)),gold[0],'#b8792a',1)
    }
    for(let i=0;i<3;i++) {
      const f=(t*2+i/3)%1
      oval(a*.82,-5,1+6*f,1+2*f,null,'rgba(250,255,255,'+(1-f)+')',1.2)
    }
  }
}

function unveiling(t,h) {
  const colors=['#ffc32b','#e43528','#fff7cc','#23b2b5']
  for(let i=0;i<54;i++) {
    const age=t-(i%3)*1.6-(i%7)*.09
    if(age<0||age>2.65) continue
    const f=age/2.65
    const x=(i%2?1:-1)*(29+f*(46*Math.cos(i*3.1)+29))+6*Math.sin(i+age*6)
    const y=-4*f*(1-f)*(h+44+38*Math.sin(i*1.34))
    local(x,y,()=>{
      ctx.globalAlpha=Math.min(1,4*(1-f))
      ctx.rotate(i+7*age)
      rect(-3,-1.4,6,2.8,colors[i%4],ink,.55)
    })
  }
}

function monument(s,gift,x,y,tier,target='office',scale=1) {
  // A flower bed marks the reserved square before the first collection.
  if(!gift) {
    at(x,y,0,()=>cached('tribute-flowers',-39,-30,82,57,()=>pedestal(26,true,false),2.5))
    hitBox('office',x,y,-.15,55,34,'Ehrenplatz am Werkstor','Direktion')
    return
  }
  const {width,art}=gift
  const img=assets[art]
  if(!img.naturalWidth) return
  const h=width*img.naturalHeight/img.naturalWidth
  const r=width*.44+(tier>=16?7:0)+(tier===18?10:0)
  const t=motionTime(s)
  const age=s.time-s.month*MONTH
  const newGift=target==='office'&&s.news[0].tribute===art&&age>=0
  const building=newGift&&age<8
  at(x,y,0,()=>{
    ctx.scale(scale,scale)
    cached('plinth-'+art+'-'+Math.max(15,tier),-r-3,-r*.55-12,2*r+28,r*1.15+24,
      ()=>pedestal(r,tier>=16,tier===18),2.5)
    oval(0,-7,width*.365,width*.15,'#2c232581',null)
    const show=()=>local(0,-8,()=>sprite(art,0,0,width,.91))
    if(building) {
      assemblePart({x:-.5,y:-.5,w:1,d:1,height:h/unit},age/8,show)
      craftsperson(t,.4,.91,0,1,false)
      workSign(0,0,h/unit+.3,age/8,tr(gift.name))
      return
    }
    show()

    // Fine engraving follows the brass oval on each individual artwork.
    const [u,v]=art==='chef-stein'?[-.1,0]:art==='chef-kupfer'?[-.105,-.011]:[-.045,-.019]
    ctx.font='900 '+Math.round(width*.066)+'px Georgia,serif'
    ctx.textAlign='center'
    ctx.fillStyle='#653a14'
    ctx.fillText(tr('CHEF'),u*width,-8+v*h+width*.022,width*.174)
    if(art!=='chef-stein') glint(width*.087,-8-h*.873,t)
    if(art==='chef-gold') glint(-width*.322,-8-h*.872,t+1.6)
    if(tier===18) coinFountain(t,r)

    // The scaffold follows the building schedule. Confetti falls at its usual speed.
    const elapsed=motionSeconds(age-8)
    if(newGift&&elapsed<6.5) unveiling(elapsed,h)
  })
  hitBox(target,x,y,-r*.45*scale/unit,width*.73*scale,(h*.93+r*.45+8)*scale,gift.name,'Gestiftet von der Belegschaft')
}
