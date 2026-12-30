/* VANKO JUNK own quote backend — Cloudflare Worker (free tier).
   Bindings: DB (D1), PHOTOS (R2). Vars: ALLOWED_ORIGIN, OWNER_EMAILS (comma list).
   Secrets (optional): TURNSTILE_SECRET, RESEND_API_KEY.
   Routes:
     POST /api/quote        public, multipart; stores quote+photos, emails owner+customer if Resend set
     GET  /api/quotes       owner only (Cloudflare Access identity header + allowlist)
     GET  /api/photo?key=   owner only, streams one R2 photo
   Security: origin check, honeypot, size/type caps, per-IP rate limit in D1,
   no customer data in logs, owner routes fail closed without Access identity. */
const MAX_TOTAL=10*1024*1024, MAX_FILES=10;
/* json — Build JSON Response. Inputs: object, status. Returns Response with no-store caching. No side effects. */
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});
/* esc — Escape HTML. Input: any value. Returns safe string. No side effects. */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* ownerOk — Check Cloudflare Access identity + allowlist. Inputs: request, env. Returns boolean; fail-closed. No side effects. */
function ownerOk(req,env){
  const email=(req.headers.get('cf-access-authenticated-user-email')||'').toLowerCase();
  const allow=(env.OWNER_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
  return !!email && allow.includes(email) && !!req.headers.get('cf-access-jwt-assertion');
}
/* rateLimit — Per-IP hourly limit in D1. Inputs: env, ip. Returns true if allowed. Side effect: increments counter. */
async function rateLimit(env,ip){
  const now=Math.floor(Date.now()/1000), bucket=ip+':'+Math.floor(now/3600);
  const row=await env.DB.prepare('SELECT count FROM rate_limits WHERE bucket=?').bind(bucket).first();
  if(row&&row.count>=10)return false;
  await env.DB.prepare('INSERT INTO rate_limits(bucket,count,reset_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1')
    .bind(bucket,now+3600).run();
  return true;
}
/* sendEmail — Send via Resend if configured. Inputs: env,to,subject,text. Returns status string. Side effect: network POST. */
async function sendEmail(env,to,subject,text){
  if(!env.RESEND_API_KEY)return 'not-configured';
  const r=await fetch('https://api.resend.com/emails',{method:'POST',
    headers:{authorization:'Bearer '+env.RESEND_API_KEY,'content-type':'application/json'},
    body:JSON.stringify({from:'VANKO JUNK <quote@vankojunk.ca>',to:[to],subject,text})});
  return r.ok?'sent':'failed-'+r.status;
}
/* fetch — Router: GET /api/quotes + /api/photo (owner only), POST /api/quote (public, validated; up to 10 photos / 10 MB). Inputs: request, env bindings. Returns Response. Side effects on POST: rate-limit counter, D1 quote row, R2 photos, owner/customer emails. */
export default{async fetch(req,env){
  const url=new URL(req.url);
  if(url.pathname==='/api/quotes'&&req.method==='GET'){
    if(!ownerOk(req,env))return json({error:'unauthorized'},401);
    const {results}=await env.DB.prepare('SELECT * FROM quotes ORDER BY created_at DESC LIMIT 100').all();
    return json({quotes:results});
  }
  if(url.pathname==='/api/photo'&&req.method==='GET'){
    if(!ownerOk(req,env))return json({error:'unauthorized'},401);
    const key=url.searchParams.get('key')||'';
    if(!/^quotes\/[A-Za-z0-9-]+\/[0-9]+\.(jpg|png|webp)$/.test(key))return json({error:'bad key'},400);
    const obj=await env.PHOTOS.get(key);
    if(!obj)return json({error:'not found'},404);
    return new Response(obj.body,{headers:{'content-type':obj.httpMetadata?.contentType||'image/jpeg','cache-control':'private, no-store'}});
  }
  if(url.pathname!=='/api/quote'||req.method!=='POST')return json({error:'not found'},404);
  const origin=req.headers.get('origin')||'';
  if(env.ALLOWED_ORIGIN&&origin!==env.ALLOWED_ORIGIN)return json({error:'bad origin'},403);
  const ip=req.headers.get('cf-connecting-ip')||'unknown';
  if(!(await rateLimit(env,ip)))return json({error:'too many requests'},429);
  let form;try{form=await req.formData()}catch{return json({error:'bad form'},400)}
  if(form.get('_honey'))return json({ok:true}); // bot honeypot: pretend success, store nothing
  if(env.TURNSTILE_SECRET){
    const tok=form.get('cf-turnstile-response')||'';
    const v=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',
      headers:{'content-type':'application/x-www-form-urlencoded'},
      body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:String(tok),remoteip:ip})}).then(r=>r.json()).catch(()=>({success:false}));
    if(!v.success)return json({error:'captcha failed'},403);
  }
  /* f — Read one form field, capped at 4000 chars. Input: field name. Returns string. No side effects. */
  const f=k=>String(form.get(k)||'').slice(0,4000);
  const email=f('email');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return json({error:'valid email required'},400);
  const files=form.getAll('attachment').filter(x=>x&&typeof x==='object'&&x.size>0);
  if(files.length>MAX_FILES)return json({error:'too many photos'},400);
  if(files.reduce((a,x)=>a+x.size,0)>MAX_TOTAL)return json({error:'photos over 10 MB'},400);
  const id=crypto.randomUUID(), keys=[];
  for(let i=0;i<files.length;i++){
    const t=files[i].type;
    const ext=t==='image/png'?'png':t==='image/webp'?'webp':t==='image/jpeg'?'jpg':null;
    if(!ext)return json({error:'photos must be JPG, PNG or WebP'},400);
    const key=`quotes/${id}/${i}.${ext}`;
    await env.PHOTOS.put(key,files[i].stream(),{httpMetadata:{contentType:t}});
    keys.push(key);
  }
  const totalCents=Math.round(parseFloat(String(f('total')).replace(/[^0-9.]/g,''))*100)||0;
  await env.DB.prepare(`INSERT INTO quotes(id,created_at,name,mobile,email,city,building,floor,elevator,stairs_floors,parking,carry_distance,preferred_date,urgency,items,price_status,total_cents,quote_code,hazards,manual_review_items,message,photo_keys)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .bind(id,new Date().toISOString(),f('name'),f('mobile'),email,f('city'),f('building'),f('floor'),f('elevator'),
      parseInt(f('stairs_floors'))||0,f('parking'),f('carry_distance'),f('preferred_date'),f('urgency'),f('items'),
      f('price_status'),totalCents,f('quote_code'),f('hazards'),f('manual_review_items'),f('message'),JSON.stringify(keys)).run();
  const subject=f('_subject')||'Quote request — VANKO JUNK';
  const body=(f('message')||'')+`\n\nPhotos stored securely: ${keys.length} (open the Field App to view). Quote ID: ${id}`;
  const ownerStatus=await sendEmail(env,'quote@vankojunk.ca',subject,body);
  const custStatus=await sendEmail(env,email,'Your VANKO JUNK quote copy',body);
  await env.DB.prepare('UPDATE quotes SET email_status=? WHERE id=?').bind(ownerStatus+'/'+custStatus,id).run();
  return json({ok:true,id,photos:keys.length,email:ownerStatus});
}};
