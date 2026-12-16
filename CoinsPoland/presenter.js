/* The slides push a new index on every navigation. The notes window never
   needs focus, a rendering frame, or a timer to display that change. */
window.Presenter = (() => {
 'use strict';
 const $=selector=>document.querySelector(selector);
 // A file: URL can report "file://" here and "null" in a message event.
 // Local files require "*" for delivery. Both listeners still check the
 // sending WindowProxy, and a served deck requires its exact HTTP origin.
 const localFile=location.protocol==='file:';
 const targetOrigin=localFile?'*':location.origin;
 const validOrigin=origin=>localFile
  ? origin==='null'||origin==='file://'||origin===location.origin
  : origin===location.origin;
 const post=(peer,message)=>{if(peer&&!peer.closed)peer.postMessage(message,targetOrigin)};

 function connect(getState,onCommand){
  const button=$('#presenterWindowBtn');
  let popup=null,lastSecond=-1;
  function send(force=false){
   if(!popup)return;
   if(popup.closed){
    popup=null;
    button.classList.remove('connected');
    return;
   }
   const state=getState(),second=Math.floor(state.time);
   if(!force&&lastSecond===second)return;
   lastSecond=second;
   post(popup,{type:'dynamic2-state',...state});
  }
  function open(){
   for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
   // Closing Notes or Contents can also return focus to a toolbar button.
   // Leave Space available to advance when the speaker returns to the deck.
   if(document.activeElement?.closest('.masthead button'))document.activeElement.blur();
   if(popup&&!popup.closed){send(true);popup.focus();return}
   const url=new URL(location.href);
   url.searchParams.set('presenter','1');
   url.hash=window.PRESENTATION_STEPS[getState().stepIndex].key;
   popup=window.open(url.href,'_blank','popup=yes,width=1160,height=860,resizable=yes,scrollbars=yes');
   if(!popup)$('#popupHelp').showModal();
  }
  window.addEventListener('message',event=>{
   if(!event.source||!validOrigin(event.origin))return;
   const message=event.data;
   if(message?.type==='dynamic2-ready'){
    // A refresh of the slides clears the parent handle. Only a window
    // opened by this deck can reconnect to it.
    if(event.source!==popup){
     if(popup&&!popup.closed)return;
     if(event.source.opener!==window)return;
     popup=event.source;
    }
    button.classList.add('connected');
    send(true);
   }else if(event.source===popup&&message?.type==='dynamic2-command'){
    onCommand(message.command);
   }
  });
  for(const id of ['presenterWindowBtn','notesWindowBtn','presenterBtn'])$('#'+id).onclick=open;
  return {open,send};
 }

 function show({steps,initial,slideTitle,time}){
  document.body.className='speaker-view';
  document.body.replaceChildren($('#speakerView').content.cloneNode(true));
  const text=$('#presenterText'),status=$('#presenterStatus'),clock=$('#presenterClock');
  status.textContent='Connecting…';
  const previous=$('[data-command="prev"]'),next=$('[data-command="next"]');
  let lastStep=-1;
  // Fit even the longer technical slides on a laptop. In a small window
  // keep a readable minimum and let the notes pane scroll independently.
  function fitNotes(){
   if(!text.clientHeight)return;
   // Keep line widths fixed while testing larger fonts. A temporary
   // scrollbar would otherwise change how the next size wraps.
   text.style.overflow='hidden';
   document.body.classList.remove('compact-notes');
   text.style.fontSize='20px';
   const compact=text.scrollHeight>text.clientHeight;
   document.body.classList.toggle('compact-notes',compact);
   let low=compact?16:20,high=29;
   while(low<high){
    const size=Math.ceil((low+high)/2);
    text.style.fontSize=size+'px';
    if(text.scrollHeight<=text.clientHeight)low=size;
    else high=size-1;
   }
   text.style.fontSize=low+'px';
   text.style.overflow='';
   while(low>16&&text.scrollHeight>text.clientHeight)text.style.fontSize=--low+'px';
  }
  const notes=window.SpeakerNotes.mount(document.body,text,fitNotes);
  function receive({stepIndex,time:seconds,running}){
   if(!steps[stepIndex])return;
   clock.textContent=time(seconds);
   $('[data-command="clock"]').textContent=running?'Pause clock':'Start clock';
   if(stepIndex===lastStep)return;
   const slide=steps[stepIndex],upcoming=steps[stepIndex+1];
   document.title='Presenter notes · '+slide.number+' · '+slideTitle(slide);
   $('#presenterTitle').textContent=slideTitle(slide);
   $('#presenterCue').textContent=[`Slide ${slide.number} / ${steps.length}`,slide.label,`${time(slide.start)}–${time(slide.end)}`].filter(Boolean).join('   ·   ');
   previous.disabled=stepIndex===0;
   next.disabled=!upcoming;
   $('#presenterNext').textContent=upcoming?'Next  ·  '+(upcoming.label||slideTitle(upcoming)):'End of talk';
   notes.show(slide);
   lastStep=stepIndex;
   // Updating a bookmark must never interrupt the notes or their handshake.
   try{history.replaceState(null,'','#'+slide.key)}catch{/* Restricted local history. */}
  }
  const request=()=>post(window.opener,{type:'dynamic2-ready'});
  const command=command=>post(window.opener,{type:'dynamic2-command',command});
  window.addEventListener('message',event=>{
   if(!window.opener||event.source!==window.opener||!validOrigin(event.origin)||event.data?.type!=='dynamic2-state')return;
   status.textContent='';
   receive(event.data);
  });
  document.querySelectorAll('[data-command]').forEach(b=>b.onclick=()=>command(b.dataset.command));
  window.addEventListener('keydown',event=>{
   if(event.ctrlKey||event.metaKey||event.altKey||event.target?.tagName==='TEXTAREA')return;
   if(event.key===' '&&event.target.closest('button'))return;
   const cmd={ArrowRight:'next',PageDown:'next',' ':'next',ArrowLeft:'prev',PageUp:'prev',Home:'first',End:'last'}[event.key];
   if(cmd){event.preventDefault();command(cmd)}
  });
  receive({stepIndex:initial,time:0});
  request();
  // Resynchronise on reload or after browser suspension. Normal slide
  // changes arrive immediately through the message listener above.
  window.addEventListener('pageshow',request);
  document.addEventListener('visibilitychange',request);
  window.addEventListener('resize',fitNotes);
  document.fonts.ready.then(fitNotes);
  setInterval(()=>{
   if(!window.opener||window.opener.closed)status.textContent='Slides disconnected';
   else{
    if(status.textContent)status.textContent='Waiting for slides';
    request();
   }
  },3000);
 }
 return {connect,show};
})();
