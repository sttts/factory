'use strict'

function streetMode(person) {
  return person.route<2?'Im Auto':person.route===2?'Mit dem Rad':
    person.route===7||person.route===8?'Mit dem E-Roller':'Zu Fuß'
}

function streetStory(person) {
  return streetTales[person.key%streetTales.length]
}

function streetTarget(person,x,y,z,w,h) {
  if(building||activeGroup||floorPlan||toolView) return
  hitBox('street',x,y,z,w,h,person.name+' · '+streetMode(person),streetStory(person)[0]).citizen=person
}

function streetPassenger(car,x,y,seconds,period) {
  const {lane,scooter}=car
  const rider=lane>=2?(scooter?scooter-1:cyclingEra(period)):undefined
  const serial=car.passenger??passengerNumber(car,seconds)

  // Keep the existing bicycle portrait and avoid sharing poll answers across parallel journeys.
  const passenger=lane>2?-3*serial-(lane-2):serial
  const person=streetResident(passenger,scooter?6+scooter:Math.min(2,lane),rider)
  if(lane>=2) {
    streetTarget(person,x,y,-.29,72,49)
    streetTarget(person,x,y,0,43,94)
    return
  }

  // Follow the slope of the body instead of covering the pavement with a single rectangle.
  for(const d of [-.84,0,.84]) streetTarget(person,x+(lane?0:d),y+(lane?d:0),-.4,68,d?65:84)
}

function streetPortrait(canvas,person) {
  const previous=ctx
  setup(canvas.getContext('2d'))
  try {
    if(person.rider!==undefined) {
      ctx.translate(99,190)
      ctx.scale(4,4)
      riderSprite(person.route===2?assets.radfahrer:assets.eroller,person.rider)
      return
    }
    ctx.translate(74,303)
    ctx.scale(4,4)
    pedestrian(person,1,0,1,false,true)
  } finally {
    setup(previous)
  }
}

const streetQuestions={
  brand:['Kennen Sie unsere Firma?','Firma bekannt'],
  goods:['Würden Sie das kaufen?','Kaufinteresse'],
  town:['Haben wir der Stadt geholfen?','Spende in Erinnerung']
}

function streetResult(s,id) {
  const rows=streetCounts(s,id)
  if(!rows.length) return id===s.product?'<small><b>Straßenumfrage</b> · <span>Klicke auf einen Passanten, ein Fahrrad oder ein Auto.</span></small>':''
  return '<section class="street-report"><b>Straßenumfrage</b> · <span>'+products[id].name+'</span>'+
    rows.map(({topic,count,yes})=>row(streetQuestions[topic][1],yes+' / '+count)).join('')+
    '<small>Ja-Stimmen pro Frage · Letzte 12 Monate · Bis zu 48 Interviews</small>'+
    (s.skills.includes(id)?localDemandRow(s):'')+'</section>'
}

function streetPanel(s,win) {
  if(!win?.interview) return paragraph('Klicke auf einen Passanten, ein Fahrrad oder ein Auto.')
  const {person,id,reply}=win.interview
  const [teaser,story]=streetStory(person)
  const art='<canvas width="160" height="160" aria-hidden="true"></canvas>'
  const name=properName(person.name)+' · <span>'+streetMode(person)+'</span><small>'+teaser+'</small>'
  const topic=reply?.topic
  const lines=reply&&streetReplies[reply.line]
  const answer=reply?'<blockquote class="'+(reply.yes?'yes':'no')+'"><strong>'+streetQuestions[topic][1]+' · '+(reply.yes?'✓':'✗')+'</strong>'+
    paragraph('„'+lines[reply.variant%lines.length]+'“')+'</blockquote>':''
  return speech(art,name,story)+
    '<div class="street-subject">'+companyLabel(s.identity)+' · <b>'+products[id].name+'</b></div>'+
    group(...Object.entries(streetQuestions).map(([key,[label]])=>button(label,'askStreet:'+key)))+
    answer+streetResult(s,id)+marketPanelLink(s,id)
}
