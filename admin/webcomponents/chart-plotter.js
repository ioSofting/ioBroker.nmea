import{Fragment as e,jsx as t,jsxs as n,createRoot as r}from"../../../lib/esm/react-19.js";var i=`iob-dialog-close`;function a(e){return!!e.form}var o=[`header`,`staticText`,`divider`];function s(e,t){return e==null?``:typeof e==`object`?e[t]||e.en||Object.values(e).find(e=>!!e)||``:String(e)}function c(e){let t={};for(let[n,r]of Object.entries(e.items||{}))r&&!o.includes(r.type)&&(t[n]=r.type);return t}function l(e){return typeof e==`string`?e:typeof e==`number`||typeof e==`boolean`?e.toString():JSON.stringify(e)}function u(e,t){if(t!=null)switch(e){case`number`:case`slider`:{if(typeof t==`number`)return Number.isFinite(t)?t:void 0;let e=l(t).trim().replace(`,`,`.`);if(!e)return;let n=Number(e);return Number.isFinite(n)?n:void 0}case`checkbox`:return t===!0||t===`true`||t===1||t===`1`;default:return l(t)}}function d(e,t){let n={};for(let[r,i]of Object.entries(e)){let e=u(i,t[r]);e!==void 0&&(n[r]=e)}return n}var f=`"Roboto", "Helvetica", "Arial", sans-serif`,p=Object.freeze({type:`light`,primary:`#3399CC`,primaryContrast:`#FFFFFF`,secondary:`#164477`,secondaryContrast:`#FFFFFF`,background:`#FFFFFF`,paper:`#FFFFFF`,text:`rgba(0, 0, 0, 0.87)`,textSecondary:`rgba(0, 0, 0, 0.6)`,divider:`rgba(0, 0, 0, 0.12)`,error:`#D32F2F`,warning:`#ED6C02`,info:`#0288D1`,success:`#2E7D32`,fontFamily:f,fontSize:14,borderRadius:4}),m=Object.freeze({type:`dark`,primary:`#4DABF5`,primaryContrast:`rgba(0, 0, 0, 0.87)`,secondary:`#436A93`,secondaryContrast:`#FFFFFF`,background:`#121212`,paper:`#121212`,text:`#FFFFFF`,textSecondary:`rgba(255, 255, 255, 0.7)`,divider:`rgba(255, 255, 255, 0.12)`,error:`#F44336`,warning:`#FFA726`,info:`#29B6F6`,success:`#66BB6A`,fontFamily:f,fontSize:14,borderRadius:4}),h=[`primary`,`primaryContrast`,`secondary`,`secondaryContrast`,`background`,`paper`,`text`,`textSecondary`,`divider`,`error`,`warning`,`info`,`success`,`fontFamily`],g=[`fontSize`,`borderRadius`];function _(e){return{...e===`dark`?m:p}}function v(e){if(!e||typeof e!=`object`)return _(typeof e==`string`?e:`light`);let t=e,n=_(typeof t.type==`string`?t.type:`light`);for(let e of h){let r=t[e];typeof r==`string`&&r.trim()&&(n[e]=r.trim())}for(let e of g){let r=t[e],i=typeof r==`string`?parseFloat(r):r;typeof i==`number`&&Number.isFinite(i)&&i>=0&&(n[e]=i)}return n}function y(e,t){return e.type===t.type&&h.every(n=>e[n]===t[n])&&g.every(n=>e[n]===t[n])}function b(e){return`--iob-${e.replace(/[A-Z]/g,e=>`-${e.toLowerCase()}`)}`}function x(e){let t={};for(let n of h)t[b(n)]=e[n];for(let n of g)t[b(n)]=`${e[n]}px`;return t[`color-scheme`]=e.type,t}var S={ok:{en:`OK`,"zh-cn":`确定`},cancel:{en:`Cancel`,de:`Abbrechen`,ru:`Отмена`,pt:`Cancelar`,nl:`Annuleren`,fr:`Annuler`,it:`Annulla`,es:`Cancelar`,pl:`Anuluj`,uk:`Скасувати`,"zh-cn":`取消`},close:{en:`Close`,de:`Schließen`,ru:`Закрыть`,pt:`Fechar`,nl:`Sluiten`,fr:`Fermer`,it:`Chiudi`,es:`Cerrar`,pl:`Zamknij`,uk:`Закрити`,"zh-cn":`关闭`}},C=`
dialog {
    box-sizing: border-box;
    width: 480px;
    max-width: calc(100vw - 32px);
    max-height: calc(100vh - 32px);
    padding: 0;
    border: 0;
    border-radius: calc(var(--iob-border-radius) * 2);
    background: var(--iob-paper);
    color: var(--iob-text);
    font-family: var(--iob-font-family);
    font-size: var(--iob-font-size);
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
}
/* as the dialogs of MUI: a dark paper gets lighter the higher it lies */
dialog.dark { background-image: linear-gradient(rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.16)); }
dialog::backdrop { background: rgba(0, 0, 0, 0.5); }
dialog:focus { outline: none; }
form { display: flex; flex-direction: column; height: 100%; max-height: inherit; margin: 0; }
header { display: flex; align-items: center; gap: 8px; padding: 12px 8px 12px 16px; font-size: 1.15em; font-weight: 500; }
header span { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.body { flex: 1; min-height: 0; padding: 0 16px 16px; overflow: auto; display: flex; flex-direction: column; gap: 12px; }
footer { display: flex; justify-content: flex-end; gap: 8px; padding: 0 16px 16px; }
button { font: inherit; padding: 6px 16px; border-radius: var(--iob-border-radius); border: 1px solid var(--iob-primary); background: transparent; color: var(--iob-primary); cursor: pointer; }
button.primary { background: var(--iob-primary); color: var(--iob-primary-contrast); }
button.close { border: 0; padding: 2px 8px; font-size: 1.4em; line-height: 1; color: var(--iob-text-secondary); }
label { display: flex; flex-direction: column; gap: 4px; }
label.check { flex-direction: row; align-items: center; gap: 8px; }
input, select, textarea { font: inherit; accent-color: var(--iob-primary); }
.help { color: var(--iob-text-secondary); font-size: 0.85em; }
h3 { margin: 4px 0 0; font-size: 1em; }
p { margin: 0; }
hr { width: 100%; border: 0; border-top: 1px solid var(--iob-divider); margin: 0; }
[hidden] { display: none !important; }
`;function ee(e){if(!e)return null;try{let t=Function(`data`,`return (${e});`);return e=>{try{return!!t(e)}catch{return!1}}}catch{return null}}function te(e){return typeof e==`string`?e:typeof e==`number`||typeof e==`boolean`?String(e):``}function ne(e){let{input:t,setting:n}=e;if(t)return t instanceof HTMLInputElement&&t.type===`checkbox`?t.checked:t instanceof HTMLSelectElement?n.options?.[t.selectedIndex]?.value:t.value}function re(e,t,n,r,i){let a={name:t,setting:n,box:e.createElement(`div`),hidden:ee(n.hidden),disabled:ee(n.disabled)},o=s(n.label,i);switch(n.type){case`header`:return a.box=e.createElement(`h3`),a.box.textContent=s(n.text,i)||o,a;case`staticText`:return a.box=e.createElement(`p`),a.box.textContent=s(n.text,i)||o,a;case`divider`:return a.box=e.createElement(`hr`),a}let c=e.createElement(`label`);a.box=c;let l=e.createElement(`span`);if(l.textContent=o||t,n.type===`checkbox`){let t=e.createElement(`input`);t.type=`checkbox`,t.checked=r===!0||r===`true`,c.className=`check`,c.append(t,l),a.input=t}else if(n.type===`select`){let t=e.createElement(`select`);for(let r of n.options||[]){let n=e.createElement(`option`);n.textContent=s(r.label,i),t.append(n)}let o=(n.options||[]).findIndex(e=>String(e.value)===te(r));t.selectedIndex=o===-1?0:o,c.append(l,t),a.input=t}else if(n.type===`text`&&(n.minRows||1)>1){let t=e.createElement(`textarea`);t.rows=n.minRows||2,t.value=te(r),c.append(l,t),a.input=t}else{let t=e.createElement(`input`),i=te(r);switch(n.type){case`number`:case`slider`:t.type=n.type===`slider`?`range`:`number`,n.min!==void 0&&(t.min=String(n.min)),n.max!==void 0&&(t.max=String(n.max)),t.step=n.step===void 0?`any`:String(n.step);break;case`password`:t.type=`password`;break;case`color`:t.type=!i||/^#[0-9a-f]{6}$/i.test(i)?`color`:`text`;break;default:t.type=`text`}if(t.value=i,t.type===`range`){let n=e.createElement(`output`);n.textContent=t.value,t.addEventListener(`input`,()=>n.textContent=t.value),l.append(`: `,n)}c.append(l,t),a.input=t}if(n.help){let t=e.createElement(`span`);t.className=`help`,t.textContent=s(n.help,i),c.append(t)}return a}function ie(e,t={}){let n=t.lang||`en`,r=document,o=e=>S[e][n]||S[e].en||e,l=r.createElement(`div`);l.setAttribute(`data-iob-dialog`,``);let u=l.attachShadow({mode:`open`}),f=r.createElement(`style`);f.textContent=C;let p=r.createElement(`dialog`),m=v(t.theme);p.className=m.type===`dark`?`dark`:``;for(let[e,t]of Object.entries(x(m)))p.style.setProperty(e,t);e.width&&(p.style.width=`${e.width}px`),e.height&&(p.style.height=`${e.height}px`);let h=r.createElement(`form`),g=r.createElement(`header`),_=r.createElement(`span`);_.textContent=s(e.title,n);let y=r.createElement(`button`);y.type=`button`,y.className=`close`,y.title=o(`close`),y.setAttribute(`aria-label`,o(`close`)),y.textContent=`×`,g.append(_,y);let b=r.createElement(`div`);return b.className=`body`,h.append(g,b),p.append(h),u.append(f,p),new Promise(t=>{let f=!1,m=e=>{f||(f=!0,p.open&&p.close(),l.remove(),t(e))};if(y.addEventListener(`click`,()=>m(null)),p.addEventListener(`close`,()=>m(null)),h.addEventListener(`submit`,e=>e.preventDefault()),a(e)){let t={},i=[];for(let[t,a]of Object.entries(e.form.items||{})){let o=e.data?.[t]??a.default,s=re(r,t,a,o,n);i.push(s),b.append(s.box)}let a=()=>{for(let e of i)e.input&&(t[e.name]=ne(e));return t},l=()=>{let e=a();for(let t of i)t.box.hidden=t.hidden?t.hidden(e):!1,t.input&&(t.input.disabled=t.disabled?t.disabled(e):!1)};h.addEventListener(`input`,l),h.addEventListener(`change`,l),l();let u=i.find(e=>e.input&&!e.box.hidden&&!e.input.disabled);u?.input&&(u.input.autofocus=!0);let f=r.createElement(`footer`),p=r.createElement(`button`);p.type=`button`,p.textContent=s(e.cancel,n)||o(`cancel`),p.addEventListener(`click`,()=>m(null));let g=r.createElement(`button`);g.type=`submit`,g.className=`primary`,g.textContent=s(e.ok,n)||o(`ok`),f.append(p,g),h.append(f),h.addEventListener(`submit`,()=>m(d(c(e.form),a())))}else b.append(e.element),p.addEventListener(i,e=>m(e.detail??null));r.body.append(l),p.showModal(),u.activeElement&&u.activeElement!==y||(p.tabIndex=-1,p.focus())})}function ae(e){return[...new Set(e.filter(e=>typeof e==`string`&&!!e))]}var oe=[`socket`,`dialogs`,`theme`,`editMode`,`settings`,`value`],se=class extends HTMLElement{states={};objects={};#e=null;#t={};#n=v(`light`);#r=!1;#i=null;#a=void 0;#o=null;#s=!1;#c=(e,t)=>{this.#o?.states.includes(e)&&(this.states[e]=t||null,this.#_())};#l=(e,t)=>{this.#o?.objects.includes(e)&&(this.objects[e]=t||null,this.#d())};get socket(){return this.#e}set socket(e){this.#e=e||null,this.#d()}get settings(){return this.#t}set settings(e){this.#t=e||{},this.#d()}get theme(){return this.#n}set theme(e){let t=v(e);y(t,this.#n)||(this.#n=t,this.#u(),this.#_())}get editMode(){return this.#r}set editMode(e){let t=!!e;t!==this.#r&&(this.#r=t,this.#_())}get dialogs(){return this.#i}set dialogs(e){this.#i=e||null}get value(){return this.#a}set value(e){e!==this.#a&&(this.#a=e,this.#_())}connectedCallback(){for(let e of oe)if(Object.prototype.hasOwnProperty.call(this,e)){let t=this[e];delete this[e],this[e]=t}this.#u(),this.#d()}disconnectedCallback(){this.#g()}getStateIds(e){return[]}getObjectIds(e){return[]}get systemLang(){return this.#e?.systemLang||`en`}text(e){return s(e,this.systemLang)}setState(e,t){return this.#e&&!this.#r?this.#e.setState(e,t):Promise.resolve()}changeValue(e){return this.#r||this.emit(`iob-change`,e)?!1:(this.value=e,!0)}emit(e,t){return this.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:!0,composed:!0,cancelable:!0}))}async openDialog(e){if(this.#r)return null;let t=this.#i?await this.#i.open(e):await ie(e,{lang:this.systemLang,theme:this.#n});return a(e)?t&&typeof t==`object`?d(c(e.form),t):null:t??null}#u(){for(let[e,t]of Object.entries(x(this.#n)))this.style.setProperty(e,t)}#d(){if(!this.isConnected)return;let e=this.#e,t=e?ae(this.getStateIds(this.#t)):[],n=e?ae(this.getObjectIds(this.#t)):[];this.#o&&this.#o.socket!==e&&this.#g();let r=this.#o?.states||[],i=this.#o?.objects||[],a=r.filter(e=>!t.includes(e)),o=i.filter(e=>!n.includes(e)),s=t.filter(e=>!r.includes(e)),c=n.filter(e=>!i.includes(e));e&&a.length&&e.unsubscribeState(a,this.#c),e&&o.length&&this.#h(e,o);for(let e of a)delete this.states[e];for(let e of[...a,...o])!t.includes(e)&&!n.includes(e)&&delete this.objects[e];this.#o=e&&(t.length||n.length)?{socket:e,states:t,objects:n}:null,e&&s.length&&this.#p(e,s),e&&c.length&&this.#m(e,c),this.#_()}#f(e,t,n){return this.#o?.socket===e&&this.#o[t].includes(n)}#p(e,t){e.subscribeState(t,this.#c).catch(e=>console.warn(`<${this.localName}>: cannot subscribe ${t.join(`, `)}: ${e}`));for(let n of t)e.getState(n).then(t=>{this.#f(e,`states`,n)&&this.states[n]===void 0&&(this.states[n]=t||null,this.#_())}).catch(()=>{}),e.getObject(n).then(t=>{this.#f(e,`states`,n)&&!this.#f(e,`objects`,n)&&(this.objects[n]=t||null,this.#_())}).catch(()=>{})}#m(e,t){e.subscribeObject(t,this.#l).catch(e=>console.warn(`<${this.localName}>: cannot subscribe the objects ${t.join(`, `)}: ${e}`));for(let n of t)e.getObject(n).then(t=>{this.#f(e,`objects`,n)&&(this.objects[n]=t||null,this.#d())}).catch(()=>{})}#h(e,t){e.unsubscribeObject(t,this.#l).catch(()=>{})}#g(){if(this.#o){let{socket:e,states:t,objects:n}=this.#o;t.length&&e.unsubscribeState(t,this.#c),n.length&&this.#h(e,n),this.#o=null}this.states={},this.objects={}}#_(){this.#s||(this.#s=!0,queueMicrotask(()=>{this.#s=!1,this.isConnected&&this.render()}))}};function ce(e,t){let n=typeof e==`string`?e:e.tag;customElements.get(n)||customElements.define(n,t)}var w=Math.PI/180,le=1.9438444924574,T=1852,E=6371e3;function D(e){return(e%360+360)%360}function O(e){let t=D(e);return t>180?t-360:t}function k(e,t,n,r){let i=r*w;return{x:e+n*Math.sin(i),y:t-n*Math.cos(i)}}function ue(e,t,n,r,i,a){let o=+(D(a-i)>180),s=k(e,t,r,i),c=k(e,t,r,a),l=k(e,t,n,a),u=k(e,t,n,i);return`M ${s.x} ${s.y} A ${r} ${r} 0 ${o} 1 ${c.x} ${c.y} L ${l.x} ${l.y} A ${n} ${n} 0 ${o} 0 ${u.x} ${u.y} Z`}var de=class{#e=/* @__PURE__ */ new Map;get(e,t){let n=this.#e.get(e);if(t==null||!Number.isFinite(t))return n??0;if(n===void 0)return this.#e.set(e,t),t;let r=n+O(t-n);return this.#e.set(e,r),r}};function fe(e){if(e==null||e===``)return null;let t=typeof e==`string`?parseFloat(e.replace(`,`,`.`)):Number(e);return Number.isFinite(t)?t:null}function A(e,t,n){if(e==null||!Number.isFinite(e))return`—`;let r=e.toFixed(t);return n?r.replace(`.`,`,`):r}function j(e){return e==null||!Number.isFinite(e)?`---`:(Math.round(D(e))%360).toString().padStart(3,`0`)}function pe(e,t,n,r){let i=(e+n)*.5*w;return{east:(t-r)*w*Math.cos(i)*E,north:(e-n)*w*E}}function M(e,t,n,r){let i=(n-e)*w,a=(r-t)*w,o=Math.sin(i/2)**2+Math.cos(e*w)*Math.cos(n*w)*Math.sin(a/2)**2;return E*2*Math.atan2(Math.sqrt(o),Math.sqrt(1-o))}function N(e,t,n,r){let i=(r-t)*w,a=e*w,o=n*w;return D(Math.atan2(Math.sin(i)*Math.cos(o),Math.cos(a)*Math.sin(o)-Math.sin(a)*Math.cos(o)*Math.cos(i))/w)}function P(e,t,n,r){let i=r/E,a=e*w,o=n*w,s=Math.asin(Math.sin(a)*Math.cos(i)+Math.cos(a)*Math.sin(i)*Math.cos(o)),c=Math.atan2(Math.sin(o)*Math.sin(i)*Math.cos(a),Math.cos(i)-Math.sin(a)*Math.sin(s));return{lat:s/w,lon:(t+c/w+540)%360-180}}function me(e,t,n){let r=M(e.lat,e.lon,n.lat,n.lon)/E,i=(N(e.lat,e.lon,n.lat,n.lon)-N(e.lat,e.lon,t.lat,t.lon))*w;return Math.asin(Math.sin(r)*Math.sin(i))*E}var he=.15;function ge(e){let t=(e.sog??NaN)/le;return Number.isFinite(t)?e.cog===null||!Number.isFinite(e.cog)?t<.25?{east:0,north:0}:null:{east:t*Math.sin(e.cog*w),north:t*Math.cos(e.cog*w)}:null}function _e(e,t){let n=pe(t.lat,e.lon+O(t.lon-e.lon),e.lat,e.lon),r=Math.hypot(n.east,n.north)/T,i=ge(e),a=ge(t);if(!i||!a)return{distance:r,cpa:null,tcpa:null};let o=a.east-i.east,s=a.north-i.north,c=o*o+s*s;if(c<he**2)return{distance:r,cpa:r,tcpa:null};let l=-(n.east*o+n.north*s)/c;return l<=0?{distance:r,cpa:r,tcpa:null}:{distance:r,cpa:Math.hypot(n.east+o*l,n.north+s*l)/T,tcpa:l/60}}function F(e,t){let n=Math.sin(Math.max(-85,Math.min(85,e))*w);return{x:(t+180)/360,y:.5-Math.log((1+n)/(1-n))/(4*Math.PI)}}function ve(e,t){return{lat:Math.atan(Math.sinh(Math.PI*(1-2*t)))/w,lon:e*360-180}}function ye(e){return e===null||!Number.isFinite(e)?null:Math.min(12,Math.round((Math.max(0,e)/le/.836)**(2/3)))}var be=40;function xe(e,t){let n=20+Math.min(Math.max(e||0,0),be)/be*4,r=t+2.15*n,i=(e,r)=>`${(e*n).toFixed(2)} ${(-t-r*n).toFixed(2)}`;return{path:`M ${i(0,0)} C ${i(.2,.75)} ${i(1,1.3)} ${i(1,2.15)} A ${n} ${n} 0 0 0 ${i(-1,2.15)} C ${i(-1,1.3)} ${i(-.2,.75)} ${i(0,0)} Z`,radius:n,center:r}}var Se=[{x:17,y:3,anchor:`start`},{x:17,y:-17,anchor:`start`},{x:-17,y:3,anchor:`end`},{x:-17,y:-17,anchor:`end`},{x:0,y:16,anchor:`middle`},{x:0,y:-30,anchor:`middle`}];function Ce(e,t){let n=0;for(let t of e)/[\u1100-\uffff]/.test(t)?n+=1:/[\sIijl1.,:;'|!-]/.test(t)?n+=.36:n+=/[a-z]/.test(t)?.57:.71;return n*t}function we(e,t){return e.x<t.x+t.w&&t.x<e.x+e.w&&e.y<t.y+t.h&&t.y<e.y+e.h}function Te(e,t,n,r=1/0){let i=[];return e.map(e=>{if(!e.always&&i.length>=r)return null;let a=Se.map(({x:t,y:n,anchor:r})=>({x:e.x+t-(r===`start`?0:r===`end`?e.width:e.width/2),y:e.y+n,w:e.width,h:14})),o=[...a.keys()];e.place!==void 0&&a[e.place]&&o.unshift(e.place);let s=o.filter(e=>{let t=a[e];return t.x>=0&&t.y>=0&&t.x+t.w<=n.w&&t.y+t.h<=n.h}),c=s.filter(e=>!i.some(t=>we(a[e],t))),l=c.find(e=>!t.some(t=>we(a[e],t)))??null;return l===null&&e.always&&(l=c[0]??s[0]??0),l!==null&&i.push(a[l]),l})}function I(e,t,n){let r=t===`lat`?e<0?`S`:`N`:e<0?`W`:`E`,i=Math.round(Math.abs(e)*6e4)/1e3,a=Math.floor(i/60),o=A(i-a*60,3,n).padStart(6,`0`);return`${String(a).padStart(t===`lat`?2:3,`0`)}°${o}' ${r}`}var Ee=[`aisClassAPositionReport`,`aisClassBPositionReport`,`aisAidsToNavigationAtonReport`,`aisUtcAndDateReport`],De=[`aisClassBExtendedPositionReport`,`aisSarAircraftPositionReport`,`aisClassAStaticAndVoyageRelatedData`,`aisClassBStaticDataMsg24PartA`,`aisClassBStaticDataMsg24PartB`],Oe=6e4,ke=18e5,Ae=180/Math.PI,je=[[/^sailing/i,`sail`],[/^pleasure/i,`motor`],[/^passenger/i,`ferry`],[/^(high speed|wing in ground)/i,`fast`],[/^cargo/i,`cargo`],[/^tanker/i,`tanker`],[/^fishing/i,`fishing`],[/^(towing|tug|engaged in|pilot|sar$|port tender|anti-pollution|law|medical)/i,`work`]];function Me(e){let{type:t=``,length:n=0,beam:r=0}=e,i=je.find(([e])=>e.test(t))?.[1]??`other`,a=n>=8&&n<=40&&r>=n*.45;return a&&i===`sail`?`sailCat`:a&&i===`motor`?`motorCat`:i}function Ne(e){return e.includes(`aisAidsToNavigation`)?`AtoN`:e.includes(`SafetyRelatedBroadcast`)||e.includes(`aisSarAircraft`)?`SAR`:e.includes(`aisClassA`)?`A`:e.includes(`aisClassB`)?`B`:`Other`}async function Pe(e,t,n){let r=[];for(let i of n){let n=`${t}.${i}.`;try{let t=await e.getObjectViewSystem(`state`,n,`${n}香`);r.push(...Object.keys(t||{}))}catch{}}return r.sort()}function Fe(e){if(typeof e==`string`)try{let t=JSON.parse(e);return t&&typeof t==`object`?t:null}catch{return null}return e&&typeof e==`object`?e:null}function L(e){return typeof e==`number`||typeof e==`string`&&e.trim()?Number(e):NaN}function R(e){return typeof e==`string`?e.replace(/@+$/,``).trim():``}var Ie=class{targets=/* @__PURE__ */ new Map;details=/* @__PURE__ */ new Map;#e=/* @__PURE__ */ new Map;clear(){this.targets.clear(),this.details.clear(),this.#e.clear()}update(e,t,n,r,i=Date.now()){for(let r of e){let e=t[r];if(!e?.val||this.#e.get(r)===e.ts)continue;this.#e.set(r,e.ts);let a=Fe(e.val);if(!a)continue;let o=a.userId,s=typeof o==`number`||typeof o==`string`?String(o):r.split(`.`).pop()||``;if(!s)continue;this.#t(s,a);let c=L(a.latitude),l=L(a.longitude);if(!Number.isFinite(c)||!Number.isFinite(l))continue;let u=L(a.cog??a.courseOverGroundReference),d=L(a.heading??a.trueHeading),f=L(a.sog),p=e.ts||i,m=(this.targets.get(s)?.trail||[]).filter(e=>e.ts>=p-ke),h=m[m.length-1];(!h||Math.abs(h.lat-c)>=5e-5||Math.abs(h.lon-l)>=5e-5||p-h.ts>=1e3)&&m.push({lat:c,lon:l,ts:p});let g=R(a.aisTransceiverInformation);this.targets.set(s,{mmsi:s,lat:c,lon:l,cog:Number.isFinite(u)?D(u*Ae):NaN,heading:Number.isFinite(d)?D(d*Ae):NaN,sog:Number.isFinite(f)?f*le:0,cls:Ne(r),name:R(a.name)||R(a.atonName)||R(a.callsign)||n(r),own:g.startsWith(`Own information`)||g.endsWith(`transmission`),lastSeen:p,trail:m.slice(-60)})}let a=i-2*r*6e4;for(let[e,t]of this.targets)t.lastSeen<a&&this.targets.delete(e)}#t(e,t){let n=this.details.get(e)||{};n.name=R(t.name)||R(t.atonName)||n.name,n.callsign=R(t.callsign)||n.callsign,n.type=R(t.typeOfShip)||n.type,n.destination=R(t.destination)||n.destination;let r=L(t.length),i=L(t.beam);n.length=r>0?r:n.length,n.beam=i>0?i:n.beam;let a=L(t.positionReferenceFromBow),o=L(t.positionReferenceFromStarboard);a>0&&(n.fromBow=a),o>0&&(n.fromStarboard=o),this.details.set(e,n)}};async function Le(e,t){if(navigator.clipboard&&window.isSecureContext)try{return await navigator.clipboard.writeText(e),!0}catch{}let n=t.activeElement,r=document.createElement(`textarea`);r.value=e,r.readOnly=!0,r.style.cssText=`position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px`,t.append(r);try{return r.focus({preventScroll:!0}),r.setSelectionRange(0,e.length),document.execCommand(`copy`)}catch{return!1}finally{r.remove(),n instanceof HTMLElement&&n.focus({preventScroll:!0})}}var z=20037508.342789244,Re=`https://ows.emodnet-bathymetry.eu/wms`,ze={url:(e,t,n)=>`https://tiles.openseamap.org/seamark/${e}/${t}/${n}.png`,minZoom:9,maxZoom:18,attribution:`© OpenSeaMap contributors`},Be={day:[`#5FA3D6`,`#94C8E8`,`#BFE0F3`,`#DCEEF9`,`#F7FBFE`],night:[`#2F6F9E`,`#215577`,`#183F5A`,`#112E43`,`#0B2030`]};function Ve(e,t,n){let r=2*z/2**e;return[t*r-z,z-(n+1)*r,(t+1)*r-z,z-n*r].map(e=>e.toFixed(2)).join(`,`)}function He(e){return[1,2,4,8].map(t=>Math.round(e*t*10)/10)}var Ue=/* @__PURE__ */ new Map;function We(e,t){let n=`${e}|${t}`,r=Ue.get(n);if(!r){let i=t?Be.night:Be.day,a=`<StyledLayerDescriptor version="1.0.0"><NamedLayer><Name>emodnet:mean</Name><UserStyle><FeatureTypeStyle><Rule><RasterSymbolizer><ColorMap type="intervals">${[...He(e).map((e,t)=>({quantity:-e,color:i[t+1]})).reverse(),{quantity:0,color:i[0]}].map(e=>`<ColorMapEntry color="${e.color}" quantity="${e.quantity}"/>`).join(``)}<ColorMapEntry color="#000000" quantity="9000" opacity="0"/></ColorMap></RasterSymbolizer></Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>`,o=new URLSearchParams({service:`WMS`,version:`1.1.1`,request:`GetMap`,layers:`emodnet:mean`,srs:`EPSG:3857`,width:`512`,height:`512`,format:`image/png`,transparent:`true`,interpolations:`bicubic`,SLD_BODY:a}).toString();r={url:(e,t,n)=>`${Re}?${o}&bbox=${Ve(e,t,n)}`,minZoom:5,maxZoom:13,attribution:`© EMODnet Bathymetry`},Ue.set(n,r)}return r}async function Ge(e,t){let n=F(e,t),r=(n.x*2-1)*z,i=(1-n.y*2)*z,a=new URLSearchParams({service:`WMS`,version:`1.1.1`,request:`GetFeatureInfo`,layers:`emodnet:mean`,query_layers:`emodnet:mean`,srs:`EPSG:3857`,bbox:[r-50,i-50,r+50,i+50].map(e=>e.toFixed(2)).join(`,`),width:`3`,height:`3`,x:`1`,y:`1`,info_format:`application/json`}),o=await fetch(`${Re}?${a.toString()}`);if(!o.ok)return null;let s=(await o.json()).features?.[0]?.properties?.Depth;return typeof s==`number`&&Number.isFinite(s)?-s:null}function Ke(e){let t=(e||``).trim(),n=t.includes(`{z}`)&&t.includes(`{x}`)&&(t.includes(`{y}`)||t.includes(`{-y}`));return!/^(https?:\/\/[^/{}]+\/|\/)/i.test(t)||!(n||t.includes(`{bbox}`))?null:{url:(e,n,r)=>t.replaceAll(`{z}`,String(e)).replaceAll(`{x}`,String(n)).replaceAll(`{y}`,String(r)).replaceAll(`{-y}`,String(2**e-1-r)).replaceAll(`{bbox}`,Ve(e,n,r)),maxZoom:18,attribution:t.startsWith(`/`)?``:new URL(t).host}}var qe={water:`#D6EAF6`,ink:`#14222E`,halo:`#FFFFFF`,boat:`#12305A`,cog:`#0B62C4`,track:`#12305A`,route:`#C2006E`,ais:`#1E7B34`,aton:`#7A2BB8`,rings:`#33475A`},Je={water:`#0B1A26`,ink:`#D5DEE6`,halo:`#05090D`,boat:`#5AA2FF`,cog:`#5AA2FF`,track:`#5AA2FF`,route:`#FF5FB4`,ais:`#57C776`,aton:`#C48BF0`,rings:`#8CA0B3`},B=`#E5261F`,Ye=`#FFB454`,Xe=`#FFCB54`,Ze=`
.plotter {
    position: absolute;
    inset: 0;
    display: flex;
    background: #0B1218;
    color: #E9EFF4;
    border-radius: var(--iob-border-radius, 4px);
    overflow: hidden;
}
.chart {
    position: relative;
    flex: 1;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
}
.chart > svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    touch-action: none;
    cursor: grab;
    user-select: none;
    -webkit-user-select: none;
    outline: none;
}
.chart > svg:active { cursor: grabbing; }
.chart > svg:focus-visible { outline: 2px solid #5AA2FF; outline-offset: -2px; }
.chart > svg text { paint-order: stroke; stroke-width: 3px; stroke-linejoin: round; }
.risk { animation: risk 1.2s ease-in-out infinite; }
@keyframes risk { 50% { opacity: 0.25; } }
@media (prefers-reduced-motion: reduce) { .risk { animation: none; } }

.tools {
    position: absolute;
    right: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
}
.tools.top { top: 10px; }
.tools.bottom { bottom: 34px; }
button.tool {
    box-sizing: border-box;
    width: 44px;
    height: 44px;
    padding: 0;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: 8px;
    background: rgba(11, 18, 24, 0.86);
    color: #E9EFF4;
    cursor: pointer;
}
button.tool:hover { background: #22313D; }
button.tool.on { background: #E9EFF4; color: #0B1218; }
button.tool svg { width: 24px; height: 24px; fill: currentColor; }
button.tool:focus-visible,
.menu input:focus-visible,
.menu button:focus-visible,
.card button:focus-visible,
.rose:focus-visible {
    outline: 2px solid #5AA2FF;
    outline-offset: 2px;
}
.rose {
    position: absolute;
    left: 10px;
    top: 10px;
    width: 76px;
    height: 76px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    cursor: pointer;
}
.rose svg { width: 100%; height: 100%; }

.menu {
    position: absolute;
    right: 62px;
    top: 10px;
    max-height: calc(100% - 40px);
    overflow-y: auto;
    box-sizing: border-box;
    min-width: 190px;
    padding: 10px 12px;
    border-radius: 8px;
    background: rgba(11, 18, 24, 0.95);
    font-size: 14px;
}
.menu label {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 36px;
    cursor: pointer;
}
.menu input { width: 18px; height: 18px; accent-color: #5AA2FF; margin: 0; }
.maps {
    display: flex;
    gap: 6px;
    padding-bottom: 8px;
    border-bottom: 1px solid #2A3A47;
    margin-bottom: 4px;
}
.maps button {
    flex: 1;
    font: inherit;
    min-height: 36px;
    padding: 0 8px;
    border: 0;
    border-radius: 6px;
    background: #22313D;
    color: inherit;
    cursor: pointer;
}
.maps button.on { background: #E9EFF4; color: #0B1218; }
.menu small { display: block; max-width: 190px; padding-top: 6px; font-size: 10px; color: #93A7B8; }

.alarms {
    position: absolute;
    top: 10px;
    left: 96px;
    right: 62px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    pointer-events: none;
}
.alarms div {
    padding: 6px 12px;
    border-radius: 8px;
    background: ${B};
    color: #fff;
    font-size: 14px;
    font-weight: 600;
    text-align: center;
}
.alarms div.quiet { background: rgba(11, 18, 24, 0.86); }
.alarms div.quiet.substitute { color: ${Ye}; font-size: 12px; padding: 4px 10px; }

.card {
    position: absolute;
    left: 10px;
    bottom: 24px;
    box-sizing: border-box;
    width: min(270px, calc(100% - 76px));
    padding: 10px 12px;
    border-radius: 8px;
    background: rgba(11, 18, 24, 0.94);
    font-size: 13px;
    line-height: 1.35;
}
.card header { display: flex; align-items: start; gap: 8px; margin-bottom: 6px; }
.card h3 { flex: 1; margin: 0; font-size: 15px; font-weight: 700; overflow-wrap: anywhere; }
.card header > button {
    width: 32px;
    height: 32px;
    margin: -6px -8px 0 0;
    border: 0;
    background: transparent;
    color: inherit;
    font-size: 20px;
    line-height: 1;
    cursor: pointer;
}
.card dl { display: grid; grid-template-columns: auto 1fr; gap: 2px 12px; margin: 0; }
.card dt { color: #93A7B8; }
.card dt::first-letter { text-transform: uppercase; }
.card dd { margin: 0; text-align: right; font-variant-numeric: tabular-nums; }
.card dd.bad { color: #FF7A73; font-weight: 700; }

.scale {
    position: absolute;
    left: 10px;
    bottom: 5px;
    display: flex;
    align-items: end;
    gap: 6px;
    padding: 2px 4px;
    font-size: 11px;
    line-height: 1;
    pointer-events: none;
}
.scale i { display: block; height: 5px; border: solid currentColor; border-width: 0 2px 2px; }
.copyright {
    position: absolute;
    right: 0;
    bottom: 0;
    /* beside the scale */
    max-width: calc(100% - 170px);
    padding: 2px 5px;
    font-size: 10px;
    text-align: right;
    background: rgba(255, 255, 255, 0.72);
    color: #22303B;
    pointer-events: none;
}
.night .copyright { background: rgba(5, 9, 13, 0.72); color: #A9B8C5; }

.panel {
    flex: none;
    /* not wider than its values fit into the height */
    width: clamp(168px, min(25cqw, 36.5cqh), 420px);
    box-sizing: border-box;
    container-type: inline-size;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: #2A3A47 transparent;
    background: linear-gradient(170deg, #14293B 0%, #0D1D2C 45%, #091623 72%);
}
.values {
    /* everything in the panel is as large as its width allows */
    --u: 1cqi;
    box-sizing: border-box;
    min-height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: calc(var(--u) * 4.5);
    padding: calc(var(--u) * 5.6) calc(var(--u) * 6.2);
    color: #F4F9FF;
    font-variant-numeric: tabular-nums;
}
.values svg { display: block; flex: none; }
.values header { display: flex; align-items: center; gap: calc(var(--u) * 2); }
.values header svg { width: calc(var(--u) * 7); height: calc(var(--u) * 7); fill: #60D9EF; }
.values h2, .values h3 {
    margin: 0;
    font-size: max(12px, calc(var(--u) * 4.7));
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.values h2 { flex: 1; }
.values header button {
    flex: none;
    min-height: max(28px, calc(var(--u) * 9.6));
    padding: 0 calc(var(--u) * 3.2);
    border: 1px solid #385266;
    border-radius: 99px;
    background: #203649;
    color: #DCEBF6;
    font: inherit;
    font-size: max(11px, calc(var(--u) * 3.6));
    font-weight: 700;
    letter-spacing: 0.03em;
    cursor: pointer;
}
.values header button:hover { background: #2B465C; }
.values header button:focus-visible { outline: 2px solid #5AA2FF; outline-offset: 2px; }

.cell { min-width: 0; }
.cell .name {
    font-size: max(11px, calc(var(--u) * 4.1));
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #AFC5D6;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.cell .num {
    font-size: calc(var(--u) * 13.6);
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: -0.02em;
    white-space: nowrap;
}
.cell .num small {
    font-size: max(11px, calc(var(--u) * 4.9));
    font-weight: 400;
    letter-spacing: 0;
    color: #AFC5D6;
    margin-left: calc(var(--u) * 3);
}
.values .substitute { color: ${Ye}; margin-right: 0.12em; }

.depth {
    box-sizing: border-box;
    min-height: calc(var(--u) * 26.3);
    display: flex;
    align-items: center;
    gap: calc(var(--u) * 4);
    padding: calc(var(--u) * 3) calc(var(--u) * 4.5);
    border-radius: calc(var(--u) * 2.7);
    background: #1A3143;
}
.depth .num { font-size: calc(var(--u) * 15); }
.depth .none .num { font-size: calc(var(--u) * 10); }
.depth > span { flex: 1; text-align: right; font-size: max(11px, calc(var(--u) * 4.4)); font-weight: 500; color: #CAD9E5; }
.depth.bad { background: ${B}; }
.depth.bad .name, .depth.bad small { color: #fff; }
.values .spark { flex: 1; min-width: 0; height: calc(var(--u) * 17); }

/* two values with a line between them */
.pair { display: grid; grid-template-columns: 1fr 1fr; }
.pair .cell + .cell { border-left: 1px solid #344858; padding-left: calc(var(--u) * 4.7); }
/* a line above */
.gauge, .route { border-top: 1px solid #314456; padding-top: calc(var(--u) * 5.5); }
/* the wind or the autopilot: the dial, around it the values, below it the rudder */
.gauge {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    grid-template-rows: auto auto 1fr;
    row-gap: calc(var(--u) * 2.5);
}
.tabs { grid-area: 1 / 1 / 2 / -1; display: flex; gap: calc(var(--u) * 1.5); }
.tabs button {
    flex: 1 1 auto;
    min-width: 0;
    min-height: max(28px, calc(var(--u) * 9.6));
    padding: 0 calc(var(--u) * 2);
    border: 1px solid #2B4153;
    border-radius: 99px;
    background: transparent;
    color: #AFC5D6;
    font: inherit;
    font-size: max(11px, calc(var(--u) * 3.9));
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;
}
.tabs button:hover { background: #1A3143; }
.tabs button[aria-pressed='true'] { background: #203649; border-color: #5F86A3; color: #F4F9FF; }
.tabs button:focus-visible, .face:focus-visible { outline: 2px solid #5AA2FF; outline-offset: 2px; }
.tabs small { margin-left: 0.5em; font-size: 1em; font-weight: 500; color: #C0D0DE; }
/* the autopilot steers, in the color of its mode */
.tabs i { display: inline-block; width: 0.7em; height: 0.7em; margin-right: 0.5em; border-radius: 50%; box-shadow: 0 0 0 1.5px rgb(255 255 255 / 55%); }
.face {
    grid-area: 2 / 1 / 4 / -1;
    justify-self: center;
    width: 100%;
    height: calc(var(--u) * 93);
    padding: 0;
    border: 0;
    border-radius: calc(var(--u) * 4);
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
}
.values .face svg { width: 100%; height: 100%; }
/* over the corners of the dial: a touch goes through */
.reading { position: relative; pointer-events: none; text-align: center; }
.reading .name {
    font-size: max(11px, calc(var(--u) * 4.1));
    font-weight: 700;
    letter-spacing: 0.04em;
    line-height: 1.2;
    white-space: nowrap;
}
.reading .name small { margin-left: 0.35em; font-size: 0.85em; font-weight: 500; opacity: 0.75; }
.reading .num {
    font-size: calc(var(--u) * 8.4);
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.03em;
    white-space: nowrap;
}
.orange { color: var(--nmea-orange); }
.yellow { color: var(--nmea-yellow); }
.blue { color: var(--nmea-blue); }
.tl { grid-area: 2 / 1 / 3 / 4; justify-self: start; }
.tr { grid-area: 2 / 4 / 3 / 7; justify-self: end; }
.bl { grid-area: 3 / 1 / 4 / 4; justify-self: start; align-self: end; }
.br { grid-area: 3 / 4 / 4 / 7; justify-self: end; align-self: end; }
/* half a dial: the lower values stand below it */
.pilot { grid-template-rows: auto calc(var(--u) * 45) auto; }
.pilot .face { grid-row: 2 / 3; align-self: end; width: calc(var(--u) * 84); height: calc(var(--u) * 42); }
.pilot .bl, .pilot .bm, .pilot .br { grid-area: 3 / 1 / 4 / 3; justify-self: center; }
.pilot .bm { grid-column: 3 / 5; }
.pilot .br { grid-column: 5 / 7; }
.rudder {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    gap: calc(var(--u) * 3);
    font-size: max(12px, calc(var(--u) * 5));
    font-weight: 700;
    white-space: nowrap;
}
.rudder .name {
    font-size: max(11px, calc(var(--u) * 4.1));
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #AFC5D6;
}
.rudder b { min-width: 3em; text-align: right; }
.track {
    position: relative;
    flex: 1;
    height: max(8px, calc(var(--u) * 3.4));
    border-radius: 99px;
    overflow: hidden;
    /* the marks at 10, 20 and 30 degrees */
    background:
        linear-gradient(#5D788C, #5D788C) 7.1% 0 / 1px 100% no-repeat,
        linear-gradient(#5D788C, #5D788C) 21.4% 0 / 1px 100% no-repeat,
        linear-gradient(#5D788C, #5D788C) 35.7% 0 / 1px 100% no-repeat,
        linear-gradient(#5D788C, #5D788C) 64.3% 0 / 1px 100% no-repeat,
        linear-gradient(#5D788C, #5D788C) 78.6% 0 / 1px 100% no-repeat,
        linear-gradient(#5D788C, #5D788C) 92.9% 0 / 1px 100% no-repeat,
        #1A3143;
}
.track::after { content: ''; position: absolute; inset: 0 auto 0 calc(50% - 1px); width: 2px; background: #F4F9FF; }
.track i { position: absolute; top: 0; bottom: 0; transition: left 300ms linear, width 300ms linear; }
.track .port { background: #FF5A50; }
.track .starboard { background: #2FCB8C; }

.route .num { font-size: calc(var(--u) * 9); }
.route .target { margin-bottom: calc(var(--u) * 2.5); }
.route .target .num { overflow: hidden; text-overflow: ellipsis; letter-spacing: 0; }
.route .pair + .pair { margin-top: calc(var(--u) * 2.5); }
/* a touch copies the position */
.copy {
    position: relative;
    box-sizing: border-box;
    width: 100%;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
}
.copy:disabled { cursor: default; }
.copy:focus-visible { outline: 2px solid #5AA2FF; outline-offset: 2px; }
.copy .state { position: absolute; right: 0; top: 50%; transform: translateY(-50%); }
.copy .state svg { width: 1.4em; height: 1.4em; fill: currentColor; stroke: none; }
.copy .state { display: flex; align-items: center; gap: 0.35em; font-size: max(12px, calc(var(--u, 1px) * 4)); font-weight: 700; color: #7FA0B5; white-space: nowrap; }
.copy:hover:enabled .state { color: #F4F9FF; }
.copy:disabled .state { visibility: hidden; }
.copy .state.copied, .copy .state.failed { padding: 0.35em 0.75em 0.35em 0.6em; border-radius: 99px; background: #1C7A55; color: #fff; }
.copy .state.failed { padding-left: 0.75em; background: #9A3B34; }
.values .position { display: flex; align-items: center; gap: calc(var(--u) * 4.2); border-top: 1px solid #314456; padding-top: calc(var(--u) * 5.5); }
.position .state { margin-top: calc(var(--u) * 2.75); }
.routed .position .state { margin-top: calc(var(--u) * 1.5); }
.position > svg { width: calc(var(--u) * 7); height: calc(var(--u) * 7); fill: none; stroke: #60D9EF; stroke-width: 1.8; }
.position div {
    flex: 1;
    font-family: 'Courier New', Courier, monospace;
    font-size: max(11px, calc(var(--u) * 5.2));
    line-height: 1.45;
    white-space: nowrap;
    color: #DCEBF6;
}

/* with a route the dial makes room for it: the values stand beside it */
.routed { gap: calc(var(--u) * 3); padding-block: calc(var(--u) * 4); }
.routed .depth { min-height: 0; padding-block: calc(var(--u) * 1.5); }
.routed .gauge, .routed .route, .values.routed .position { padding-top: calc(var(--u) * 3); }
.routed .gauge:not(.pilot) { grid-template-columns: auto 1fr; grid-template-rows: auto repeat(4, 1fr); column-gap: calc(var(--u) * 3); }
.routed .gauge:not(.pilot) .face { grid-area: 2 / 1 / 6 / 2; width: calc(var(--u) * 54); height: calc(var(--u) * 54); }
.routed .gauge:not(.pilot) .reading {
    grid-area: auto / 2;
    justify-self: stretch;
    align-self: center;
    display: flex;
    align-items: baseline;
    justify-content: space-between;
}
.routed .gauge:not(.pilot) .reading small { display: none; }
.routed .pilot { grid-template-rows: auto calc(var(--u) * 37) auto; }
.routed .pilot .face { width: calc(var(--u) * 68); height: calc(var(--u) * 34); }

/* only what matters most, in one column */
.compact .panel { width: clamp(132px, min(14cqw, 26cqh), 230px); }
.compact .values { --u: 1.75cqi; }
.compact .extra, .compact .face, .compact .spark, .compact h2, .compact .tabs { display: none; }
.compact header { justify-content: space-between; }
.compact .depth { flex-wrap: wrap; }
.compact .depth > span { text-align: left; }
.compact .pair { grid-template-columns: 1fr; gap: calc(var(--u) * 4); }
.compact .pair .cell + .cell { border-left: 0; padding-left: 0; }
.compact .gauge.gauge.gauge { display: flex; flex-direction: column; gap: calc(var(--u) * 4); }
.compact .gauge.gauge.gauge .extra { display: none; }
.compact .gauge.gauge .reading { display: block; align-self: start; text-align: left; }
.compact .reading .num { font-size: calc(var(--u) * 13.6); line-height: 1.2; }
.compact .gauge.gauge.gauge .reading small { display: inline; }
.compact .rudder { flex-wrap: wrap; }
.compact .track { order: 3; flex-basis: 100%; }
.compact .rudder b { flex: 1; }

/* higher than wide, e.g. a phone: the instruments below the chart */
@container (max-aspect-ratio: 1/1) {
    .plotter { flex-direction: column; }
    .panel, .compact .panel { width: 100%; max-height: 42cqh; }
    .values, .compact .values {
        --u: min(0.5cqi, 4.2px, 0.27cqh);
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        grid-auto-flow: dense;
        align-content: start;
        align-items: start;
        gap: calc(var(--u) * 6);
        padding: calc(var(--u) * 6);
    }
    .values header { display: none; }
    .values .gauge { grid-row: span 4; }
    .values:not(.routed) .gauge:not(.pilot) .face { height: calc(var(--u) * 86); }
    .cell .num small { margin-left: calc(var(--u) * 1.8); }
    .values .gauge, .values .route, .values .position.position { border-top: 0; padding-top: 0; }
    .values .position .state { margin-top: 0; }
    .compact .pair { grid-template-columns: 1fr 1fr; gap: 0; }
}
/* the copyright takes three lines */
@container (max-width: 480px) {
    .tools.bottom { bottom: 46px; }
}
/* a small tile: only what matters most; the copyright of the maps is in the menu of the layers */
@container ((max-width: 420px) and (max-height: 500px)) or (max-height: 300px) {
    .extra, .values .position, .values header, .values .spark, .face, .tabs, .copyright .long, .rose, .tool.night { display: none; }
    .values .gauge.gauge.gauge { grid-template-columns: 1fr 1fr; grid-template-rows: auto; }
    .values .gauge.gauge .reading { grid-area: auto; display: block; justify-self: start; text-align: left; }
    .reading .num { font-size: calc(var(--u) * 11.8); }
    .alarms { left: 10px; right: 54px; }
    .alarms div { font-size: 12px; padding: 4px 8px; }
    .copyright { max-width: none; }
    .tools { right: 6px; gap: 6px; }
    .tools.bottom { bottom: 22px; }
    .tools.top { top: 6px; }
    button.tool { width: 38px; height: 38px; }
    .menu { right: 50px; top: 6px; }
}
@container (max-height: 270px) {
    .values .gauge.gauge.gauge .extra, .rudder { display: none; }
}
`,V={copy:`M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z`,check:`M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z`,boat:`M11 3 4 15h7V3zm2 1v11h7L13 4zM3 17l1.5 3h15l1.5-3H3z`,plus:`M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z`,minus:`M19,13H5V11H19V13Z`,center:`M12,8A4,4 0 0,1 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12A4,4 0 0,1 12,8M3.05,13H1V11H3.05C3.5,6.83 6.83,3.5 11,3.05V1H13V3.05C17.17,3.5 20.5,6.83 20.95,11H23V13H20.95C20.5,17.17 17.17,20.5 13,20.95V23H11V20.95C6.83,20.5 3.5,17.17 3.05,13M12,5A7,7 0 0,0 5,12A7,7 0 0,0 12,19A7,7 0 0,0 19,12A7,7 0 0,0 12,5Z`,layers:`M12,16L19.36,10.27L21,9L12,2L3,9L4.63,10.27M12,18.54L4.62,12.81L3,14.07L12,21.07L21,14.07L19.37,12.8L12,18.54Z`,night:`M17.75,4.09L15.22,6.03L16.13,9.09L13.5,7.28L10.87,9.09L11.78,6.03L9.25,4.09L12.44,4L13.5,1L14.56,4L17.75,4.09M21.25,11L19.61,12.25L20.2,14.23L18.5,13.06L16.8,14.23L17.39,12.25L15.75,11L17.81,10.95L18.5,9L19.19,10.95L21.25,11M18.97,15.95C19.8,15.87 20.69,17.05 20.16,17.8C19.84,18.25 19.5,18.67 19.08,19.07C15.17,23 8.84,23 4.94,19.07C1.03,15.17 1.03,8.83 4.94,4.93C5.34,4.53 5.76,4.17 6.21,3.85C6.96,3.32 8.14,4.21 8.06,5.04C7.79,7.9 8.75,10.87 10.95,13.06C13.14,15.26 16.1,16.22 18.97,15.95Z`,fullscreen:`M5,5H10V7H7V10H5V5M14,5H19V10H17V7H14V5M17,14H19V19H14V17H17V14M10,17V19H5V14H7V17H10Z`},Qe=156543.03392,$e={dark:{url:(e,t,n)=>`https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${e}/${n}/${t}`,maxZoom:16,attribution:`© Esri, HERE, Garmin, © OpenStreetMap contributors`},street:{url:(e,t,n)=>`https://tile.openstreetmap.org/${e}/${t}/${n}.png`,maxZoom:19,attribution:`© OpenStreetMap contributors`},satellite:{url:(e,t,n)=>`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${e}/${n}/${t}`,maxZoom:19,attribution:`© Esri`}};function H(e){let{source:n,lat:r,lon:i,cx:a,cy:o,metersPerUnit:s}=e,c=e.tileUnits||400;if(!Number.isFinite(r)||!Number.isFinite(i)||!(s>0)||Math.abs(r)>85)return null;let l=Math.cos(r*w),u=Math.floor(Math.log2(256*Qe*l/(s*c)));if(n.minZoom&&u<n.minZoom)return null;u=Math.max(1,Math.min(n.maxZoom,u));let d=2**u,f=Qe*l/d/s,p=256*f,m=F(r,i),h=m.x*256*d,g=m.y*256*d,_=e=>Math.floor((h+(e-a)/f)/256),v=e=>Math.floor((g+(e-o)/f)/256),y=[];for(let r=Math.max(0,v(e.y0));r<=Math.min(d-1,v(e.y1));r++)for(let i=_(e.x0);i<=_(e.x1);i++){let s=a+(i*256-h)*f,c=o+(r*256-g)*f;if(e.radius){let t=Math.max(s,Math.min(a,s+p)),n=Math.max(c,Math.min(o,c+p));if((t-a)**2+(n-o)**2>e.radius**2)continue}let l=(i%d+d)%d;y.push(/* @__PURE__ */ t(`image`,{href:n.url(u,l,r),x:s,y:c,width:p+.6,height:p+.6,preserveAspectRatio:`none`},`${u}/${l}/${r}/${i}`))}return/* @__PURE__ */ t(`g`,{className:`tiles`,children:y})}function et(e,t,n){let r=Math.sin(n*w),i=Math.cos(n*w);return{x:e*i-t*r,y:e*r+t*i}}function tt(e,t,n,r,i,a){let o=e/2,s=a?t*.66:t/2,c=r*T/(Math.min(e,t)/2),l=256*Qe*Math.cos(n.lat*w)/c,u=F(n.lat,n.lon);return{w:e,h:t,cx:o,cy:s,center:n,metersPerPx:c,rotation:i,courseUp:a,toScreen:e=>{let t=F(e.lat,e.lon),n=et(((t.x-u.x+1.5)%1-.5)*l,(t.y-u.y)*l,i);return{x:o+n.x,y:s+n.y}},toEarth:e=>{let t=et(e.x-o,e.y-s,-i),n=ve(u.x+t.x/l,u.y+t.y/l);return{lat:n.lat,lon:(n.lon+540)%360-180}}}}var nt=[.01,.02,.05,.1,.2,.5,1,2,5,10,20,50,100,200];function rt(e){return[...nt].reverse().find(t=>t<=e)??nt[0]}function U(e,t){return e===null||!Number.isFinite(e)?`—`:e<.1?`${Math.round(e*T)} m`:`${A(e,e<10?2:+(e<100),t)} NM`}function it(e){if(e===null||!Number.isFinite(e)||e>=6e3)return`—`;let t=Math.round(e);return t<60?`${t} min`:`${Math.floor(t/60)} h ${String(t%60).padStart(2,`0`)} min`}function at(e){return e.map(e=>`${e.x.toFixed(1)},${e.y.toFixed(1)}`).join(` `)}var ot={layers:`Map layers`,ownChart:`Own chart`,depths:`Depths`,seamarks:`Sea marks`,aisTargets:`AIS targets`,route:`Route`,track:`Track`,rangeRings:`Range rings`,night:`Night colors`,fullscreen:`Full screen`,centerBoat:`Follow the boat`,close:`Close`,noData:`No NMEA data`,shallow:`Shallow water`,collision:`Risk of collision`,shipType:`Type`,shipSize:`Size`,destination:`Destination`,bearing:`Bearing`,timeAtSog:`Time at SOG`,chartDepth:`Depth on the chart`,land:`Land`,waterDepth:`Depth`,wind:`Wind`,autopilot:`Autopilot`,rudder:`Rudder`,noReading:`No reading`,compact:`Compact`,details:`Details`,waypoint:`Waypoint`,position:`Position`,copyPosition:`Copy the position`,copied:`Copied`,notCopied:`Not copied`,substitutes:`Substitute values`,notForNavigation:`Not for navigation`},st={en:ot,de:{layers:`Kartenebenen`,ownChart:`Eigene Karte`,depths:`Tiefen`,seamarks:`Seezeichen`,aisTargets:`AIS-Ziele`,route:`Route`,track:`Gefahrener Weg`,rangeRings:`Entfernungsringe`,night:`Nachtfarben`,fullscreen:`Vollbild`,centerBoat:`Boot verfolgen`,close:`Schließen`,noData:`Keine NMEA-Daten`,shallow:`Flachwasser`,collision:`Kollisionsgefahr`,shipType:`Typ`,shipSize:`Größe`,destination:`Ziel`,bearing:`Peilung`,timeAtSog:`Zeit bei SOG`,chartDepth:`Kartentiefe`,land:`Land`,waterDepth:`Tiefe`,wind:`Wind`,autopilot:`Autopilot`,rudder:`Ruder`,noReading:`Kein Messwert`,compact:`Kompakt`,details:`Details`,waypoint:`Wegpunkt`,position:`Position`,copyPosition:`Position kopieren`,copied:`Kopiert`,notCopied:`Nicht kopiert`,substitutes:`Ersatzwerte`,notForNavigation:`Nicht zur Navigation`},ru:{layers:`Слои карты`,ownChart:`Своя карта`,depths:`Глубины`,seamarks:`Навигационные знаки`,aisTargets:`Цели AIS`,route:`Маршрут`,track:`Пройденный путь`,rangeRings:`Кольца дальности`,night:`Ночные цвета`,fullscreen:`Полный экран`,centerBoat:`Следовать за судном`,close:`Закрыть`,noData:`Нет данных NMEA`,shallow:`Мелководье`,collision:`Опасность столкновения`,shipType:`Тип`,shipSize:`Размер`,destination:`Назначение`,bearing:`Пеленг`,timeAtSog:`Время при SOG`,chartDepth:`Глубина на карте`,land:`Суша`,waterDepth:`Глубина`,wind:`Ветер`,autopilot:`Автопилот`,rudder:`Руль`,noReading:`Нет данных`,compact:`Компактно`,details:`Подробно`,waypoint:`Путевая точка`,position:`Позиция`,copyPosition:`Скопировать координаты`,copied:`Скопировано`,notCopied:`Не скопировано`,substitutes:`Замещающие значения`,notForNavigation:`Не для навигации`},pt:{layers:`Camadas do mapa`,ownChart:`Carta própria`,depths:`Profundidades`,seamarks:`Sinais marítimos`,aisTargets:`Alvos AIS`,route:`Rota`,track:`Rasto`,rangeRings:`Anéis de distância`,night:`Cores noturnas`,fullscreen:`Ecrã inteiro`,centerBoat:`Seguir o barco`,close:`Fechar`,noData:`Sem dados NMEA`,shallow:`Águas rasas`,collision:`Risco de colisão`,shipType:`Tipo`,shipSize:`Tamanho`,destination:`Destino`,bearing:`Marcação`,timeAtSog:`Tempo a SOG`,chartDepth:`Profundidade na carta`,land:`Terra`,waterDepth:`Profundidade`,wind:`Vento`,autopilot:`Piloto`,rudder:`Leme`,noReading:`Sem leitura`,compact:`Compacto`,details:`Detalhes`,waypoint:`Ponto de passagem`,position:`Posição`,copyPosition:`Copiar a posição`,copied:`Copiado`,notCopied:`Não copiado`,substitutes:`Valores de substituição`,notForNavigation:`Não usar para navegação`},nl:{layers:`Kaartlagen`,ownChart:`Eigen kaart`,depths:`Dieptes`,seamarks:`Zeetekens`,aisTargets:`AIS-doelen`,route:`Route`,track:`Gevaren spoor`,rangeRings:`Afstandsringen`,night:`Nachtkleuren`,fullscreen:`Volledig scherm`,centerBoat:`Boot volgen`,close:`Sluiten`,noData:`Geen NMEA-gegevens`,shallow:`Ondiep water`,collision:`Aanvaringsgevaar`,shipType:`Type`,shipSize:`Grootte`,destination:`Bestemming`,bearing:`Peiling`,timeAtSog:`Tijd bij SOG`,chartDepth:`Kaartdiepte`,land:`Land`,waterDepth:`Diepte`,wind:`Wind`,autopilot:`Autopilot`,rudder:`Roer`,noReading:`Geen meetwaarde`,compact:`Compact`,details:`Details`,waypoint:`Waypoint`,position:`Positie`,copyPosition:`Positie kopiëren`,copied:`Gekopieerd`,notCopied:`Niet gekopieerd`,substitutes:`Vervangende waarden`,notForNavigation:`Niet voor navigatie`},fr:{layers:`Couches de la carte`,ownChart:`Carte propre`,depths:`Profondeurs`,seamarks:`Balises`,aisTargets:`Cibles AIS`,route:`Route`,track:`Trace`,rangeRings:`Cercles de distance`,night:`Couleurs de nuit`,fullscreen:`Plein écran`,centerBoat:`Suivre le bateau`,close:`Fermer`,noData:`Pas de données NMEA`,shallow:`Eau peu profonde`,collision:`Risque de collision`,shipType:`Type`,shipSize:`Taille`,destination:`Destination`,bearing:`Relèvement`,timeAtSog:`Temps à SOG`,chartDepth:`Profondeur sur la carte`,land:`Terre`,waterDepth:`Profondeur`,wind:`Vent`,autopilot:`Pilote`,rudder:`Barre`,noReading:`Aucune mesure`,compact:`Compact`,details:`Détails`,waypoint:`Point de route`,position:`Position`,copyPosition:`Copier la position`,copied:`Copié`,notCopied:`Non copié`,substitutes:`Valeurs de remplacement`,notForNavigation:`Ne pas utiliser pour la navigation`},it:{layers:`Livelli della mappa`,ownChart:`Carta propria`,depths:`Profondità`,seamarks:`Segnalamenti marittimi`,aisTargets:`Bersagli AIS`,route:`Rotta`,track:`Traccia`,rangeRings:`Cerchi di distanza`,night:`Colori notturni`,fullscreen:`Schermo intero`,centerBoat:`Segui la barca`,close:`Chiudi`,noData:`Nessun dato NMEA`,shallow:`Acqua bassa`,collision:`Rischio di collisione`,shipType:`Tipo`,shipSize:`Dimensioni`,destination:`Destinazione`,bearing:`Rilevamento`,timeAtSog:`Tempo a SOG`,chartDepth:`Profondità sulla carta`,land:`Terra`,waterDepth:`Profondità`,wind:`Vento`,autopilot:`Autopilota`,rudder:`Timone`,noReading:`Nessuna misura`,compact:`Compatto`,details:`Dettagli`,waypoint:`Waypoint`,position:`Posizione`,copyPosition:`Copia la posizione`,copied:`Copiato`,notCopied:`Non copiato`,substitutes:`Valori sostitutivi`,notForNavigation:`Non per la navigazione`},es:{layers:`Capas del mapa`,ownChart:`Carta propia`,depths:`Profundidades`,seamarks:`Señales marítimas`,aisTargets:`Objetivos AIS`,route:`Ruta`,track:`Estela`,rangeRings:`Anillos de distancia`,night:`Colores nocturnos`,fullscreen:`Pantalla completa`,centerBoat:`Seguir el barco`,close:`Cerrar`,noData:`Sin datos NMEA`,shallow:`Aguas poco profundas`,collision:`Riesgo de colisión`,shipType:`Tipo`,shipSize:`Tamaño`,destination:`Destino`,bearing:`Demora`,timeAtSog:`Tiempo a SOG`,chartDepth:`Profundidad en la carta`,land:`Tierra`,waterDepth:`Profundidad`,wind:`Viento`,autopilot:`Piloto`,rudder:`Timón`,noReading:`Sin lectura`,compact:`Compacto`,details:`Detalles`,waypoint:`Punto de ruta`,position:`Posición`,copyPosition:`Copiar la posición`,copied:`Copiado`,notCopied:`No copiado`,substitutes:`Valores de sustitución`,notForNavigation:`No usar para navegar`},pl:{layers:`Warstwy mapy`,ownChart:`Własna mapa`,depths:`Głębokości`,seamarks:`Znaki nawigacyjne`,aisTargets:`Cele AIS`,route:`Trasa`,track:`Ślad`,rangeRings:`Pierścienie odległości`,night:`Kolory nocne`,fullscreen:`Pełny ekran`,centerBoat:`Śledź łódź`,close:`Zamknij`,noData:`Brak danych NMEA`,shallow:`Płytka woda`,collision:`Ryzyko kolizji`,shipType:`Typ`,shipSize:`Wymiary`,destination:`Cel podróży`,bearing:`Namiar`,timeAtSog:`Czas przy SOG`,chartDepth:`Głębokość na mapie`,land:`Ląd`,waterDepth:`Głębokość`,wind:`Wiatr`,autopilot:`Autopilot`,rudder:`Ster`,noReading:`Brak pomiaru`,compact:`Kompaktowo`,details:`Szczegóły`,waypoint:`Punkt trasy`,position:`Pozycja`,copyPosition:`Kopiuj pozycję`,copied:`Skopiowano`,notCopied:`Nie skopiowano`,substitutes:`Wartości zastępcze`,notForNavigation:`Nie do nawigacji`},uk:{layers:`Шари карти`,ownChart:`Власна карта`,depths:`Глибини`,seamarks:`Навігаційні знаки`,aisTargets:`Цілі AIS`,route:`Маршрут`,track:`Пройдений шлях`,rangeRings:`Кільця дальності`,night:`Нічні кольори`,fullscreen:`На весь екран`,centerBoat:`Стежити за судном`,close:`Закрити`,noData:`Немає даних NMEA`,shallow:`Мілководдя`,collision:`Небезпека зіткнення`,shipType:`Тип`,shipSize:`Розмір`,destination:`Призначення`,bearing:`Пеленг`,timeAtSog:`Час за SOG`,chartDepth:`Глибина на карті`,land:`Суходіл`,waterDepth:`Глибина`,wind:`Вітер`,autopilot:`Автопілот`,rudder:`Стерно`,noReading:`Немає даних`,compact:`Компактно`,details:`Докладно`,waypoint:`Шляхова точка`,position:`Позиція`,copyPosition:`Скопіювати координати`,copied:`Скопійовано`,notCopied:`Не скопійовано`,substitutes:`Замісні значення`,notForNavigation:`Не для навігації`},"zh-cn":{layers:`地图图层`,ownChart:`自有海图`,depths:`水深`,seamarks:`航标`,aisTargets:`AIS 目标`,route:`航线`,track:`航迹`,rangeRings:`距离圈`,night:`夜间配色`,fullscreen:`全屏`,centerBoat:`跟随本船`,close:`关闭`,noData:`没有 NMEA 数据`,shallow:`浅水`,collision:`碰撞危险`,shipType:`类型`,shipSize:`尺寸`,destination:`目的地`,bearing:`方位`,timeAtSog:`按 SOG 用时`,chartDepth:`海图水深`,land:`陆地`,waterDepth:`水深`,wind:`风`,autopilot:`自动舵`,rudder:`舵角`,noReading:`无读数`,compact:`紧凑`,details:`详细`,waypoint:`航点`,position:`位置`,copyPosition:`复制位置`,copied:`已复制`,notCopied:`未复制`,substitutes:`替代值`,notForNavigation:`不可用于导航`}};function ct(e,t){return(st[e]||ot)[t]}function lt(e){return`iob-nmea-${e}`}var ut={chooseInstance:`Choose an instance of the NMEA adapter in the settings`,chooseState:`Choose a state in the settings`,noValues:`Choose the states to show in the settings`,waiting:`waiting for samples…`,min:`min`,avg:`avg`,max:`max`,noPosition:`No own position`,targets:`targets`,seen:`seen`,distance:`distance`,chain:`chain`,atDrop:`at drop`,depth:`depth`,alarm:`Alarm`,armed:`armed`,off:`off`,radius:`Radius`,dropHere:`Anchor here`,map:`Map`,satellite:`Satellite`,noAnchor:`No anchor position`,zoomIn:`Zoom in`,zoomOut:`Zoom out`,northUp:`North up`,courseUp:`Course up`,mode:`Mode`,lock:`Lock`,modeStandby:`Standby`,modeAuto:`Auto`,modeWind:`Wind`,modeTrack:`Track`,modeNoDrift:`No drift`,confirmTitle:`Confirm large change`,lockedHeading:`Locked heading`,now:`now`,new:`new`,autoCancel:`Cancelled automatically in`,cancel:`Cancel`,confirm:`Confirm`,port:`PORT`,starboard:`STBD`},dt={en:ut,de:{chooseInstance:`Wählen Sie in den Einstellungen eine Instanz des NMEA-Adapters`,chooseState:`Wählen Sie in den Einstellungen einen Datenpunkt`,noValues:`Wählen Sie in den Einstellungen die anzuzeigenden Datenpunkte`,waiting:`warte auf Werte…`,min:`Min`,avg:`Mittel`,max:`Max`,noPosition:`Keine eigene Position`,targets:`Ziele`,seen:`gesehen`,distance:`Abstand`,chain:`Kette`,atDrop:`beim Ankern`,depth:`Tiefe`,alarm:`Alarm`,armed:`scharf`,off:`aus`,radius:`Radius`,dropHere:`Anker hier`,map:`Karte`,satellite:`Satellit`,noAnchor:`Keine Ankerposition`,zoomIn:`Vergrößern`,zoomOut:`Verkleinern`,northUp:`Norden oben`,courseUp:`Kurs oben`,mode:`Modus`,lock:`Soll`,modeStandby:`Standby`,modeAuto:`Auto`,modeWind:`Wind`,modeTrack:`Track`,modeNoDrift:`Ohne Drift`,confirmTitle:`Große Änderung bestätigen`,lockedHeading:`Gehaltener Kurs`,now:`jetzt`,new:`neu`,autoCancel:`Automatischer Abbruch in`,cancel:`Abbrechen`,confirm:`Bestätigen`,port:`BB`,starboard:`STB`},ru:{chooseInstance:`Выберите в настройках экземпляр адаптера NMEA`,chooseState:`Выберите в настройках состояние`,noValues:`Выберите в настройках отображаемые состояния`,waiting:`ожидание данных…`,min:`мин`,avg:`сред`,max:`макс`,noPosition:`Нет собственной позиции`,targets:`целей`,seen:`замечен`,distance:`расстояние`,chain:`цепь`,atDrop:`при отдаче`,depth:`глубина`,alarm:`Тревога`,armed:`включена`,off:`выкл`,radius:`Радиус`,dropHere:`Якорь здесь`,map:`Карта`,satellite:`Спутник`,noAnchor:`Нет позиции якоря`,zoomIn:`Приблизить`,zoomOut:`Отдалить`,northUp:`Север вверху`,courseUp:`Курс вверху`,mode:`Режим`,lock:`Задан`,modeStandby:`Ожидание`,modeAuto:`Авто`,modeWind:`Ветер`,modeTrack:`Трек`,modeNoDrift:`Без дрейфа`,confirmTitle:`Подтвердите большое изменение`,lockedHeading:`Заданный курс`,now:`сейчас`,new:`новый`,autoCancel:`Автоматическая отмена через`,cancel:`Отмена`,confirm:`Подтвердить`,port:`ЛБ`,starboard:`ПБ`},pt:{chooseInstance:`Escolha uma instância do adaptador NMEA nas definições`,chooseState:`Escolha um estado nas definições`,noValues:`Escolha os estados a mostrar nas definições`,waiting:`aguardando dados…`,min:`mín`,avg:`méd`,max:`máx`,noPosition:`Sem posição própria`,targets:`alvos`,seen:`visto`,distance:`distância`,chain:`corrente`,atDrop:`ao fundear`,depth:`profundidade`,alarm:`Alarme`,armed:`ativo`,off:`desligado`,radius:`Raio`,dropHere:`Âncora aqui`,map:`Mapa`,satellite:`Satélite`,noAnchor:`Sem posição da âncora`,zoomIn:`Aproximar`,zoomOut:`Afastar`,northUp:`Norte para cima`,courseUp:`Rumo para cima`,mode:`Modo`,lock:`Fixo`,modeStandby:`Espera`,modeAuto:`Auto`,modeWind:`Vento`,modeTrack:`Rota`,modeNoDrift:`Sem deriva`,confirmTitle:`Confirmar grande alteração`,lockedHeading:`Rumo fixado`,now:`agora`,new:`novo`,autoCancel:`Cancelamento automático em`,cancel:`Cancelar`,confirm:`Confirmar`,port:`BB`,starboard:`EB`},nl:{chooseInstance:`Kies in de instellingen een instantie van de NMEA-adapter`,chooseState:`Kies in de instellingen een status`,noValues:`Kies in de instellingen de te tonen statussen`,waiting:`wachten op gegevens…`,min:`min`,avg:`gem`,max:`max`,noPosition:`Geen eigen positie`,targets:`doelen`,seen:`gezien`,distance:`afstand`,chain:`ketting`,atDrop:`bij ankeren`,depth:`diepte`,alarm:`Alarm`,armed:`actief`,off:`uit`,radius:`Straal`,dropHere:`Anker hier`,map:`Kaart`,satellite:`Satelliet`,noAnchor:`Geen ankerpositie`,zoomIn:`Inzoomen`,zoomOut:`Uitzoomen`,northUp:`Noord boven`,courseUp:`Koers boven`,mode:`Modus`,lock:`Vast`,modeStandby:`Stand-by`,modeAuto:`Auto`,modeWind:`Wind`,modeTrack:`Track`,modeNoDrift:`Geen drift`,confirmTitle:`Grote wijziging bevestigen`,lockedHeading:`Vastgezette koers`,now:`nu`,new:`nieuw`,autoCancel:`Automatisch geannuleerd over`,cancel:`Annuleren`,confirm:`Bevestigen`,port:`BB`,starboard:`SB`},fr:{chooseInstance:`Choisissez une instance de l'adaptateur NMEA dans les paramètres`,chooseState:`Choisissez un état dans les paramètres`,noValues:`Choisissez les états à afficher dans les paramètres`,waiting:`en attente de données…`,min:`min`,avg:`moy`,max:`max`,noPosition:`Pas de position propre`,targets:`cibles`,seen:`vu`,distance:`distance`,chain:`chaîne`,atDrop:`au mouillage`,depth:`profondeur`,alarm:`Alarme`,armed:`armée`,off:`arrêt`,radius:`Rayon`,dropHere:`Ancre ici`,map:`Carte`,satellite:`Satellite`,noAnchor:`Pas de position d'ancre`,zoomIn:`Zoom avant`,zoomOut:`Zoom arrière`,northUp:`Nord en haut`,courseUp:`Cap en haut`,mode:`Mode`,lock:`Consigne`,modeStandby:`Veille`,modeAuto:`Auto`,modeWind:`Vent`,modeTrack:`Route`,modeNoDrift:`Sans dérive`,confirmTitle:`Confirmer un grand changement`,lockedHeading:`Cap verrouillé`,now:`actuel`,new:`nouveau`,autoCancel:`Annulation automatique dans`,cancel:`Annuler`,confirm:`Confirmer`,port:`BÂB`,starboard:`TRIB`},it:{chooseInstance:`Scegli un'istanza dell'adattatore NMEA nelle impostazioni`,chooseState:`Scegli uno stato nelle impostazioni`,noValues:`Scegli gli stati da mostrare nelle impostazioni`,waiting:`in attesa di dati…`,min:`min`,avg:`media`,max:`max`,noPosition:`Nessuna posizione propria`,targets:`bersagli`,seen:`visto`,distance:`distanza`,chain:`catena`,atDrop:`all'ancoraggio`,depth:`profondità`,alarm:`Allarme`,armed:`attivo`,off:`spento`,radius:`Raggio`,dropHere:`Ancora qui`,map:`Mappa`,satellite:`Satellite`,noAnchor:`Nessuna posizione dell'ancora`,zoomIn:`Ingrandisci`,zoomOut:`Riduci`,northUp:`Nord in alto`,courseUp:`Rotta in alto`,mode:`Modalità`,lock:`Impostata`,modeStandby:`Standby`,modeAuto:`Auto`,modeWind:`Vento`,modeTrack:`Rotta`,modeNoDrift:`Senza deriva`,confirmTitle:`Conferma grande modifica`,lockedHeading:`Rotta bloccata`,now:`ora`,new:`nuovo`,autoCancel:`Annullamento automatico tra`,cancel:`Annulla`,confirm:`Conferma`,port:`SX`,starboard:`DX`},es:{chooseInstance:`Elija una instancia del adaptador NMEA en la configuración`,chooseState:`Elija un estado en la configuración`,noValues:`Elija los estados a mostrar en la configuración`,waiting:`esperando datos…`,min:`mín`,avg:`med`,max:`máx`,noPosition:`Sin posición propia`,targets:`objetivos`,seen:`visto`,distance:`distancia`,chain:`cadena`,atDrop:`al fondear`,depth:`profundidad`,alarm:`Alarma`,armed:`activa`,off:`apagada`,radius:`Radio`,dropHere:`Ancla aquí`,map:`Mapa`,satellite:`Satélite`,noAnchor:`Sin posición del ancla`,zoomIn:`Acercar`,zoomOut:`Alejar`,northUp:`Norte arriba`,courseUp:`Rumbo arriba`,mode:`Modo`,lock:`Fijado`,modeStandby:`En espera`,modeAuto:`Auto`,modeWind:`Viento`,modeTrack:`Ruta`,modeNoDrift:`Sin deriva`,confirmTitle:`Confirmar cambio grande`,lockedHeading:`Rumbo fijado`,now:`ahora`,new:`nuevo`,autoCancel:`Cancelación automática en`,cancel:`Cancelar`,confirm:`Confirmar`,port:`BB`,starboard:`EB`},pl:{chooseInstance:`Wybierz w ustawieniach instancję adaptera NMEA`,chooseState:`Wybierz w ustawieniach stan`,noValues:`Wybierz w ustawieniach stany do wyświetlenia`,waiting:`oczekiwanie na dane…`,min:`min`,avg:`śr`,max:`maks`,noPosition:`Brak własnej pozycji`,targets:`celów`,seen:`widziany`,distance:`odległość`,chain:`łańcuch`,atDrop:`przy kotwiczeniu`,depth:`głębokość`,alarm:`Alarm`,armed:`uzbrojony`,off:`wył.`,radius:`Promień`,dropHere:`Kotwica tutaj`,map:`Mapa`,satellite:`Satelita`,noAnchor:`Brak pozycji kotwicy`,zoomIn:`Powiększ`,zoomOut:`Pomniejsz`,northUp:`Północ u góry`,courseUp:`Kurs u góry`,mode:`Tryb`,lock:`Zadany`,modeStandby:`Czuwanie`,modeAuto:`Auto`,modeWind:`Wiatr`,modeTrack:`Trasa`,modeNoDrift:`Bez dryfu`,confirmTitle:`Potwierdź dużą zmianę`,lockedHeading:`Zablokowany kurs`,now:`teraz`,new:`nowy`,autoCancel:`Automatyczne anulowanie za`,cancel:`Anuluj`,confirm:`Potwierdź`,port:`LB`,starboard:`PB`},uk:{chooseInstance:`Виберіть у налаштуваннях екземпляр адаптера NMEA`,chooseState:`Виберіть у налаштуваннях стан`,noValues:`Виберіть у налаштуваннях стани для відображення`,waiting:`очікування даних…`,min:`мін`,avg:`сер`,max:`макс`,noPosition:`Немає власної позиції`,targets:`цілей`,seen:`помічено`,distance:`відстань`,chain:`ланцюг`,atDrop:`при віддачі`,depth:`глибина`,alarm:`Тривога`,armed:`увімкнено`,off:`вимк`,radius:`Радіус`,dropHere:`Якір тут`,map:`Карта`,satellite:`Супутник`,noAnchor:`Немає позиції якоря`,zoomIn:`Наблизити`,zoomOut:`Віддалити`,northUp:`Північ угорі`,courseUp:`Курс угорі`,mode:`Режим`,lock:`Задано`,modeStandby:`Очікування`,modeAuto:`Авто`,modeWind:`Вітер`,modeTrack:`Трек`,modeNoDrift:`Без дрейфу`,confirmTitle:`Підтвердьте велику зміну`,lockedHeading:`Заданий курс`,now:`зараз`,new:`новий`,autoCancel:`Автоматичне скасування через`,cancel:`Скасувати`,confirm:`Підтвердити`,port:`ЛБ`,starboard:`ПБ`},"zh-cn":{chooseInstance:`请在设置中选择一个 NMEA 适配器实例`,chooseState:`请在设置中选择一个状态`,noValues:`请在设置中选择要显示的状态`,waiting:`等待数据…`,min:`最小`,avg:`平均`,max:`最大`,noPosition:`没有本船位置`,targets:`个目标`,seen:`最后出现`,distance:`距离`,chain:`锚链`,atDrop:`抛锚时`,depth:`水深`,alarm:`警报`,armed:`已启用`,off:`关闭`,radius:`半径`,dropHere:`在此抛锚`,map:`地图`,satellite:`卫星`,noAnchor:`没有锚位`,zoomIn:`放大`,zoomOut:`缩小`,northUp:`北向上`,courseUp:`航向向上`,mode:`模式`,lock:`锁定`,modeStandby:`待机`,modeAuto:`自动`,modeWind:`风向`,modeTrack:`航迹`,modeNoDrift:`无漂移`,confirmTitle:`确认大幅更改`,lockedHeading:`锁定航向`,now:`当前`,new:`新`,autoCancel:`自动取消倒计时`,cancel:`取消`,confirm:`确认`,port:`左舷`,starboard:`右舷`}};function ft(e,t){return(dt[e]||ut)[t]||ut[t]}var pt={en:{port:`P`,starboard:`S`},de:{port:`B`,starboard:`S`},ru:{port:`Л`,starboard:`П`},uk:{port:`Л`,starboard:`П`},pl:{port:`L`,starboard:`P`},nl:{port:`B`,starboard:`S`},fr:{port:`B`,starboard:`T`},it:{port:`B`,starboard:`T`},pt:{port:`B`,starboard:`E`},es:{port:`B`,starboard:`E`},"zh-cn":{port:`左`,starboard:`右`}};function mt(e){return pt[e]||pt.en}var ht=35;function gt(){return/* @__PURE__ */ t(`span`,{className:`substitute`,children:`≈`})}function W(e){return/* @__PURE__ */ n(`div`,{className:`reading ${e.className}`,children:[/* @__PURE__ */ n(`div`,{className:`name`,children:[e.name,e.unit?/* @__PURE__ */ t(`small`,{children:e.unit}):null]}),/* @__PURE__ */ n(`div`,{className:`num`,children:[e.substitute?/* @__PURE__ */ t(gt,{}):null,e.value]})]})}function _t(e){let{angle:r}=e,i=r===null?null:Math.round(Math.abs(r)),a=(r??0)<0,o=mt(e.lang),s=Math.min(ht,Math.abs(r??0))/ht*50;return/* @__PURE__ */ n(`div`,{className:`rudder`,children:[/* @__PURE__ */ t(`span`,{className:`name`,children:e.name}),/* @__PURE__ */ t(`div`,{className:`track`,"aria-hidden":`true`,children:r===null?null:/* @__PURE__ */ t(`i`,{className:a?`port`:`starboard`,style:{width:`${s}%`,left:`${a?50-s:50}%`}})}),/* @__PURE__ */ t(`b`,{children:i===null?`—`:`${i}°${i?` ${a?o.port:o.starboard}`:``}`})]})}var vt=`M -6 -14 C -4.2 -10 -3.6 -7 -3.5 -4 H 3.5 C 3.6 -7 4.2 -10 6 -14 C 7.8 -10 8.5 -5 8.5 1 V 14 H 3.8 V 9.5 H -3.8 V 14 H -8.5 V 1 C -8.5 -5 -7.8 -10 -6 -14 Z`,yt=`M 0 -14 C 3.4 -11.5 5 -9.5 5 -7 V 12 Q 5 14 3 14 H -3 Q -5 14 -5 12 V -7 C -5 -9.5 -3.4 -11.5 0 -14 Z`,bt={sail:{hull:`M 0 -14 C 3.6 -8.5 5 -3 5 3 C 5 7.5 4.4 11 3.6 14 H -3.6 C -4.4 11 -5 7.5 -5 3 C -5 -3 -3.6 -8.5 0 -14 Z`,deck:`M 0 -11 Q 3.4 -6 0 -3 Q 3.6 3.5 0.6 11`,width:10,badge:`M 0.7 -6.6 V 2.6 H 5.4 Z M -0.7 -4.4 V 2.6 H -4.4 Z M -5.6 3.8 H 5.8 L 4.4 6 H -4 Z`},sailCat:{hull:vt,deck:`M 0 -4 Q 3.6 2 0.6 9 M -6 -7 V 11 M 6 -7 V 11`,width:17,badge:`M 0 -7.4 L 4.4 0.6 H -4.4 Z M -6 1.8 H 6 V 5.8 H 3.6 V 3.6 H -3.6 V 5.8 H -6 Z`},motor:{hull:`M 0 -14 C 4 -10 6 -5 6 1 V 12 Q 6 14 4 14 H -4 Q -6 14 -6 12 V 1 C -6 -5 -4 -10 0 -14 Z`,deck:`M -3.6 -1.5 Q 0 -5 3.6 -1.5 V 7 H -3.6 Z M -3.6 2 H 3.6`,width:12,badge:`M -6.4 0.8 H 7 L 4.6 5 H -5.2 Z M -4 -0.4 L -2.4 -4.2 H 1.2 L 3.6 -0.4 Z`},motorCat:{hull:vt,deck:`M -3.6 -1 Q 0 -3.4 3.6 -1 V 6 H -3.6 Z M -6 -7 V 11 M 6 -7 V 11`,width:17,badge:`M -3.2 -5 H 3.2 L 4.4 -0.6 H -4.4 Z M -6 0.8 H 6 V 5.4 H 3.6 V 3.2 H -3.6 V 5.4 H -6 Z`},ferry:{hull:`M 0 -14 C 4 -12.4 6 -10 6 -7 V 9 C 6 12 4 14 0 14 C -4 14 -6 12 -6 9 V -7 C -6 -10 -4 -12.4 0 -14 Z`,deck:`M -3.4 -7 H 3.4 V 8 H -3.4 Z M -3.4 -2 H 3.4 M -3.4 3 H 3.4`,width:12,badge:`M -6.6 1.6 H 6.6 L 5 5.2 H -5 Z M -5 -1.5 H 5 V 0.5 H -5 Z M -3 -4.6 H 3 V -2.6 H -3 Z`},fast:{hull:`M 0 -14 L 5.5 0 V 14 H 2.6 V 11 H -2.6 V 14 H -5.5 V 0 Z`,deck:`M -3 1 L 0 -4 L 3 1 V 7 H -3 Z`,width:11,badge:`M -6 0.8 H 7.4 L 3.4 4.6 H -6 Z M -4.6 -0.4 V -3.4 H 0 L 3.6 -0.4 Z`},cargo:{hull:yt,deck:`M -2.6 -7 H 2.6 V -3 H -2.6 Z M -2.6 -1 H 2.6 V 3 H -2.6 Z M -2.6 5 H 2.6 M -3 9 H 3 V 11 H -3 Z`,width:10,badge:`M -6.8 1.6 H 7 L 5.2 5.2 H -5.8 Z M -5.8 -4.6 H -3.4 V 0.5 H -5.8 Z M -2.4 -2.4 H 0.8 V 0.5 H -2.4 Z M 1.8 -2.4 H 5 V 0.5 H 1.8 Z`},tanker:{hull:yt,deck:`M 0 -9 V 6 M -2.6 -4 H 2.6 M -2.6 1 H 2.6 M -3 9 H 3 V 11 H -3 Z`,width:10,badge:`M -6.8 1.2 H 7 L 5.2 5.2 H -5.8 Z M -5.8 -4.6 H -3.4 V 0.2 H -5.8 Z M -2.4 -1 H 5.4 V 0.2 H -2.4 Z`},fishing:{hull:`M 0 -14 C 4 -11 5.5 -7 5.5 -2 V 12 Q 5.5 14 3.5 14 H -3.5 Q -5.5 14 -5.5 12 V -2 C -5.5 -7 -4 -11 0 -14 Z`,deck:`M -3 -6 H 3 V -1 H -3 Z M -3 11 L 0 3 L 3 11`,width:11,badge:`M -6 0 Q -1 -5.4 3.6 0 L 6.4 -3 V 3 L 3.6 0 Q -1 5.4 -6 0 Z`},work:{hull:`M 0 -14 C 4.6 -12 6.5 -8 6.5 -3 V 10 Q 6.5 14 2.5 14 H -2.5 Q -6.5 14 -6.5 10 V -3 C -6.5 -8 -4.6 -12 0 -14 Z`,deck:`M -3.4 -6 H 3.4 V 1 H -3.4 Z M 0 5 V 11 M -2.6 8 H 2.6`,width:13,badge:`M -6 0.8 H 6.4 L 5 5 H -5 Z M -1.4 -4.8 H 3.6 V -0.4 H -1.4 Z M -3.6 -2.4 H -2.4 V -0.4 H -3.6 Z`},other:{hull:`M 0 -14 L 7.5 10 L -7.5 10 Z`,deck:``,width:15,badge:``}},xt=[`ferry`,`cargo`,`tanker`],St=28;function Ct(e,t,n,r){let{length:i=0,beam:a=0,fromBow:o,fromStarboard:s}=t,c=i/n/St;if(!(c>r))return`scale(${r})`;let l=a>0?a/n/bt[e].width:c,u=s!==void 0&&a>0?(s-a/2)/n:0,d=o===void 0?0:(i/2-o)/n;return`translate(${u.toFixed(1)} ${d.toFixed(1)}) scale(${l.toFixed(2)} ${c.toFixed(2)})`}function wt(e){let{kind:r,details:i,direction:a,metersPerPx:o,ink:s,size:c=xt.includes(r)?1.5:1.25}=e,{hull:l,deck:u}=bt[r];return/* @__PURE__ */ n(`g`,{transform:`rotate(${a.toFixed(1)}) ${Ct(r,i,o,c)}`,children:[/* @__PURE__ */ t(`path`,{d:l,vectorEffect:`non-scaling-stroke`}),u?/* @__PURE__ */ t(`path`,{d:u,fill:`none`,stroke:s,strokeWidth:1.1,vectorEffect:`non-scaling-stroke`}):null]})}function Tt(r){let{target:i,details:a={},direction:o,metersPerPx:s,ink:c,isDot:l}=r;if(i.cls===`AtoN`)return/* @__PURE__ */ t(`path`,{d:`M 0 -8 L 8 0 L 0 8 L -8 0 Z M 0 -3 V 3 M -3 0 H 3`});if(i.cls===`SAR`)return/* @__PURE__ */ t(`path`,{d:`M 0 -9 A 9 9 0 1 0 0.01 -9 M -5 0 H 5 M 0 -5 V 5`});let u=Me(a),{badge:d}=bt[u];return o===null?l||!d?/* @__PURE__ */ t(`circle`,{r:l?5.5:7}):/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ t(`circle`,{r:11}),/* @__PURE__ */ t(`path`,{d,transform:`scale(1.2)`,fill:c,fillOpacity:1,stroke:`none`})]}):/* @__PURE__ */ t(wt,{kind:u,details:a,direction:o,metersPerPx:s,ink:c})}var Et=`M11 3 4 15h7V3zm2 1v11h7L13 4zM3 17l1.5 3h15l1.5-3H3z`;function Dt({text:e,editMode:r}){return/* @__PURE__ */ n(`div`,{className:`hint${r?` edit`:``}`,children:[/* @__PURE__ */ t(`svg`,{viewBox:`0 0 24 24`,"aria-hidden":`true`,children:/* @__PURE__ */ t(`path`,{d:Et})}),/* @__PURE__ */ t(`span`,{children:e})]})}var Ot=`
:host {
    display: block;
    width: 100%;
    height: 100%;
}
.mount {
    position: relative;
    width: 100%;
    height: 100%;
    box-sizing: border-box;
    /* the size of the box does not depend on what is in it */
    container-type: size;
    overflow: hidden;
    color: inherit;
    font: inherit;
    --nmea-orange: #ff9100;
    --nmea-yellow: #ffdf00;
    --nmea-pink: #fc0fc0;
    --nmea-blue: #3298ff;
    --nmea-dim: #9aa8b8;
}
.mount.light {
    --nmea-orange: #e65100;
    --nmea-yellow: #a07800;
    --nmea-pink: #c2008f;
    --nmea-blue: #1565c0;
    --nmea-dim: #5c6e80;
}
.mount.dialog {
    min-height: 60vh;
}
.mount.dialog.fit {
    height: auto;
    min-height: 0;
    container-type: inline-size;
}
.edit {
    pointer-events: none;
}
.fill {
    position: absolute;
    inset: 0;
}
svg {
    display: block;
}
svg text {
    font-family: inherit;
}
.clickable {
    cursor: pointer;
}
.clickable:focus-visible {
    outline: 2px solid var(--iob-primary);
    outline-offset: -2px;
}
.hint {
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    padding: 8px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    text-align: center;
    color: var(--iob-text-secondary);
    font-size: clamp(11px, 7cqmin, 16px);
}
.hint svg {
    width: clamp(20px, 20cqmin, 48px);
    height: clamp(20px, 20cqmin, 48px);
    fill: currentColor;
    opacity: 0.6;
}
button.btn {
    font: inherit;
    font-size: 14px;
    min-width: 44px;
    min-height: 36px;
    padding: 4px 12px;
    border-radius: var(--iob-border-radius, 4px);
    border: 1px solid var(--iob-divider);
    background: transparent;
    color: inherit;
    cursor: pointer;
}
button.btn:hover:not(:disabled) {
    background: color-mix(in srgb, currentColor 10%, transparent);
}
button.btn:disabled {
    opacity: 0.4;
    cursor: default;
}
button.btn.primary {
    background: var(--iob-primary);
    border-color: var(--iob-primary);
    color: var(--iob-primary-contrast, #fff);
}
`,kt=`system.config`,At=64,jt=class extends se{#e;#t;#n=/* @__PURE__ */ new Set;#r=null;#i=null;#a=0;tickMs=0;throttleMs=0;constructor(e){super();let t=this.attachShadow({mode:`open`}),n=document.createElement(`style`);n.textContent=Ot+e,this.#t=document.createElement(`div`),this.#t.className=`mount`,t.append(n,this.#t),this.#e=r(this.#t)}connectedCallback(){super.connectedCallback(),this.tickMs&&!this.#r&&(this.#r=setInterval(()=>{!document.hidden&&this.isConnected&&this.render()},this.tickMs))}disconnectedCallback(){super.disconnectedCallback(),this.#r&&=(clearInterval(this.#r),null),this.#i&&=(clearTimeout(this.#i),null)}getObjectIds(e){return[kt]}get isFloatComma(){return!!this.objects[kt]?.common?.isFloatComma}get defaultHistory(){return this.objects[`system.config`]?.common?.defaultHistory||``}word(e){return ft(this.systemLang,e)}num(e){if(!e)return null;let t=this.states[e]?.val;if(t==null||t===``)return null;let n=typeof t==`string`?parseFloat(t.replace(`,`,`.`)):Number(t);return Number.isFinite(n)?n:null}isSubstitute(e){return this.states[e]?.q===At}render(){if(this.throttleMs){let e=this.#a+this.throttleMs-Date.now();if(e>0){this.#i||=setTimeout(()=>{this.#i=null,this.isConnected&&this.render()},e);return}}this.#a=Date.now(),this.#t.classList.toggle(`light`,this.theme.type===`light`),this.#e.render(this.renderContent());for(let e of this.#n)e()}async showElementDialog(e){if(this.editMode)return null;let t=document.createElement(`div`);t.style.width=`100%`,t.style.height=`100%`;let n=t.attachShadow({mode:`open`}),a=document.createElement(`style`);a.textContent=Ot+e.css;let o=document.createElement(`div`);o.className=e.fit?`mount dialog fit`:`mount dialog`,n.append(a,o);let s=r(o),c=(e=null)=>{t.dispatchEvent(new CustomEvent(i,{detail:e,bubbles:!0,composed:!0}))},l=()=>{for(let[e,n]of Object.entries(x(this.theme)))t.style.setProperty(e,n);o.classList.toggle(`light`,this.theme.type===`light`),s.render(e.draw(c))};this.#n.add(l),l();try{return await this.openDialog({title:e.title,element:t,width:e.width,height:e.height})}finally{this.#n.delete(l),s.unmount()}}},Mt=1e3,Nt=500,Pt=80,Ft=480,It=465,Lt=370,G=Ft*2,Rt=20,zt=530,Bt=32,Vt=35,Ht=[{val:0,word:`modeStandby`,color:`#d32f2f`},{val:1,word:`modeAuto`,color:`#2e7d32`},{val:2,word:`modeWind`,color:`#29b6f6`},{val:3,word:`modeTrack`,color:`#ed6c02`},{val:4,word:`modeNoDrift`,color:`#9c27b0`}],K={port:`#c62828`,starboard:`#2e7d32`,grey:`#888888`,yellow:`#FFD700`,yellowDark:`#B38600`,drag:`#ff7a00`,north:`#3a8dff`,south:`#ff3b3b`},Ut=`
.pilot-dial { --nmea-ring: #1b2733; }
.light .pilot-dial { --nmea-ring: #e8eef3; }
.pilot-dial .fg { fill: currentColor; }
.pilot-dial .fg-stroke { stroke: currentColor; }
.pilot-dial .dim { fill: var(--nmea-dim); }
.pilot-dial .ring { fill: var(--nmea-ring); stroke: currentColor; }
.pilot-dial .rot {
    transform-origin: 500px 500px;
    transition: transform 400ms linear;
}
`;function Wt(e,t){if(e===null)return{digits:`---`,side:``};let n=Math.round(D(e))%360;if(n===0||n===180)return{digits:String(n),side:``};let r=mt(t);return n<180?{digits:String(n),side:r.starboard}:{digits:String(360-n),side:r.port}}function Gt(r){let{showAwa:i,showRudder:a,word:o,unwrapper:s,dragAngle:c=null,dragTarget:l=null,handlers:u}=r,{mode:d,heading:f,locked:p,awa:m,rudder:h,windAngle:g}=r.values,_=Nt+(a?Pt:0),v=`${r.uid}-clip`,y=Ht.find(e=>e.val===d),b=[];for(let e=0;e<360;e+=10){let n=e%30==0,r=n?22:12,i=k(500,500,It-r/2,e),a=k(500,500,It+r/2,e);if(b.push(/* @__PURE__ */ t(`line`,{className:`fg-stroke`,x1:i.x,y1:i.y,x2:a.x,y2:a.y,strokeWidth:n?6:3},`t${e}`)),n){let n=k(500,500,415,e),r=e%90==0,i=e===0?`N`:e===90?`E`:e===180?`S`:e===270?`W`:String(e);b.push(/* @__PURE__ */ t(`text`,{className:e===0||e===180?void 0:`fg`,x:n.x,y:n.y,fill:e===0?K.north:e===180?K.south:void 0,fontSize:r?38:32,fontWeight:r?700:400,textAnchor:`middle`,dominantBaseline:`central`,transform:`rotate(${e} ${n.x} ${n.y})`,children:i},`l${e}`))}}let x=(e,t)=>{let n=k(500,500,465,e),r=k(500,500,465,t);return`M ${n.x} ${n.y} A 465 465 0 0 1 ${r.x} ${r.y}`},S=null;if(a){let e=G/2,r=null;if(h!==null){let n=Math.max(-35,Math.min(Vt,h))/Vt*e;r=/* @__PURE__ */ t(`rect`,{x:n>=0?500:500+n,y:532,width:Math.abs(n),height:28,fill:n>=0?K.starboard:K.port,style:{transition:`all 0.3s linear`}})}S=/* @__PURE__ */ n(`g`,{children:[/* @__PURE__ */ t(`rect`,{className:`fg-stroke`,x:Rt,y:zt,width:G,height:Bt,fill:`none`,strokeWidth:2}),[.25,.5,.75].map(e=>/* @__PURE__ */ t(`line`,{className:`fg-stroke`,x1:Rt+G*e,y1:zt,x2:Rt+G*e,y2:562,strokeWidth:2},e)),r]})}let C;if(l!==null)C=/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ n(`text`,{x:500,y:400,fill:K.drag,fontSize:140,fontWeight:700,textAnchor:`middle`,children:[j(l),`°`]}),/* @__PURE__ */ t(`text`,{className:`dim`,x:500,y:470,fontSize:48,textAnchor:`middle`,children:`${o(`now`)} ${j(p)}°`})]});else if(d===2){let{digits:i,side:a}=Wt(g,r.lang);C=/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ n(`g`,{transform:`translate(260, 330)`,children:[/* @__PURE__ */ t(`line`,{className:`fg-stroke`,x1:8,y1:0,x2:8,y2:110,strokeWidth:5,strokeLinecap:`round`}),/* @__PURE__ */ t(`path`,{d:`M 8 5 Q 55 55 8 95 Z`,fill:K.yellow,stroke:K.yellowDark,strokeWidth:2}),/* @__PURE__ */ t(`path`,{className:`fg`,d:`M -10 102 L 48 102 Q 38 118 -5 112 Z`})]}),/* @__PURE__ */ t(`text`,{className:`fg`,x:500,y:440,fontSize:150,fontWeight:700,textAnchor:`middle`,children:`${i}°${a}`})]})}else C=/* @__PURE__ */ t(`text`,{className:`fg`,x:500,y:440,fontSize:150,fontWeight:700,textAnchor:`middle`,children:`${j(d!==null&&d!==0?p:f)}°`});return/* @__PURE__ */ n(`svg`,{className:u&&d===1?`pilot-dial drag`:`pilot-dial`,viewBox:`0 0 ${Mt} ${_}`,preserveAspectRatio:`xMidYMid meet`,...u,children:[/* @__PURE__ */ t(`defs`,{children:/* @__PURE__ */ t(`clipPath`,{id:v,children:/* @__PURE__ */ t(`rect`,{x:0,y:0,width:Mt,height:500})})}),/* @__PURE__ */ t(`rect`,{x:0,y:0,width:Mt,height:_,fill:`transparent`}),/* @__PURE__ */ t(`path`,{className:`ring`,d:`M 20 500 A ${Ft} ${Ft} 0 0 1 980 500 L 870 500 A ${Lt} ${Lt} 0 0 0 130 500 Z`,strokeWidth:3}),/* @__PURE__ */ t(`path`,{d:x(-90,90),fill:`none`,stroke:K.grey,strokeWidth:30}),/* @__PURE__ */ t(`path`,{d:x(-66,-30),fill:`none`,stroke:K.port,strokeWidth:30}),/* @__PURE__ */ t(`path`,{d:x(30,66),fill:`none`,stroke:K.starboard,strokeWidth:30}),/* @__PURE__ */ t(`g`,{clipPath:`url(#${v})`,children:/* @__PURE__ */ t(`g`,{className:`rot`,style:{transform:`rotate(${s.get(`heading`,f===null?null:-f)}deg)`},children:b})}),d===2&&m!==null?/* @__PURE__ */ t(`g`,{clipPath:`url(#${v})`,children:/* @__PURE__ */ t(`g`,{className:`rot`,style:{transform:`rotate(${s.get(`awa`,m)}deg)`},children:/* @__PURE__ */ t(`path`,{d:`M 500 25 L 482 70 L 518 70 Z`,fill:K.yellow,stroke:K.yellowDark,strokeWidth:3})})}):null,c===null?null:/* @__PURE__ */ t(`g`,{clipPath:`url(#${v})`,children:/* @__PURE__ */ n(`g`,{transform:`rotate(${c} 500 500)`,children:[/* @__PURE__ */ t(`line`,{x1:500,y1:160,x2:500,y2:70,stroke:K.drag,strokeWidth:6,strokeLinecap:`round`,opacity:.8}),/* @__PURE__ */ t(`path`,{d:`M 500 25 L 478 76 L 522 76 Z`,fill:K.drag,stroke:`#a04a00`,strokeWidth:3})]})}),/* @__PURE__ */ t(`path`,{className:`fg`,d:`M 500 91 L 474 131 L 526 131 Z`,opacity:.5}),r.bare?null:/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ t(`text`,{className:`dim`,x:90,y:50,fontSize:28,fontWeight:700,textAnchor:`middle`,children:`HDG`}),/* @__PURE__ */ t(`text`,{className:`fg`,x:90,y:108,fontSize:56,fontWeight:700,textAnchor:`middle`,children:`${j(f)}°`})]}),i?/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ t(`text`,{className:d===2?void 0:`dim`,fill:d===2?K.yellowDark:void 0,x:910,y:50,fontSize:28,fontWeight:700,textAnchor:`middle`,children:`AWA`}),/* @__PURE__ */ t(`text`,{className:d===2?void 0:`dim`,fill:d===2?K.yellow:void 0,x:910,y:108,fontSize:56,fontWeight:700,textAnchor:`middle`,children:`${m===null?`--`:Math.abs(Math.round(m))}°`})]}):null,/* @__PURE__ */ t(`text`,{className:y?void 0:`dim`,fill:y?.color,x:500,y:300,fontSize:r.bare?60:42,fontWeight:700,textAnchor:`middle`,children:y?o(y.word).toUpperCase():`---`}),C,S]})}async function Kt(e,t,n,r,i,a,o){let s=n[r],c=n[i];if(!e||!t||!s?.common?.custom?.[t]||!c?.common?.custom?.[t])return null;try{if(!(await e.getState(`system.adapter.${t}.alive`))?.val)return null;let n=Date.now(),s={instance:t,start:n-a,end:n,aggregate:`none`,...o?{count:o,limit:o,returnNewestEntries:!0}:void 0},[c,l]=await Promise.all([e.getHistory(r,s),e.getHistory(i,s)]);if(!Array.isArray(c)||!Array.isArray(l))return null;let u=/* @__PURE__ */ new Map;for(let e of c){let t=fe(e.val);t!==null&&e.ts&&u.set(Math.floor(e.ts/1e3),t)}let d=[];for(let e of l){let t=fe(e.val),n=e.ts?u.get(Math.floor(e.ts/1e3)):void 0;t!==null&&n!==void 0&&e.ts&&d.push({lat:n,lon:t,ts:e.ts})}return d}catch{return null}}function qt(e,t){let n=Math.ceil(e.length/t);return n<2?e:e.filter((t,r)=>r%n===0||r===e.length-1)}var q=500,J=500,Jt=451,Yt=25,Xt=390,Zt=128,Qt=118,$t=447,en=428,tn=40,nn=`m 451.77021,55.078207 42.08541,-33.202814 a 12.555638,12.555638 0.26446337 0 1 15.64423,0.07221 l 42.20046,33.930296 a 15.557694,15.557694 71.53185 0 1 5.32954,15.957795 L 504.17034,279.76529 a 2.5373267,2.5373267 0.02614114 0 1 -4.91879,-0.002 L 446.37431,70.966036 a 15.416336,15.416336 108.75875 0 1 5.3959,-15.887829 z`,Y={face:`#000000`,ring:`#191c1d`,grey:`#B5B5B5`,contrast:`#FFFFFF`,port:`#8F0000`,starboard:`#008700`,yellow:`#ffdf00b6`,orange:`#ff9100`,pink:`#FC0FC0`,blue:`#3298ff`,north:`#3a8dff`,south:`#ff3b3b`},rn=`
.wind-dial .rot {
    transform-origin: 500px 500px;
    transition: transform 600ms cubic-bezier(0.65, 0, 0.35, 1);
}
.wind-dial .rot.twa {
    transition-duration: 900ms;
}
.wind-dial .rot.set {
    transition-duration: 1500ms;
}
.wind-dial .c-orange { fill: var(--nmea-orange); }
.wind-dial .c-yellow { fill: var(--nmea-yellow); }
.wind-dial .c-pink { fill: var(--nmea-pink); }
.wind-dial .c-blue { fill: var(--nmea-blue); }
`;function an(e){if(e.heading===null||e.cog===null||e.sog===null||e.stw===null)return null;let t=e.sog*Math.sin(e.cog*w)-e.stw*Math.sin(e.heading*w),n=e.sog*Math.cos(e.cog*w)-e.stw*Math.cos(e.heading*w),r=Math.sqrt(t*t+n*n);return r<.05?null:{setRel:O(D(Math.atan2(t,n)*180/Math.PI)-e.heading),drift:r}}function on(e,t){let{heading:n,cog:r}=e,i=an(e);return{dial:t.get(`dial`,n===null?null:-n),awa:t.get(`awa`,e.awa),twa:t.get(`twa`,e.twa),cog:t.get(`cog`,r!==null&&n!==null?O(r-n):null),set:t.get(`set`,i?i.setRel:null)}}function sn(e,t,n,r,i){let a=r-i*1e3,o=e.filter(e=>e.ts>=a);return t!==null&&i>0&&n>=a&&!o.some(e=>e.ts===n)&&o.push({val:t,ts:n}),o}function X({angle:e,className:n,children:r}){return/* @__PURE__ */ t(`g`,{className:`rot${n?` ${n}`:``}`,style:{transform:`rotate(${e}deg)`},children:r})}function cn({x:e,y:r,name:i,value:a,unit:o,color:s}){return/* @__PURE__ */ n(`g`,{className:`corner ${s}`,textAnchor:`middle`,children:[/* @__PURE__ */ t(`text`,{x:e,y:r,fontSize:42,fontWeight:700,children:i}),/* @__PURE__ */ t(`text`,{x:e,y:r+70,fontSize:72,fontWeight:800,children:a}),/* @__PURE__ */ t(`text`,{x:e,y:r+115,fontSize:36,fontWeight:600,children:o})]})}function ln(r){let{values:i,angles:a,closeHauled:o,uid:s}=r,{heading:c,awa:l,twa:u}=i,d=an(i),f=k(q,J,351,320),p=k(q,J,351,tn),m=r.now,h=r.historySeconds*1e3,g=[];h>0&&r.history.forEach((e,n)=>{let r=m-e.ts,i=.85*(1-r/h);r>=0&&i>.02&&g.push(/* @__PURE__ */ t(`rect`,{x:483,y:154,width:34,height:226,fill:`url(#${s}-heat)`,fillOpacity:i,transform:`rotate(${D(e.val)} ${q} ${J})`},`h${e.ts}-${n}`))});let _=null;if(r.showSail&&l!==null){let e=180+l/2,r=k(q,400,220,e),i=220*Math.min(.5,Math.abs(l)/180*.5),a=k((q+r.x)/2,(400+r.y)/2,2*i,e+(l>=0?90:-90));_=/* @__PURE__ */ n(`g`,{opacity:.92,children:[/* @__PURE__ */ t(`line`,{x1:q,y1:400,x2:r.x,y2:r.y,stroke:`#888`,strokeWidth:5,strokeLinecap:`round`}),/* @__PURE__ */ t(`circle`,{cx:q,cy:400,r:7,fill:`#fff`}),/* @__PURE__ */ t(`path`,{d:`M ${q} 400 Q ${a.x} ${a.y} ${r.x} ${r.y} Z`,fill:`rgba(255,255,255,0.22)`,stroke:`#fff`,strokeWidth:4,strokeLinejoin:`round`})]})}let v=null;if(d){let e=Math.min(1,d.drift/3)*180+80,r=J-e,i=J-(e-140);v=/* @__PURE__ */ n(X,{angle:a.set,className:`set`,children:[/* @__PURE__ */ t(`line`,{x1:q,y1:i,x2:q,y2:r,stroke:`url(#${s}-set)`,strokeWidth:7,strokeLinecap:`round`}),/* @__PURE__ */ t(`polygon`,{points:`${q},${r-10} 468,${r+50} ${q},${r+40} 532,${r+50}`,fill:Y.blue})]})}let y=[0,30,60,90,120,150,180,210,240,270,300,330];return/* @__PURE__ */ n(`svg`,{className:`dial wind-dial`,viewBox:`0 0 1000 1000`,preserveAspectRatio:`xMidYMid meet`,children:[/* @__PURE__ */ n(`defs`,{children:[/* @__PURE__ */ n(`linearGradient`,{id:`${s}-port`,x1:`500`,y1:`500`,x2:`640`,y2:`500`,gradientUnits:`userSpaceOnUse`,children:[/* @__PURE__ */ t(`stop`,{offset:`0`,stopColor:Y.grey,stopOpacity:.75}),/* @__PURE__ */ t(`stop`,{offset:`1`,stopColor:Y.grey,stopOpacity:0})]}),/* @__PURE__ */ n(`linearGradient`,{id:`${s}-stbd`,x1:`500`,y1:`500`,x2:`360`,y2:`500`,gradientUnits:`userSpaceOnUse`,children:[/* @__PURE__ */ t(`stop`,{offset:`0`,stopColor:Y.grey,stopOpacity:.75}),/* @__PURE__ */ t(`stop`,{offset:`1`,stopColor:Y.grey,stopOpacity:0})]}),/* @__PURE__ */ n(`radialGradient`,{id:`${s}-heat`,cx:`0.5`,cy:`0.2`,r:`0.7`,children:[/* @__PURE__ */ t(`stop`,{offset:`0`,stopColor:Y.port,stopOpacity:1}),/* @__PURE__ */ t(`stop`,{offset:`0.45`,stopColor:Y.port,stopOpacity:.55}),/* @__PURE__ */ t(`stop`,{offset:`1`,stopColor:Y.port,stopOpacity:0})]}),/* @__PURE__ */ n(`linearGradient`,{id:`${s}-set`,gradientUnits:`userSpaceOnUse`,x1:q,y1:240,x2:q,y2:420,children:[/* @__PURE__ */ t(`stop`,{offset:`0`,stopColor:Y.blue,stopOpacity:1}),/* @__PURE__ */ t(`stop`,{offset:`1`,stopColor:Y.blue,stopOpacity:.1})]})]}),/* @__PURE__ */ t(`circle`,{cx:q,cy:J,r:Jt,fill:Y.face}),/* @__PURE__ */ t(`circle`,{cx:q,cy:J,r:Jt-Yt/2,fill:`none`,stroke:Y.grey,strokeWidth:Yt}),/* @__PURE__ */ t(`circle`,{cx:q,cy:J,r:386,fill:`none`,stroke:Y.ring,strokeWidth:80}),/* @__PURE__ */ t(`path`,{d:ue(q,J,en,450,360-o,360),fill:Y.port}),/* @__PURE__ */ t(`path`,{d:ue(q,J,en,450,0,o),fill:Y.starboard}),/* @__PURE__ */ n(X,{angle:a.dial,children:[/* @__PURE__ */ t(`g`,{children:Array.from({length:36},(e,t)=>t*10).filter(e=>e%30).map(e=>{let n=k(q,J,448.5,e),r=k(q,J,437,e);return/* @__PURE__ */ t(`line`,{x1:n.x,y1:n.y,x2:r.x,y2:r.y,stroke:Y.contrast,strokeWidth:3},`m${e}`)})}),/* @__PURE__ */ t(`g`,{children:y.map(e=>{let n=k(q,J,432,e),r=k(q,J,$t,e);return/* @__PURE__ */ t(`line`,{x1:n.x,y1:n.y,x2:r.x,y2:r.y,stroke:Y.contrast,strokeWidth:8},`M${e}`)})}),/* @__PURE__ */ t(`g`,{children:y.map(e=>{let n=e%90==0,r=e===0?`N`:e===90?`E`:e===180?`S`:e===270?`W`:String(e),i=k(q,J,Xt,e),a=e===0||e===180?62:n?54:44;if(c!==null){let t=k(q,J,Xt,e-c);if(t.y-a/2<Qt&&Math.abs(t.x-q)<Zt+a)return null}return/* @__PURE__ */ t(`text`,{x:i.x,y:i.y,textAnchor:`middle`,dominantBaseline:`central`,fontSize:a,fontWeight:n?700:400,fill:e===0?Y.north:e===180?Y.south:Y.contrast,transform:`rotate(${e} ${i.x} ${i.y})`,children:r},`l${e}`)})})]}),/* @__PURE__ */ t(`path`,{d:`M 500 200 C 615 270, 680 500, 570 790`,fill:`none`,stroke:`url(#${s}-port)`,strokeWidth:6,strokeLinecap:`round`}),/* @__PURE__ */ t(`path`,{d:`M 500 200 C 385 270, 320 500, 430 790`,fill:`none`,stroke:`url(#${s}-stbd)`,strokeWidth:6,strokeLinecap:`round`}),/* @__PURE__ */ t(`line`,{x1:430,y1:790,x2:570,y2:790,stroke:Y.grey,strokeOpacity:.3,strokeWidth:6,strokeLinecap:`round`}),_,g.length?/* @__PURE__ */ t(`g`,{className:`heat`,children:g}):null,l===null?null:/* @__PURE__ */ n(X,{angle:a.awa,children:[/* @__PURE__ */ t(`line`,{x1:q,y1:J,x2:f.x,y2:f.y,stroke:Y.contrast,strokeWidth:3,strokeDasharray:`40 20`,strokeOpacity:.6}),/* @__PURE__ */ t(`line`,{x1:q,y1:J,x2:p.x,y2:p.y,stroke:Y.contrast,strokeWidth:3,strokeDasharray:`40 20`,strokeOpacity:.6}),/* @__PURE__ */ t(`path`,{d:nn,transform:`matrix(0.6745560,0,0,0.7878389,161.63,57)`,fill:Y.orange}),/* @__PURE__ */ t(`text`,{x:q,y:142,textAnchor:`middle`,dominantBaseline:`central`,fontSize:60,fontWeight:700,fill:Y.face,children:`A`})]}),u===null?null:/* @__PURE__ */ n(X,{angle:a.twa,className:`twa`,children:[/* @__PURE__ */ t(`path`,{d:nn,transform:`matrix(0.5134876,0,0,0.5997212,242.38,67)`,fill:Y.yellow}),/* @__PURE__ */ t(`text`,{x:q,y:134,textAnchor:`middle`,dominantBaseline:`central`,fontSize:51,fontWeight:700,fill:Y.face,children:`T`})]}),c!==null&&i.cog!==null?/* @__PURE__ */ n(X,{angle:a.cog,children:[/* @__PURE__ */ t(`path`,{d:`M ${q} 69 L 485 99 L 515 99 Z`,fill:Y.pink}),/* @__PURE__ */ t(`rect`,{x:492,y:99,width:16,height:80,fill:Y.pink})]}):null,v,/* @__PURE__ */ t(`text`,{x:q,y:J,textAnchor:`middle`,dominantBaseline:`central`,fontSize:56,fontWeight:700,fill:Y.contrast,children:r.speed(i.sog)}),/* @__PURE__ */ t(`text`,{x:q,y:542,textAnchor:`middle`,dominantBaseline:`central`,fontSize:24,fontWeight:500,fill:Y.contrast,opacity:.6,children:r.unit}),/* @__PURE__ */ t(`rect`,{x:372,y:10,width:256,height:108,rx:24,fill:Y.face,stroke:Y.grey,strokeWidth:5,opacity:.7}),/* @__PURE__ */ n(`text`,{x:q,y:99,textAnchor:`middle`,fontSize:100,fontWeight:700,fill:Y.contrast,children:[/* @__PURE__ */ t(`tspan`,{fontSize:60,children:r.mark(`heading`)}),c===null?`---°`:`${Math.round(D(c))}°`]}),r.bare?null:/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ t(cn,{x:95,y:60,name:`${r.mark(`aws`)}AWS`,value:r.speed(i.aws),unit:r.unit,color:`c-orange`}),/* @__PURE__ */ t(cn,{x:905,y:60,name:`${r.mark(`tws`)}TWS`,value:r.speed(i.tws),unit:r.unit,color:`c-yellow`}),/* @__PURE__ */ t(cn,{x:95,y:825,name:`${r.mark(`stw`)}STW`,value:r.speed(i.stw),unit:r.unit,color:`c-blue`}),/* @__PURE__ */ t(cn,{x:905,y:825,name:`${r.mark(`sog`)}SOG`,value:r.speed(i.sog),unit:r.unit,color:`c-pink`})]})]})}var Z={rangeNm:2,safetyDepth:3,vectorMinutes:6,staleMinutes:10,cpaNm:.5,tcpaMinutes:12,trackHours:4},un=.03,dn=400,fn=9e4,pn=6e5,mn=1,hn=2500,gn=`#0A1B30`,Q=.5,_n=24,vn=8,yn=40,bn=12,xn=1e4,Sn=2e3,Cn=2,wn=60,Tn=1.6,En=`M 0 -22 C 8 -12 10 0 9 15 Q 0 19 -9 15 C -10 0 -8 -12 0 -22 Z`,Dn=[[`depths`,`depths`],[`seamarks`,`seamarks`],[`ais`,`aisTargets`],[`route`,`route`],[`track`,`track`],[`wind`,`wind`],[`rings`,`rangeRings`]],On=[[`heading`,[`vesselHeading.headingTrue`]],[`cog`,[`cogSogRapidUpdate.cogTrue`]],[`sog`,[`cogSogRapidUpdate.sog`]],[`stw`,[`speed.speedWaterReferenced`]],[`depth`,[`waterDepth.waterDepthTrue`,`waterDepth.depth`]],[`tws`,[`windData.windSpeedTrue`]],[`aws`,[`windData.windSpeedApparent`]],[`twd`,[`windData.windDirectionTrue`]]];function kn({path:e}){return/* @__PURE__ */ t(`svg`,{viewBox:`0 0 24 24`,"aria-hidden":`true`,children:/* @__PURE__ */ t(`path`,{d:e})})}function $(e){return/* @__PURE__ */ n(`div`,{className:`cell ${e.className||``}`,children:[/* @__PURE__ */ t(`div`,{className:`name`,children:e.name}),/* @__PURE__ */ n(`div`,{className:`num`,children:[e.substitute?/* @__PURE__ */ t(gt,{}):null,e.value,e.unit?/* @__PURE__ */ t(`small`,{children:e.unit}):null]})]})}function An(e){let[n,r]=U(e.nm,e.comma).split(` `);return/* @__PURE__ */ t($,{name:e.name,value:`${e.prefix||``}${n}`,unit:r})}var jn=0,Mn=class extends jt{#e=`nmea-chart-${++jn}`;#t=new de;#n=new Ie;#r=[];#i=``;#a=null;#o=``;#s=null;#c={w:0,h:0};#l=null;#u=null;#d=null;#f=null;#p=null;#m=null;#h=null;#g=null;#_=null;#v=null;#y={};#b=!1;#x=null;#S=null;#C;#w=[];#T=/* @__PURE__ */ new Map;#E=[];#D=``;#O=``;#k=[];#A=[];#j=/* @__PURE__ */ new Map;#M=``;#N=0;#P=0;#F=Date.now();#I=/* @__PURE__ */ new Map;#L=null;#R=0;constructor(){super(`${Ze}${rn}${Ut}`),this.throttleMs=250,this.tickMs=5e3}connectedCallback(){super.connectedCallback(),this.#s||=setInterval(()=>void this.#z(),Oe)}disconnectedCallback(){super.disconnectedCallback(),this.#s&&=(clearInterval(this.#s),null),clearTimeout(this.#C),this.#S=null,cancelAnimationFrame(this.#R),this.#R=0,this.#I.clear(),this.#a=null}word(e){return ct(this.systemLang,e)??super.word(e)}getObjectIds(e){return[kt,e.instance?`system.adapter.${e.instance}`:void 0]}getStateIds(e){let t=e.instance;return t?[`system.adapter.${t}.alive`,...(/* @__PURE__ */ `info.connection,info.boatName,info.boatType,info.catamaran,info.length,info.beam,info.draft,gnssPositionData.latitude,gnssPositionData.longitude,positionRapidUpdate.latitude,positionRapidUpdate.longitude,vesselHeading.headingTrue,seatalkPilotHeading.headingMagneticTrue,cogSogRapidUpdate.cogTrue,cogSogRapidUpdate.cog,cogSogRapidUpdate.sog,speed.speedWaterReferenced,waterDepth.waterDepthTrue,waterDepth.depth,windData.windAngleApparent,windData.windSpeedApparent,windData.windAngleTrue,windData.windSpeedTrue,windData.windDirectionTrue,rudder.position,autoPilot.state,autoPilot.heading,autoPilot.windAngle,navigationData.destinationLatitude,navigationData.destinationLongitude,navigationData.destinationWaypointNumber,crossTrackError.xte,navigationRouteWpInformation.routeName,navigationRouteWpInformation.list`.split(`,`)).map(e=>`${t}.${e}`),...this.#i===t?this.#r:[]]:[]}async#z(){let e=this.socket,t=this.settings.instance;if(!e||!t)return;let n=await Pe(e,t,[...Ee,...De]);if(e===this.socket&&t===this.settings.instance&&(t!==this.#i||n.join()!==this.#r.join())){this.#r=n,this.#i=t;let e=this.settings;this.settings=e}}#B(){this.#R||=requestAnimationFrame(()=>{if(this.#R=0,this.isConnected){let e=this.throttleMs;this.throttleMs=0,this.render(),this.throttleMs=e}})}#V=e=>{this.#u?.disconnect(),this.#u=null,this.#l?.removeEventListener(`wheel`,this.#he),this.#l=e,e&&(this.#u=new ResizeObserver(e=>{let{width:t,height:n}=e[0].contentRect;(t!==this.#c.w||n!==this.#c.h)&&(this.#c={w:t,h:n},this.#B())}),this.#u.observe(e),e.addEventListener(`wheel`,this.#he,{passive:!1}))};get#H(){let{draft:e}=this.#U;return this.settings.safetyDepth||(e?e+mn:Z.safetyDepth)}get#U(){let{instance:e}=this.settings,t=t=>this.num(`${e}.info.${t}`)||void 0,n=this.states[`${e}.info.boatType`]?.val,r=!!this.states[`${e}.info.catamaran`]?.val,i;return n===`motor`?i=r?`motorCat`:`motor`:(n===`sail`||r)&&(i=r?`sailCat`:`sail`),{kind:i,length:t(`length`),beam:t(`beam`),draft:t(`draft`)}}get#W(){return(this.settings.vectorMinutes||Z.vectorMinutes)/60}#G(){let e=Date.now();for(let t of Object.values(this.states))t&&t.ts>this.#P&&(this.#P=t.ts,this.#N=e-t.ts);this.#F=e-this.#N}get#K(){let e=this.objects[`system.adapter.${this.settings.instance}`],t=Number(e?.native?.updateAtLeastEveryMs);return Math.max(fn,Number.isFinite(t)?t*1.5:0)}#q(e){let t=this.states[e];return!!t&&!t.val}get#J(){return this.#q(`system.adapter.${this.settings.instance}.alive`)}get#Y(){return this.#J||this.#q(`${this.settings.instance}.info.connection`)}#X(e){let t=`${this.settings.instance}.${e}`,n=this.#Y&&(this.#J||!this.isSubstitute(t))?null:this.states[t];return n&&this.#F-n.ts<=this.#K?n:null}#Z(...e){for(let t of e){let e=this.#X(t)?this.num(`${this.settings.instance}.${t}`):null;if(e!==null)return e}return null}#Q(e){let t=this.#Z(`${e}.latitude`),n=this.#Z(`${e}.longitude`);return t!==null&&n!==null&&(t||n)?{lat:t,lon:n,ts:this.#X(`${e}.latitude`)?.ts||0}:null}#$(){let e=this.#Q(`gnssPositionData`),t=this.#Q(`positionRapidUpdate`),n=this.#Z(`vesselHeading.headingTrue`,`seatalkPilotHeading.headingMagneticTrue`),r=t&&(!e||t.ts>=e.ts)?t:e,i=this.#Z(`windData.windAngleTrue`),a=/* @__PURE__ */ new Set;r&&r===e&&this.isSubstitute(`${this.settings.instance}.gnssPositionData.latitude`)&&a.add(`pos`);for(let[e,t]of On){let n=t.find(e=>this.#Z(e)!==null);n&&this.isSubstitute(`${this.settings.instance}.${n}`)&&a.add(e)}return{substitutes:a,pos:r,heading:n,cog:this.#Z(`cogSogRapidUpdate.cogTrue`,`cogSogRapidUpdate.cog`),sog:this.#Z(`cogSogRapidUpdate.sog`),stw:this.#Z(`speed.speedWaterReferenced`),depth:this.#Z(`waterDepth.waterDepthTrue`,`waterDepth.depth`),awa:this.#Z(`windData.windAngleApparent`),aws:this.#Z(`windData.windSpeedApparent`),twa:i,tws:this.#Z(`windData.windSpeedTrue`),twd:this.#Z(`windData.windDirectionTrue`)??(i!==null&&n!==null?D(n+i):null),rudder:this.#Z(`rudder.position`)}}#ee(e){let t=e=>this.#Y?null:this.num(`${this.settings.instance}.autoPilot.${e}`);return{mode:t(`state`),locked:t(`heading`),windAngle:t(`windAngle`),heading:e.heading,awa:e.awa,rudder:e.rudder,stw:e.stw,sog:e.sog}}#te(e){this.#A=sn(this.#A,e.awa,this.#X(`windData.windAngleApparent`)?.ts||0,this.#F,60)}#ne(e){let t=this.#k[this.#k.length-1];e.depth!==null&&(!t||this.#F-t.ts>=2e3)&&this.#k.push({ts:this.#F,depth:e.depth});let n=this.#F-pn;this.#k.length&&this.#k[0].ts<n&&(this.#k=this.#k.filter(e=>e.ts>=n))}#re(e){let t=this.settings.instance||``;this.#D!==t&&(this.#D=t,this.#E=[]);let n=(this.settings.trackHours??Z.trackHours)*36e5;if(e.pos){let t=this.#E[this.#E.length-1];(!t||M(t.lat,t.lon,e.pos.lat,e.pos.lon)>=5)&&(this.#E.push({lat:e.pos.lat,lon:e.pos.lon,ts:this.#F}),this.#E.length>2*Sn&&(this.#E=qt(this.#E,Sn)))}let r=this.#F-n;this.#E.length&&this.#E[0].ts<r&&(this.#E=this.#E.filter(e=>e.ts>=r));let i=this.defaultHistory,a=`${t}.gnssPositionData.latitude`,o=`${t}.gnssPositionData.longitude`,s=`${t}|${i}|${n}`;n&&i&&this.objects[a]&&this.objects[o]&&this.#O!==s&&(this.#O=s,Kt(this.socket,i,this.objects,a,o,n,xn).then(e=>{if(e?.length&&this.#O===s){let t=this.#E[0]?.ts??1/0,n=e.filter(e=>e.ts<t&&(e.lat||e.lon));this.#E=[...qt(n,Sn),...this.#E],this.#B()}}))}get#ie(){let e=this.#X(`navigationRouteWpInformation.routeName`);return typeof e?.val==`string`?e.val.trim():``}#ae(){let e=this.#X(`navigationRouteWpInformation.list`),t=`${this.settings.instance}|${this.#ie}`;t!==this.#M&&(this.#M=t,this.#j.clear());let n=e?.val;if(typeof n==`string`)try{n=JSON.parse(n)}catch{n=null}if(e&&Array.isArray(n))for(let t of n)typeof t?.wpId==`number`&&typeof t.wpLatitude==`number`&&typeof t.wpLongitude==`number`&&this.#j.set(t.wpId,{id:t.wpId,name:typeof t.wpName==`string`?t.wpName.trim():``,lat:t.wpLatitude,lon:t.wpLongitude,ts:e.ts});for(let[e,t]of this.#j)this.#F-t.ts>this.#K&&this.#j.delete(e)}#oe(e){this.#ae();let t=this.#Z(`navigationData.destinationLatitude`),n=this.#Z(`navigationData.destinationLongitude`);if(t===null||n===null)return null;let r=[...this.#j.values()].sort((e,t)=>e.id-t.id),i=this.#Z(`navigationData.destinationWaypointNumber`),a=e=>M(e.lat,e.lon,t,n)<=50,o=r.findIndex(e=>e.id===i&&a(e));o<0&&(o=r.findIndex(a));let s=o<0?{id:i??0,name:``,lat:t,lon:n}:r[o],c=o>0?r[o-1]:null,{pos:l,sog:u,cog:d}=e,f=l?M(l.lat,l.lon,t,n)/T:null,p=l?N(l.lat,l.lon,t,n):null,m=u!==null&&d!==null&&p!==null?u*Math.cos((d-p)*w):0;return{waypoints:r,active:o,destination:s,routeName:r.length?this.#ie:``,distance:f,bearing:p,xte:c&&l?me(c,s,l):this.#Z(`crossTrackError.xte`),xteSide:!!c&&!!l,minutes:f!==null&&m>.3?f/m*60:null}}#se(e){let t=this.settings,n=t.staleMinutes||Z.staleMinutes;this.#n.update(this.#r,this.states,e=>{let t=this.objects[e]?.common?.name;return t?this.text(t):``},n,this.#F);let r=t.cpaNm??Z.cpaNm,i=t.tcpaMinutes??Z.tcpaMinutes,a=[];for(let t of this.#n.targets.values()){let o=Math.max(0,this.#F-t.lastSeen);if(t.own||o>n*6e4)continue;let s=null;if(e.pos){let n=Number.isFinite(t.cog)?t.sog*T*o/36e5:0;s=_e({...e.pos,cog:e.cog,sog:e.sog},{...P(t.lat,t.lon,t.cog||0,n),cog:t.cog,sog:t.sog})}let c=t.cls!==`AtoN`&&t.sog>=Q&&s!==null&&s.cpa!==null&&s.tcpa!==null&&s.cpa<=r&&s.tcpa<=i;a.push({target:t,approach:s,risk:c})}return a.sort((e,t)=>e.risk&&t.risk?(e.approach?.tcpa??0)-(t.approach?.tcpa??0):Number(t.risk)-Number(e.risk))}#ce(e){return this.#n.details.get(e.mmsi)?.name||e.name||e.mmsi}get#le(){return this.#p??(this.settings.rangeNm||Z.rangeNm)}#ue(e){let t=this.settings,n={depths:t.showDepths??!0,seamarks:t.showSeamarks??!0,ais:t.showAis??!0,route:!0,track:!0,wind:t.showWind??!0,rings:t.showRings??!1};return this.#y[e]??n[e]}#de(e){let t=this.#l?.getBoundingClientRect();return!t?.width||!t.height?{x:0,y:0}:{x:(e.clientX-t.left)*this.#c.w/t.width,y:(e.clientY-t.top)*this.#c.h/t.height}}#fe(e,t,n){this.#d={lat:Math.max(-84,Math.min(84,t.lat)),lon:t.lon},this.#f=tt(e.w,e.h,this.#d,n,e.rotation,e.courseUp)}#pe(e,t){let n=this.#f,r=Math.max(un,Math.min(dn,this.#le*e));if(n&&t&&this.#d){let e=tt(n.w,n.h,n.toEarth(t),r,n.rotation,n.courseUp);this.#fe(n,e.toEarth({x:2*n.cx-t.x,y:2*n.cy-t.y}),r)}this.#p=r,this.#B()}#me(e,t){let n=this.#f;n&&(this.#fe(n,n.toEarth({x:n.cx-e,y:n.cy-t}),this.#le),this.#B())}#he=e=>{this.editMode||(e.preventDefault(),this.#pe(2**(Math.max(-100,Math.min(100,e.deltaY))/250),this.#de(e)))};#ge=e=>{if(e.pointerType===`mouse`&&e.button)return;e.currentTarget.setPointerCapture(e.pointerId);let t=this.#de(e);this.#I.set(e.pointerId,t),this.#L={start:t,moved:this.#I.size>1},this.#b&&(this.#b=!1,this.#L.moved=!0,this.#B())};#_e=e=>{let t=this.#I.get(e.pointerId),n=this.#L;if(!t||!n)return;let r=this.#de(e);if(!n.moved&&Math.hypot(r.x-n.start.x,r.y-n.start.y)<vn)return;n.moved=!0,this.#I.set(e.pointerId,r);let i=[...this.#I].find(([t])=>t!==e.pointerId)?.[1];if(i){let e=Math.hypot(t.x-i.x,t.y-i.y),n=Math.hypot(r.x-i.x,r.y-i.y);e>10&&n>10&&this.#pe(e/n,{x:(r.x+i.x)/2,y:(r.y+i.y)/2})}else this.#me(r.x-t.x,r.y-t.y)};#ve=e=>{let t=this.#I.delete(e.pointerId);if(this.#I.size)return;let n=this.#L;this.#L=null,t&&n&&!n.moved&&e.type===`pointerup`&&this.#ye(n.start)};#ye(e){let t=``,n=_n;for(let r of this.#w){let i=Math.hypot(r.at.x-e.x,r.at.y-e.y);i<n&&(t=r.mmsi,n=i)}if(t)this.#x={kind:`ship`,mmsi:t};else if(this.#x)this.#x=null;else if(this.#f){let t=this.#f.toEarth(e),n={kind:`point`,...t};this.#x=n;let r=e=>{this.#x===n&&(this.#x={kind:`point`,...t,depth:e},this.#B())};this.#ue(`depths`)&&Ge(t.lat,t.lon).then(r,()=>r(null))}this.#B()}#be=e=>{switch(e.key){case`ArrowLeft`:this.#me(wn,0);break;case`ArrowRight`:this.#me(-60,0);break;case`ArrowUp`:this.#me(0,wn);break;case`ArrowDown`:this.#me(0,-60);break;case`+`:this.#pe(.5);break;case`-`:this.#pe(2);break;case`Escape`:this.#x=null,this.#b=!1,this.#B();break;default:return}e.preventDefault()};#xe=()=>{(document.fullscreenElement?document.exitFullscreen():this.requestFullscreen()).catch(()=>{})};#Se(){let e=!!Ke(this.settings.customChart),t=this.#v??(e?`chart`:this.settings.map||`street`);return t===`chart`&&!e?`street`:t}#Ce(e){let t=this.#Se();return(t===`chart`?Ke(this.settings.customChart):null)||(t===`satellite`?$e.satellite:e?$e.dark:$e.street)}#we(e,r){let i=this.#Ce(r),a=this.#Se()===`satellite`,{w:o,h:s,cx:c,cy:l,center:u,metersPerPx:d,rotation:f}=e,p=f?Math.hypot(Math.max(c,o-c),Math.max(l,s-l)):void 0,m={lat:u.lat,lon:u.lon,cx:c,cy:l,metersPerUnit:d,x0:p?c-p:0,y0:p?l-p:0,x1:p?c+p:o,y1:p?l+p:s,radius:p},h=Math.max(.45,Math.min(.92,.45+(d-4)/30))*(a?.5:1);return/* @__PURE__ */ n(`g`,{transform:`rotate(${f} ${c} ${l})`,children:[/* @__PURE__ */ t(H,{...m,source:i,tileUnits:1400}),/* @__PURE__ */ t(H,{...m,source:i,tileUnits:210}),this.#ue(`depths`)?/* @__PURE__ */ t(`g`,{opacity:h,children:/* @__PURE__ */ t(H,{...m,source:We(this.#H,r),tileUnits:380})}):null,this.#ue(`seamarks`)?/* @__PURE__ */ t(H,{...m,source:ze,tileUnits:210}):null]})}#Te(e,r,i){if(!r.pos||!this.#ue(`rings`))return null;let a=rt(this.#le/2),o=e.toScreen(r.pos),s=a*T/e.metersPerPx;return/* @__PURE__ */ t(`g`,{children:[1,2,3,4].map(e=>/* @__PURE__ */ n(`g`,{children:[/* @__PURE__ */ t(`circle`,{cx:o.x,cy:o.y,r:s*e,fill:`none`,stroke:i.rings,strokeOpacity:.55,strokeDasharray:`5 5`}),/* @__PURE__ */ t(`text`,{x:o.x,y:o.y-s*e+4,fill:i.ink,stroke:i.halo,fontSize:11,textAnchor:`middle`,children:U(a*e,this.isFloatComma)})]},e))})}#Ee(e,n,r){if(!this.#ue(`track`))return null;let i=[];for(let t of n.pos?[...this.#E,n.pos]:this.#E){let n=e.toScreen(t),r=i[i.length-1];(!r||Math.hypot(n.x-r.x,n.y-r.y)>=2)&&i.push(n)}return i.length<2?null:/* @__PURE__ */ t(`polyline`,{points:at(i),fill:`none`,stroke:r.track,strokeOpacity:.8,strokeWidth:2.5,strokeDasharray:`0.1 5`,strokeLinecap:`round`,strokeLinejoin:`round`})}#De(e,r,i,a){if(!i||!this.#ue(`route`))return null;let o=(n,r,i,o)=>{let s=e.toScreen(r),c=e.toScreen(i);return/* @__PURE__ */ t(`line`,{x1:s.x,y1:s.y,x2:c.x,y2:c.y,stroke:a.route,strokeWidth:o?4:2,strokeOpacity:o?.9:.65,strokeLinecap:`round`},n)},s=e.toScreen(i.destination),c=i.active<0?[...i.waypoints,i.destination]:i.waypoints;return/* @__PURE__ */ n(`g`,{children:[i.waypoints.slice(1).map((e,t)=>o(`leg${e.id}`,i.waypoints[t],e,t+1===i.active)),i.active<=0&&r.pos?o(`direct`,r.pos,i.destination,!0):null,c.map((r,i)=>{let o=e.toScreen(r);return/* @__PURE__ */ n(`g`,{children:[/* @__PURE__ */ t(`circle`,{cx:o.x,cy:o.y,r:6,fill:a.halo,stroke:a.route,strokeWidth:2.5}),/* @__PURE__ */ t(`text`,{x:o.x+14,y:o.y-8,fill:a.route,stroke:a.halo,fontSize:13,fontWeight:600,children:r.name||`WP ${r.id}`})]},`${r.id}-${i}`)}),/* @__PURE__ */ t(`circle`,{cx:s.x,cy:s.y,r:12,fill:`none`,stroke:a.route,strokeWidth:2})]})}#Oe(e,t,n,r){let i=this.#T,a=({target:e,risk:t})=>(t?8:0)+(e.mmsi===n?4:0)+(e.cls!==`AtoN`&&e.sog>=Q?2:0)+ +!!i.has(e.mmsi),o=e=>e.approach?.distance??0,s=[...t].sort((e,t)=>a(t)-a(e)||o(e)-o(t)),c=Te(s.map(({target:e,risk:t,at:r})=>({...r,width:Ce(this.#ce(e),bn)*(t?1.08:1),always:t||e.mmsi===n,place:i.get(e.mmsi)})),[...r,...t.map(({at:e})=>({x:e.x-11,y:e.y-11,w:22,h:22}))],e,yn);return this.#T=/* @__PURE__ */ new Map,c.forEach((e,t)=>{e!==null&&this.#T.set(s[t].target.mmsi,e)}),this.#T}#ke(e,r,i,a,o){if(this.#w=[],!this.#ue(`ais`))return o&&o.drop;let s=this.#x?.kind===`ship`?this.#x.mmsi:``,c=r.map(t=>({...t,at:e.toScreen(t.target)})).filter(({at:t})=>t.x>-60&&t.y>-60&&t.x<e.w+60&&t.y<e.h+60),l=this.#Oe(e,c,s,[...a?[{x:a.x-16,y:a.y-16,w:32,h:32}]:[],...o?.covers??[]]),u=[],d=/* @__PURE__ */ new Set;for(let{target:e,at:t}of c)u.some(e=>Math.abs(e.x-t.x)<19&&Math.abs(e.y-t.y)<19)?d.add(e.mmsi):u.push(t);let f=[],p=[];for(let{target:r,risk:a,at:o}of c.reverse()){this.#w.push({mmsi:r.mmsi,at:o});let c=Se[l.get(r.mmsi)??-1],u=r.cls!==`AtoN`&&r.cls!==`SAR`,m=a?B:r.cls===`AtoN`?i.aton:i.ais,h=r.sog>=Q&&Number.isFinite(r.cog),g=Number.isFinite(r.heading)?r.heading:h?r.cog:null,_=h?e.toScreen(P(r.lat,r.lon,r.cog,r.sog*this.#W*T)):null;(a?p:f).push(/* @__PURE__ */ n(`g`,{children:[_?/* @__PURE__ */ t(`line`,{x1:o.x,y1:o.y,x2:_.x,y2:_.y,stroke:m,strokeWidth:2}):null,/* @__PURE__ */ n(`g`,{transform:`translate(${o.x} ${o.y})`,children:[a||r.mmsi===s?/* @__PURE__ */ t(`circle`,{className:a?`risk`:void 0,r:20,fill:`none`,stroke:a?B:i.ink,strokeWidth:2.5}):null,/* @__PURE__ */ t(`g`,{fill:u?m:i.halo,fillOpacity:h||a||!u?1:.72,stroke:u?i.halo:m,strokeWidth:u?1.5:2,strokeLinejoin:`round`,children:/* @__PURE__ */ t(Tt,{target:r,details:this.#n.details.get(r.mmsi),direction:g===null?null:g+e.rotation,metersPerPx:e.metersPerPx,ink:i.halo,isDot:d.has(r.mmsi)})}),c?/* @__PURE__ */ t(`text`,{x:c.x,y:c.y+11,textAnchor:c.anchor,fill:a?B:i.ink,stroke:i.halo,fontSize:bn,fontWeight:a?700:400,children:this.#ce(r)}):null]})]},r.mmsi))}return/* @__PURE__ */ n(`g`,{children:[f,o?.drop,p]})}#Ae(e,r,i){if(!r.pos||r.twd===null||!this.#ue(`wind`))return null;let a=e.toScreen(r.pos),o=r.twd+e.rotation,s=Math.min(1,Math.max(.75,Math.min(e.w,e.h)/400)),c=Math.max(28,((this.#U.length??0)/2/e.metersPerPx+6)/s),{path:l,radius:u,center:d}=xe(r.tws,c),f=k(a.x,a.y,d*s,o),p=k(a.x,a.y,(d-u*1.4)*s,o),m=r.substitutes.has(`tws`);return{drop:/* @__PURE__ */ n(`g`,{className:`wind-drop`,pointerEvents:`none`,children:[/* @__PURE__ */ t(`defs`,{children:/* @__PURE__ */ n(`linearGradient`,{id:`wind-drop`,x1:`0`,y1:`1`,x2:`0`,y2:`0`,children:[/* @__PURE__ */ t(`stop`,{offset:`0`,stopColor:`#FFDD55`}),/* @__PURE__ */ t(`stop`,{offset:`0.55`,stopColor:`#FFC60A`}),/* @__PURE__ */ t(`stop`,{offset:`1`,stopColor:`#FFB300`})]})}),/* @__PURE__ */ n(`g`,{opacity:.7,strokeLinejoin:`round`,transform:`translate(${a.x} ${a.y}) rotate(${o}) scale(${s})`,children:[/* @__PURE__ */ t(`path`,{d:l,fill:`none`,stroke:i.halo,strokeWidth:4}),/* @__PURE__ */ t(`path`,{d:l,fill:`url(#wind-drop) ${Xe}`,stroke:gn,strokeWidth:1.4})]}),r.tws===null?null:/* @__PURE__ */ n(`text`,{className:`wind-speed`,transform:`translate(${f.x} ${f.y}) scale(${s})`,y:m?11:6,fill:gn,fontSize:17,fontWeight:700,textAnchor:`middle`,children:[A(r.tws,1,this.isFloatComma),m?/* @__PURE__ */ t(`tspan`,{x:0,y:-3,fontSize:16,children:`≈`}):null]})]}),covers:[{...f,r:u+2},{...p,r:u*.55}].map(({x:e,y:t,r:n})=>({x:e-n*s,y:t-n*s,w:2*n*s,h:2*n*s}))}}#je(e,r,i){if(!r.pos)return null;let a=e.toScreen(r.pos),o=r.heading??r.cog,{kind:s,length:c,beam:l}=this.#U,u=/* @__PURE__ */ t(`circle`,{r:9});o!==null&&s?u=/* @__PURE__ */ t(wt,{kind:s,details:{length:c,beam:l},direction:o+e.rotation,metersPerPx:e.metersPerPx,ink:i.halo,size:Tn}):o!==null&&(u=/* @__PURE__ */ t(`path`,{d:En,transform:`rotate(${o+e.rotation})`}));let d=r.heading===null?null:k(a.x,a.y,Math.max(e.w,e.h),r.heading+e.rotation),f=null;if(r.cog!==null&&r.sog!==null&&r.sog>=Q){let o=e.toScreen(P(r.pos.lat,r.pos.lon,r.cog,r.sog*this.#W*T));f=/* @__PURE__ */ n(`g`,{stroke:i.cog,strokeWidth:3,fill:`none`,children:[/* @__PURE__ */ t(`line`,{x1:a.x,y1:a.y,x2:o.x,y2:o.y}),/* @__PURE__ */ t(`path`,{d:`M -6 9 L 0 0 L 6 9`,transform:`translate(${o.x} ${o.y}) rotate(${r.cog+e.rotation})`})]})}return/* @__PURE__ */ n(`g`,{children:[d?/* @__PURE__ */ t(`line`,{x1:a.x,y1:a.y,x2:d.x,y2:d.y,stroke:i.boat,strokeOpacity:.7}):null,f,/* @__PURE__ */ t(`g`,{transform:`translate(${a.x} ${a.y})`,fill:i.boat,stroke:i.halo,strokeWidth:2.5,children:u})]})}#Me(e,r,i,a){let o=this.#x;if(o?.kind===`point`){let i=e.toScreen(o),s=r.pos?e.toScreen(r.pos):null;return/* @__PURE__ */ n(`g`,{stroke:a.ink,fill:`none`,children:[s?/* @__PURE__ */ t(`line`,{x1:s.x,y1:s.y,x2:i.x,y2:i.y,strokeWidth:1.5,strokeDasharray:`7 5`}):null,/* @__PURE__ */ t(`path`,{d:`M ${i.x-14} ${i.y} h 10 m 8 0 h 10 M ${i.x} ${i.y-14} v 10 m 0 8 v 10`,strokeWidth:2.5})]})}let s=o&&i.find(e=>e.target.mmsi===o.mmsi),c=s?.approach?.tcpa;if(!s||!c||!r.pos)return null;let{target:l}=s,u=Math.max(0,this.#F-l.lastSeen)/36e5,d=e.toScreen(P(r.pos.lat,r.pos.lon,r.cog??0,(r.sog??0)*(c/60)*T)),f=e.toScreen(P(l.lat,l.lon,l.cog||0,l.sog*(c/60+u)*T));return/* @__PURE__ */ n(`g`,{stroke:s.risk?B:a.ink,fill:a.halo,strokeWidth:2,children:[/* @__PURE__ */ t(`line`,{x1:d.x,y1:d.y,x2:f.x,y2:f.y,strokeDasharray:`4 4`}),/* @__PURE__ */ t(`circle`,{cx:d.x,cy:d.y,r:5}),/* @__PURE__ */ t(`circle`,{cx:f.x,cy:f.y,r:5})]})}#Ne(e,r){let i=e.courseUp?this.word(`courseUp`):this.word(`northUp`);return/* @__PURE__ */ t(`button`,{type:`button`,className:`rose`,title:i,"aria-label":i,onClick:()=>{this.#m=!e.courseUp,this.#B()},children:/* @__PURE__ */ n(`svg`,{viewBox:`-50 -50 100 100`,children:[/* @__PURE__ */ t(`circle`,{r:48,fill:`#0B1218`,fillOpacity:.86}),/* @__PURE__ */ n(`g`,{transform:`rotate(${e.rotation})`,children:[[45,90,135,180,225,270,315].map(e=>/* @__PURE__ */ t(`line`,{y1:-44,y2:e%90?-40:-36,stroke:`#93A7B8`,strokeWidth:2,transform:`rotate(${e})`},e)),/* @__PURE__ */ t(`path`,{d:`M 0 -47 L 8 -30 L -8 -30 Z`,fill:`#FF5A52`}),/* @__PURE__ */ t(`text`,{y:-16,fill:`#E9EFF4`,fontSize:14,fontWeight:700,textAnchor:`middle`,children:`N`})]}),r.twd===null?null:/* @__PURE__ */ t(`path`,{d:`M 0 24 L -9 4 L -3 6 L -3 -24 L 3 -24 L 3 6 L 9 4 Z`,fill:Xe,stroke:`#0B1218`,strokeWidth:1.5,transform:`rotate(${r.twd+e.rotation})`})]})})}#Pe(e,{target:t,approach:n,risk:r}){let i=this.isFloatComma,a=this.#n.details.get(t.mmsi),o=[[`MMSI`,t.mmsi]];if(a?.type&&o.push([this.word(`shipType`),a.type]),a?.length){let e=a.beam?` × ${A(a.beam,0,i)}`:``;o.push([this.word(`shipSize`),`${A(a.length,0,i)}${e} m`])}a?.destination&&o.push([this.word(`destination`),a.destination]);let s=t.cls!==`AtoN`;if(s&&(o.push([`SOG`,`${A(t.sog,1,i)} kn`]),o.push([`COG`,Number.isFinite(t.cog)?`${j(t.cog)}°`:`—`])),e.pos&&n){let a=N(e.pos.lat,e.pos.lon,t.lat,t.lon);if(o.push([this.word(`bearing`),`${j(a)}°`]),o.push([this.word(`distance`),U(n.distance,i)]),s){let e=n.tcpa!==null;o.push([`CPA`,e?U(n.cpa,i):`—`,r]),o.push([`TCPA`,e?it(n.tcpa):`—`,r])}}return o}#Fe(e,t){let n=this.isFloatComma,r=[];if(this.#ue(`depths`)){let{depth:e}=t;e===void 0?r.push([this.word(`chartDepth`),`…`]):e===null?r.push([this.word(`chartDepth`),`—`]):e<=0?r.push([this.word(`chartDepth`),this.word(`land`)]):r.push([this.word(`chartDepth`),`${A(e,+(e<20),n)} m`,e<this.#H])}if(e.pos){let i=M(e.pos.lat,e.pos.lon,t.lat,t.lon)/T,a=N(e.pos.lat,e.pos.lon,t.lat,t.lon);r.push([this.word(`bearing`),`${j(a)}°`]),r.push([this.word(`distance`),U(i,n)]),e.sog!==null&&e.sog>=Q&&r.push([this.word(`timeAtSog`),it(i/e.sog*60)])}return r}async#Ie(e,{lat:t,lon:n}){let r=`${I(t,`lat`,!1)} ${I(n,`lon`,!1)}`,i=!!this.shadowRoot&&await Le(r,this.shadowRoot);clearTimeout(this.#C),this.#S={of:e,ok:i},this.#B(),this.#C=setTimeout(()=>{this.#S=null,this.#B()},hn)}#Le(r,i,a=``,o=null,s=!1){let c=this.isFloatComma,l=this.#S?.of===r?this.#S:null,u=/* @__PURE__ */ t(kn,{path:V.copy});return l&&(u=/* @__PURE__ */ n(e,{children:[l.ok?/* @__PURE__ */ t(kn,{path:V.check}):null,this.word(l.ok?`copied`:`notCopied`)]})),/* @__PURE__ */ n(`button`,{type:`button`,className:`copy ${a}`,title:this.word(`copyPosition`),disabled:!i,onClick:()=>i&&void this.#Ie(r,i),children:[o,/* @__PURE__ */ n(`div`,{children:[s?/* @__PURE__ */ t(gt,{}):null,i?I(i.lat,`lat`,c):`—`,/* @__PURE__ */ t(`br`,{}),i?I(i.lon,`lon`,c):`—`]}),/* @__PURE__ */ t(`span`,{className:`state${l?l.ok?` copied`:` failed`:``}`,role:`status`,children:u})]})}#Re(e,r){let i=this.#x;if(!i)return null;let a,o;if(i.kind===`ship`){let t=r.find(e=>e.target.mmsi===i.mmsi);if(!t)return null;a=this.#ce(t.target),o=this.#Pe(e,t)}else a=this.#Le(`point`,i),o=this.#Fe(e,i);return/* @__PURE__ */ n(`div`,{className:`card`,children:[/* @__PURE__ */ n(`header`,{children:[/* @__PURE__ */ t(`h3`,{children:a}),/* @__PURE__ */ t(`button`,{type:`button`,"aria-label":this.word(`close`),onClick:()=>{this.#x=null,this.#B()},children:`×`})]}),/* @__PURE__ */ t(`dl`,{children:o.map(([e,n,r])=>[/* @__PURE__ */ t(`dt`,{children:e},`${e}-name`),/* @__PURE__ */ t(`dd`,{className:r?`bad`:void 0,children:n},`${e}-value`)])})]})}#ze(e){return[this.#Ce(e).attribution,this.#ue(`depths`)?We(this.#H,e).attribution:``,this.#ue(`seamarks`)?ze.attribution:``].filter(Boolean).join(` · `)}#Be(e){let r=this.#Se(),i=[[`street`,`map`],[`satellite`,`satellite`]];return Ke(this.settings.customChart)&&i.unshift([`chart`,`ownChart`]),/* @__PURE__ */ n(`div`,{className:`menu`,children:[/* @__PURE__ */ t(`div`,{className:`maps`,children:i.map(([e,n])=>/* @__PURE__ */ t(`button`,{type:`button`,className:e===r?`on`:void 0,"aria-pressed":e===r,onClick:()=>{this.#v=e,this.#B()},children:this.word(n)},e))}),Dn.map(([e,r])=>/* @__PURE__ */ n(`label`,{children:[/* @__PURE__ */ t(`input`,{type:`checkbox`,checked:this.#ue(e),onChange:()=>{this.#y[e]=!this.#ue(e),this.#B()}}),this.word(r)]},e)),e?/* @__PURE__ */ t(`small`,{children:e}):null]})}#Ve(e,n,r,i=!1){return/* @__PURE__ */ t(`button`,{type:`button`,className:`tool ${e}${i?` on`:``}`,title:this.word(n),"aria-label":this.word(n),onClick:r,children:/* @__PURE__ */ t(kn,{path:V[e]})})}#He(e){return e===`pos`?this.word(`position`):e===`depth`?this.word(`waterDepth`):e===`heading`?`HDG`:e.toUpperCase()}#Ue(e,r){let i=this.isFloatComma,a=this.#Y,o=r.filter(e=>e.risk);return/* @__PURE__ */ n(`div`,{className:`alarms`,role:`status`,children:[a?/* @__PURE__ */ t(`div`,{className:`quiet`,children:this.word(`noData`)}):null,!a&&!e.pos?/* @__PURE__ */ t(`div`,{className:`quiet`,children:this.word(`noPosition`)}):null,e.substitutes.size?/* @__PURE__ */ t(`div`,{className:`quiet substitute`,children:`≈ ${this.word(`substitutes`)}: ${[...e.substitutes].map(e=>this.#He(e)).join(`, `)}`}):null,e.depth!==null&&e.depth<this.#H?/* @__PURE__ */ t(`div`,{children:`${this.word(`shallow`)}: ${A(e.depth,1,i)} m`}):null,o.slice(0,Cn).map(({target:e,approach:n})=>/* @__PURE__ */ t(`div`,{children:`${this.word(`collision`)}: ${this.#ce(e)}, CPA ${U(n?.cpa??null,i)}, ${it(n?.tcpa??null)}`},e.mmsi)),o.length>Cn?/* @__PURE__ */ t(`div`,{children:`+${o.length-Cn}`}):null]})}#We(r,i,a){let o=this.#h??!!this.settings.night,s=this.#m??!!this.settings.courseUp,c=o?Je:qe,{w:l,h:u}=this.#c,d=s?r.heading??r.cog:null,f=this.#d??r.pos??this.#E[this.#E.length-1]??i?.destination,p=l&&u?tt(l,u,f??{lat:52,lon:5},f?this.#le:dn,d===null?0:-d,s):null;this.#f=p;let m=this.#ze(o),h=p?rt(110*p.metersPerPx/T):0;return/* @__PURE__ */ n(`div`,{className:o?`chart night`:`chart`,children:[/* @__PURE__ */ n(`svg`,{ref:this.#V,viewBox:`0 0 ${l||1} ${u||1}`,tabIndex:this.editMode?void 0:0,role:`application`,"aria-label":this.word(`map`),onPointerDown:this.#ge,onPointerMove:this.#_e,onPointerUp:this.#ve,onPointerCancel:this.#ve,onKeyDown:this.#be,children:[/* @__PURE__ */ t(`rect`,{width:l,height:u,fill:c.water}),p?/* @__PURE__ */ n(e,{children:[this.#we(p,o),this.#Te(p,r,c),this.#Ee(p,r,c),this.#De(p,r,i,c),this.#Me(p,r,a,c),this.#ke(p,a,c,r.pos&&p.toScreen(r.pos),this.#Ae(p,r,c)),this.#je(p,r,c)]}):null]}),p?this.#Ne(p,r):null,this.#Ue(r,a),/* @__PURE__ */ n(`div`,{className:`tools top`,children:[this.#Ve(`layers`,`layers`,()=>{this.#b=!this.#b,this.#B()},this.#b),this.#Ve(`night`,`night`,()=>{this.#h=!o,this.#B()},o),document.fullscreenEnabled?this.#Ve(`fullscreen`,`fullscreen`,this.#xe):null]}),this.#b?this.#Be(m):null,/* @__PURE__ */ n(`div`,{className:`tools bottom`,children:[this.#d?this.#Ve(`center`,`centerBoat`,()=>{this.#d=null,this.#B()}):null,this.#Ve(`plus`,`zoomIn`,()=>this.#pe(.5)),this.#Ve(`minus`,`zoomOut`,()=>this.#pe(2))]}),this.#Re(r,a),p?/* @__PURE__ */ n(`div`,{className:`scale`,style:{color:c.ink},children:[/* @__PURE__ */ t(`i`,{style:{width:h*T/p.metersPerPx}}),U(h,this.isFloatComma)]}):null,/* @__PURE__ */ n(`div`,{className:`copyright`,children:[this.word(`notForNavigation`),m?/* @__PURE__ */ t(`span`,{className:`long`,children:` · ${m}`}):null]})]})}#Ge(){if(this.#k.length<2)return null;let e=Math.max(...this.#k.map(e=>e.depth),this.#H)*1.1,r=this.#k.map(t=>({x:100-(this.#F-t.ts)/pn*100,y:t.depth/e*30})),i=this.#H/e*30;return/* @__PURE__ */ n(`svg`,{className:`spark`,viewBox:`0 0 100 30`,preserveAspectRatio:`none`,"aria-hidden":`true`,children:[/* @__PURE__ */ t(`polygon`,{points:`${r[0].x.toFixed(1)},30 ${at(r)} 100,${r[r.length-1].y.toFixed(1)} 100,30`,fill:`#B9925A`,fillOpacity:.6}),/* @__PURE__ */ t(`line`,{x2:100,y1:i,y2:i,stroke:`#FF7A73`,strokeWidth:1.5,strokeDasharray:`3 3`,vectorEffect:`non-scaling-stroke`})]})}#Ke(e){return/* @__PURE__ */ t(ln,{values:e,angles:on(e,this.#t),history:this.#A,historySeconds:60,closeHauled:60,showSail:!this.#U.kind?.startsWith(`motor`),unit:`kn`,speed:e=>A(e,1,this.isFloatComma),uid:this.#e,mark:t=>e.substitutes.has(t)?`≈`:``,now:this.#F,bare:!0})}#qe(r,i){let a=this.isFloatComma,o=this.#ee(r),s=ye(r.tws),c=Ht.find(e=>e.val===o.mode),l=!i&&(this.#_??this.settings.dial)===`autopilot`,u=e=>{this.#_=e,this.#B()},d=e=>r.substitutes.has(e),f=e=>/* @__PURE__ */ t(W,{className:`${e} yellow`,name:`TWS`,value:A(r.tws,1,a),unit:`kn`,substitute:d(`tws`)}),p=e=>/* @__PURE__ */ t(W,{className:`${e} blue extra`,name:`STW`,value:A(r.stw,1,a),unit:`kn`,substitute:d(`stw`)}),m=e=>/* @__PURE__ */ t(W,{className:`${e} yellow extra`,name:`TWD`,value:`${j(r.twd)}°`,substitute:d(`twd`)});return/* @__PURE__ */ n(`section`,{className:l?`gauge pilot`:`gauge`,children:[/* @__PURE__ */ n(`div`,{className:`tabs`,children:[/* @__PURE__ */ n(`button`,{type:`button`,"aria-pressed":!l,onClick:()=>u(`wind`),children:[this.word(`wind`),s===null?null:/* @__PURE__ */ t(`small`,{children:`${s} Bft`})]}),/* @__PURE__ */ n(`button`,{type:`button`,"aria-pressed":l,onClick:()=>u(`autopilot`),children:[c?.val?/* @__PURE__ */ t(`i`,{title:this.word(c.word),style:{background:c.color}}):null,this.word(`autopilot`)]})]}),/* @__PURE__ */ t(`button`,{type:`button`,className:`face`,"aria-label":this.word(l?`wind`:`autopilot`),onClick:()=>u(l?`wind`:`autopilot`),children:l?/* @__PURE__ */ t(Gt,{values:o,showAwa:!1,showRudder:!1,word:e=>this.word(e),lang:this.systemLang,uid:this.#e,unwrapper:this.#t,bare:!0}):this.#Ke(r)}),l?/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ t(W,{className:`tl`,name:`HDG`,value:`${j(r.heading)}°`,substitute:d(`heading`)}),/* @__PURE__ */ t(W,{className:`tr orange`,name:`AWA`,value:r.awa===null?`—`:`${Math.abs(Math.round(r.awa))}°`}),f(`bl`),m(`bm`),p(`br`)]}):/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ t(W,{className:`tl orange`,name:`AWS`,value:A(r.aws,1,a),unit:`kn`,substitute:d(`aws`)}),f(`tr`),p(`bl`),m(`br`)]}),/* @__PURE__ */ t(_t,{name:this.word(`rudder`),angle:r.rudder,lang:this.systemLang})]})}#Je(e){let r=this.isFloatComma,{minutes:i,xte:a}=e,o=i===null||i>6e3?`—`:new Date(Date.now()+i*6e4).toLocaleTimeString([],{hour:`2-digit`,minute:`2-digit`,hourCycle:`h23`}),s=a===null||!e.xteSide||Math.abs(a)<5?``:a>0?`◀ `:`▶ `;return/* @__PURE__ */ n(`section`,{className:`route`,children:[/* @__PURE__ */ t($,{className:`target`,name:e.routeName||this.word(`waypoint`),value:e.destination.name||`WP ${e.destination.id}`}),/* @__PURE__ */ n(`div`,{className:`pair`,children:[/* @__PURE__ */ t(An,{name:`DTW`,nm:e.distance,comma:r}),/* @__PURE__ */ t($,{name:`BTW`,value:`${j(e.bearing)}°`})]}),/* @__PURE__ */ n(`div`,{className:`pair extra`,children:[/* @__PURE__ */ t(An,{name:`XTE`,nm:a===null?null:Math.abs(a)/T,comma:r,prefix:s}),/* @__PURE__ */ t($,{name:`ETA`,value:o})]})]})}#Ye(e,r,i){let a=this.isFloatComma,o=e.depth!==null&&e.depth<this.#H,s=String(this.states[`${this.settings.instance}.info.boatName`]?.val||``);return/* @__PURE__ */ t(`div`,{className:`panel`,children:/* @__PURE__ */ n(`div`,{className:r?`values routed`:`values`,children:[/* @__PURE__ */ n(`header`,{children:[/* @__PURE__ */ t(`svg`,{viewBox:`0 0 24 24`,"aria-hidden":`true`,children:/* @__PURE__ */ t(`path`,{d:V.boat})}),/* @__PURE__ */ t(`h2`,{title:s,children:s}),/* @__PURE__ */ t(`button`,{type:`button`,onClick:()=>{this.#g=!i,this.#B()},children:this.word(i?`details`:`compact`)})]}),/* @__PURE__ */ n(`div`,{className:o?`depth bad`:`depth`,children:[/* @__PURE__ */ t($,{className:e.depth===null?`none`:``,name:this.word(`waterDepth`),value:A(e.depth,e.depth!==null&&e.depth>=100?0:1,a),unit:`m`,substitute:e.substitutes.has(`depth`)}),e.depth===null?/* @__PURE__ */ t(`span`,{children:this.word(`noReading`)}):this.#Ge()]}),/* @__PURE__ */ n(`div`,{className:`pair`,children:[/* @__PURE__ */ t($,{name:`SOG`,value:A(e.sog,1,a),unit:`kn`,substitute:e.substitutes.has(`sog`)}),/* @__PURE__ */ t($,{name:`COG`,value:`${j(e.cog)}°`,substitute:e.substitutes.has(`cog`)})]}),this.#qe(e,i),r?this.#Je(r):null,this.#Le(`boat`,e.pos,`position extra`,/* @__PURE__ */ n(`svg`,{viewBox:`-13 -13 26 26`,"aria-hidden":`true`,children:[/* @__PURE__ */ t(`path`,{d:`M 0 -13 V -6 M 0 13 V 6 M -13 0 H -6 M 13 0 H 6`}),/* @__PURE__ */ t(`circle`,{r:9}),/* @__PURE__ */ t(`circle`,{r:2.2})]}),e.substitutes.has(`pos`))]})})}renderContent(){let e=this.settings.instance;if(!e)return/* @__PURE__ */ t(Dt,{text:this.word(`chooseInstance`),editMode:this.editMode});this.socket&&(this.#a!==this.socket||this.#o!==e)&&(this.#o!==e&&(this.#n.clear(),this.#k=[],this.#A=[],this.#x=null,this.#d=null),this.#a=this.socket,this.#o=e,this.#P=0,this.#z()),this.#G();let r=this.#$();this.#ne(r),this.#te(r),this.#re(r);let i=this.#oe(r),a=this.#se(r),o=this.#g??!!this.settings.compact;return/* @__PURE__ */ n(`div`,{className:`plotter${this.editMode?` edit`:``}${o?` compact`:``}`,children:[this.#We(r,i,a),this.settings.showInstruments??!0?this.#Ye(r,i,o):null]})}};ce(lt(`chart-plotter`),Mn);