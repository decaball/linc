"use strict";
const app = document.querySelector("#app");
const key = "linc.file_disability_claim.v1";
const fresh = () => ({ step: 0, received: false, approved: false });
const state = () => JSON.parse(localStorage.getItem(key) || "null") || fresh();
const session = role => sessionStorage.getItem(key + role) === "yes";
const pages = ["claims", "practice", "member", "timeline", "examiner"];
const route = () => pages.includes(location.hash.slice(1)) ? location.hash.slice(1) : "claims";
const go = page => { location.hash = page; render(); };
const save = patch => localStorage.setItem(key, JSON.stringify({ ...state(), ...patch }));
const btn = (action, label, primary = true) => `<button type="button" data-action="${action}" class="${primary ? "primary" : ""}">${label}</button>`;
const panel = (title, content) => `<section class="panel"><h2>${title}</h2><div class="body">${content}</div></section>`;
const details = pairs => "<dl>" + pairs.map(([k,v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("") + "</dl>";
const form = (action, fields, submit) => `<form data-form="${action}"><div class="fields">${fields}</div><p class="error" role="alert"></p><button class="primary">${submit}</button></form>`;
const field = (name, label, placeholder = "") => `<label>${label}<input name="${name}" required placeholder="${placeholder}" autocomplete="off"></label>`;
const select = (name, label, options) => `<label>${label}<select name="${name}" aria-label="${label}" required><option value="">Select…</option>${options.map(v => `<option>${v}</option>`).join("")}</select></label>`;
const intro = (area, title, desc) => `<div class="kicker">${area}</div><h1>${title}</h1><p class="muted">${desc}</p>`;
const grid = (left,right) => `<div class="grid">${left}${right}</div>`;
const memberFacts = [["Member ID","88-4471"],["Date of birth","Mar 4, 1988"],["Employer","Meridian Health Systems"],["Leave ID","LV-220914"],["Group policy","GL3001"]];
const signed = "AF-88241 · signed Jan 6, 2027 at 10:42";
const result = () => state().step === 6 ? { claim_number:"DIS-4471208", aps_request_id:"APS-88241" } : null;
window.lincolnClaims = Object.freeze({ getFilingResult: result });
const record = '<div class="row"><div class="record"><strong>Ryan Whitfield</strong><br><span class="mono">LV-220914</span> · Short-term disability</div><span class="pill">Intake</span></div>';
const steps = ["Create claim record","Verify employer eligibility","Set coverage and authorization","Locate treating provider","Submit statement request","Filing confirmation"];
function progress(step) {
  return panel("Filing checklist",'<ol class="steps">'+steps.map((name,i)=>`<li class="${i === Math.min(step,5) ? "active" : ""}"><b>${i < step ? "✓" : i+1}</b>${name}</li>`).join("")+"</ol>");
}
function recentClaims() {
  const claims = [
    ["DIS-4471206", "Casey Bennett", "Awaiting physician statement"],
    ["DIS-4471193", "Alex Moreno", "In examiner review"],
    ["DIS-4471178", "Taylor Reed", "Closed"]
  ];
  const rows = claims.map(([id, member, status]) =>
    `<tr><td class="mono">${id}</td><td>${member}</td><td>${status}</td></tr>`
  ).join("");
  return panel("Recent claims", `<table class="recent-claims" aria-label="Recent claims">
    <thead><tr><th scope="col">Claim number</th><th scope="col">Member</th><th scope="col">Status</th></tr></thead>
    <tbody>${rows}</tbody></table>`);
}
function consoleView(s) {
  const head = s.step === 6
    ? intro("Group benefits / Disability", "Filing confirmation", "Ryan Whitfield · Short-term disability")
    : intro("Group benefits / Disability", "Claims intake", "Specialist work queue for disability and concurrent leave claims.");
  let content;
  if (s.step === 0) {
    if (s.memberMatched) {
      content = panel("New disability claim", record + details([["Employer","Meridian Health Systems"],["Member ID","88-4471"]]) +
        form("create", select("leave","Leave ID",["LV-220914"]) + select("policy","Group policy",["GL3001"]), "Create claim record"));
    } else {
      content = panel("Member lookup", form("find-member", field("member","Member ID"), "Find member")) + recentClaims();
    }
  }
  if (s.step === 1) content = panel("Employer eligibility file",details([["Claim number","DIS-4471208"],["Claimant","Ryan Whitfield"],["Employer","Meridian Health Systems"]])+form("lookup",field("member","Find member in employer file","Member ID"),"Look up eligibility"));
  if (s.step === 2) content = panel("Employer eligibility match",details([["Member","88-4471 · Ryan Whitfield"],["Hire date","Jun 3, 2019"],["Annual salary","$78,000"],["Group coverage","GL3001 · 60% of salary"],["Family leave","FMLA eligible"]])+form("coverage",select("days","Elimination period",["7 days","14 days","30 days"])+select("auth","Document locker",[signed]),"Attach authorization and save coverage"));
  if (s.step >= 3) {
    const filed = s.step === 6;
    let status = filed ? "Awaiting physician statement" : "Pending APS request";
    if (s.received) status = "Decision-ready";
    if (s.approved) status = "Approved";
    const summary = filed ? panel("Claim filed", details([
      ["Claim number", result().claim_number],
      ["Claim status", status],
      ["APS reference", result().aps_request_id],
      ["Requested from", "Dr. Patel · Northside Orthopaedics"]
    ])) : "";
    const fields = [...memberFacts, ["Hire date","Jun 3, 2019"], ["Annual salary","$78,000"],
      ["Elimination period","7 days"], ["Authorization",signed]];
    if (!filed) fields.push(["Claim status",status]);
    const links = btn("practice", filed ? "View provider receipt" : "Open practice portal", !filed)
      + btn("examiner","Examiner queue",false);
    content = summary + panel(filed ? "Claim details" : "Claim record · DIS-4471208",
      details(fields) + '<div class="actions">' + links + '</div>');
  }
  const checklistStep = [0, 1, 2, 3, 3, 4, 6][s.step];
  return `<div class="intake-layout"><aside>${progress(checklistStep)}</aside><section class="intake-task">${head}${content}</section></div>`;
}
function practiceView(s) {
  const head = intro("Clinical records exchange","Practice portal","Attending physician statements and release authorizations.");
  let content;
  if (!session("practice")) content=panel("Requester access","<p>Continue with the Lincoln group benefits requester profile.</p>"+btn("sign-practice","Sign in as requester"));
  else if(s.step<3) content=panel("New statement request","<p>Save the coverage and signed authorization on the claim first.</p>"+btn("claims","Open claims console"));
  else if(s.step===3) content=panel("Provider directory",form("search",field("practice","Practice name","Northside Orthopaedics"),"Find provider"));
  else if(s.step===4) content=panel("Provider on this claim",details([["Practice","Northside Orthopaedics"],["Treating physician","Dr. Patel"],["Specialty","Orthopaedics"]])+'<div class="actions">'+btn("provider","Select Dr. Patel")+'</div>');
  else if(s.step===5) content=panel("New attending physician statement request",details([["Patient","Ryan Whitfield"],["Date of birth","Mar 4, 1988"],["Recipient","Northside Orthopaedics / Dr. Patel"],["Claim number","DIS-4471208"]])+form("submit",select("auth","Attach signed authorization",[signed]),"Submit APS request"));
  else content=panel("Provider receipt",'<span class="pill good">Request submitted</span><h3>Attending physician statement requested</h3>'+details([["Claim number",result().claim_number],["APS reference",result().aps_request_id],["Practitioner","Dr. Patel · Northside Orthopaedics"],["Authorization",signed],["Statement status",s.received?"Received":"Awaiting provider"]])+'<div class="actions">'+btn("claims","Return to claim")+'</div>');
  return head+grid(content,panel("Requesting organization",details([["Organization","Lincoln"],["Department","Group benefits"],["Request type","Disability claim"]])));
}
function examinerView(s) {
  const head=intro("Claims operations / Medical review","Examiner queue","Morgan Hale · Disability claims examiner");
  let body="<p>No claims are ready for review.</p>";
  if(s.step===6 && !s.received) body="<p>DIS-4471208 is awaiting the physician statement requested under APS-88241.</p>"+btn("receive","Simulate Jan 15 APS intake");
  if(s.received) body=details([["Claim","DIS-4471208"],["Claimant","Ryan Whitfield"],["Documents","4 · APS received Jan 15"],["Assigned examiner","Morgan Hale"],["Status",s.approved?"Approved · Jan 19":"Decision-ready"]])+'<div class="actions">'+(s.approved?"":btn("review","Open claim for decision"))+'</div>';
  if(s.approved) body+=details([["Benefit rate","60% of salary"],["Benefits begin","Feb 1, 2027"],["First payment","Feb 8, 2027"]]);
  return head+grid(panel("Assigned claims",body),panel("Case links",btn("timeline","View case timeline",false)));
}
const events=[
["Jan 4","Draft","Leave request stalls at medical authorization"],
["Jan 6","Day 0","Rescue call · file_disability_claim · Mission opens"],
["Jan 13","Day 7","Carla commits to delivering the statement Friday"],
["Jan 15","Day 9","APS arrives through intake · four documents ready"],
["Jan 19","Day 13","Morgan Hale approves the claim"],
["Jan 19","Day 13","Approval call to Ryan · direct deposit form sent"],
["Jan 25","Day 19","Surgery · concurrent STD and FMLA leave starts"],
["Feb 1","Day 26","Seven-day elimination period ends · benefits begin"],
["Feb 8","Day 33","First payment · 60% salary benefit"],
["Mar 8","Day 61","Expected return passes · updated physician information requested"],
["Mar 25","Day 78","Morgan Hale extends leave through Apr 4"],
["Apr 5","Day 89","Ryan returns to work · Meridian HR notified"],
["Apr 13","Day 97","Final payment clears · Mission closes MSN-7741"]
];
function render() {
  const page=route(), s=state();
  document.body.className=page;
  document.querySelector("#workspace").value=page==="examiner"?"claims":page;
  const titles = {claims:"Disability Claims", examiner:"Examiner Queue", member:"Member Benefits", practice:"Provider Services", timeline:"Case Timeline"};
  const organization = page === "practice" ? "Northside Orthopaedics" : "Lincoln Financial";
  const brand = document.querySelector("#brand");
  if (page === "claims" || page === "examiner") {
    brand.innerHTML = '<img class="insurer-logo" src="./lincoln-financial.png" alt="Lincoln Financial" width="108" height="37">';
  } else {
    brand.textContent = organization;
  }
  document.querySelector("#product").textContent = titles[page];
  document.title = titles[page] + " | " + organization;
  let view;
  if(page==="claims") view=consoleView(s);
  if(page==="practice") view=practiceView(s);
  if(page==="examiner") view=examinerView(s);
  if(page==="member") view=intro("Employee benefits","Welcome, Ryan","Your leave and disability benefits at Meridian Health Systems.")+grid(panel("Your leave request",'<span class="pill">'+(s.step?"Open leave":"Draft · saved Jan 4")+"</span><h3>Planned surgery leave</h3>"+details([["Leave reference","LV-220914"],["First day away","Jan 25, 2027"],["Expected duration","6 weeks"],["Medical authorization",s.step?"Signed · AF-88241":"Awaiting signature"]])) ,panel("Member profile",details(memberFacts)));
  if(page==="timeline") view=intro("Mission / MSN-7741","Ryan’s leave timeline","97-day case scenario · January 6 – April 13, 2027")+grid(panel("Scenario calendar",events.map(([date,day,event],i)=>`<div class="event ${i===1?"live":""}"><b>${date}</b><small>${day}</small><span>${event}</span></div>`).join("")),panel("Live case",details([["Claimant","Ryan Whitfield"],["Member","88-4471"],["Leave","LV-220914"],["Examiner","Morgan Hale"],["Decision",s.approved?"Approved":"Pending"],["Filing",s.step===6?"DIS-4471208":"Pending"],["APS reference",result()?.aps_request_id||"Pending"]])+'<div class="actions">'+btn("examiner","Examiner queue",false)+'</div>'));
  app.innerHTML=`<div class="subnav"><nav class="wrap"><strong>${{claims:"Specialist workspace",practice:"Clinical records",member:"My benefits",timeline:"Leave management",examiner:"Examiner workspace"}[page]}</strong><span>${page==="claims"?"Jordan Lee · Claims specialist":page==="practice"?"Northside Orthopaedics":"Group benefits"}</span></nav></div><main class="wrap">${view}</main>`;
}
app.addEventListener("submit",e=>{
  e.preventDefault();
  const f=e.target, data=new FormData(f), val=k=>String(data.get(k)||"").trim(), action=f.dataset.form, step=state().step;
  let message="";
  if(action==="find-member" && step===0) {
    if(val("member")!=="88-4471") message="No member found. Check the member ID and try again.";
    else save({memberMatched:true});
  } else if(action==="create" && step===0 && state().memberMatched) {
    if(val("leave")!=="LV-220914" || val("policy")!=="GL3001") message="Check the member, leave and group policy against the intake record.";
    else save({step:1});
  } else if(action==="lookup" && step===1) {
    if(val("member")!=="88-4471") message="No eligibility record found for that member ID.";
    else save({step:2});
  } else if(action==="coverage" && step===2) {
    if(val("days")!=="7 days" || val("auth")!==signed) message="GL3001 requires a seven-day elimination period and the signed authorization.";
    else save({step:3});
  } else if(action==="search" && step===3) {
    if(!val("practice")) message="Enter a practice name to see the provider on this claim.";
    else save({step:4});
  } else if(action==="submit" && step===5 && val("auth")===signed) save({step:6});
  if(message) f.querySelector(".error").textContent=message;
  else render();
});
app.addEventListener("click", e=>{
  const action=e.target.closest("[data-action]")?.dataset.action;
  if(!action) return;
  const s=state();
  if(pages.includes(action)) return go(action);
  if(action.startsWith("sign-")) sessionStorage.setItem(key+action.slice(5),"yes");
  if(action==="provider" && s.step===4) save({step:5});
  if(action==="receive" && s.step===6) save({received:true});
  if(action==="review" && s.received && !s.approved){
    app.querySelector("main").innerHTML=intro("Examiner review / January 19, 2027","Claim decision","DIS-4471208 · Ryan Whitfield")+panel("Decision record",details([["Medical evidence","Attending physician statement received"],["Examiner","Morgan Hale"],["Benefit rate","60% of salary"],["Benefit start","Feb 1, 2027"],["First payment","Feb 8, 2027"]])+'<div class="actions">'+btn("approve","Approve as Morgan Hale")+btn("examiner","Back to queue",false)+'</div>');
    return;
  }
  if(action==="approve" && s.received) save({approved:true});
  render();
});
document.querySelector("#workspace").onchange=e=>go(e.target.value);
const dialog=document.querySelector("#confirm");
document.querySelector("#reset").onclick=()=>dialog.showModal();
dialog.onclose=()=>{
  if(dialog.returnValue==="reset"){
    localStorage.removeItem(key);
    for(const role of ["claims","practice"]) sessionStorage.removeItem(key+role);
    go("claims");
  }
  dialog.returnValue="";
};
window.addEventListener("hashchange",render);
window.addEventListener("storage",render);
render();
