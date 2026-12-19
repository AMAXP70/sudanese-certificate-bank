import { supabase } from "./supabase.js";

const SERVICE = "admin-service";
const $ = (id) => document.getElementById(id);
const state = { user:null, permissions:new Set(), cache:{subjects:[],topics:[],questions:[],previous_exams:[],mock_exams:[],students:[],subscriptions:[]} };
const permission = (resource, action) => state.permissions.has(`${resource}:${action}`);
const esc = (v="") => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function notice(message, error=false){ const n=$("notice"); n.textContent=message; n.className=error?"notice error":"notice"; n.hidden=false; window.scrollTo({top:0,behavior:"smooth"}); }
async function api(action,payload={}){ const {data,error}=await supabase.functions.invoke(SERVICE,{body:{action,...payload}}); if(error) throw new Error(error.message); if(!data?.success) throw new Error(data?.error||"تعذر تنفيذ العملية"); return data.data; }
function can(resource,action){return permission(resource,action)}
function actionButtons(resource,id,extra=""){let s=""; if(can(resource,"update"))s+=`<button class="small-btn gold" data-op="edit" data-resource="${resource}" data-id="${esc(id)}">تعديل</button>`; if(can(resource,"delete"))s+=`<button class="small-btn red" data-op="delete" data-resource="${resource}" data-id="${esc(id)}">حذف</button>`; return s+extra}
function rowEmpty(cols,msg="لا توجد بيانات"){return `<tr><td colspan="${cols}" class="muted">${msg}</td></tr>`}
function showSection(key){document.querySelectorAll(".admin-section").forEach(x=>x.classList.toggle("active",x.id===`section-${key}`));document.querySelectorAll(".nav-link").forEach(x=>x.classList.toggle("active",x.dataset.section===key));const b=document.querySelector(`[data-section="${key}"]`);$("pageTitle").textContent=b?.textContent||"الرئيسية";$("adminSidebar").classList.remove("open");$("sidebarOverlay").classList.remove("show")}
function applyPermissions(){document.querySelectorAll("[data-permission]").forEach(el=>{const [r,a]=el.dataset.permission.split(":");el.hidden=!can(r,a)});document.querySelectorAll("[data-action-permission]").forEach(el=>{const [r,a]=el.dataset.actionPermission.split(":");el.hidden=!can(r,a)});document.querySelectorAll(".nav-link[data-permission]").forEach(el=>{const [r,a]=el.dataset.permission.split(":");el.hidden=!can(r,a)});if(![...document.querySelectorAll(".nav-link")].some(x=>!x.hidden&&x.dataset.section!=="overview")){}}
async function load(resource,action=`list_${resource}`){return await api(action)}
async function loadSubjects(){if(can("subjects","view"))state.cache.subjects=await load("subjects");if(can("topics","view"))state.cache.topics=await load("topics");renderSubjects()}
function renderSubjects(){$("subjectsTableBody").innerHTML=state.cache.subjects.map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(x.description)}</td><td>${esc(x.display_order)}</td><td>${actionButtons("subjects",x.id)}</td></tr>`).join("")||rowEmpty(4);$("topicsTableBody").innerHTML=state.cache.topics.map(x=>`<tr><td>${esc(x.title)}</td><td>${esc(state.cache.subjects.find(s=>s.id===x.subject_id)?.name||"")}</td><td>${esc(x.description)}</td><td>${actionButtons("topics",x.id)}</td></tr>`).join("")||rowEmpty(4)}
async function loadQuestions(){state.cache.questions=await load("questions");$("questionsTableBody").innerHTML=state.cache.questions.map(x=>`<tr><td>${esc(x.question_text)}</td><td>${esc(x.question_type)}</td><td>${esc(x.difficulty)}</td><td>${actionButtons("questions",x.id,can("questions","update")?`<button class="small-btn" data-op="options" data-id="${esc(x.id)}">الخيارات</button>`:"")}</td></tr>`).join("")||rowEmpty(4)}
async function loadPrevious(){state.cache.previous_exams=await api("list_previous_exams");$("previousExamsTableBody").innerHTML=state.cache.previous_exams.map(x=>`<tr><td>${esc(x.title)}</td><td>${esc(x.exam_year)}</td><td>${can("previous_exams","view")?`<button class="small-btn" data-op="open-pdf" data-id="${esc(x.id)}">فتح الملف</button>`:""}${actionButtons("previous_exams",x.id)}</td></tr>`).join("")||rowEmpty(3)}
async function loadMocks(){state.cache.mock_exams=await load("mock_exams");$("mockExamsTableBody").innerHTML=state.cache.mock_exams.map(x=>`<tr><td>${esc(x.title)}</td><td>${esc(x.duration_minutes)} دقيقة</td><td>${esc(x.total_marks??"—")}</td><td>${actionButtons("mock_exams",x.id,can("mock_exams","update")?`<button class="small-btn" data-op="assign" data-id="${esc(x.id)}">تعيين الأسئلة</button>`:"")}</td></tr>`).join("")||rowEmpty(4)}
async function loadStudents(){state.cache.students=await api("list_students");$("studentsTableBody").innerHTML=state.cache.students.map(x=>{let extra="";if(can("students","activate"))extra+=`<button class="small-btn" data-op="student-activate" data-id="${esc(x.id)}">تفعيل</button>`;if(can("students","disable"))extra+=`<button class="small-btn red" data-op="student-disable" data-id="${esc(x.id)}">تعطيل</button>`;return `<tr><td>${esc(x.full_name)}</td><td>${esc(x.email)}</td><td>${esc(x.created_at?new Date(x.created_at).toLocaleDateString("ar"): "—")}</td><td>${actionButtons("students",x.id,extra)}</td></tr>`}).join("")||rowEmpty(4)}
async function loadSubscriptions(){state.cache.subscriptions=await api("list_subscriptions");$("subscriptionsTableBody").innerHTML=state.cache.subscriptions.map(x=>{let extra="";if(can("subscriptions","activate"))extra+=`<button class="small-btn" data-op="sub-activate" data-id="${esc(x.student_id)}">تفعيل</button>`;if(can("subscriptions","extend"))extra+=`<button class="small-btn" data-op="sub-extend" data-id="${esc(x.student_id)}">تمديد</button>`;if(can("subscriptions","cancel"))extra+=`<button class="small-btn red" data-op="sub-cancel" data-id="${esc(x.student_id)}">إلغاء</button>`;return `<tr><td>${esc(x.profiles?.full_name||"—")}</td><td>${esc(x.profiles?.email||"—")}</td><td>${esc(x.status)}</td><td>${esc(x.subscription_ends_at?new Date(x.subscription_ends_at).toLocaleDateString("ar"):"—")}</td><td>${extra}</td></tr>`}).join("")||rowEmpty(5)}
function field(name,label,value="",type="text",required=true){return `<div class="field"><label>${label}</label><input name="${name}" type="${type}" value="${esc(value)}" ${required?"required":""}></div>`}
function selectField(name,label,options,value=""){return `<div class="field"><label>${label}</label><select name="${name}" required>${options.map(o=>`<option value="${esc(o.value)}" ${o.value===value?"selected":""}>${esc(o.label)}</option>`).join("")}</select></div>`}
function textarea(name,label,value=""){return `<div class="field"><label>${label}</label><textarea name="${name}">${esc(value)}</textarea></div>`}
function openModal(title,fields,onSave){$("modalTitle").textContent=title;$("modalFields").innerHTML=fields;$("appModal").classList.add("open");$("modalForm").onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.currentTarget);const values=Object.fromEntries(fd.entries());try{$("modalSave").disabled=true;await onSave(values,e.currentTarget);$("appModal").classList.remove("open");notice("تم الحفظ بنجاح");await refreshCurrent()}catch(err){notice(err.message,true)}finally{$("modalSave").disabled=false}}}
function closeModal(){$("appModal").classList.remove("open")}
let currentSection="overview";async function refreshCurrent(){if(currentSection==="subjects")await loadSubjects();if(currentSection==="questions")await loadQuestions();if(currentSection==="previous_exams")await loadPrevious();if(currentSection==="mock_exams")await loadMocks();if(currentSection==="students")await loadStudents();if(currentSection==="subscriptions")await loadSubscriptions()}
function fileToBase64(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(",")[1]);r.onerror=reject;r.readAsDataURL(file)})}
async function addSubject(){openModal("إضافة مادة",field("name","اسم المادة")+textarea("description","الوصف")+field("display_order","ترتيب العرض","0","number",false),async v=>api("create_subjects",{name:v.name,description:v.description,display_order:Number(v.display_order||0)}))}
async function addTopic(){if(!state.cache.subjects.length)await loadSubjects();openModal("إضافة موضوع",selectField("subject_id","المادة",state.cache.subjects.map(x=>({value:x.id,label:x.name})))+field("title","عنوان الموضوع")+textarea("description","الوصف")+field("display_order","ترتيب العرض","0","number",false),async v=>api("create_topics",{subject_id:v.subject_id,title:v.title,description:v.description,display_order:Number(v.display_order||0)}))}
function questionTopics(subjectId, selectedId=""){
  return state.cache.topics.filter(x=>x.subject_id===subjectId).map(x=>`<option value="${esc(x.id)}" ${x.id===selectedId?"selected":""}>${esc(x.title)}</option>`).join("");
}
function questionOptionsMarkup(type="mcq", saved=[]){
  if(type==="direct") return `<p class="muted">السؤال المباشر لا يحتاج إلى خيارات.</p>`;
  const values=type==="true_false"?["صح","خطأ"]:[0,1,2,3].map(i=>saved[i]?.option_text||"");
  const correctIndex=saved.findIndex(x=>x.is_correct);
  return `<div class="question-option-editor" style="display:grid;gap:10px">
    ${values.map((value,i)=>`<div class="field" style="display:grid;grid-template-columns:34px 1fr auto;align-items:center;gap:8px">
      <strong>${type==="true_false"?(i===0?"✓":"✕"):String.fromCharCode(65+i)}</strong>
      <input name="option_${i}" type="text" maxlength="1000" value="${esc(value)}" placeholder="${type==="true_false"?(i===0?"صح":"خطأ"):`الخيار ${String.fromCharCode(65+i)}`}" ${type==="true_false"?"readonly":"required"}>
      <label style="display:flex;align-items:center;gap:5px;white-space:nowrap"><input type="radio" name="correct_option" value="${i}" ${correctIndex===i?"checked":""} required> صحيحة</label>
    </div>`).join("")}
  </div>`;
}
function questionEditorFields(question={}, options=[]){
  const subjectId=question.subject_id||state.cache.subjects[0]?.id||"";
  const type=question.question_type||"mcq";
  const subjects=state.cache.subjects.map(x=>({value:x.id,label:x.name}));
  const topics=questionTopics(subjectId,question.topic_id||"");
  return `<div class="field"><label>1. المادة</label><select name="subject_id" id="editorSubject" required>${subjects.map(x=>`<option value="${esc(x.value)}" ${x.value===subjectId?"selected":""}>${esc(x.label)}</option>`).join("")}</select></div>
  <div class="field"><label>2. موضوع المادة</label><select name="topic_id" id="editorTopic"><option value="">بدون موضوع</option>${topics}</select></div>
  <div class="field"><label>3. مستوى الصعوبة</label><select name="difficulty" required><option value="easy" ${question.difficulty==="easy"?"selected":""}>سهل</option><option value="medium" ${(!question.difficulty||question.difficulty==="medium")?"selected":""}>متوسط</option><option value="hard" ${question.difficulty==="hard"?"selected":""}>صعب</option></select></div>
  <div class="field"><label>نوع السؤال</label><select name="question_type" id="editorQuestionType"><option value="mcq" ${type==="mcq"?"selected":""}>اختيار من متعدد</option><option value="true_false" ${type==="true_false"?"selected":""}>صح أو خطأ</option><option value="direct" ${type==="direct"?"selected":""}>مباشر</option></select></div>
  <div class="field"><label>4. نص السؤال</label><textarea name="question_text" required>${esc(question.question_text||"")}</textarea></div>
  <div class="field" id="editorOptionsWrap" style="${type==="direct"?"display:none":""}"><label>5–6. الخيارات وحدد الإجابة الصحيحة</label><div id="editorOptions">${questionOptionsMarkup(type,options)}</div></div>
  <div class="field"><label>7. الشرح</label><textarea name="explanation">${esc(question.explanation||"")}</textarea></div>
  <div class="field"><label><input type="checkbox" name="is_recommended" ${question.is_recommended?"checked":""}> سؤال موصى به</label></div>
  <div class="field"><label><input type="checkbox" name="is_active" ${question.is_active!==false?"checked":""}> سؤال نشط</label></div>`;
}
function bindQuestionEditor(){
  const fields=$("modalFields");
  const subject=fields.querySelector("#editorSubject"),topic=fields.querySelector("#editorTopic"),type=fields.querySelector("#editorQuestionType");
  subject?.addEventListener("change",()=>{topic.innerHTML=`<option value="">بدون موضوع</option>${questionTopics(subject.value)}`;});
  type?.addEventListener("change",()=>{
    const wrap=fields.querySelector("#editorOptionsWrap");
    const options=fields.querySelector("#editorOptions");
    const direct=type.value==="direct";
    wrap.style.display=direct?"none":"";
    options.innerHTML=questionOptionsMarkup(type.value,[]);
  });
}
async function openQuestionEditor(question=null){
  if(!can("subjects","view")||!can("topics","view")) throw new Error("تحتاج صلاحية عرض المواد والموضوعات لإضافة السؤال.");
  if(!state.cache.subjects.length||!state.cache.topics.length) await loadSubjects();
  let options=[];
  if(question && question.question_type!=="direct") options=await api("get_question_options",{question_id:question.id});
  const editing=Boolean(question);
  const type=question?.question_type||"mcq";
  if(!can("questions",editing?"update":"create")) throw new Error("ليست لديك صلاحية تنفيذ هذه العملية.");
  if(type!=="direct"&&!can("questions","update")) throw new Error("حفظ خيارات السؤال يتطلب صلاحية تعديل الأسئلة. اطلب من المدير تفعيلها لك.");
  openModal(editing?"تعديل السؤال":"إضافة سؤال",questionEditorFields(question||{},Array.isArray(options)?options:[]),async(v)=>{
    const questionText=v.question_text.trim();
    if(!v.subject_id||!questionText) throw new Error("حدد المادة واكتب نص السؤال.");
    const questionType=v.question_type||"mcq";
    let prepared=[];
    if(questionType!=="direct"){
      const count=questionType==="true_false"?2:4;
      prepared=Array.from({length:count},(_,i)=>({option_text:questionType==="true_false"?(i===0?"صح":"خطأ"):String(v[`option_${i}`]||"").trim(),is_correct:String(v.correct_option)===String(i)}));
      if(prepared.some(x=>!x.option_text)) throw new Error("أكمل جميع الخيارات الأربعة.");
      if(prepared.filter(x=>x.is_correct).length!==1) throw new Error("حدد إجابة صحيحة واحدة فقط.");
    }
    const payload={subject_id:v.subject_id,topic_id:v.topic_id||null,question_text:questionText,question_type:questionType,difficulty:v.difficulty,explanation:v.explanation||"",is_recommended:Boolean($("modalForm").elements.is_recommended?.checked),is_active:Boolean($("modalForm").elements.is_active?.checked)};
    let questionId=question?.id;
    if(editing) await api("update_questions",{id:questionId,...payload});
    else {const created=await api("create_questions",payload);questionId=created?.id||created?.question?.id;}
    if(questionType!=="direct"){
      if(!questionId) throw new Error("تم حفظ السؤال لكن لم يتم استلام معرّفه لحفظ الخيارات.");
      await api("save_question_options",{question_id:questionId,options:prepared});
    }
  });
  bindQuestionEditor();
}
async function addQuestion(){return openQuestionEditor(null)}
async function addPrevious(){if(!state.cache.subjects.length)await loadSubjects();openModal("إضافة امتحان سابق",selectField("subject_id","المادة",state.cache.subjects.map(x=>({value:x.id,label:x.name})))+field("title","عنوان الامتحان")+field("exam_year","السنة","2025","number")+`<div class="field"><label>ملف الامتحان PDF</label><input name="pdf" type="file" accept="application/pdf" required></div><div class="field"><label>ملف الإجابة PDF (اختياري)</label><input name="answer" type="file" accept="application/pdf"></div>`,async(v,form)=>{const pdf=form.elements.pdf.files[0],answer=form.elements.answer.files[0];await api("create_previous_exam",{subject_id:v.subject_id,title:v.title,exam_year:Number(v.exam_year),pdf_base64:await fileToBase64(pdf),...(answer?{answer_pdf_base64:await fileToBase64(answer)}:{})})})}
async function addMock(){openModal("إضافة امتحان تجريبي",field("title","عنوان الامتحان")+textarea("description","الوصف")+field("duration_minutes","المدة بالدقائق","60","number"),async v=>api("create_mock_exams",{title:v.title,description:v.description,duration_minutes:Number(v.duration_minutes)}))}
async function addStudent(){openModal("إضافة طالب",field("name","اسم الطالب")+field("email","البريد الإلكتروني","", "email"),async v=>api("create_student",{name:v.name,email:v.email}))}
$("sideNav").addEventListener("click",async e=>{const b=e.target.closest("[data-section]");if(!b||b.hidden)return;currentSection=b.dataset.section;showSection(currentSection);try{await refreshCurrent()}catch(err){notice(err.message,true)}});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-op]");if(!b)return;const id=b.dataset.id,op=b.dataset.op,res=b.dataset.resource;try{if(op==="delete"){if(!confirm("هل تريد حذف هذا السجل نهائياً؟"))return;const map={subjects:"delete_subjects",topics:"delete_topics",questions:"delete_questions",mock_exams:"delete_mock_exams",students:"delete_student"};await api(map[res],res==="students"?{student_id:id,confirm:true}:{id});await refreshCurrent();notice("تم الحذف");}
else if(op==="edit"){const map={subjects:"subjects",topics:"topics",questions:"questions",mock_exams:"mock_exams"};const item=state.cache[map[res]]?.find(x=>x.id===id);if(res==="students"){const st=state.cache.students.find(x=>x.id===id);openModal("تعديل بيانات الطالب",field("name","الاسم",st.full_name)+field("email","البريد",st.email,"email"),v=>api("update_student",{student_id:id,name:v.name,email:v.email}));return}if(!item)return;if(res==="questions"){await openQuestionEditor(item);return}let fields=Object.entries(item).filter(([k])=>["name","description","display_order","title","subject_id","question_text","question_type","difficulty","explanation","topic_id","duration_minutes","is_active"].includes(k)).map(([k,v])=>k==="description"||k==="question_text"||k==="explanation"?textarea(k,k,v):field(k,k,v??"",k==="display_order"||k==="duration_minutes"?"number":"text",false)).join("");openModal("تعديل",fields,v=>api(`update_${res}`,{id,...v,display_order:v.display_order===""?undefined:Number(v.display_order),duration_minutes:v.duration_minutes===""?undefined:Number(v.duration_minutes)}));}
else if(op==="options"){const item=state.cache.questions.find(x=>x.id===id);if(item)await openQuestionEditor(item)}
else if(op==="open-pdf"){const r=await api("previous_exam_signed_url",{id,kind:"exam"});window.open(r.signed_url,"_blank","noopener")}
else if(op==="assign"){const all=state.cache.questions.length?state.cache.questions:await loadQuestions();const ids=prompt("أدخل معرّفات الأسئلة مفصولة بفاصلة. يمكنك نسخ المعرّفات من بيانات الأسئلة.");if(ids!==null){const questions=ids.split(",").map(x=>({question_id:x.trim(),marks:1})).filter(x=>x.question_id);await api("assign_mock_exam_questions",{mock_exam_id:id,questions});notice("تم تعيين الأسئلة")}}
else if(op==="student-disable"||op==="student-activate"){await api(op==="student-disable"?"disable_student":"activate_student",{student_id:id});await loadStudents();notice("تم تحديث حالة الطالب")}
else if(op.startsWith("sub-")){const days=op==="sub-cancel"?null:Number(prompt("عدد الأيام؟","30"));if(op!=="sub-cancel"&&(!days||days<1))return;const action=op==="sub-activate"?"activate_subscription":op==="sub-extend"?"extend_subscription":"cancel_subscription";await api(action,{student_id:id,...(days?{days}:{})});await loadSubscriptions();notice("تم تحديث الاشتراك")}}
catch(err){notice(err.message,true)}});
$("addSubjectBtn").onclick=()=>addSubject().catch(e=>notice(e.message,true));$("addTopicBtn").onclick=()=>addTopic().catch(e=>notice(e.message,true));$("addQuestionBtn").onclick=()=>addQuestion().catch(e=>notice(e.message,true));$("addPreviousExamBtn").onclick=()=>addPrevious().catch(e=>notice(e.message,true));$("addMockExamBtn").onclick=()=>addMock().catch(e=>notice(e.message,true));$("addStudentBtn").onclick=()=>addStudent().catch(e=>notice(e.message,true));$("refreshSubscriptions").onclick=()=>loadSubscriptions().catch(e=>notice(e.message,true));
$("modalClose").onclick=$("modalCancel").onclick=closeModal;$("appModal").addEventListener("click",e=>{if(e.target===$("appModal"))closeModal()});
$("menuToggle").onclick=()=>{$("adminSidebar").classList.add("open");$("sidebarOverlay").classList.add("show")};$("sidebarOverlay").onclick=()=>{$("adminSidebar").classList.remove("open");$("sidebarOverlay").classList.remove("show")};
$("logoutBtn").onclick=async()=>{await supabase.auth.signOut();location.href="./index.html"};
async function init(){try{const {data:{user},error}=await supabase.auth.getUser();if(error||!user)throw new Error("يرجى تسجيل الدخول أولاً");state.user=user;const {data:profile,error:pe}=await supabase.from("profiles").select("id,full_name,role").eq("id",user.id).maybeSingle();if(pe)throw pe;if(!profile||profile.role!=="moderator")throw new Error("هذا الحساب ليس حساب مشرف");const {data:account,error:ae}=await supabase.from("moderator_accounts").select("is_active").eq("id",user.id).maybeSingle();if(ae)throw ae;if(!account?.is_active)throw new Error("حساب المشرف غير مفعل");const {data:perms,error:permError}=await supabase.from("moderator_permissions").select("resource,action").eq("moderator_id",user.id);if(permError)throw new Error("تعذر قراءة صلاحياتك: "+permError.message);state.permissions=new Set((perms||[]).map(p=>`${p.resource}:${p.action}`));$("userWelcome").textContent=`مرحباً ${profile.full_name||""}`;applyPermissions();for(const [r,act] of [["subjects","view"],["topics","view"],["questions","view"],["previous_exams","view"],["mock_exams","view"],["students","view"],["subscriptions","view"]])if(can(r,act)){const nav=document.querySelector(`[data-section="${r==="topics"?"subjects":r}"]`);if(nav)nav.hidden=false} }catch(err){notice(err.message,true);if(/ليس حساب مشرف|يرجى تسجيل الدخول|غير مفعل/.test(err.message)){setTimeout(()=>location.href="./index.html",2200)}}}
init();
