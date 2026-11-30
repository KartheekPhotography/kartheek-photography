import { api } from './api.js';


var loadError='',D={leads:[],quotes:[],events:[]},ST=['New','Contacted','Follow-up','Negotiation','Booked','Lost','Not Interested'],tab='overview',range='month',search='',qst='all',openQ={},dFrom='',dTo='',CAL={inp:null,y:0,m:0};
var $=function(s){return document.querySelector(s)};
function sheetDate(v){
  if(v==null||v==='')return '';
  var raw=String(v);
  if(/^\d{4}-\d{2}-\d{2}$/.test(raw))return raw;
  var d;
  if(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(raw))d=new Date(raw.replace(' ','T')+'Z');
  else d=new Date(raw);
  if(isNaN(d))return raw;
  return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)+'T'+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)+':'+('0'+d.getSeconds()).slice(-2);
}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function pd(v){if(!v)return null;var d=new Date(v);return isNaN(d)?null:d}
function dk(v){var d=pd(v);return d?d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2):''}
function inr(n){return '₹'+Number(n||0).toLocaleString('en-IN')}
function money(n){n=Number(n)||0;return n>=1e7?'₹'+(n/1e7).toFixed(2)+' Cr':n>=1e5?'₹'+(n/1e5).toFixed(2)+' L':inr(n)}
function fd(v,t){var d=pd(v);return d?d.toLocaleString('en-IN',t?{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}:{day:'2-digit',month:'short',year:'numeric'}):'-'}
function inP(v,p){if(p==='all')return true;var k=dk(v);if(!k)return false;var n=dk(new Date());return p==='today'?k===n:k.slice(0,7)===n.slice(0,7)}
function inR(v){return inP(v,range)}
function leads(){return D.leads.map(function(r){return{id:r['Session ID'],name:r['Customer Name']||'Unnamed',phone:r['Phone']||'',loc:r['Location']||'',first:r['First Seen'],st:r['Lead Status']||'New',next:r['Next Contact Date'],notes:r['Follow-up Notes']||'',bv:r['Booking Value'],lost:r['Lost Reason']||'',qv:Number(r['Latest Quotation Value'])||0,ev:r['Event Date'],qids:r['Quotation IDs']||'',qc:r['Quotation Created']}})}
function uq(){var m={};D.quotes.forEach(function(q){var id=q['Quote ID'],p=m[id];if(!p||Number(q['Revision']||0)>=Number(p['Revision']||0))m[id]=q});return Object.keys(m).map(function(k){return m[k]})}
function toast(t){var e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(function(){e.style.display='none'},3200)}
async function load(){
  try {
    loadError='';
    var raw = await api.get('/workspace');
    var leadHeaders = ['Session ID','Customer Name','Phone','Location','Quotation Created','Last Activity','Quotation Count','Build Count','Download / Submit Count','Inactivity Count','Quotation IDs','Latest Quotation Status','Event Date','Latest Quotation Value','Lead Status','Next Follow-up','Follow-up Notes','Booking Value','Lost Reason','Version Count','Comments','Follow-up Count','Last Contacted Date','Next Contact Date','First Seen'];
    var quoteHeaders = ['Quote ID','Session ID','Customer Name','Phone','Location','Event Date','Revision','Status','Created At','Updated At','Expires At','Quote Total','Selected Services'];
    var eventHeaders = ['Event ID','Session ID','Quote ID','Activity','Revision','Amount','Date / Time'];
    var quoteBySession = {}, versionCountBySession = {};
    (raw.quotes || []).forEach(function(q){
      var p=quoteBySession[q.session_id];
      if(!p || String(q.updated_at||'')>String(p.updated_at||'')) quoteBySession[q.session_id]=q;
      if(q.session_id)versionCountBySession[q.session_id]=(versionCountBySession[q.session_id]||0)+Math.max(1,Number(q.revision||1));
    });
    D = {
      leads:(raw.leads||[]).map(function(s){
        var q=quoteBySession[s.session_id]||{};
        return {
          'Session ID':s.session_id,'Customer Name':s.customer_name,'Phone':s.customer_phone,
          'Location':s.event_location,'Quotation Created':sheetDate(s.first_seen_at),'Last Activity':sheetDate(s.last_activity_at),
          'Quotation Count':s.quote_count,'Build Count':s.build_count,'Download / Submit Count':s.download_count,
          'Inactivity Count':s.inactivity_count,'Quotation IDs':(function(){try{return JSON.parse(s.quote_ids_json||'[]').join(', ')}catch(e){return s.quote_ids_json||''}})(),
          'Latest Quotation Status':q.status||s.latest_quotation_status||'','Event Date':sheetDate(q.event_date||s.event_date||''),
          'Latest Quotation Value':q.quote_total||s.latest_quotation_value||'','Lead Status':s.lead_status||'New',
          'Next Follow-up':sheetDate(s.next_follow_up||''),'Follow-up Notes':s.follow_up_notes||'','Booking Value':s.booking_value??'',
          'Lost Reason':s.lost_reason||'','Version Count':versionCountBySession[s.session_id]||0,'Comments':q.comments||s.latest_comments||'',
          'Follow-up Count':s.follow_up_count??'','Last Contacted Date':sheetDate(s.last_contacted_date||''),
          'Next Contact Date':sheetDate(s.next_contact_date||''),'First Seen':sheetDate(s.first_seen_at)
        };
      }),
      quotes:(raw.quotes||[]).map(function(q){return {
        'Quote ID':q.quote_id,'Session ID':q.session_id,'Customer Name':q.customer_name,'Phone':q.customer_phone,
        'Location':q.event_location,'Event Date':sheetDate(q.event_date),'Revision':q.revision,
        'Status':q.status,'Created At':sheetDate(q.created_at),'Updated At':sheetDate(q.updated_at),'Expires At':sheetDate(q.expires_at),
        'Quote Total':q.quote_total,'Selected Services':q.selected_services
      }}),
      events:(raw.events||[]).map(function(e){return {
        'Event ID':e.id,'Session ID':e.session_id,'Quote ID':e.quote_id,'Activity':e.event_type,
        'Revision':e.revision,'Amount':e.amount,'Date / Time':sheetDate(e.created_at)
      }}),
      leadHeaders:leadHeaders,quoteHeaders:quoteHeaders,eventHeaders:eventHeaders,lastSync:raw.generated_at||''
    };
    prep();
    $('#sync').textContent='Synced '+fd(D.lastSync,1)+' · refreshed '+new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
    return D;
  } catch(e) {
    console.error('CRM workspace load failed:',e);
    loadError=e.message||'Database request failed';
    toast('Could not load CRM data: '+(e.message||e));
    throw e;
  }
}
function bars(rows,tot){return rows.map(function(r){return '<div class="fr"><div class="t"><span>'+r[0]+'</span><span>'+r[1]+'</span></div><div class="track"><div class="bar" style="width:'+(tot?Math.round(r[2]/tot*100):0)+'%"></div></div></div>'}).join('')}
function P(p){var inp=function(v){return inP(v,p)},L=leads().filter(function(l){return inp(l.first)}),Q=uq(),QC=Q.filter(function(q){return inp(q['Created At'])}),QS=Q.filter(function(q){return q['Status']==='submitted'&&inp(q['Updated At']||q['Created At'])}),B=L.filter(function(l){return l.st==='Booked'}),E=D.events.filter(function(e){return inp(e['Date / Time'])});
return{L:L,leads:L.length,quotes:QC.length,sub:QS.length,val:QC.reduce(function(s,q){return s+(Number(q['Quote Total'])||0)},0),booked:B.length,bv:B.reduce(function(s,l){return s+(Number(l.bv)||0)},0),ev:function(t){return E.filter(function(e){return e['Activity']===t}).length},st:function(x){return L.filter(function(l){return l.st===x}).length}}}
function mt(hs,rows){return '<table><tr>'+hs.map(function(h){return '<th>'+esc(h)+'</th>'}).join('')+'</tr>'+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+c+'</td>'}).join('')+'</tr>'}).join('')+'</table>'}
function overview(){
var A=P(range),T=P('today'),M=P('month'),O=P('all'),all=leads(),today=dk(new Date()),act=all.filter(function(l){return l.next&&['Booked','Lost','Not Interested'].indexOf(l.st)<0}),due=act.filter(function(l){return dk(l.next)===today}),over=act.filter(function(l){return dk(l.next)<today});
function fl(a,e){var q=function(l){var i=String(l.qids).split(',');return esc(i[i.length-1].trim())};return a.length?mt(['Quotation ID','Session ID','Customer Name','Next Contact Date','Lead Status'],a.map(function(l){return ['<a data-lead="'+esc(l.id)+'" href="#" onclick="return false">'+q(l)+'</a>',esc(l.id),esc(l.name),fd(l.next),cell('Lead Status',l.st)]})):'<div class="mu" style="margin-top:12px">'+e+'</div>'}
var days=[];for(var i=13;i>=0;i--){var d=new Date();d.setDate(d.getDate()-i);days.push(dk(d))}var Q=uq(),sums=days.map(function(k){return Q.filter(function(q){return dk(q['Created At'])===k}).reduce(function(s,q){return s+(Number(q['Quote Total'])||0)},0)}),mx=Math.max.apply(null,sums.concat([1]));
var svg='<svg viewBox="0 0 560 150" width="100%" role="img" aria-label="Quoted value, last 14 days">'+sums.map(function(v,i){var h=Math.round(v/mx*110);return '<rect x="'+(i*40+6)+'" y="'+(120-h)+'" width="28" height="'+Math.max(h,2)+'" rx="5" fill="#D4A95A" opacity="'+(v?1:.25)+'"><title>'+days[i]+': '+inr(v)+'</title></rect><text x="'+(i*40+20)+'" y="142" font-size="10" text-anchor="middle" fill="#A39B90">'+days[i].slice(8)+'</text>'}).join('')+'</svg>';
var row=function(n,f){return [n,f(T),f(M),f(O)]};
return '<div class="grid k4"><div class="card"><div class="lbl">New leads</div><div class="big">'+A.leads+'</div></div><div class="card"><div class="lbl">Quotations created</div><div class="big">'+A.quotes+'</div></div><div class="card"><div class="lbl">Submitted</div><div class="big">'+A.sub+'</div></div><div class="card"><div class="lbl">Quoted value</div><div class="big gold">'+money(A.val)+'</div></div></div>'
+'<div class="grid k2"><div class="card"><div class="lbl">Quotation funnel</div>'+bars([['Created',A.quotes,A.quotes],['Submitted · '+(A.quotes?Math.round(A.sub/A.quotes*100):0)+'%',A.sub,A.quotes],['Booked leads',A.booked,A.quotes]],A.quotes)+'</div><div class="card"><div class="lbl">Quoted value, last 14 days</div>'+svg+'</div></div>'
+'<div class="grid k2"><div class="card wrap"><div class="lbl" style="margin-bottom:8px">Follow-ups due today</div>'+fl(due,'No follow-ups scheduled for today')+'</div><div class="card wrap"><div class="lbl" style="margin-bottom:8px">Overdue follow-ups</div>'+fl(over,'No overdue follow-ups')+'</div></div>'
+'<div class="card wrap" style="margin-bottom:16px"><div class="lbl" style="margin-bottom:8px">Business performance</div>'+mt(['Metric','Today','This Month','Overall (active records)'],[row('New Leads',function(x){return x.leads}),row('Quotations Created',function(x){return x.quotes}),row('Quotations Submitted',function(x){return x.sub}),row('Quoted Value',function(x){return inr(x.val)}),row('Booked Leads (from period enquiries)',function(x){return x.booked}),row('Booking Value (manual CRM values)',function(x){return inr(x.bv)})])+'</div>'
+'<div class="grid k2"><div class="card wrap"><div class="lbl" style="margin-bottom:8px">Lead status breakdown</div>'+mt(['Lead Status','Today’s Leads','This Month’s Leads','All Active Leads'],ST.map(function(s){return [cell('Lead Status',s),T.st(s),M.st(s),O.st(s)]}))+'</div>'
+'<div class="card wrap"><div class="lbl" style="margin-bottom:8px">Activity summary</div>'+mt(['Activity','Today','This Month','Overall'],[row('Build Events',function(x){return x.ev('build')}),row('Download Events',function(x){return x.ev('download')}),row('Inactivity Events',function(x){return x.ev('inactive')})])+'<div class="mu" style="margin-top:14px;font-size:12px;line-height:1.6">Leads are grouped by First Seen date. Submitted quotations by latest Updated At date. Booked leads use the current Lead Status of enquiries received in each period. Booking Value is the manually entered CRM value. Overall totals cover records returned by D1 (90-day retention).</div></div></div>'}
function pipeline(){var L=leads().filter(function(l){return dateOK(l.qc||l.first)});return dbar('Quotation created')+'<div class="board">'+ST.map(function(s){var a=L.filter(function(l){return l.st===s});return '<div class="col" data-col="'+s+'"><div class="lbl">'+s+' · '+a.length+'</div>'+a.map(function(l){return '<div class="lead" draggable="true" data-lead="'+esc(l.id)+'"><b>'+esc(l.name)+'</b><small>'+esc(l.loc)+(l.ev?' · '+fd(l.ev):'')+'</small><small>Quoted '+fd(l.qc||l.first,1)+'</small><span class="gold">'+(l.qv?inr(l.qv):'')+'</span>'+(l.next?'<small>Next: '+fd(l.next)+'</small>':'')+'</div>'}).join('')+'</div>'}).join('')+'</div><div class="mu">Drag a card to change status (on a phone, tap a card and change its status). Tap a card to edit.</div>'}
var DATEH={'Quotation Created':1,'First Seen':1,'Last Activity':1,'Latest Quotation Date':1,'Event Date':1,'Next Follow-up':1,'Last Contacted Date':1,'Next Contact Date':1,'Created At':1,'Updated At':1,'Expires At':1,'Date / Time':1},TIMEH={'Quotation Created':1,'First Seen':1,'Last Activity':1,'Created At':1,'Updated At':1,'Expires At':1,'Date / Time':1},MONEYH={'Latest Quotation Value':1,'Booking Value':1,'Quote Total':1,'Amount':1},STATH={'Lead Status':1,'Latest Quotation Status':1,'Status':1,'Activity':1};
function cell(h,v){if(v===''||v==null)return '<span class="mu">-</span>';if(DATEH[h])return fd(v,TIMEH[h]);if(MONEYH[h])return inr(v);if(STATH[h])return '<span class="pill '+(v==='submitted'||v==='Booked'?'ok':v==='Lost'||v==='Not Interested'?'bad':'')+'">'+esc(v)+'</span>';return esc(v)}
function gtable(rows,hs,attr){return '<div class="card wrap rt" style="padding:0"><table><thead><tr>'+hs.map(function(h){return '<th>'+esc(h)+'</th>'}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr class="r"'+(attr?attr(r):'')+'>'+hs.map(function(h){return '<td data-label="'+esc(h)+'">'+cell(h,r[h])+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div><div class="mu" style="margin-top:10px">'+rows.length+' records</div>'}
function ymd(y,m,d){return y+'-'+('0'+(m+1)).slice(-2)+'-'+('0'+d).slice(-2)}
function dpi(attrs,v){var k=dk(v);return '<input class="dpi" readonly placeholder="Select date" '+attrs+' data-v="'+k+'" value="'+(k?fd(k+'T00:00:00'):'')+'">'}
function dateOK(v){if(!dFrom&&!dTo)return true;var k=dk(v);return !!k&&(!dFrom||k>=dFrom)&&(!dTo||k<=dTo)}
function dbar(lab){return '<div class="fb"><span class="mu">'+lab+'</span>'+dpi('data-dp="1" data-flt="from" aria-label="From date"',dFrom)+'<span class="mu">to</span>'+dpi('data-dp="1" data-flt="to" aria-label="To date"',dTo)+'<button class="ib" data-qk="today">Today</button><button class="ib" data-qk="7">7 days</button><button class="ib" data-qk="month">This month</button><button class="ib" data-qk="">Clear</button></div>'}
function bar2(opts,lab){return '<div class="fb"><input id="qs" placeholder="Search" value="'+esc(search)+'" style="flex:1;min-width:180px"><select id="qf" style="width:auto"><option value="all">All status</option>'+opts.map(function(o){return '<option'+(qst===o?' selected':'')+'>'+o+'</option>'}).join('')+'</select></div>'+dbar(lab)}
function heads(a,k){return D[k]&&D[k].length?D[k]:(a.length?Object.keys(a[0]):[])}
function match(r,keys){var n=search.toLowerCase();return !n||keys.map(function(k){return r[k]}).join(' ').toLowerCase().indexOf(n)>=0}
function customers(){var R=D.leads.filter(function(r){return(qst==='all'||(r['Lead Status']||'New')===qst)&&dateOK(r['Quotation Created']||r['First Seen'])&&match(r,['Customer Name','Phone','Location','Session ID'])});return bar2(ST,'Quotation created')+gtable(R,heads(D.leads,'leadHeaders'),function(r){return ' data-lead="'+esc(r['Session ID'])+'"'})}
function quotes(){var R=D.quotes.filter(function(r){return(qst==='all'||r['Status']===qst)&&dateOK(r['Created At'])&&match(r,['Customer Name','Phone','Location','Quote ID','Session ID'])});return bar2(['generated','submitted'],'Created')+gtable(R,heads(D.quotes,'quoteHeaders'))}
function activity(){var R=D.events.filter(function(r){return(qst==='all'||r['Activity']===qst)&&dateOK(r['Date / Time'])&&match(r,['Session ID','Quote ID','Activity'])});return bar2(['build','download','inactive'],'Date')+gtable(R,heads(D.events,'eventHeaders'))}
function prep(){var lq={};D.quotes.forEach(function(q){var k=q['Session ID'],p=lq[k];if(!p||String(q['Updated At'])>String(p['Updated At']))lq[k]=q});D.leads.forEach(function(r){var q=lq[r['Session ID']];r['Quotation Created']=q?q['Created At']:''});D.leads.forEach(function(r){if(r['Event Date']===''||r['Event Date']==null)r['Event Date']=r['Latest Quotation Date']||''});var h=(D.leadHeaders||[]).map(function(x){return x==='First Seen'?'Quotation Created':x==='Latest Quotation Date'?'Event Date':x});D.leadHeaders=h.filter(function(x,i){return h.indexOf(x)===i})}
function calHide(){$('#cal').style.display='none'}
function calDraw(){var y=CAL.y,m=CAL.m,first=new Date(y,m,1).getDay(),n=new Date(y,m+1,0).getDate(),sel=CAL.inp.dataset.v||'',td=dk(new Date()),h='<div class="ch"><button type="button" data-cn="-1" aria-label="Previous month">‹</button><b>'+new Date(y,m,1).toLocaleString('en-IN',{month:'long',year:'numeric'})+'</b><button type="button" data-cn="1" aria-label="Next month">›</button></div><div class="cg">'+['S','M','T','W','T','F','S'].map(function(x){return '<i>'+x+'</i>'}).join('');for(var i=0;i<first;i++)h+='<span></span>';for(var d=1;d<=n;d++){var k=ymd(y,m,d);h+='<button type="button" data-cd="'+k+'" class="'+(k===sel?'sel':k===td?'td':'')+'">'+d+'</button>'}$('#cal').innerHTML=h+'</div><div class="cf"><button type="button" data-cd="today">Today</button><button type="button" data-cd="">Clear</button></div>'}
function calOpen(inp){var v=inp.dataset.v,d=v?new Date(v+'T00:00:00'):new Date();CAL.inp=inp;CAL.y=d.getFullYear();CAL.m=d.getMonth();calDraw();var c=$('#cal');c.style.display='block';var r=inp.getBoundingClientRect(),w=c.offsetWidth,h=c.offsetHeight,t=r.bottom+6;if(t+h>innerHeight-8)t=Math.max(8,r.top-h-6);c.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';c.style.top=t+'px'}
function calPick(k){if(k==='today')k=dk(new Date());var i=CAL.inp;i.dataset.v=k;i.value=k?fd(k+'T00:00:00'):'';calHide();i.dispatchEvent(new Event('change',{bubbles:true}))}
function quick(k){var n=new Date(),t=dk(n);if(k==='today'){dFrom=t;dTo=t}else if(k==='7'){var a=new Date();a.setDate(a.getDate()-6);dFrom=dk(a);dTo=t}else if(k==='month'){dFrom=t.slice(0,8)+'01';dTo=t}else{dFrom='';dTo=''}render()}
function render(){var T={overview:['Business overview',overview],pipeline:['Lead pipeline',pipeline],customers:['Customer CRM',customers],quotes:['Quotations',quotes],activity:['Activity Log',activity]};$('#ttl').textContent=T[tab][0];$('#rng').style.display=tab==='overview'?'flex':'none';$('#v').innerHTML=loadError?'<div class=\"card\"><h2>CRM data unavailable</h2><p class=\"mu\">Could not load records from Cloudflare D1.</p><p class=\"mu\">'+esc(loadError)+'</p><button class=\"ib\" id=\"rf\">Try again</button></div>':T[tab][1]();document.querySelectorAll('.nav').forEach(function(b){b.classList.toggle('on',b.dataset.tab===tab)})}
async function save(id,ch,done){
  var map={'Lead Status':'lead_status','Next Contact Date':'next_contact_date','Next Follow-up':'next_follow_up','Last Contacted Date':'last_contacted_date','Follow-up Count':'follow_up_count','Booking Value':'booking_value','Lost Reason':'lost_reason','Follow-up Notes':'follow_up_notes'};
  var body={};Object.keys(ch).forEach(function(k){if(map[k])body[map[k]]=ch[k]===''?null:ch[k]});
  try {
    await api.patch('/leads/'+encodeURIComponent(id),body);
    toast('Saved');
    if(done)done();
    return true;
  } catch(e) {
    toast('Not saved: '+(e.message||e));
    await load().catch(function(){});
    render();
    return false;
  }
}
var EDIT=['Lead Status','Next Contact Date','Next Follow-up','Last Contacted Date','Follow-up Count','Booking Value','Lost Reason','Follow-up Notes'],EDATE={'Next Contact Date':1,'Next Follow-up':1,'Last Contacted Date':1};
function drawer(id){var r=D.leads.filter(function(x){return x['Session ID']===id})[0];if(!r)return;var p=String(r['Phone']||'').replace(/\D/g,'');if(p.length===10)p='91'+p;
var HL=heads(D.leads,'leadHeaders'),f=HL.filter(function(h){return EDIT.indexOf(h)>=0}).map(function(h,i){var v=r[h],id='f'+i,inp;if(h==='Lead Status')inp='<select id="'+id+'" data-f="'+h+'">'+ST.map(function(s){return '<option'+(s===(v||'New')?' selected':'')+'>'+s+'</option>'}).join('')+'</select>';else if(EDATE[h])inp=dpi('id="'+id+'" data-f="'+h+'" data-dp="1"',v);else if(h==='Follow-up Notes')inp='<textarea id="'+id+'" data-f="'+h+'" rows="4">'+esc(v)+'</textarea>';else if(h==='Booking Value'||h==='Follow-up Count')inp='<input id="'+id+'" data-f="'+h+'" type="number" min="0" value="'+esc(v)+'">';else inp='<input id="'+id+'" data-f="'+h+'" value="'+esc(v)+'">';return '<label for="'+id+'">'+h+'</label>'+inp}).join('');
var ro=HL.filter(function(h){return EDIT.indexOf(h)<0}).map(function(h){return '<div class="kv"><span class="mu">'+esc(h)+'</span><span>'+cell(h,r[h])+'</span></div>'}).join('');
$('#dr').innerHTML='<h2 style="font:600 28px \'Cormorant Garamond\',serif;margin:0">'+esc(r['Customer Name'])+'</h2><div class="mu" style="margin:6px 0 12px">'+esc(r['Location'])+' · '+esc(r['Phone'])+'</div>'+(p?'<a class="btn" style="text-decoration:none;display:inline-block;margin-right:8px" href="https://wa.me/'+p+'" target="_blank" rel="noopener">WhatsApp</a><a class="btn g" style="text-decoration:none;display:inline-block" href="tel:+'+p+'">Call</a>':'')+f
+'<div style="display:flex;gap:8px;margin:18px 0 22px"><button class="btn" id="sv">Save</button><button class="btn g" data-close="1">Close</button></div><div class="lbl" style="margin-bottom:6px">All details</div>'+ro;$('#dr').classList.add('open');
$('#sv').onclick=function(){var ch={};document.querySelectorAll('#dr [data-f]').forEach(function(e){ch[e.dataset.f]=e.dataset.dp?(e.dataset.v||''):e.value});save(id,ch,function(){$('#dr').classList.remove('open');load().then(render).catch(function(){render()})})}}
function workspaceMarkup(){
  return '<header><div><h1 id="ttl">Business overview</h1><div class="sub" id="sync">Loading…</div></div>'+
    '<div style="display:flex;gap:10px;flex-wrap:wrap"><div class="seg" id="rng"><button data-range="today">Today</button><button data-range="month" class="on">This month</button><button data-range="all">All</button></div><button class="ib" id="rf">Refresh</button></div></header>'+
    '<section id="v"></section><aside class="dr" id="dr" aria-label="Lead details"></aside><div id="toast" role="status"></div><div id="cal" class="cal" role="dialog" aria-label="Choose date"></div>';
}
let eventsBound=false, refreshTimer=null;
function bindWorkspaceEvents(){
  if(eventsBound)return;
  eventsBound=true;
  document.addEventListener('click',function(e){
    var t=e.target.closest&&e.target.closest('[data-tab]');
    if(t){tab=t.dataset.tab;search='';qst='all';dFrom='';dTo='';calHide();render();return;}
  });
  // Keep the original dashboard's delegated handlers and calendar behaviour.
  document.addEventListener('click',function(e){var tg=e.target;if(!tg||!tg.closest||!document.getElementById('content')?.contains(tg))return;
    if(tg.id==='rf'||tg.closest('#rf')){load().then(render).catch(function(){});return;}
  });
  if(!refreshTimer) refreshTimer=setInterval(function(){
    var dr=document.getElementById('dr');
    if(dr&&!dr.classList.contains('open')&&document.visibilityState==='visible')load().then(render).catch(function(){});
  },60000);
}
export const WorkspacePages = {
  dashboard:{
    title:'Business overview',
    render(){ return workspaceMarkup(); },
    afterRender(){
      bindWorkspaceEvents();
      render();
      load().then(render).catch(render);
      // Original page-level handlers, attached once to the CRM content.
      if(!window.__kpSheetsHandlersBound){
        window.__kpSheetsHandlersBound=true;
        document.addEventListener('click',function(e){
          var tg=e.target;
          if(!tg||!tg.closest||!document.getElementById('content')?.contains(tg))return;
          if(tg.classList&&tg.classList.contains('dpi')){calOpen(tg);return}
          var cn=tg.closest('[data-cn]');if(cn){CAL.m+=Number(cn.dataset.cn);if(CAL.m<0){CAL.m=11;CAL.y--}if(CAL.m>11){CAL.m=0;CAL.y++}calDraw();return}
          var cd=tg.closest('[data-cd]');if(cd){calPick(cd.dataset.cd);return}
          var qk=tg.closest('[data-qk]');if(qk){quick(qk.dataset.qk);return}
          if(!tg.closest('#cal'))calHide();
          var t=tg.closest('[data-range],[data-lead],[data-close],[data-q]');
          if(!t)return;
          if(t.dataset.range){range=t.dataset.range;document.querySelectorAll('#rng button').forEach(function(b){b.classList.toggle('on',b===t)});render()}
          else if(t.dataset.lead){drawer(t.dataset.lead)}
          else if(t.dataset.close){$('#dr').classList.remove('open')}
          else if(t.dataset.q){openQ[t.dataset.q]=!openQ[t.dataset.q];render()}
        });
        document.addEventListener('input',function(e){if(e.target.id==='qs'){search=e.target.value;var p=e.target.selectionStart;render();var i=$('#qs');if(i){i.focus();i.setSelectionRange(p,p)}}});
        document.addEventListener('change',function(e){if(e.target.id==='qf'){qst=e.target.value;render()}else if(e.target.dataset&&e.target.dataset.flt){if(e.target.dataset.flt==='from')dFrom=e.target.dataset.v||'';else dTo=e.target.dataset.v||'';render()}});
        var dragId=null;
        document.addEventListener('dragstart',function(e){var c=e.target.closest&&e.target.closest('.lead');if(c){dragId=c.dataset.lead;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',dragId)}});
        document.addEventListener('dragover',function(e){var c=e.target.closest&&e.target.closest('.col');if(c&&dragId){e.preventDefault();c.classList.add('over')}});
        document.addEventListener('dragleave',function(e){var c=e.target.closest&&e.target.closest('.col');if(c)c.classList.remove('over')});
        document.addEventListener('drop',function(e){var c=e.target.closest&&e.target.closest('.col');if(!c||!dragId)return;e.preventDefault();var s=c.dataset.col,id=dragId;dragId=null;var r=D.leads.filter(function(x){return x['Session ID']===id})[0];if(!r||(r['Lead Status']||'New')===s){render();return}r['Lead Status']=s;render();save(id,{'Lead Status':s})});
        document.addEventListener('keydown',function(e){if(e.key==='Escape'){var dr=$('#dr');if(dr)dr.classList.remove('open');calHide()}});
        window.addEventListener('resize',calHide);
        document.addEventListener('scroll',function(e){if(e.target&&e.target.id==='dr')calHide()},true);
      }
    }
  },
  pipeline:{title:'Lead pipeline',render(){tab='pipeline';return workspaceMarkup()},afterRender(){WorkspacePages.dashboard.afterRender();}},
  customers:{title:'Customer CRM',render(){tab='customers';return workspaceMarkup()},afterRender(){WorkspacePages.dashboard.afterRender();}},
  quotations:{title:'Quotations',render(){tab='quotes';return workspaceMarkup()},afterRender(){WorkspacePages.dashboard.afterRender();}},
  activity:{title:'Activity Log',render(){tab='activity';return workspaceMarkup()},afterRender(){WorkspacePages.dashboard.afterRender();}}
};
