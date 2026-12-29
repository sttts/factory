'use strict'

// Preserve the measured waits on certificates from earlier versions.
function packingBufferPicture(s,reading) {
  const bar=(label,seconds,better=false)=>'<div class="packing-wait'+(better?' better':'')+'">'+
    '<span>'+tr(label)+'</span><i aria-hidden="true"><i style="width:'+100*seconds/reviewSeconds+'%"></i></i>'+
    '<b>'+meterDelay(seconds)+'</b></div>'
  return '<section class="workshop-picture packing-buffer"><b>Warten auf Teile am Packtisch</b>'+
    bar('Vorher',reading.beforeWait)+bar('Nachher',reading.afterWait,true)+'</section>'
}
