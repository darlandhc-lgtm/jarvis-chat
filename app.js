const BASE="https://jarvisai.to/v1";
const CATALOG=[
["gpt-6","GPT-6 (Astra)",["low","medium","high","xhigh","max"]],
["gpt-6-astra","GPT-6 Astra",["low","medium","high","xhigh","max"]],
["gpt-5.2","GPT-5.2",["low","medium","high","xhigh"]],
["gpt-5.6","GPT-5.6 (Sol)",["low","medium","high","xhigh","max"]],
["gpt-6.1-terra","GPT-6.1 Terra",["none","low","medium","high","xhigh","max"]],
["gpt-6.3-astra","GPT-6.3 Astra",["low","medium","high","xhigh","max"]],
["gpt-6.2-sol","GPT-6.2 Sol",["low","medium","high","xhigh","max"]],
["gpt-6.2-astra","GPT-6.2 Astra",["low","medium","high","xhigh","max"]],
["gpt-6.1-sol","GPT-6.1 Sol",["low","medium","high","xhigh","max"]],
["gpt-6-sol","GPT-6 Sol",["none","low","medium","high","xhigh","max"]],
["gpt-5.6-sol","GPT-5.6 Sol",["low","medium","high","xhigh","max"]],
["gpt-5.6-terra","GPT-5.6 Terra",["low","medium","high","xhigh","max"]],
["gpt-6-luna","GPT-6 Luna",["none","low","medium","high","xhigh","max"]],
["gpt-5.6-luna","GPT-5.6 Luna",["low","medium","high","xhigh","max"]],
["gpt-5.5","GPT-5.5",["low","medium","high","xhigh"]],
["gpt-5.4","GPT-5.4",["low","medium","high","xhigh"]],
["gpt-5.4-mini","GPT-5.4 Mini",["low","medium","high","xhigh"]],
["gpt-5.3-codex-spark","GPT-5.3 Codex Spark",["low","medium","high"]],
["codex-mini-latest","Codex Mini",["low","medium","high"]]
];
const $=id=>document.getElementById(id);
let threads=JSON.parse(localStorage.getItem("jc_threads")||"[]"),active=localStorage.getItem("jc_active")||null,files=[];
const model=$("model"),variant=$("variant");
CATALOG.forEach(([id,name])=>{let o=document.createElement("option");o.value=id;o.textContent=name;model.append(o)});
function save(){localStorage.setItem("jc_threads",JSON.stringify(threads));if(active)localStorage.setItem("jc_active",active)}
function current(){return threads.find(t=>t.id===active)}
function esc(s){return s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
function render(){let box=$("messages"),t=current();box.innerHTML="";if(!t||!t.messages.length){box.innerHTML='<div class="empty"><h1>Como posso ajudar?</h1><p>Converse com os modelos disponíveis na sua conta Jarvis.</p></div>';return}
 t.messages.forEach(m=>{let d=document.createElement("div");d.className="msg "+m.role;d.innerHTML="<small>"+(m.role==="user"?"Você":"Jarvis")+"</small>"+esc(m.text||"");box.append(d)});box.scrollTop=box.scrollHeight}
function newThread(){let t={id:crypto.randomUUID(),title:"Nova conversa",messages:[],model:model.value};threads.unshift(t);active=t.id;save();render()}
function renderThreads(){let d=$("threads");d.innerHTML="";threads.forEach(t=>{let b=document.createElement("button");b.className="thread"+(t.id===active?" active":"");b.textContent=t.title;b.onclick=()=>{active=t.id;save();render();$("drawer").classList.remove("open");};d.append(b)})}
function updateVariants(){let item=CATALOG.find(x=>x[0]===model.value);variant.innerHTML="";(item?.[2]||["low","medium","high"]).forEach(v=>{let o=document.createElement("option");o.value=v;o.textContent=v;variant.append(o)})}
model.onchange=updateVariants;updateVariants();
$("apiKey").value=localStorage.getItem("jc_key")||"";$("instructions").value=localStorage.getItem("jc_instructions")||"";
$("saveSettings").onclick=()=>{localStorage.setItem("jc_key",$("apiKey").value.trim());localStorage.setItem("jc_instructions",$("instructions").value);alert("Configurações salvas neste navegador.")};
$("clearKey").onclick=()=>{localStorage.removeItem("jc_key");$("apiKey").value="";alert("Chave apagada do armazenamento local.")};
$("newBtn").onclick=newThread;$("historyBtn").onclick=()=>{$("drawer").classList.add("open");renderThreads()};$("closeDrawer").onclick=()=>$("drawer").classList.remove("open");
$("deleteHistory").onclick=()=>{if(confirm("Apagar todas as conversas deste aparelho?")){threads=[];active=null;save();render();renderThreads()}};
$("attachImage").onclick=()=>$("imageInput").click();$("attachPdf").onclick=()=>$("pdfInput").click();
$("imageInput").onchange=e=>{files.push(...[...e.target.files].map(f=>({file:f,type:"image"})));showFiles();e.target.value=""};
$("pdfInput").onchange=e=>{files.push(...[...e.target.files].map(f=>({file:f,type:"pdf"})));showFiles();e.target.value=""};
function showFiles(){$("fileInfo").textContent=files.map(x=>x.file.name).join(" · ")}
async function toData(file){return new Promise((res,rej)=>{let r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)})}
async function extractPdfText(buf){
 const pdfjs=await import("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs");
 pdfjs.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";
 const pdf=await pdfjs.getDocument({data:buf}).promise;let pages=[];
 for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n);const tc=await page.getTextContent();pages.push(tc.items.map(x=>x.str).join(" "))}
 return pages.join("\\n");
}
async function send(){
 const key=$("apiKey").value.trim()||localStorage.getItem("jc_key");if(!key){alert("Informe sua nova chave Jarvis nas configurações.");return}
 const text=$("prompt").value.trim();if(!text&&!files.length)return;
 if(!current())newThread();let t=current();let modelId=model.value;let variantValue=variant.value;
 const previousMessages=t.messages.map(m=>({role:m.role,text:m.contextText||m.text||""}));
 let userText=text+(files.length?"\n[Anexos: "+files.map(x=>x.file.name).join(", ")+"]":"");
 t.title=t.messages.length?t.title:(text.slice(0,36)||"Anexos");t.model=modelId;
 const userMessage={role:"user",text:userText,contextText:userText};
 t.messages.push(userMessage);let answer={role:"assistant",text:""};t.messages.push(answer);$("prompt").value="";render();save();$("send").disabled=true;
 try{
  let content=[];if(text)content.push({type:"input_text",text});
  for(const item of files){
   if(item.type==="image"){let data=await toData(item.file);content.push({type:"input_image",image_url:data})}
   else {let buf=await item.file.arrayBuffer();let extracted=await extractPdfText(buf);if(!extracted.trim())throw new Error("Não foi possível extrair texto deste PDF. PDFs digitalizados precisam de OCR.");const pdfContext="\n\nConteúdo extraído do PDF "+item.file.name+":\n"+extracted;userMessage.contextText+=pdfContext;content.push({type:"input_text",text:pdfContext})}
  }
  const history=previousMessages.filter(m=>m.text.trim()).map(m=>({role:m.role,content:m.text}));
  let input=[...history,{role:"user",content}];let instr=localStorage.getItem("jc_instructions");let body={model:modelId,input,store:false,stream:true,reasoning:{effort:variantValue}};if(instr)body.instructions=instr;
  const resp=await fetch(BASE+"/responses",{method:"POST",headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(body)});
  if(!resp.ok){let err=await resp.text();throw new Error("HTTP "+resp.status+": "+err.slice(0,700))}
  if(!resp.body)throw new Error("Este navegador não recebeu fluxo de resposta.");
  const reader=resp.body.getReader(),decoder=new TextDecoder();let buffer="";
  while(true){let {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});let chunks=buffer.split("\n\n");buffer=chunks.pop();for(let chunk of chunks){for(let line of chunk.split("\n")){if(!line.startsWith("data:"))continue;let raw=line.slice(5).trim();if(raw==="[DONE]")continue;try{let ev=JSON.parse(raw);if(ev.type==="response.output_text.delta")answer.text+=ev.delta||"";else if(ev.type==="response.failed"||ev.type==="error")throw new Error(ev.error?.message||"Falha na resposta");}catch(e){if(e instanceof SyntaxError){}else throw e}}render()}}
  if(!answer.text)answer.text="O servidor encerrou a resposta sem texto visível.";
 }catch(e){answer.text="Erro: "+e.message+"\n\nVerifique a chave, o modelo, a compatibilidade do endpoint e as permissões CORS do Jarvis."}
 finally{files=[];showFiles();$("send").disabled=false;save();render()}
}
$("send").onclick=send;$("prompt").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}});
if(!current())newThread();render();if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});
