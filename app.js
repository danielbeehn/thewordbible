let BIBLE=[], bookIndex=0, chapterIndex=0, view="read", selectedVerse=null, selectedRefs=[], selectionAnchor=null, inlineNoteRef=null, editingNoteId=null;
const $=id=>document.getElementById(id);
const store={get(k,d){try{return JSON.parse(localStorage.getItem("theword_"+k))??d}catch{return d}},set(k,v){localStorage.setItem("theword_"+k,JSON.stringify(v))}};
let notes=store.get("notes",[]), bookmarks=store.get("bookmarks",[]), highlights=store.get("highlights",{}), recent=store.get("recent",[]);
let planDone=store.get("planDone",[]), compareRefs=store.get("compareRefs",["Genesis 1:1","John 1:1"]);
let studies=store.get("studies",[]), collections=store.get("collections",[]), editorKind="study",editingItemId=null;
const oldNames=["Genesis","Exodus","Leviticus","Numbers","Deuteronomy","Joshua","Judges","Ruth","I Samuel","II Samuel","I Kings","II Kings","I Chronicles","II Chronicles","Ezra","Nehemiah","Esther","Job","Psalms","Proverbs","Ecclesiastes","Song of Solomon","Isaiah","Jeremiah","Lamentations","Ezekiel","Daniel","Hosea","Joel","Amos","Obadiah","Jonah","Micah","Nahum","Habakkuk","Zephaniah","Haggai","Zechariah","Malachi"];
async function init(){try{let r=await fetch("data/bible.json");BIBLE=(await r.json()).books}catch(e){$("verses").innerHTML="Could not load Bible content. Please run this app through a local web server." ;return}
renderBookLists();$("bookSelect").innerHTML=BIBLE.map((b,i)=>`<option value="${i}">${esc(b.name)}</option>`).join("");
let saved=store.get("position",{book:0,chapter:0});bookIndex=Math.min(saved.book,BIBLE.length-1);chapterIndex=Math.min(saved.chapter,BIBLE[bookIndex].chapters.length-1);
bind();renderChapter();updateCounts();if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").then(()=>{$("offlineLabel").textContent="Offline reading enabled"}).catch(()=>{});}
function bind(){
$("bookSelect").onchange=e=>{bookIndex=+e.target.value;chapterIndex=0;renderChapter()};
$("chapterSelect").onchange=e=>{chapterIndex=+e.target.value;renderChapter()};
["prevChapter","prevChapterBottom"].forEach(id=>$(id).onclick=()=>move(-1));
["nextChapter","nextChapterBottom"].forEach(id=>$(id).onclick=()=>move(1));
$("searchBtn").onclick=openSearch;$("closeSearch").onclick=()=> $("searchOverlay").classList.add("hidden");
$("searchOverlay").onclick=e=>{if(e.target===$("searchOverlay"))$("searchOverlay").classList.add("hidden")};
$("searchInput").oninput=searchBible;
$("themeBtn").onclick=()=>{document.body.classList.toggle("dark");store.set("dark",document.body.classList.contains("dark"))};
if(store.get("dark",false))document.body.classList.add("dark");
$("fontBtn").onclick=()=>{let v=+(getComputedStyle(document.documentElement).getPropertyValue("--reader-size").replace("px",""))||19;let n=v>=23?17:v+2;document.documentElement.style.setProperty("--reader-size",n+"px");toast("Reading size: "+n+"px")};
$("menuBtn").onclick=()=>$("sidebar").classList.toggle("open");
document.querySelectorAll(".side-action").forEach(b=>b.onclick=()=>{document.querySelectorAll(".side-action").forEach(x=>x.classList.remove("active"));b.classList.add("active");view=b.dataset.view;$("sidebar").classList.remove("open");if(view==="read"){showReader()}else showWorkspace()});
$("newNoteBtn").onclick=()=>{if(view==="library")openEditor("study");else if(view==="collections")openEditor("collection");else if(view==="outlines")openEditor("outline");else openNote("","")};
$("closeNote").onclick=$("cancelNote").onclick=closeNote;
$("saveNote").onclick=saveNote;
$("closeEditor").onclick=$("cancelEditor").onclick=closeEditor;
$("saveEditor").onclick=saveEditor;
$("workspaceContent").addEventListener("click",e=>{let link=e.target.closest("[data-reference]");if(link){e.preventDefault();goToRef(link.dataset.reference)}});
document.addEventListener("keydown",e=>{if(e.key==="/"&&!["INPUT","TEXTAREA"].includes(document.activeElement.tagName)){e.preventDefault();openSearch()}if(e.key==="Escape"){$("searchOverlay").classList.add("hidden");closeNote()}});
}
function renderBookLists(){let split=BIBLE.findIndex(b=>!oldNames.includes(b.name));if(split<0)split=39;
$("oldBooks").innerHTML=BIBLE.slice(0,split).map((b,i)=>`<button class="book-link" data-book="${i}">${esc(b.name)}</button>`).join("");
$("newBooks").innerHTML=BIBLE.slice(split).map((b,i)=>`<button class="book-link" data-book="${i+split}">${esc(b.name)}</button>`).join("");
document.querySelectorAll(".book-link").forEach(b=>b.onclick=()=>{bookIndex=+b.dataset.book;chapterIndex=0;view="read";document.querySelectorAll(".side-action").forEach(x=>x.classList.toggle("active",x.dataset.view==="read"));showReader();renderChapter()});}
function renderChapter(){let book=BIBLE[bookIndex],ch=book.chapters[chapterIndex];if(!ch)return;
$("bookSelect").value=bookIndex;$("chapterSelect").innerHTML=book.chapters.map((c,i)=>`<option value="${i}">${c.number}</option>`).join("");$("chapterSelect").value=chapterIndex;
let isOld=bookIndex<39;$("testamentLabel").textContent=isOld?"OLD TESTAMENT":"NEW TESTAMENT";$("chapterTitle").innerHTML=`${esc(book.name)} <span>${ch.number}</span>`;$("breadcrumb").innerHTML=`${isOld?"Old Testament":"New Testament"} <span>/</span> ${esc(book.name)} <span>/</span> Chapter ${ch.number}`;
$("chapterPosition").textContent=`${ch.number} of ${book.chapters.length}`;$("prevChapter").disabled=$("prevChapterBottom").disabled=bookIndex===0&&chapterIndex===0;$("nextChapter").disabled=$("nextChapterBottom").disabled=bookIndex===BIBLE.length-1&&chapterIndex===book.chapters.length-1;
$("verses").innerHTML=ch.verses.map((v,i)=>{let ref=`${book.name} ${ch.number}:${i+1}`,hl=highlights[ref]||"",note=notes.find(x=>x.ref===ref),expanded=inlineNoteRef===ref,prev=i>0?highlights[`${book.name} ${ch.number}:${i}`]||"": "",next=i<ch.verses.length-1?highlights[`${book.name} ${ch.number}:${i+2}`]||"": "",samePrev=!!hl&&hl===prev,sameNext=!!hl&&hl===next,runClass=hl?(samePrev?(sameNext?"highlight-middle":"highlight-last"):(sameNext?"highlight-first":"highlight-single")):"";return `<span class="verse ${hl?`highlight-${hl}`:""} ${runClass} ${selectedRefs.includes(ref)?"selected":""}" data-verse="${i+1}" data-ref="${esc(ref)}"><sup class="verse-num">${i+1}</sup>${esc(v)}${note?`<button type="button" class="note-indicator" data-note-toggle="${esc(ref)}" title="View verse note" aria-label="View note for ${esc(ref)}">✎</button>`:""}${expanded&&note?`<span class="note-modal-backdrop" data-note-backdrop="${esc(ref)}"><span class="note-modal" role="dialog" aria-modal="true" aria-label="Verse note"><span class="note-modal-head"><span class="inline-note-label">VERSE NOTE</span><button type="button" class="note-modal-x" data-note-close="${esc(ref)}" aria-label="Close note">×</button></span><span class="note-modal-reference">${esc(ref)}</span><span class="inline-note-text">${esc(note.text)}</span><span class="note-modal-actions"><button type="button" class="mini-tool" data-note-edit="${esc(note.id)}">Edit note</button><button type="button" class="mini-tool note-delete" data-note-delete="${esc(note.id)}">Delete note</button><button type="button" class="mini-tool" data-note-close="${esc(ref)}">Close</button></span></span></span>`:""}${i<ch.verses.length-1?"&#32;":""}</span>`}).join("");
$("verses").querySelectorAll(".verse").forEach(el=>el.addEventListener("click",e=>{if(e.target.closest("button"))return;selectVerse(el,e)}));
$("verses").querySelectorAll("[data-note-toggle]").forEach(b=>b.onclick=e=>{e.stopPropagation();inlineNoteRef=inlineNoteRef===b.dataset.noteToggle?null:b.dataset.noteToggle;renderChapter()});
$("verses").querySelectorAll("[data-note-edit]").forEach(b=>b.onclick=e=>{e.stopPropagation();let n=notes.find(x=>x.id===b.dataset.noteEdit);if(n)openNote(n.ref,n.text)});
$("verses").querySelectorAll("[data-note-close]").forEach(b=>b.onclick=e=>{e.stopPropagation();inlineNoteRef=null;renderChapter()});
$("verses").querySelectorAll("[data-note-backdrop]").forEach(b=>b.onclick=e=>{if(e.target===b){inlineNoteRef=null;renderChapter()}});
$("verses").querySelectorAll("[data-note-delete]").forEach(b=>b.onclick=e=>{e.stopPropagation();let id=b.dataset.noteDelete;notes=notes.filter(n=>n.id!==id);store.set("notes",notes);inlineNoteRef=null;updateCounts();renderChapter();toast("Note deleted")});
document.querySelectorAll(".book-link").forEach(b=>b.classList.toggle("active",+b.dataset.book===bookIndex));
store.set("position",{book:bookIndex,chapter:chapterIndex});recent.unshift({book:bookIndex,chapter:chapterIndex});recent=recent.filter((x,i,a)=>a.findIndex(y=>y.book===x.book&&y.chapter===x.chapter)===i).slice(0,12);store.set("recent",recent);
}
function move(dir){let b=bookIndex,c=chapterIndex+dir;if(c<0){if(b===0)return;b--;c=BIBLE[b].chapters.length-1}else if(c>=BIBLE[b].chapters.length){if(b===BIBLE.length-1)return;b++;c=0}bookIndex=b;chapterIndex=c;selectedRefs=[];selectedVerse=null;selectionAnchor=null;inlineNoteRef=null;renderChapter();window.scrollTo({top:0,behavior:"smooth"})}
function selectVerse(el,event,preserveSelection=false){
 let ref=el.dataset.ref,number=+el.dataset.verse,book=BIBLE[bookIndex],ch=book.chapters[chapterIndex];
 if(preserveSelection){/* retain the current multi-verse selection */}
 else if(!event?.shiftKey&&!(event?.ctrlKey||event?.metaKey)&&selectedRefs.includes(ref)){
   selectedRefs=selectedRefs.filter(x=>x!==ref);
   selectedVerse=selectedRefs.length?selectedRefs[selectedRefs.length-1]:null;
   selectionAnchor=selectedVerse;
   $("verses").querySelectorAll(".verse-tools").forEach(x=>x.remove());
   $("verses").querySelectorAll(".verse").forEach(x=>x.classList.toggle("selected",selectedRefs.includes(x.dataset.ref)));
   if(!selectedRefs.length)return;
   let remaining=document.querySelector(`[data-ref="${CSS.escape(selectedVerse)}"]`);
   if(remaining)selectVerse(remaining,{},true);
   return;
 }else if(event?.shiftKey&&selectionAnchor){
   let anchorEl=document.querySelector(`[data-ref="${CSS.escape(selectionAnchor)}"]`),anchor=anchorEl?+anchorEl.dataset.verse:number;
   let lo=Math.min(anchor,number),hi=Math.max(anchor,number);
   selectedRefs=Array.from({length:hi-lo+1},(_,i)=>`${book.name} ${ch.number}:${lo+i}`);
 }else if(event&&(event.ctrlKey||event.metaKey)){
   selectedRefs=selectedRefs.includes(ref)?selectedRefs.filter(x=>x!==ref):[...selectedRefs,ref];
   selectionAnchor=selectedRefs.length?ref:null;
   if(!selectedRefs.length){selectedVerse=null;$("verses").querySelectorAll(".verse-tools").forEach(x=>x.remove());$("verses").querySelectorAll(".verse").forEach(x=>x.classList.remove("selected"));return;}
 }else{selectedRefs=[ref];selectionAnchor=ref}
 selectedVerse=selectedRefs.includes(ref)?ref:selectedRefs[selectedRefs.length-1];
 $("verses").querySelectorAll(".verse").forEach(x=>x.classList.toggle("selected",selectedRefs.includes(x.dataset.ref)));
 $("verses").querySelectorAll(".verse-tools").forEach(x=>x.remove());
 let tools=document.createElement("span");tools.className="verse-tools";
 tools.innerHTML=`<span class="selection-count">${selectedRefs.length} selected</span><button class="mini-tool" data-action="note">✎ Note</button><button class="mini-tool" data-action="bookmark">${bookmarks.includes(ref)?"◆ Saved":"◇ Save"}</button><button class="mini-tool" data-action="highlight">▰ Highlight ▾</button><button class="mini-tool" data-action="copy">Copy</button><span class="highlight-menu hidden"><button class="color-choice yellow" data-color="yellow">Yellow</button><button class="color-choice green" data-color="green">Green</button><button class="color-choice blue" data-color="blue">Blue</button><button class="color-choice pink" data-color="pink">Pink</button><button class="color-choice remove-color" data-color="">Remove highlight</button></span>`;
 el.appendChild(tools);
 tools.querySelector('[data-action="note"]').onclick=e=>{e.stopPropagation();openNote(ref,notes.find(x=>x.ref===ref)?.text||"")};
 tools.querySelector('[data-action="bookmark"]').onclick=e=>{e.stopPropagation();toggleBookmark(ref)};
 tools.querySelector('[data-action="highlight"]').onclick=e=>{e.stopPropagation();tools.querySelector(".highlight-menu").classList.toggle("hidden")};
 tools.querySelector('[data-action="copy"]').onclick=e=>{e.stopPropagation();let text=selectedRefs.map(r=>{let n=+r.split(":").pop();return `${r} — ${ch.verses[n-1]}`}).join("\n");navigator.clipboard?.writeText(text).then(()=>toast("Selected verses copied")).catch(()=>toast("Clipboard unavailable"))};
 tools.querySelectorAll("[data-color]").forEach(b=>b.onclick=e=>{e.stopPropagation();applyHighlight(b.dataset.color)});
}
function applyHighlight(color){
 if(!selectedRefs.length)return;
 let refs=[...selectedRefs],lastRef=selectedVerse;
 refs.forEach(ref=>{if(color)highlights[ref]=color;else delete highlights[ref]});
 store.set("highlights",highlights);
 let count=refs.length;
 renderChapter();
 selectedRefs=refs;selectedVerse=lastRef;
 let last=document.querySelector(`[data-ref="${CSS.escape(lastRef)}"]`);
 if(last)selectVerse(last,{},true);
 toast(color?`${count} verse${count===1?"":"s"} highlighted ${color}`:`Highlight removed from ${count} verse${count===1?"":"s"}`);
}
function toggleBookmark(ref){bookmarks=bookmarks.includes(ref)?bookmarks.filter(x=>x!==ref):[...bookmarks,ref];store.set("bookmarks",bookmarks);toast(bookmarks.includes(ref)?"Bookmark saved":"Bookmark removed");if(view==="bookmarks")showWorkspace();if(selectedVerse===ref){let el=document.querySelector(`[data-ref="${CSS.escape(ref)}"]`);if(el)selectVerse(el,{})}}
function openNote(ref,text){editingNoteId=notes.find(x=>x.ref===ref)?.id||null;let existing=notes.find(x=>x.id===editingNoteId);$("noteDialogTitle").textContent=editingNoteId?"Edit note":"Add a note";$("noteReference").value=ref;$("noteNotebook").value=existing?.notebook||"General study";$("noteText").value=text;$("noteOverlay").classList.remove("hidden");setTimeout(()=>$("noteText").focus(),50)}
function closeNote(){$("noteOverlay").classList.add("hidden")}
function saveNote(){let ref=$("noteReference").value.trim(),text=$("noteText").value.trim();if(!text){toast("Write something before saving");return}let notebook=$("noteNotebook").value.trim()||"General study";if(editingNoteId){let n=notes.find(x=>x.id===editingNoteId);if(n){n.ref=ref;n.text=text;n.notebook=notebook;n.updated=Date.now()}}else notes.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),ref,text,notebook,updated:Date.now()});store.set("notes",notes);updateCounts();closeNote();toast("Note saved");if(view==="notes")showWorkspace();if(view==="notebookDetail")showNotebook($("workspaceTitle").textContent);if(view==="read")renderChapter()}
function updateCounts(){$("noteCount").textContent=notes.length}
function showReader(){$("readerView").classList.remove("hidden");$("workspaceView").classList.add("hidden")}
function showWorkspace(){ $("readerView").classList.add("hidden");$("workspaceView").classList.remove("hidden");let title={notebookDetail:"Notebook",notes:"My Notes",bookmarks:"Bookmarks",highlights:"Highlights",plan:"Reading Plan",notebooks:"Study Notebooks",compare:"Compare Passages",backup:"Backup & Restore",library:"Study Library",collections:"Scripture Collections",outlines:"Study Outlines"}[view]||"Your Study";$("workspaceTitle").textContent=title;$("workspaceEyebrow").textContent="YOUR STUDY";$("newNoteBtn").style.display=["notes","notebooks","library","collections","outlines"].includes(view)?"":"none";
$("newNoteBtn").textContent=({library:"＋ New study",collections:"＋ New collection",outlines:"＋ New outline",notebooks:"＋ New note"}[view]||"＋ New note");
let items=[];
if(view==="notes")items=notes.map(n=>({ref:n.ref,text:n.text,id:n.id,meta:new Date(n.updated).toLocaleString()}));
if(view==="bookmarks")items=bookmarks.map(ref=>({ref,text:"Saved passage",id:ref}));
if(view==="highlights")items=Object.keys(highlights).map(ref=>({ref,text:"Highlighted passage · "+highlights[ref],id:ref}));
if(view==="notebooks"){let names=[...new Set(notes.map(n=>n.notebook||"General study"))];$("workspaceContent").innerHTML=names.length?`<div class="workspace-list">${names.map(name=>`<article class="study-card"><div class="study-ref">${esc(name)}</div><div class="study-meta">${notes.filter(n=>(n.notebook||"General study")===name).length} notes</div><div class="card-actions"><button class="quiet-btn" data-notebook="${esc(name)}">Open notebook</button></div></article>`).join("")}</div>`:`<div class="empty-state">Create a note and give it a notebook name to start organizing your studies.</div>`;$("workspaceContent").querySelectorAll("[data-notebook]").forEach(b=>{b.onclick=()=>{view="notebookDetail";showNotebook(b.dataset.notebook)}});return}
if(view==="plan"){renderReadingPlan();return}
if(view==="compare"){renderCompare();return}
if(view==="backup"){renderBackup();return}
if(view==="library"){renderStudyLibrary();return}
if(view==="collections"){renderCollections();return}
if(view==="outlines"){renderOutlines();return}
$("workspaceContent").innerHTML=items.length?`<div class="workspace-list">${items.map(x=>`<article class="study-card"><div class="study-ref">${esc(x.ref||"General note")}</div><div class="study-text">${linkifyReferences(x.text)}</div>${x.meta?`<div class="study-meta">Updated ${x.meta}</div>`:""}<div class="card-actions">${view!=="highlights"?`<button class="quiet-btn" data-open="${esc(x.ref)}">Open passage</button>`:""}${view==="notes"?`<button class="quiet-btn" data-edit="${x.id}">Edit</button><button class="quiet-btn" data-delete="${x.id}">Delete</button>`:""}<button class="quiet-btn" data-remove="${esc(x.ref)}">Remove</button></div></article>`).join("")}</div>`:`<div class="empty-state">${view==="notes"?"Your study notes will appear here.":view==="bookmarks"?"Save a verse to keep it close at hand.":"Mark verses while reading to collect them here."}</div>`;
$("workspaceContent").querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>goToRef(b.dataset.open));
$("workspaceContent").querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>{let n=notes.find(x=>x.id===b.dataset.edit);if(n)openNote(n.ref,n.text)});
$("workspaceContent").querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>{notes=notes.filter(x=>x.id!==b.dataset.delete);store.set("notes",notes);updateCounts();showWorkspace()});
$("workspaceContent").querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{if(view==="bookmarks"){bookmarks=bookmarks.filter(x=>x!==b.dataset.remove);store.set("bookmarks",bookmarks)}else if(view==="highlights"){delete highlights[b.dataset.remove];store.set("highlights",highlights)}showWorkspace()});
}

function allChapters(){let a=[];BIBLE.forEach((b,bi)=>b.chapters.forEach((c,ci)=>a.push({bi,ci,ref:`${b.name} ${c.number}`,count:c.verses.length})));return a}
function todayKey(){let d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function renderReadingPlan(){
 let chapters=allChapters(),day=Math.floor((new Date(new Date().getFullYear(),0,0).setHours(0,0,0,0)-new Date(new Date().getFullYear(),0,0).setHours(0,0,0,0))/86400000); // stable year-day baseline
 let start=new Date(new Date().getFullYear(),0,1),today=new Date();day=Math.floor((new Date(today.getFullYear(),today.getMonth(),today.getDate())-start)/86400000)+1;
 let from=Math.floor((Math.min(day,365)-1)*chapters.length/365),to=Math.floor(Math.min(day,365)*chapters.length/365),todays=chapters.slice(from,to);
 let done=planDone.includes(todayKey()),pct=Math.round(planDone.length/365*100);
 $("workspaceContent").innerHTML=`<div class="study-card plan-card"><div class="eyebrow">A YEAR IN THE WORD</div><div class="plan-progress"><div><strong>${planDone.length}</strong><span> days completed</span></div><strong>${pct}%</strong></div><div class="progress-track"><span style="width:${Math.min(100,pct)}%"></span></div><h3>Today's reading · Day ${Math.min(day,365)} of 365</h3><div class="plan-chapters">${todays.map(x=>`<button class="plan-ref" data-plan-book="${x.bi}" data-plan-chapter="${x.ci}">${esc(x.ref)} <span>Read chapter →</span></button>`).join("")}</div><button class="primary-btn" id="completeDay">${done?"✓ Completed today":"Mark today's reading complete"}</button><p class="study-meta">This is a simple chronological whole-Bible plan, divided into approximately equal daily chapter portions. Your completion dates are stored on this device.</p></div><div class="study-card"><strong>Plan progress</strong><p class="study-meta">Completed reading days: ${planDone.length}. You can mark a day complete after finishing its assigned chapters.</p><button class="quiet-btn" id="resetPlan">Reset reading progress</button></div>`;
 $("workspaceContent").querySelectorAll("[data-plan-book]").forEach(b=>b.onclick=()=>{bookIndex=+b.dataset.planBook;chapterIndex=+b.dataset.planChapter;view="read";document.querySelectorAll(".side-action").forEach(x=>x.classList.toggle("active",x.dataset.view==="read"));showReader();renderChapter();window.scrollTo(0,0)});
 $("completeDay").onclick=()=>{if(!planDone.includes(todayKey()))planDone.push(todayKey());else planDone=planDone.filter(x=>x!==todayKey());store.set("planDone",planDone);renderReadingPlan()};
 $("resetPlan").onclick=()=>{if(confirm("Reset all reading-plan completion dates?")){planDone=[];store.set("planDone",planDone);renderReadingPlan()}};
}
function showNotebook(name){$("workspaceTitle").textContent=name;$("workspaceEyebrow").textContent="STUDY NOTEBOOK";$("newNoteBtn").style.display="";let list=notes.filter(n=>(n.notebook||"General study")===name);$("workspaceContent").innerHTML=list.length?`<div class="workspace-list">${list.map(n=>`<article class="study-card"><div class="study-ref">${esc(n.ref||"General note")}</div><div class="study-text">${linkifyReferences(n.text)}</div><div class="study-meta">${new Date(n.updated).toLocaleString()}</div><div class="card-actions"><button class="quiet-btn" data-edit-note="${n.id}">Edit</button><button class="quiet-btn" data-delete-note="${n.id}">Delete</button></div></article>`).join("")}</div>`:`<div class="empty-state">This notebook is empty.</div>`;$("workspaceContent").querySelectorAll("[data-edit-note]").forEach(b=>b.onclick=()=>{let n=notes.find(x=>x.id===b.dataset.editNote);if(n)openNote(n.ref,n.text)});$("workspaceContent").querySelectorAll("[data-delete-note]").forEach(b=>b.onclick=()=>{notes=notes.filter(x=>x.id!==b.dataset.deleteNote);store.set("notes",notes);updateCounts();showNotebook(name)})}
function renderCompare(){
 $("workspaceContent").innerHTML=`<div class="compare-grid"><article class="study-card"><label class="field-label">Passage one</label><input class="field" id="compareOne" value="${esc(compareRefs[0]||"Genesis 1:1")}" placeholder="e.g. Genesis 1:1"><div class="compare-text" id="compareTextOne"></div></article><article class="study-card"><label class="field-label">Passage two</label><input class="field" id="compareTwo" value="${esc(compareRefs[1]||"John 1:1")}" placeholder="e.g. John 1:1"><div class="compare-text" id="compareTextTwo"></div></article></div><p class="study-meta">Enter a verse reference (Book chapter:verse) or a chapter reference (Book chapter). Both passages use the text from your supplied Bible files.</p><button class="primary-btn" id="loadCompare">Compare passages</button>`;
 $("loadCompare").onclick=()=>{compareRefs=[$("compareOne").value.trim(),$("compareTwo").value.trim()];store.set("compareRefs",compareRefs);$("compareTextOne").innerHTML=renderReference(compareRefs[0]);$("compareTextTwo").innerHTML=renderReference(compareRefs[1])};$("loadCompare").click();
}
function parseReference(ref){
 let raw=String(ref||"").trim();
 let m=raw.match(/^(.*?)\\s+(\\d+)(?::(\\d+)(?:\\s*[-–]\\s*(\\d+))?)?$/);
 if(!m)return null;
 let bi=BIBLE.findIndex(b=>b.name.toLowerCase()===m[1].trim().toLowerCase());
 if(bi<0)return null;
 let chapter=+m[2],ci=chapter-1,ch=BIBLE[bi].chapters[ci];
 if(!ch)return null;
 let first=m[3]?+m[3]:null,last=m[4]?+m[4]:first;
 if(first!==null&&(first<1||last<first||last>ch.verses.length))return null;
 return {bi,ci,chapter,first,last,book:BIBLE[bi].name,chapterData:ch};
}
function renderReference(ref){
 let p=parseReference(ref);
 if(!p)return `<p class="study-meta">Reference not recognized. Use a book name followed by a chapter, such as “Genesis 1”, or a verse/range such as “John 3:16-18”.</p>`;
 let from=p.first||1,to=p.last||p.chapterData.verses.length;
 return `<div class="study-ref">${esc(p.book)} ${p.chapter}${p.first?":"+p.first+(p.last!==p.first?"-"+p.last:""):""}</div>${p.chapterData.verses.slice(from-1,to).map((v,i)=>`<p class="compare-verse"><sup>${from+i}</sup> ${esc(v)}</p>`).join("")}<button class="quiet-btn" data-reference="${esc(`${p.book} ${p.chapter}${p.first?":"+p.first:""}`)}">Open in reader →</button>`;
}
function linkifyReferences(text){
 let safe=esc(text);
 let names=BIBLE.map(b=>b.name).sort((a,b)=>b.length-a.length);
 if(!names.length)return safe;
 let bookPattern=names.map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|");
 let re=new RegExp(`(^|[^A-Za-z0-9])(${bookPattern})\\s+(\\d+)(?::(\\d+)(?:\\s*[-–]\\s*(\\d+))?)?\\b`,"gi");
 return safe.replace(re,(match,prefix,book,chapter,verse,last)=>{
   let canonical=BIBLE.find(b=>b.name.toLowerCase()===book.toLowerCase())?.name||book;
   let ref=`${canonical} ${chapter}${verse?":"+verse+(last?"-"+last:""):""}`;
   return `${prefix}<button type="button" class="inline-ref" data-reference="${esc(ref)}">${match.slice(prefix.length)}</button>`;
 });
}
function renderBackup(){
 $("workspaceContent").innerHTML=`<div class="study-card"><h3>Export your study data</h3><p class="study-meta">Download a JSON backup containing your notes, notebooks, bookmarks, highlights, reading progress, and reading position. Your Bible text is already included in the app and is not duplicated in the backup.</p><button class="primary-btn" id="exportBackup">Download backup</button></div><div class="study-card"><h3>Restore a backup</h3><p class="study-meta">Choose a backup JSON file previously exported from The Word. Importing replaces the current study data in this browser.</p><input type="file" id="backupFile" accept=".json,application/json" class="field"><button class="primary-btn" id="importBackup" style="margin-top:12px">Import backup</button></div><div class="study-card"><h3>Device storage</h3><p class="study-meta">Study data stays in this browser profile. Export a backup before clearing browser data or moving to another device.</p></div>`;
 $("exportBackup").onclick=()=>{let payload={app:"The Word",version:2,exportedAt:new Date().toISOString(),notes,bookmarks,highlights,planDone,recent,studies,collections,position:store.get("position",{book:0,chapter:0})};let blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=`the-word-backup-${todayKey()}.json`;a.click();URL.revokeObjectURL(url);toast("Backup downloaded")};
 $("importBackup").onclick=async()=>{let file=$("backupFile").files[0];if(!file){toast("Choose a backup file first");return}try{let data=JSON.parse(await file.text());if(data.app!=="The Word"||!Array.isArray(data.notes)||!Array.isArray(data.bookmarks)||!data.highlights||typeof data.highlights!=="object")throw Error("Invalid backup");if(!confirm("Importing will replace this browser's current study data. Continue?"))return;notes=data.notes;bookmarks=data.bookmarks;highlights=data.highlights;planDone=Array.isArray(data.planDone)?data.planDone:[];recent=Array.isArray(data.recent)?data.recent:[];studies=Array.isArray(data.studies)?data.studies:[];collections=Array.isArray(data.collections)?data.collections:[];["notes","bookmarks","highlights","planDone","recent","studies","collections"].forEach(k=>store.set(k,({notes,bookmarks,highlights,planDone,recent,studies,collections})[k]));if(data.position)store.set("position",data.position);updateCounts();toast("Backup restored");renderBackup()}catch(e){toast("That file is not a valid The Word backup")}};
}


function openEditor(kind,id=null){editorKind=kind;editingItemId=id;let source=kind==="collection"?collections:studies,item=id?source.find(x=>x.id===id):null;
$("editorEyebrow").textContent=kind==="collection"?"SCRIPTURE COLLECTION":kind==="outline"?"STUDY OUTLINE":"PERSONAL STUDY";
$("editorTitle").textContent=item?"Edit "+(kind==="collection"?"collection":"study"):kind==="collection"?"New Scripture collection":kind==="outline"?"New study outline":"New study";
$("editorName").value=item?.title||"";$("editorCategory").value=item?.category||"";$("editorRefs").value=(item?.refs||[]).join("\n");$("editorBody").value=item?.body||"";
$("editorOverlay").classList.remove("hidden");setTimeout(()=>$("editorName").focus(),40)}
function closeEditor(){$("editorOverlay").classList.add("hidden")}
function saveEditor(){let title=$("editorName").value.trim();if(!title){toast("Please enter a title");return}let item={id:editingItemId||Date.now().toString(36)+Math.random().toString(36).slice(2,6),title,category:$("editorCategory").value.trim()||"Uncategorized",refs:$("editorRefs").value.split(/\n|,/).map(x=>x.trim()).filter(Boolean),body:$("editorBody").value.trim(),updated:Date.now(),kind:editorKind};
let target=editorKind==="collection"?collections:studies,index=target.findIndex(x=>x.id===item.id);if(index>=0)target[index]=item;else target.unshift(item);store.set(editorKind==="collection"?"collections":"studies",target);closeEditor();toast("Saved to your study library");showWorkspace()}
function renderStudyLibrary(){let list=studies.filter(x=>x.kind!=="outline");$("workspaceContent").innerHTML=list.length?`<div class="library-toolbar"><input id="libraryFilter" class="field" placeholder="Filter studies by title or topic…"></div><div class="workspace-list" id="libraryItems">${list.map(x=>studyCard(x)).join("")}</div>`:`<div class="empty-state">Your personal study library is ready. Create a study to begin collecting observations, topics, and Scripture references.</div>`;
bindStudyCards("study");let filter=$("libraryFilter");if(filter)filter.oninput=()=>{let q=filter.value.toLowerCase();$("libraryItems").innerHTML=list.filter(x=>(x.title+" "+x.category).toLowerCase().includes(q)).map(x=>studyCard(x)).join("");bindStudyCards("study")}}
function renderOutlines(){let list=studies.filter(x=>x.kind==="outline");$("workspaceContent").innerHTML=list.length?`<div class="workspace-list">${list.map(x=>studyCard(x)).join("")}</div>`:`<div class="empty-state">Create structured sermon notes, lesson plans, or personal study outlines here.</div>`;bindStudyCards("outline")}
function studyCard(x){return `<article class="study-card"><div class="study-ref">${esc(x.category||"Uncategorized")}</div><h3>${esc(x.title)}</h3>${x.refs?.length?`<div class="reference-chips">${x.refs.map(r=>`<button class="ref-chip" data-reference="${esc(r)}">${esc(r)}</button>`).join("")}</div>`:""}${x.body?`<div class="study-text">${linkifyReferences(x.body)}</div>`:""}<div class="study-meta">Updated ${new Date(x.updated).toLocaleString()}</div><div class="card-actions"><button class="quiet-btn" data-edit-study="${x.id}">Edit</button><button class="quiet-btn" data-print-study="${x.id}">Print</button><button class="quiet-btn" data-delete-study="${x.id}">Delete</button></div></article>`}
function bindStudyCards(kind){$("workspaceContent").querySelectorAll("[data-edit-study]").forEach(b=>b.onclick=()=>openEditor(kind,b.dataset.editStudy));$("workspaceContent").querySelectorAll("[data-delete-study]").forEach(b=>b.onclick=()=>{if(!confirm("Delete this study?"))return;studies=studies.filter(x=>x.id!==b.dataset.deleteStudy);store.set("studies",studies);showWorkspace()});$("workspaceContent").querySelectorAll("[data-print-study]").forEach(b=>b.onclick=()=>{let x=studies.find(y=>y.id===b.dataset.printStudy);if(x)printStudy(x)});$("workspaceContent").querySelectorAll("[data-reference]").forEach(b=>b.onclick=()=>goToRef(b.dataset.reference))}
function renderCollections(){$("workspaceContent").innerHTML=collections.length?`<div class="workspace-list">${collections.map(x=>`<article class="study-card"><div class="study-ref">${esc(x.category)}</div><h3>${esc(x.title)}</h3><div class="study-meta">${x.refs.length} saved references</div><div class="reference-chips">${x.refs.map(r=>`<button class="ref-chip" data-reference="${esc(r)}">${esc(r)}</button>`).join("")}</div><div class="card-actions"><button class="quiet-btn" data-edit-collection="${x.id}">Edit collection</button><button class="quiet-btn" data-print-collection="${x.id}">Print</button><button class="quiet-btn" data-delete-collection="${x.id}">Delete</button></div></article>`).join("")}</div>`:`<div class="empty-state">Create collections of related Bible passages, such as promises, parables, prayers, or verses about a particular topic.</div>`;
$("workspaceContent").querySelectorAll("[data-edit-collection]").forEach(b=>b.onclick=()=>openEditor("collection",b.dataset.editCollection));$("workspaceContent").querySelectorAll("[data-delete-collection]").forEach(b=>b.onclick=()=>{if(!confirm("Delete this collection?"))return;collections=collections.filter(x=>x.id!==b.dataset.deleteCollection);store.set("collections",collections);showWorkspace()});$("workspaceContent").querySelectorAll("[data-print-collection]").forEach(b=>b.onclick=()=>{let x=collections.find(y=>y.id===b.dataset.printCollection);if(x)printStudy(x)});$("workspaceContent").querySelectorAll("[data-reference]").forEach(b=>b.onclick=()=>goToRef(b.dataset.reference))}
function printStudy(x){let win=window.open("","_blank");if(!win){toast("Allow pop-ups to print this study");return}let refs=(x.refs||[]).map(ref=>`<li>${esc(ref)}${renderReferenceForPrint(ref)}</li>`).join("");win.document.write(`<!doctype html><html><head><title>${esc(x.title)}</title><style>body{font:15px Georgia,serif;max-width:760px;margin:50px auto;line-height:1.65;color:#222}h1{font-size:28px}h2{font:700 12px Arial;letter-spacing:1px;text-transform:uppercase;margin-top:30px}li{margin:14px 0}.meta{font:12px Arial;color:#666}.body{white-space:pre-wrap}</style></head><body><h1>${esc(x.title)}</h1><div class="meta">${esc(x.category||"")} · ${new Date(x.updated).toLocaleDateString()}</div><h2>Study notes</h2><div class="body">${esc(x.body||"")}</div><h2>Scripture references</h2><ol>${refs}</ol><script>window.onload=()=>window.print()<\/script></body></html>`);win.document.close()}
function renderReferenceForPrint(ref){let m=ref.match(/^(.*)\s+(\d+)(?::(\d+))?$/);if(!m)return "";let bi=BIBLE.findIndex(b=>b.name.toLowerCase()===m[1].toLowerCase()),ch=BIBLE[bi]?.chapters[+m[2]-1];if(!ch)return "";let vs=m[3]?[ch.verses[+m[3]-1]].filter(Boolean):ch.verses;return vs.map((v,i)=>`<p>${m[3]||i+1}. ${esc(v)}</p>`).join("")}

function goToRef(ref){
 let p=parseReference(ref);
 if(!p){toast("Reference not found. Check the book, chapter, and verse.");return}
 bookIndex=p.bi;chapterIndex=p.ci;view="read";
 document.querySelectorAll(".side-action").forEach(x=>x.classList.toggle("active",x.dataset.view==="read"));
 showReader();renderChapter();
 if(p.first){
   let el=document.querySelector(`[data-ref="${CSS.escape(`${p.book} ${p.chapter}:${p.first}`)}"]`);
   if(el){el.scrollIntoView({behavior:"smooth",block:"center"});selectVerse(el)}
 }else window.scrollTo({top:0,behavior:"smooth"});
}
function openSearch(){$("searchOverlay").classList.remove("hidden");$("searchInput").focus();$("searchInput").value="";$("searchResults").innerHTML=""}
function searchBible(){let q=$("searchInput").value.trim().toLowerCase();if(q.length<2){$("searchResults").innerHTML="";return}let out=[],limit=60;for(let bi=0;bi<BIBLE.length&&out.length<limit;bi++){let b=BIBLE[bi];for(let ci=0;ci<b.chapters.length&&out.length<limit;ci++){let ch=b.chapters[ci];for(let vi=0;vi<ch.verses.length&&out.length<limit;vi++){let text=ch.verses[vi];if(text.toLowerCase().includes(q))out.push({ref:`${b.name} ${ch.number}:${vi+1}`,text,bi,ci})}}}
$("searchResults").innerHTML=out.length?out.map(x=>`<div class="result-item" data-book="${x.bi}" data-chapter="${x.ci}" data-ref="${esc(x.ref)}"><div class="result-ref">${esc(x.ref)}</div><div class="result-copy">${esc(x.text)}</div></div>`).join(""):`<div class="empty-state">No matching verses found.</div>`;
$("searchResults").querySelectorAll(".result-item").forEach(el=>el.onclick=()=>{$("searchOverlay").classList.add("hidden");goToRef(el.dataset.ref)});
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
let toastTimer;function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2100)}
init();
