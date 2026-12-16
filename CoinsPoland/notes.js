/* Each click has its own stable key. Edits are separate from the timed script. */
window.SpeakerNotes = (() => {
 'use strict';
 const saved = new Map(Object.entries(window.SAVED_NOTES || {}));
 const prefix = 'slides-dynamic-pkg:' + location.pathname.replace(/\/index\.html$/, '/') + ':notes:';
 const original = slide => window.CONTENT[slide.source-1].narration.slice(slide.noteStart, slide.noteEnd).trim();
 const fromDeck = slide => saved.get(slide.key) ?? original(slide);

 function read(slide) {
  try { return localStorage.getItem(prefix + slide.key) ?? fromDeck(slide); }
  catch { return fromDeck(slide); }
 }

 function write(slide, value) {
  const key = prefix + slide.key;
  if (value === fromDeck(slide)) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  if (read(slide) !== value) throw Error('Storage unavailable');
 }

 function mount(root, pane, fit = () => {}) {
  const tools = root.querySelector('.note-tools');
  tools.innerHTML = `
   <span class="note-feedback" role="status"></span>
   <button type="button" data-note="edit">Edit notes</button>
   <button type="button" data-note="original" hidden>Original text</button>
   <button type="button" data-note="cancel" hidden>Cancel</button>
   <button type="button" data-note="save" title="Save notes (⌘S or Ctrl+S)" hidden>Save notes</button>`;
  const control = name => tools.querySelector('[data-note="'+name+'"]');
  const edit = control('edit'), reset = control('original'), cancel = control('cancel'), save = control('save');
  const feedback = tools.querySelector('.note-feedback');
  const input = document.createElement('textarea');
  input.className = 'note-input';
  input.setAttribute('aria-label','Speaking notes');
  input.hidden = true;
  pane.after(input);

  const drafts = new Map(), pending = new Set();
  let current, flashTimer;
  function message(value, temporary=false) {
   clearTimeout(flashTimer);
   feedback.textContent = value;
   if (temporary) flashTimer = setTimeout(() => { feedback.textContent=''; }, 3500);
  }
  function warn(event) {
   event.preventDefault();
   event.returnValue = '';
  }
  function protectDrafts() {
   if (drafts.size) window.addEventListener('beforeunload',warn);
   else window.removeEventListener('beforeunload',warn);
  }
  function show(slide, editing=drafts.has(slide.key)) {
   current = slide;
   const busy = pending.has(slide.key), value = read(slide);
   root.classList.toggle('editing-notes',editing);
   pane.hidden = editing;
   input.hidden = !editing;
   edit.hidden = editing;
   save.hidden = cancel.hidden = !editing;
   reset.hidden = !editing || value === original(slide);
   save.disabled = cancel.disabled = reset.disabled = input.readOnly = busy;
   message(busy ? 'Saving…' : drafts.has(slide.key) ? 'Unsaved changes' : '');
   if (editing) {
    input.value = drafts.get(slide.key) ?? value;
    input.scrollTop = 0;
    return;
   }
   pane.replaceChildren(...value.split('\n\n').map(block => {
    const p = document.createElement('p');
    p.textContent = block;
    return p;
   }));
   pane.scrollTop = 0;
   fit();
  }
  function modified() {
   if (input.value === read(current)) drafts.delete(current.key);
   else drafts.set(current.key,input.value);
   message(drafts.has(current.key) ? 'Unsaved changes' : '');
   protectDrafts();
  }
  edit.onclick = () => {
   show(current,true);
   input.focus();
   input.setSelectionRange(0,0);
  };
  input.oninput = modified;
  reset.onclick = () => {
   input.value = original(current);
   modified();
   input.focus();
  };
  cancel.onclick = () => {
   drafts.delete(current.key);
   protectDrafts();
   show(current,false);
  };
  save.onclick = () => {
   const slide = current, value = input.value;
   if (pending.has(slide.key)) return;
   pending.add(slide.key);
   save.disabled = cancel.disabled = reset.disabled = input.readOnly = true;
   message('Saving…');
   try {
    write(slide,value);
   } catch {
    pending.delete(slide.key);
    if (current === slide) {
     save.disabled = cancel.disabled = reset.disabled = input.readOnly = false;
     message('Save failed. Check browser storage.');
    }
    return;
   }
   pending.delete(slide.key);
   drafts.delete(slide.key);
   protectDrafts();
   if (current === slide) {
    show(slide,false);
    message('Saved in this browser',true);
   }
  };
  root.addEventListener('keydown',event => {
   if (input.hidden || event.isComposing) return;
   if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase()==='s') {
    event.preventDefault();
    save.click();
   } else if (event.key === 'Escape') {
    event.preventDefault();
    cancel.click();
   }
   event.stopPropagation();
  });

  // Update the other view on save, even if both windows are on the same cue.
  function changed(key) {
   if (current?.key !== key) return;
   if (input.hidden) show(current);
   else if (!pending.has(key)) message('Notes changed in the other window. Cancel to reload.');
  }
  window.addEventListener('storage',event => {
   if (event.key?.startsWith(prefix)) changed(event.key.slice(prefix.length));
  });
  return {show};
 }
 return {mount};
})();
