import { validateShare, SHARE_ID, MAX_SHARE_BYTES } from "./project-share-format.mjs";
import { qrMatrix } from "./project-share-qr.mjs";
import { downloadProgram, readWork, saveWork, workHref } from "./creative-state.mjs";
const $=id=>document.getElementById(id);
const tr=(cs,en)=>document.documentElement.lang==="en"?en:cs;
const api="/api/project-shares";
const knownBlock=type=>Object.hasOwn(window.Blockly?.Blocks||{},type)&&
  (["shieldio_setup","shieldio_loop"].includes(type)||typeof window.SHIELDIO_ARDUINO_GENERATOR?.forBlock?.[type]==="function");
const labels={
 shareProjectBtn:["Sdílet","Share"],shareTitle:["Sdílet projekt","Share project"],
 shareNameLabel:["Název projektu","Project name"],
 shareNotice:["Vytvoříš neměnnou kopii. Každý s odkazem získá bloky, C++ i přidané knihovny. Nesdílej hesla ani osobní údaje.","Creates an immutable copy. Anyone with the link gets the blocks, C++ and added libraries. Do not share passwords or personal data."],
 createShareBtn:["Vytvořit nový odkaz","Create new link"],shareCopy:["Kopírovat odkaz","Copy link"],shareMail:["E-mail","Email"],
 shareNative:["Sdílet přes zařízení","Share on device"],shareQrSave:["Uložit QR","Save QR"],shareOpen:["Otevřít kopii","Open copy"],
 shareHistoryLabel:["Historie sdílení","Sharing history"],shareHistoryHint:["Odkazy vytvořené v tomto prohlížeči. Vyber odkaz, který chceš znovu sdílet nebo zrušit.","Links created in this browser. Choose one to share again or revoke."],shareRevoke:["Zrušit odkaz","Revoke link"],shareClose:["Zavřít","Close"],shareUrlLabel:["Odkaz na projekt","Project link"]
};
let started=false,active=null;
function translate(){for(const [id,pair] of Object.entries(labels)){const el=$(id);if(el)el.textContent=tr(...pair);}}
function drawQr(url){
  const matrix=qrMatrix(url),canvas=$("shareQr"),scale=6,quiet=4;
  canvas.width=canvas.height=(matrix.length+quiet*2)*scale;
  const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#000";
  matrix.forEach((row,y)=>row.forEach((dark,x)=>{if(dark)ctx.fillRect((x+quiet)*scale,(y+quiet)*scale,scale,scale);}));
}
function boot(){
  if(started||document.readyState==="loading"||!window.SHIELDIO_EDITOR||!window.SHIELDIO_CREATION_EDITOR)return;
  started=true;const dialog=$("shareDialog"),status=$("shareStatus"),result=$("shareResult"),title=$("shareName");
  const adapter=window.SHIELDIO_CREATION_EDITOR,blocks=window.SHIELDIO_EDITOR;
  const workId=window.SHIELDIO_CREATIVE_ENTRY?.id||"manual",key="shieldio-shares:"+workId;
  let history=[];
  const persist=()=>{try{localStorage.setItem(key,JSON.stringify(history));return true;}catch{return false;}};
  const renderHistory=()=>{
    const list=$("shareHistory");list.replaceChildren();
    for(const entry of history){
      const button=document.createElement("button");button.type="button";button.className="btn btn-ghost";
      button.textContent=entry.title+" · "+entry.id.slice(-6);
      button.setAttribute("aria-pressed",String(entry.id===active?.id));
      button.addEventListener("click",()=>{active=entry;render();status.textContent="";$("shareHistoryWrap").open=false;$("shareCopy").focus();});
      list.append(button);
    }
    $("shareHistoryCount").textContent="("+history.length+")";
    $("shareHistoryWrap").hidden=history.length===0;
  };
  const label=()=>{try{return readWork(localStorage,workId)?.title||tr("Můj projekt","My project");}catch{return tr("Můj projekt","My project");}};
  const render=()=>{
    renderHistory();result.hidden=!active;if(!active)return;
    const url=(location.hostname==="test.code.shieldio.cz"?location.origin:location.hostname==="code.shieldio.cz"?"https://code.shieldio.cz":"https://shieldio.cz")+"/s/"+active.id;
    $("shareCurrentName").textContent=active.title||"Shieldio";$("shareUrl").value=url;$("shareOpen").href=url;
    $("shareMail").href="mailto:?subject="+encodeURIComponent(active.title||"Shieldio")+"&body="+encodeURIComponent(url);
    $("shareNative").hidden=typeof navigator.share!=="function";
    drawQr(url);
  };
  translate();document.addEventListener("shieldio-lang-change",translate);
  function projectSnapshot(name) {
    const data = adapter.snapshot();
    return validateShare({version:1,title:name,mode:data.mode,tools:data.tools,board:data.board,
      bootloader:data.bootloader,source:data.source,blocks:blocks.getProjectState(),libraries:data.libraries},knownBlock);
  }
  $("exportProjectPackage").addEventListener("click", () => {
    try {
      const snapshot = projectSnapshot(label());
      downloadProgram(snapshot.title, JSON.stringify({
        ...snapshot, generatedSource:adapter.snapshot().preview,
        instructions:[
          tr("Tento soubor otevři v Shieldio Code přes Soubor → Otevřít celý projekt.", "Open this file in Shieldio Code under File → Open complete project."),
          tr("Pro Arduino IDE zkopíruj generatedSource do souboru .ino. Vyber desku uvedenou v board. Červená RED používá klasický Nano s ATmega328P.", "For Arduino IDE, copy generatedSource to an .ino file. Select the board specified in board. Shieldio RED uses the classic Nano with ATmega328P."),
          tr("Přidané knihovny jsou v libraries. Knihovnu ShieldioDisplay používanou editorem najdeš v /assets/arduino/ShieldioDisplay.json na stejné doméně jako editor.", "Added libraries are in libraries. The editor's ShieldioDisplay package is available at /assets/arduino/ShieldioDisplay.json on the editor's domain."),
        ],
      }, null, 2), ".shieldio-project.json");
    } catch { $("uploadStatus").textContent = tr("Projekt se nepodařilo exportovat.", "Could not export the project."); }
  });
  const packageInput = $("projectPackageInput");
  $("importProjectPackage").addEventListener("click", () => packageInput.click());
  packageInput.addEventListener("change", async () => {
    const file = packageInput.files[0];
    if (!file) return;
    try {
      // The export includes a generated sketch in addition to the validated
      // editable snapshot, so allow that separately bounded payload.
      if (file.size > MAX_SHARE_BYTES + 1600000) throw new Error("project size");
      const snapshot = validateShare(JSON.parse(await file.text()), knownBlock);
      const record = {
        id:crypto.randomUUID(),title:snapshot.title,mode:snapshot.mode,tools:snapshot.tools,board:snapshot.board,
        bootloader:snapshot.bootloader,libraries:snapshot.libraries,preview:snapshot.source.slice(0,2000),
        checked:[],cap:[],done:false,updated:Date.now(),
      };
      saveWork(localStorage, record, snapshot.blocks, snapshot.source);
      location.assign(workHref(record));
    } catch { $("uploadStatus").textContent = tr("Projekt se nepodařilo otevřít.", "Could not open the project."); }
    finally { packageInput.value = ""; }
  });
  $("shareProjectBtn").addEventListener("click",()=>{
    if($("programmingStudio").dataset.busy==="true")return;
    status.textContent="";title.value=label();
    try{const saved=JSON.parse(localStorage.getItem(key)||"[]");if(Array.isArray(saved)){const stored=saved.filter(e=>SHARE_ID.test(e?.id||"")&&SHARE_ID.test(e?.deleteToken||""));history=[...new Map([...stored,...history].map(e=>[e.id,e])).values()];}}catch{}
    active=history[0]||null;
    $("shareHistoryWrap").open=false;render();dialog.showModal();
  });
  $("shareClose").addEventListener("click",()=>dialog.close());
  $("createShareBtn").addEventListener("click",async()=>{
    $("createShareBtn").disabled=true;status.textContent=tr("Vytvářím odkaz…","Creating link…");
    try{
      const snapshot=projectSnapshot(title.value);
      const response=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(snapshot)});
      if(!response.ok)throw Error("share");
      const saved=await response.json();if(!SHARE_ID.test(saved.id)||!SHARE_ID.test(saved.deleteToken))throw Error("response");
      active={...saved,title:snapshot.title};history.unshift(active);const stored=persist();
      render();status.textContent=stored?tr("Odkaz je připravený. Další změny jej nepřepíšou.","Link ready. Later edits will not overwrite it."):tr("Odkaz je připravený, ale prohlížeč neuložil klíč pro zrušení. Zruš jej před zavřením stránky, pokud jej nechceš ponechat.","Link ready, but the browser could not save the revocation key. Revoke before leaving if you do not want to keep it.");
    }catch{status.textContent=tr("Sdílení se nezdařilo. Zkontroluj připojení nebo velikost projektu.","Could not share. Check the connection or project size.");}
    finally{$("createShareBtn").disabled=false;}
  });
  $("shareCopy").addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText($("shareUrl").value);status.textContent=tr("Odkaz zkopírován.","Link copied.");}
    catch{$("shareUrl").select();status.textContent=tr("Zkopíruj označený odkaz ručně.","Copy the selected link manually.");}
  });
  $("shareNative").addEventListener("click",async()=>{try{await navigator.share({title:active.title,url:$("shareUrl").value});}catch{}});
  $("shareQrSave").addEventListener("click",()=>{const a=document.createElement("a");a.href=$("shareQr").toDataURL("image/png");a.download="shieldio-qr.png";a.click();});
  $("shareRevoke").addEventListener("click",async()=>{
    if(!active||!window.confirm(tr("Zrušit tento odkaz pro všechny? Již vytvořené kopie zůstanou.","Revoke this link for everyone? Existing copies will remain.")))return;
    try{const response=await fetch(api+"/"+active.id,{method:"DELETE",headers:{"X-Delete-Token":active.deleteToken}});
      if(!response.ok)throw Error("revoke");history=history.filter(e=>e.id!==active.id);active=history[0]||null;persist();render();status.textContent=tr("Odkaz byl zrušen.","Link revoked.");
    }catch{status.textContent=tr("Odkaz se nepodařilo zrušit.","Could not revoke link.");}
  });
  const params=new URLSearchParams(location.search);
  if(params.has("share")){
    // creative-entry allocates a fresh local workspace before Blockly starts.
    // Persist only after validation; opening a link never touches the manual draft.
    const id=params.get("share"),load=$("shareLoadDialog"),message=$("shareLoadStatus");
    load.addEventListener("cancel",e=>e.preventDefault());load.showModal();
    message.textContent=tr("Načítám sdílený projekt…","Opening shared project…");
    void (async()=>{
      try{
        if(!SHARE_ID.test(id))throw Error("invalid");
        const response=await fetch(api+"/"+id,{cache:"no-store"});
        if(!response.ok)throw Error("not found");
        const snapshot=validateShare(await response.json(),knownBlock);
        const record={id:workId,title:snapshot.title,mode:snapshot.mode,tools:snapshot.tools,board:snapshot.board,
          bootloader:snapshot.bootloader,libraries:snapshot.libraries,preview:snapshot.source.slice(0,2000),checked:[],cap:[],done:false,updated:Date.now()};
        if(workId==="manual")throw Error("workspace");
        saveWork(localStorage,record,snapshot.blocks,snapshot.source);
        location.replace(workHref(record));
      }catch{message.textContent=tr("Projekt se nepodařilo otevřít. Odkaz může být neplatný, zrušený nebo je plné místní úložiště.","Could not open the project. The link may be invalid or revoked, or local storage may be full.");$("shareLoadExit").hidden=false;}
    })();
  }
}
document.addEventListener("DOMContentLoaded",boot,{once:true});
window.addEventListener("shieldio:editor-ready",boot);
window.addEventListener("shieldio:creation-editor-ready",boot);
boot();
