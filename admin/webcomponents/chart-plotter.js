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
`;function ee(e){if(!e)return null;try{let t=Function(`data`,`return (${e});`);return e=>{try{return!!t(e)}catch{return!1}}}catch{return null}}function te(e){return typeof e==`string`?e:typeof e==`number`||typeof e==`boolean`?String(e):``}function ne(e){let{input:t,setting:n}=e;if(t)return t instanceof HTMLInputElement&&t.type===`checkbox`?t.checked:t instanceof HTMLSelectElement?n.options?.[t.selectedIndex]?.value:t.value}function re(e,t,n,r,i){let a={name:t,setting:n,box:e.createElement(`div`),hidden:ee(n.hidden),disabled:ee(n.disabled)},o=s(n.label,i);switch(n.type){case`header`:return a.box=e.createElement(`h3`),a.box.textContent=s(n.text,i)||o,a;case`staticText`:return a.box=e.createElement(`p`),a.box.textContent=s(n.text,i)||o,a;case`divider`:return a.box=e.createElement(`hr`),a}let c=e.createElement(`label`);a.box=c;let l=e.createElement(`span`);if(l.textContent=o||t,n.type===`checkbox`){let t=e.createElement(`input`);t.type=`checkbox`,t.checked=r===!0||r===`true`,c.className=`check`,c.append(t,l),a.input=t}else if(n.type===`select`){let t=e.createElement(`select`);for(let r of n.options||[]){let n=e.createElement(`option`);n.textContent=s(r.label,i),t.append(n)}let o=(n.options||[]).findIndex(e=>String(e.value)===te(r));t.selectedIndex=o===-1?0:o,c.append(l,t),a.input=t}else if(n.type===`text`&&(n.minRows||1)>1){let t=e.createElement(`textarea`);t.rows=n.minRows||2,t.value=te(r),c.append(l,t),a.input=t}else{let t=e.createElement(`input`),i=te(r);switch(n.type){case`number`:case`slider`:t.type=n.type===`slider`?`range`:`number`,n.min!==void 0&&(t.min=String(n.min)),n.max!==void 0&&(t.max=String(n.max)),t.step=n.step===void 0?`any`:String(n.step);break;case`password`:t.type=`password`;break;case`color`:t.type=!i||/^#[0-9a-f]{6}$/i.test(i)?`color`:`text`;break;default:t.type=`text`}if(t.value=i,t.type===`range`){let n=e.createElement(`output`);n.textContent=t.value,t.addEventListener(`input`,()=>n.textContent=t.value),l.append(`: `,n)}c.append(l,t),a.input=t}if(n.help){let t=e.createElement(`span`);t.className=`help`,t.textContent=s(n.help,i),c.append(t)}return a}function ie(e,t={}){let n=t.lang||`en`,r=document,o=e=>S[e][n]||S[e].en||e,l=r.createElement(`div`);l.setAttribute(`data-iob-dialog`,``);let u=l.attachShadow({mode:`open`}),f=r.createElement(`style`);f.textContent=C;let p=r.createElement(`dialog`),m=v(t.theme);p.className=m.type===`dark`?`dark`:``;for(let[e,t]of Object.entries(x(m)))p.style.setProperty(e,t);e.width&&(p.style.width=`${e.width}px`),e.height&&(p.style.height=`${e.height}px`);let h=r.createElement(`form`),g=r.createElement(`header`),_=r.createElement(`span`);_.textContent=s(e.title,n);let y=r.createElement(`button`);y.type=`button`,y.className=`close`,y.title=o(`close`),y.setAttribute(`aria-label`,o(`close`)),y.textContent=`×`,g.append(_,y);let b=r.createElement(`div`);return b.className=`body`,h.append(g,b),p.append(h),u.append(f,p),new Promise(t=>{let f=!1,m=e=>{f||(f=!0,p.open&&p.close(),l.remove(),t(e))};if(y.addEventListener(`click`,()=>m(null)),p.addEventListener(`close`,()=>m(null)),h.addEventListener(`submit`,e=>e.preventDefault()),a(e)){let t={},i=[];for(let[t,a]of Object.entries(e.form.items||{})){let o=e.data?.[t]??a.default,s=re(r,t,a,o,n);i.push(s),b.append(s.box)}let a=()=>{for(let e of i)e.input&&(t[e.name]=ne(e));return t},l=()=>{let e=a();for(let t of i)t.box.hidden=t.hidden?t.hidden(e):!1,t.input&&(t.input.disabled=t.disabled?t.disabled(e):!1)};h.addEventListener(`input`,l),h.addEventListener(`change`,l),l();let u=i.find(e=>e.input&&!e.box.hidden&&!e.input.disabled);u?.input&&(u.input.autofocus=!0);let f=r.createElement(`footer`),p=r.createElement(`button`);p.type=`button`,p.textContent=s(e.cancel,n)||o(`cancel`),p.addEventListener(`click`,()=>m(null));let g=r.createElement(`button`);g.type=`submit`,g.className=`primary`,g.textContent=s(e.ok,n)||o(`ok`),f.append(p,g),h.append(f),h.addEventListener(`submit`,()=>m(d(c(e.form),a())))}else b.append(e.element),p.addEventListener(i,e=>m(e.detail??null));r.body.append(l),p.showModal(),u.activeElement&&u.activeElement!==y||(p.tabIndex=-1,p.focus())})}function ae(e){return[...new Set(e.filter(e=>typeof e==`string`&&!!e))]}var oe=[`socket`,`dialogs`,`theme`,`editMode`,`settings`,`value`],se=class extends HTMLElement{states={};objects={};#e=null;#t={};#n=v(`light`);#r=!1;#i=null;#a=void 0;#o=null;#s=!1;#c=(e,t)=>{this.#o?.states.includes(e)&&(this.states[e]=t||null,this.#_())};#l=(e,t)=>{this.#o?.objects.includes(e)&&(this.objects[e]=t||null,this.#d())};get socket(){return this.#e}set socket(e){this.#e=e||null,this.#d()}get settings(){return this.#t}set settings(e){this.#t=e||{},this.#d()}get theme(){return this.#n}set theme(e){let t=v(e);y(t,this.#n)||(this.#n=t,this.#u(),this.#_())}get editMode(){return this.#r}set editMode(e){let t=!!e;t!==this.#r&&(this.#r=t,this.#_())}get dialogs(){return this.#i}set dialogs(e){this.#i=e||null}get value(){return this.#a}set value(e){e!==this.#a&&(this.#a=e,this.#_())}connectedCallback(){for(let e of oe)if(Object.prototype.hasOwnProperty.call(this,e)){let t=this[e];delete this[e],this[e]=t}this.#u(),this.#d()}disconnectedCallback(){this.#g()}getStateIds(e){return[]}getObjectIds(e){return[]}get systemLang(){return this.#e?.systemLang||`en`}text(e){return s(e,this.systemLang)}setState(e,t){return this.#e&&!this.#r?this.#e.setState(e,t):Promise.resolve()}changeValue(e){return this.#r||this.emit(`iob-change`,e)?!1:(this.value=e,!0)}emit(e,t){return this.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:!0,composed:!0,cancelable:!0}))}async openDialog(e){if(this.#r)return null;let t=this.#i?await this.#i.open(e):await ie(e,{lang:this.systemLang,theme:this.#n});return a(e)?t&&typeof t==`object`?d(c(e.form),t):null:t??null}#u(){for(let[e,t]of Object.entries(x(this.#n)))this.style.setProperty(e,t)}#d(){if(!this.isConnected)return;let e=this.#e,t=e?ae(this.getStateIds(this.#t)):[],n=e?ae(this.getObjectIds(this.#t)):[];this.#o&&this.#o.socket!==e&&this.#g();let r=this.#o?.states||[],i=this.#o?.objects||[],a=r.filter(e=>!t.includes(e)),o=i.filter(e=>!n.includes(e)),s=t.filter(e=>!r.includes(e)),c=n.filter(e=>!i.includes(e));e&&a.length&&e.unsubscribeState(a,this.#c),e&&o.length&&this.#h(e,o);for(let e of a)delete this.states[e];for(let e of[...a,...o])!t.includes(e)&&!n.includes(e)&&delete this.objects[e];this.#o=e&&(t.length||n.length)?{socket:e,states:t,objects:n}:null,e&&s.length&&this.#p(e,s),e&&c.length&&this.#m(e,c),this.#_()}#f(e,t,n){return this.#o?.socket===e&&this.#o[t].includes(n)}#p(e,t){e.subscribeState(t,this.#c).catch(e=>console.warn(`<${this.localName}>: cannot subscribe ${t.join(`, `)}: ${e}`));for(let n of t)e.getState(n).then(t=>{this.#f(e,`states`,n)&&this.states[n]===void 0&&(this.states[n]=t||null,this.#_())}).catch(()=>{}),e.getObject(n).then(t=>{this.#f(e,`states`,n)&&!this.#f(e,`objects`,n)&&(this.objects[n]=t||null,this.#_())}).catch(()=>{})}#m(e,t){e.subscribeObject(t,this.#l).catch(e=>console.warn(`<${this.localName}>: cannot subscribe the objects ${t.join(`, `)}: ${e}`));for(let n of t)e.getObject(n).then(t=>{this.#f(e,`objects`,n)&&(this.objects[n]=t||null,this.#d())}).catch(()=>{})}#h(e,t){e.unsubscribeObject(t,this.#l).catch(()=>{})}#g(){if(this.#o){let{socket:e,states:t,objects:n}=this.#o;t.length&&e.unsubscribeState(t,this.#c),n.length&&this.#h(e,n),this.#o=null}this.states={},this.objects={}}#_(){this.#s||(this.#s=!0,queueMicrotask(()=>{this.#s=!1,this.isConnected&&this.render()}))}};function ce(e,t){let n=typeof e==`string`?e:e.tag;customElements.get(n)||customElements.define(n,t)}var w=Math.PI/180,le=1.9438444924574,T=1852,E=6371e3;function D(e){return(e%360+360)%360}function O(e){let t=D(e);return t>180?t-360:t}function k(e,t,n,r){let i=r*w;return{x:e+n*Math.sin(i),y:t-n*Math.cos(i)}}function ue(e,t,n,r,i,a){let o=+(D(a-i)>180),s=k(e,t,r,i),c=k(e,t,r,a),l=k(e,t,n,a),u=k(e,t,n,i);return`M ${s.x} ${s.y} A ${r} ${r} 0 ${o} 1 ${c.x} ${c.y} L ${l.x} ${l.y} A ${n} ${n} 0 ${o} 0 ${u.x} ${u.y} Z`}var de=class{#e=/* @__PURE__ */ new Map;get(e,t){let n=this.#e.get(e);if(t==null||!Number.isFinite(t))return n??0;if(n===void 0)return this.#e.set(e,t),t;let r=n+O(t-n);return this.#e.set(e,r),r}};function fe(e){if(e==null||e===``)return null;let t=typeof e==`string`?parseFloat(e.replace(`,`,`.`)):Number(e);return Number.isFinite(t)?t:null}function A(e,t,n){if(e==null||!Number.isFinite(e))return`—`;let r=e.toFixed(t);return n?r.replace(`.`,`,`):r}function j(e){return e==null||!Number.isFinite(e)?`---`:(Math.round(D(e))%360).toString().padStart(3,`0`)}function pe(e,t,n,r){let i=(e+n)*.5*w;return{east:(t-r)*w*Math.cos(i)*E,north:(e-n)*w*E}}function M(e,t,n,r){let i=(n-e)*w,a=(r-t)*w,o=Math.sin(i/2)**2+Math.cos(e*w)*Math.cos(n*w)*Math.sin(a/2)**2;return E*2*Math.atan2(Math.sqrt(o),Math.sqrt(1-o))}function N(e,t,n,r){let i=(r-t)*w,a=e*w,o=n*w;return D(Math.atan2(Math.sin(i)*Math.cos(o),Math.cos(a)*Math.sin(o)-Math.sin(a)*Math.cos(o)*Math.cos(i))/w)}function P(e,t,n,r){let i=r/E,a=e*w,o=n*w,s=Math.asin(Math.sin(a)*Math.cos(i)+Math.cos(a)*Math.sin(i)*Math.cos(o)),c=Math.atan2(Math.sin(o)*Math.sin(i)*Math.cos(a),Math.cos(i)-Math.sin(a)*Math.sin(s));return{lat:s/w,lon:(t+c/w+540)%360-180}}function me(e,t,n){let r=M(e.lat,e.lon,n.lat,n.lon)/E,i=(N(e.lat,e.lon,n.lat,n.lon)-N(e.lat,e.lon,t.lat,t.lon))*w;return Math.asin(Math.sin(r)*Math.sin(i))*E}var he=.15;function ge(e){let t=(e.sog??NaN)/le;return Number.isFinite(t)?e.cog===null||!Number.isFinite(e.cog)?t<.25?{east:0,north:0}:null:{east:t*Math.sin(e.cog*w),north:t*Math.cos(e.cog*w)}:null}function _e(e,t){let n=pe(t.lat,e.lon+O(t.lon-e.lon),e.lat,e.lon),r=Math.hypot(n.east,n.north)/T,i=ge(e),a=ge(t);if(!i||!a)return{distance:r,cpa:null,tcpa:null};let o=a.east-i.east,s=a.north-i.north,c=o*o+s*s;if(c<he**2)return{distance:r,cpa:r,tcpa:null};let l=-(n.east*o+n.north*s)/c;return l<=0?{distance:r,cpa:r,tcpa:null}:{distance:r,cpa:Math.hypot(n.east+o*l,n.north+s*l)/T,tcpa:l/60}}function ve(e,t,n,r=0){let i=n/60;return{own:P(e.lat,e.lon,e.cog||0,(e.sog||0)*i*T),other:P(t.lat,t.lon,t.cog||0,(t.sog||0)*(i+r)*T)}}function ye(e,t){let n=Math.sin(Math.max(-85,Math.min(85,e))*w);return{x:(t+180)/360,y:.5-Math.log((1+n)/(1-n))/(4*Math.PI)}}function be(e,t){return{lat:Math.atan(Math.sinh(Math.PI*(1-2*t)))/w,lon:e*360-180}}function xe(e){return e===null||!Number.isFinite(e)?null:Math.min(12,Math.round((Math.max(0,e)/le/.836)**(2/3)))}var Se=40,Ce=2.15;function we(e,t){let n=20+Math.min(Math.max(e||0,0),Se)/Se*4,r=t+Ce*n,i=(e,r)=>`${(e*n).toFixed(2)} ${(-t-r*n).toFixed(2)}`,a=Math.sqrt(1-1/Ce**2),o=Ce-1/Ce;return{path:`M ${i(0,0)} L ${i(a,o)} A ${n} ${n} 0 1 0 ${i(-a,o)} Z`,radius:n,center:r}}var Te=[{x:17,y:3,anchor:`start`},{x:17,y:-17,anchor:`start`},{x:-17,y:3,anchor:`end`},{x:-17,y:-17,anchor:`end`},{x:0,y:16,anchor:`middle`},{x:0,y:-30,anchor:`middle`}];function Ee(e,t){let n=0;for(let t of e)/[\u1100-\uffff]/.test(t)?n+=1:/[\sIijl1.,:;'|!-]/.test(t)?n+=.36:n+=/[a-z]/.test(t)?.57:.71;return n*t}function De(e,t){return e.x<t.x+t.w&&t.x<e.x+e.w&&e.y<t.y+t.h&&t.y<e.y+e.h}function Oe(e,t,n,r=1/0){let i=[];return e.map(e=>{if(!e.always&&i.length>=r)return null;let a=Te.map(({x:t,y:n,anchor:r})=>({x:e.x+t-(r===`start`?0:r===`end`?e.width:e.width/2),y:e.y+n,w:e.width,h:14})),o=[...a.keys()];e.place!==void 0&&a[e.place]&&o.unshift(e.place);let s=o.filter(e=>{let t=a[e];return t.x>=0&&t.y>=0&&t.x+t.w<=n.w&&t.y+t.h<=n.h}),c=s.filter(e=>!i.some(t=>De(a[e],t))),l=c.find(e=>!t.some(t=>De(a[e],t)))??null;return l===null&&e.always&&(l=c[0]??s[0]??0),l!==null&&i.push(a[l]),l})}function F(e,t,n){let r=t===`lat`?e<0?`S`:`N`:e<0?`W`:`E`,i=Math.round(Math.abs(e)*6e4)/1e3,a=Math.floor(i/60),o=A(i-a*60,3,n).padStart(6,`0`);return`${String(a).padStart(t===`lat`?2:3,`0`)}°${o}' ${r}`}var ke=[`aisClassAPositionReport`,`aisClassBPositionReport`,`aisAidsToNavigationAtonReport`,`aisUtcAndDateReport`],Ae=[`aisClassBExtendedPositionReport`,`aisSarAircraftPositionReport`,`aisClassAStaticAndVoyageRelatedData`,`aisClassBStaticDataMsg24PartA`,`aisClassBStaticDataMsg24PartB`],je=6e4,Me=18e5,Ne=180/Math.PI,Pe=[[/^sailing/i,`sail`],[/^pleasure/i,`motor`],[/^passenger/i,`ferry`],[/^(high speed|wing in ground)/i,`fast`],[/^cargo/i,`cargo`],[/^tanker/i,`tanker`],[/^fishing/i,`fishing`],[/^(towing|tug|engaged in|pilot|sar$|port tender|anti-pollution|law|medical)/i,`work`]];function Fe(e){let{type:t=``,length:n=0,beam:r=0}=e,i=Pe.find(([e])=>e.test(t))?.[1]??`other`,a=n>=8&&n<=40&&r>=n*.45;return a&&i===`sail`?`sailCat`:a&&i===`motor`?`motorCat`:i}function Ie(e){return e.includes(`aisAidsToNavigation`)?`AtoN`:e.includes(`SafetyRelatedBroadcast`)||e.includes(`aisSarAircraft`)?`SAR`:e.includes(`aisClassA`)?`A`:e.includes(`aisClassB`)?`B`:`Other`}async function Le(e,t,n){let r=[];for(let i of n){let n=`${t}.${i}.`;try{let t=await e.getObjectViewSystem(`state`,n,`${n}香`);r.push(...Object.keys(t||{}))}catch{}}return r.sort()}function Re(e){if(typeof e==`string`)try{let t=JSON.parse(e);return t&&typeof t==`object`?t:null}catch{return null}return e&&typeof e==`object`?e:null}function I(e){return typeof e==`number`||typeof e==`string`&&e.trim()?Number(e):NaN}function L(e){return typeof e==`string`?e.replace(/@+$/,``).trim():``}var ze=class{targets=/* @__PURE__ */ new Map;details=/* @__PURE__ */ new Map;#e=/* @__PURE__ */ new Map;clear(){this.targets.clear(),this.details.clear(),this.#e.clear()}update(e,t,n,r,i=Date.now()){for(let r of e){let e=t[r];if(!e?.val||this.#e.get(r)===e.ts)continue;this.#e.set(r,e.ts);let a=Re(e.val);if(!a)continue;let o=a.userId,s=typeof o==`number`||typeof o==`string`?String(o):r.split(`.`).pop()||``;if(!s)continue;this.#t(s,a);let c=I(a.latitude),l=I(a.longitude);if(!Number.isFinite(c)||!Number.isFinite(l))continue;let u=I(a.cog??a.courseOverGroundReference),d=I(a.heading??a.trueHeading),f=I(a.sog),p=e.ts||i,m=(this.targets.get(s)?.trail||[]).filter(e=>e.ts>=p-Me),h=m[m.length-1];(!h||Math.abs(h.lat-c)>=5e-5||Math.abs(h.lon-l)>=5e-5||p-h.ts>=1e3)&&m.push({lat:c,lon:l,ts:p});let g=L(a.aisTransceiverInformation);this.targets.set(s,{mmsi:s,lat:c,lon:l,cog:Number.isFinite(u)?D(u*Ne):NaN,heading:Number.isFinite(d)?D(d*Ne):NaN,sog:Number.isFinite(f)?f*le:0,cls:Ie(r),name:L(a.name)||L(a.atonName)||L(a.callsign)||n(r),own:g.startsWith(`Own information`)||g.endsWith(`transmission`),lastSeen:p,trail:m.slice(-60)})}let a=i-2*r*6e4;for(let[e,t]of this.targets)t.lastSeen<a&&this.targets.delete(e)}#t(e,t){let n=this.details.get(e)||{};n.name=L(t.name)||L(t.atonName)||n.name,n.callsign=L(t.callsign)||n.callsign,n.type=L(t.typeOfShip)||n.type,n.destination=L(t.destination)||n.destination;let r=I(t.length),i=I(t.beam);n.length=r>0?r:n.length,n.beam=i>0?i:n.beam;let a=I(t.positionReferenceFromBow),o=I(t.positionReferenceFromStarboard);a>0&&(n.fromBow=a),o>0&&(n.fromStarboard=o),this.details.set(e,n)}};async function Be(e,t){if(navigator.clipboard&&window.isSecureContext)try{return await navigator.clipboard.writeText(e),!0}catch{}let n=t.activeElement,r=document.createElement(`textarea`);r.value=e,r.readOnly=!0,r.style.cssText=`position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px`,t.append(r);try{return r.focus({preventScroll:!0}),r.setSelectionRange(0,e.length),document.execCommand(`copy`)}catch{return!1}finally{r.remove(),n instanceof HTMLElement&&n.focus({preventScroll:!0})}}var R=20037508.342789244,Ve=`https://ows.emodnet-bathymetry.eu/wms`,He={url:(e,t,n)=>`https://tiles.openseamap.org/seamark/${e}/${t}/${n}.png`,minZoom:9,maxZoom:18,attribution:`© OpenSeaMap contributors`},Ue={day:[`#5FA3D6`,`#94C8E8`,`#BFE0F3`,`#DCEEF9`,`#F7FBFE`],night:[`#2F6F9E`,`#215577`,`#183F5A`,`#112E43`,`#0B2030`]};function We(e,t,n){let r=2*R/2**e;return[t*r-R,R-(n+1)*r,(t+1)*r-R,R-n*r].map(e=>e.toFixed(2)).join(`,`)}function Ge(e){return[1,2,4,8].map(t=>Math.round(e*t*10)/10)}var Ke=/* @__PURE__ */ new Map;function qe(e,t){let n=`${e}|${t}`,r=Ke.get(n);if(!r){let i=t?Ue.night:Ue.day,a=`<StyledLayerDescriptor version="1.0.0"><NamedLayer><Name>emodnet:mean</Name><UserStyle><FeatureTypeStyle><Rule><RasterSymbolizer><ColorMap type="intervals">${[...Ge(e).map((e,t)=>({quantity:-e,color:i[t+1]})).reverse(),{quantity:0,color:i[0]}].map(e=>`<ColorMapEntry color="${e.color}" quantity="${e.quantity}"/>`).join(``)}<ColorMapEntry color="#000000" quantity="9000" opacity="0"/></ColorMap></RasterSymbolizer></Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>`,o=new URLSearchParams({service:`WMS`,version:`1.1.1`,request:`GetMap`,layers:`emodnet:mean`,srs:`EPSG:3857`,width:`512`,height:`512`,format:`image/png`,transparent:`true`,interpolations:`bicubic`,SLD_BODY:a}).toString();r={url:(e,t,n)=>`${Ve}?${o}&bbox=${We(e,t,n)}`,minZoom:5,maxZoom:13,attribution:`© EMODnet Bathymetry`},Ke.set(n,r)}return r}async function Je(e,t){let n=ye(e,t),r=(n.x*2-1)*R,i=(1-n.y*2)*R,a=new URLSearchParams({service:`WMS`,version:`1.1.1`,request:`GetFeatureInfo`,layers:`emodnet:mean`,query_layers:`emodnet:mean`,srs:`EPSG:3857`,bbox:[r-50,i-50,r+50,i+50].map(e=>e.toFixed(2)).join(`,`),width:`3`,height:`3`,x:`1`,y:`1`,info_format:`application/json`}),o=await fetch(`${Ve}?${a.toString()}`);if(!o.ok)return null;let s=(await o.json()).features?.[0]?.properties?.Depth;return typeof s==`number`&&Number.isFinite(s)?-s:null}function Ye(e){let t=(e||``).trim(),n=t.includes(`{z}`)&&t.includes(`{x}`)&&(t.includes(`{y}`)||t.includes(`{-y}`));return!/^(https?:\/\/[^/{}]+\/|\/)/i.test(t)||!(n||t.includes(`{bbox}`))?null:{url:(e,n,r)=>t.replaceAll(`{z}`,String(e)).replaceAll(`{x}`,String(n)).replaceAll(`{y}`,String(r)).replaceAll(`{-y}`,String(2**e-1-r)).replaceAll(`{bbox}`,We(e,n,r)),maxZoom:18,attribution:t.startsWith(`/`)?``:new URL(t).host}}var Xe={water:`#D6EAF6`,ink:`#14222E`,halo:`#FFFFFF`,boat:`#12305A`,cog:`#0B62C4`,route:`#C2006E`,ais:`#1E7B34`,aton:`#7A2BB8`,seen:`#00798C`,rings:`#33475A`,speeds:[`#E08A1E`,`#BF6712`,`#96490D`,`#6B300A`,`#421A05`]},Ze={water:`#0B1A26`,ink:`#D5DEE6`,halo:`#05090D`,boat:`#5AA2FF`,cog:`#5AA2FF`,route:`#FF5FB4`,ais:`#57C776`,aton:`#C48BF0`,seen:`#4FD0E0`,rings:`#8CA0B3`,speeds:[`#7A4A12`,`#B06C16`,`#E0962A`,`#FFC766`,`#FFF0CC`]},z=`#E5261F`,Qe=`#FFB454`,$e=`#FFCB54`,et=`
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
/* the wind turns; a new direction before the end goes on from where it is */
.wind-turn { transition: transform 1s ease-out; }
@media (prefers-reduced-motion: reduce) {
    .risk, .searching { animation: none; }
    .wind-turn { transition: none; }
}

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
.menu hr { height: 1px; margin: 6px 0; border: 0; background: #2A3A47; }
.hours { display: flex; gap: 4px; margin: 0 0 6px 28px; }
.hours button {
    flex: 1;
    min-height: 32px;
    padding: 0 7px;
    border: 0;
    border-radius: 6px;
    background: #22313D;
    color: inherit;
    font: inherit;
    font-size: 12px;
    white-space: nowrap;
    cursor: pointer;
}
.hours button.on { background: #E9EFF4; color: #0B1218; }
/* below the buttons of the maps, not below a checkbox */
.hours.sources { margin: 0 0 6px; }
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
    background: ${z};
    color: #fff;
    font-size: 14px;
    font-weight: 600;
    text-align: center;
}
.alarms div.quiet { background: rgba(11, 18, 24, 0.86); }
.alarms div.quiet.substitute { color: ${Qe}; font-size: 12px; padding: 4px 10px; }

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
.card > small { display: block; margin-top: 6px; color: #93A7B8; font-size: 11px; }
.chart.planning > svg { cursor: crosshair; }
.searching { animation: risk 1.2s ease-in-out infinite; }
.planner { max-height: calc(100% - 34px); overflow-y: auto; }
.planner p { margin: 6px 0 0; color: #C9D6E0; }
.planner p.bad { color: #FF7A73; }
.planner > button.bad {
    display: block;
    width: 100%;
    min-height: 34px;
    margin-top: 6px;
    padding: 4px 10px;
    border: 1px solid #FF7A73;
    border-radius: 6px;
    background: transparent;
    color: #FF9A94;
    font: inherit;
    font-weight: 600;
    text-align: left;
    cursor: pointer;
}
.planner footer { display: flex; gap: 6px; margin-top: 10px; }
.planner footer + footer { margin-top: 6px; }
.planner .choice button,
.planner .offer button {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    min-height: 34px;
    margin-top: 6px;
    padding: 4px 10px;
    border: 1px solid #3A4E5E;
    border-radius: 6px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
}
.planner .choice button:hover,
.planner .offer button:hover { background: #22313D; }
.planner .choice button span,
.planner .offer button span { color: #93A7B8; white-space: nowrap; }
.planner .offer button { align-items: center; margin-top: 10px; }
.planner .offer b { flex: 1 1 auto; font-weight: 600; }
.planner .offer svg { flex: none; width: 20px; height: 20px; fill: currentColor; }
.planner footer button {
    flex: 1 1 0;
    min-width: 0;
    min-height: 50px;
    padding: 5px 2px 4px;
    border: 0;
    border-radius: 6px;
    background: #22313D;
    color: inherit;
    font: inherit;
    font-size: 11px;
    line-height: 1.2;
    cursor: pointer;
}
.planner footer button:hover { background: #2E404E; }
.planner footer button:disabled { opacity: 0.4; cursor: default; }
.planner footer svg { display: block; width: 20px; height: 20px; margin: 0 auto 2px; fill: currentColor; }
/* with a picture the card may be higher than a small chart */
.card.pictured { max-height: calc(100% - 34px); overflow-y: auto; }
.card.large { width: min(440px, calc(100% - 76px)); }
.card .photo {
    position: relative;
    display: block;
    width: 100%;
    aspect-ratio: 4 / 3;
    margin: 0 0 8px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    overflow: hidden;
    background: #22313D;
    color: inherit;
    font: inherit;
    cursor: pointer;
}
.card .photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.card .photo span {
    position: absolute;
    left: 0;
    bottom: 0;
    padding: 1px 6px;
    border-radius: 0 6px 0 0;
    background: rgba(11, 18, 24, 0.78);
    font-size: 11px;
}
/* beside the short values: the names left, the values right, the picture between them */
.card dl.shot { grid-template-columns: auto minmax(0, 1fr) auto; }
.card dl.shot dt { grid-column: 1; }
.card dl.shot dd { grid-column: 2 / 4; }
.card dl.shot dd.short { grid-column: 3; }
.card .photo.beside { grid-column: 2; height: 100%; min-height: 84px; margin: 0; aspect-ratio: auto; }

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
/* the colors of the track, above the scale */
.speeds {
    position: absolute;
    left: 10px;
    bottom: 24px;
    display: flex;
    align-items: end;
    padding: 3px 5px;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.72);
    font-size: 11px;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    pointer-events: none;
}
.speeds span { min-width: 25px; }
.speeds i { display: block; height: 5px; margin-bottom: 2px; }
.speeds .mark { display: flex; align-items: end; gap: 5px; margin-left: 12px; }
.speeds b { width: 2px; height: 13px; background: currentColor; }
.night .speeds { background: rgba(5, 9, 13, 0.72); }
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
.values .substitute { color: ${Qe}; margin-right: 0.12em; }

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
.depth.bad { background: ${z}; }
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
/* no autopilot: nothing to switch */
.tabs.title {
    justify-content: space-between;
    align-items: baseline;
    font-size: max(11px, calc(var(--u) * 4.1));
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #AFC5D6;
}
.tabs.title small { letter-spacing: 0; text-transform: none; }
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
    -webkit-tap-highlight-color: transparent;
}
button.face { cursor: pointer; }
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
/* the buttons of the autopilot: its mode, below it the course */
.steer { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(4, 1fr); gap: calc(var(--u) * 1.5); }
.steer button {
    min-width: 0;
    min-height: max(38px, calc(var(--u) * 13));
    padding: 0;
    border: 1px solid #5F86A3;
    border-radius: calc(var(--u) * 2.7);
    background: #203649;
    color: #F4F9FF;
    font: inherit;
    font-size: max(15px, calc(var(--u) * 6.4));
    font-weight: 700;
    cursor: pointer;
    /* two quick touches are two degrees, no zoom */
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
}
/* without a route there is room for wet fingers */
.values:not(.routed) .steer button { min-height: max(44px, calc(var(--u) * 16)); }
.modes { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(3, 1fr); gap: inherit; }
.steer .modes button {
    border-color: var(--mode);
    background: transparent;
    font-size: max(12px, calc(var(--u) * 4.8));
    overflow: hidden;
    text-overflow: ellipsis;
}
.steer .modes button[aria-pressed='true'] { background: var(--mode); color: #fff; }
.steer .modes button:nth-child(3)[aria-pressed='true'] { color: #07131D; }
.steer .modes button.pending { animation: pending 700ms ease-in-out infinite alternate; }
@keyframes pending { to { background: var(--mode); } }
.steer button:hover { background: #2B4A63; }
.steer button:active { background: #5AA2FF; border-color: #5AA2FF; color: #07131D; }
.steer button:focus-visible { outline: 2px solid #5AA2FF; outline-offset: 2px; }
.steer button:disabled { border-color: #2B4153; background: transparent; color: #6E8496; cursor: default; }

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
.compact .extra, .compact .face, .compact .spark, .compact h2, .compact .tabs, .compact .steer { display: none; }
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
    .panel, .compact .panel { width: 100%; max-height: 47cqh; }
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
/* a low chart: the buttons of the autopilot matter more than the wind, which stands at the boat as well */
@container (min-width: 421px) and (min-height: 301px) and (max-height: 700px) and (min-aspect-ratio: 1/1) {
    .routed .pilot .bl, .routed .pilot .bm, .routed .pilot .br { display: none; }
}
@container (min-width: 421px) and (min-height: 301px) and (max-height: 600px) and (min-aspect-ratio: 1/1) {
    .routed:has(.pilot) .position { display: none; }
    .values:not(.routed) .steer button { min-height: 38px; }
}
@container (max-width: 600px) and (min-height: 501px) and (max-aspect-ratio: 1/1) {
    .pilot .bl, .pilot .bm, .pilot .br { display: none; }
    .values:not(.routed) .steer button { min-height: 40px; }
}
/* the copyright takes three lines */
@container (max-width: 480px) {
    .tools.bottom { bottom: 46px; }
    .card.pictured { bottom: 60px; max-height: calc(100% - 70px); }
    /* one plans on the chart: the card must not hide it */
    .planner { bottom: 44px; max-height: calc(100% - 54px); padding: 8px 10px; }
    .planner header { margin-bottom: 2px; }
    .planner footer, .planner footer + footer { margin-top: 6px; }
    .planner footer button { min-height: 38px; padding: 4px; }
    .planner footer svg { margin: 0 auto; }
    .planner footer span, .planner.routed > small { display: none; }
}
/* no room for its button; it is there in full screen */
@container (max-height: 430px) {
    .tool.route, .speeds { display: none; }
}
/* a small tile: only what matters most; the copyright of the maps is in the menu of the layers */
@container ((max-width: 420px) and (max-height: 500px)) or (max-height: 300px) {
    .extra, .values .position, .values header, .values .spark, .face, .tabs, .steer, .copyright .long, .rose, .tool.night, .tool.route, .speeds { display: none; }
    .values .gauge.gauge.gauge { grid-template-columns: 1fr 1fr; grid-template-rows: auto; }
    .values .gauge.gauge .reading { grid-area: auto; display: block; justify-self: start; text-align: left; }
    .values .pilot.gauge .tl { display: none; }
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
`,B={copy:`M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z`,check:`M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z`,boat:`M11 3 4 15h7V3zm2 1v11h7L13 4zM3 17l1.5 3h15l1.5-3H3z`,plus:`M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z`,minus:`M19,13H5V11H19V13Z`,center:`M12,8A4,4 0 0,1 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12A4,4 0 0,1 12,8M3.05,13H1V11H3.05C3.5,6.83 6.83,3.5 11,3.05V1H13V3.05C17.17,3.5 20.5,6.83 20.95,11H23V13H20.95C20.5,17.17 17.17,20.5 13,20.95V23H11V20.95C6.83,20.5 3.5,17.17 3.05,13M12,5A7,7 0 0,0 5,12A7,7 0 0,0 12,19A7,7 0 0,0 19,12A7,7 0 0,0 12,5Z`,layers:`M12,16L19.36,10.27L21,9L12,2L3,9L4.63,10.27M12,18.54L4.62,12.81L3,14.07L12,21.07L21,14.07L19.37,12.8L12,18.54Z`,night:`M17.75,4.09L15.22,6.03L16.13,9.09L13.5,7.28L10.87,9.09L11.78,6.03L9.25,4.09L12.44,4L13.5,1L14.56,4L17.75,4.09M21.25,11L19.61,12.25L20.2,14.23L18.5,13.06L16.8,14.23L17.39,12.25L15.75,11L17.81,10.95L18.5,9L19.19,10.95L21.25,11M18.97,15.95C19.8,15.87 20.69,17.05 20.16,17.8C19.84,18.25 19.5,18.67 19.08,19.07C15.17,23 8.84,23 4.94,19.07C1.03,15.17 1.03,8.83 4.94,4.93C5.34,4.53 5.76,4.17 6.21,3.85C6.96,3.32 8.14,4.21 8.06,5.04C7.79,7.9 8.75,10.87 10.95,13.06C13.14,15.26 16.1,16.22 18.97,15.95Z`,route:`M18,15A3,3 0 0,1 21,18A3,3 0 0,1 18,21C16.69,21 15.58,20.17 15.17,19H14V17H15.17C15.58,15.83 16.69,15 18,15M18,17A1,1 0 0,0 17,18A1,1 0 0,0 18,19A1,1 0 0,0 19,18A1,1 0 0,0 18,17M18,8A1.43,1.43 0 0,0 19.43,6.57C19.43,5.78 18.79,5.14 18,5.14C17.21,5.14 16.57,5.78 16.57,6.57A1.43,1.43 0 0,0 18,8M18,2.57A4,4 0 0,1 22,6.57C22,9.56 18,14 18,14C18,14 14,9.56 14,6.57A4,4 0 0,1 18,2.57M8.83,17H10V19H8.83C8.42,20.17 7.31,21 6,21A3,3 0 0,1 3,18C3,16.69 3.83,15.58 5,15.17V14H7V15.17C7.85,15.47 8.53,16.15 8.83,17M6,17A1,1 0 0,0 5,18A1,1 0 0,0 6,19A1,1 0 0,0 7,18A1,1 0 0,0 6,17M6,3A3,3 0 0,1 9,6C9,7.31 8.17,8.42 7,8.83V10H5V8.83C3.83,8.42 3,7.31 3,6A3,3 0 0,1 6,3M6,5A1,1 0 0,0 5,6A1,1 0 0,0 6,7A1,1 0 0,0 7,6A1,1 0 0,0 6,5M11,19V17H13V19H11M7,13H5V11H7V13Z`,straight:`M5,15A4,4 0 0,1 7.4,15.8L15.8,7.4A4,4 0 1,1 18.2,8.9L17.2,8.8L8.8,17.2A4,4 0 1,1 5,15M5,17A2,2 0 1,0 5,21A2,2 0 0,0 5,17Z`,take:`M12,2C15.31,2 18,4.66 18,7.95C18,12.41 12,19 12,19C12,19 6,12.41 6,7.95C6,4.66 8.69,2 12,2M12,6A2,2 0 0,0 10,8A2,2 0 0,0 12,10A2,2 0 0,0 14,8A2,2 0 0,0 12,6M20,19C20,21.21 16.42,23 12,23C7.58,23 4,21.21 4,19C4,17.71 5.22,16.56 7.11,15.83L7.75,16.74C6.67,17.19 6,17.81 6,18.5C6,19.88 8.69,21 12,21C15.31,21 18,19.88 18,18.5C18,17.81 17.33,17.19 16.25,16.74L16.89,15.83C18.78,16.56 20,17.71 20,19Z`,open:`M19,20H4C2.89,20 2,19.1 2,18V6C2,4.89 2.89,4 4,4H10L12,6H19A2,2 0 0,1 21,8H21L4,8V18L6.14,10H23.21L20.93,18.5C20.7,19.37 19.92,20 19,20Z`,save:`M5,20H19V18H5M19,9H15V3H9V9H5L12,16L19,9Z`,undo:`M12.5,8C9.85,8 7.45,9 5.6,10.6L2,7V16H11L7.38,12.38C8.77,11.22 10.54,10.5 12.5,10.5C16.04,10.5 19.05,12.81 20.1,16L22.47,15.22C21.08,11.03 17.15,8 12.5,8Z`,reverse:`M21,9L17,5V8H10V10H17V13M7,11L3,15L7,19V16H14V14H7V11Z`,trash:`M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z`,fullscreen:`M5,5H10V7H7V10H5V5M14,5H19V10H17V7H14V5M17,14H19V19H14V17H17V14M10,17V19H5V14H7V17H10Z`},tt=156543.03392,nt={dark:{url:(e,t,n)=>`https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${e}/${n}/${t}`,maxZoom:16,attribution:`© Esri, HERE, Garmin, © OpenStreetMap contributors`},street:{url:(e,t,n)=>`https://tile.openstreetmap.org/${e}/${t}/${n}.png`,maxZoom:19,attribution:`© OpenStreetMap contributors`},satellite:{url:(e,t,n)=>`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${e}/${n}/${t}`,maxZoom:19,attribution:`© Esri`}};function rt(e){let{source:n,lat:r,lon:i,cx:a,cy:o,metersPerUnit:s}=e,c=e.tileUnits||400;if(!Number.isFinite(r)||!Number.isFinite(i)||!(s>0)||Math.abs(r)>85)return null;let l=Math.cos(r*w),u=Math.floor(Math.log2(256*tt*l/(s*c)));if(n.minZoom&&u<n.minZoom)return null;u=Math.max(1,Math.min(n.maxZoom,u));let d=2**u,f=tt*l/d/s,p=256*f,m=ye(r,i),h=m.x*256*d,g=m.y*256*d,_=e=>Math.floor((h+(e-a)/f)/256),v=e=>Math.floor((g+(e-o)/f)/256),y=[];for(let r=Math.max(0,v(e.y0));r<=Math.min(d-1,v(e.y1));r++)for(let i=_(e.x0);i<=_(e.x1);i++){let s=a+(i*256-h)*f,c=o+(r*256-g)*f;if(e.radius){let t=Math.max(s,Math.min(a,s+p)),n=Math.max(c,Math.min(o,c+p));if((t-a)**2+(n-o)**2>e.radius**2)continue}let l=(i%d+d)%d,m=n.url(u,l,r);m&&y.push(/* @__PURE__ */ t(`image`,{href:m,x:s,y:c,width:p+.6,height:p+.6,preserveAspectRatio:`none`},`${u}/${l}/${r}/${i}`))}return/* @__PURE__ */ t(`g`,{className:`tiles`,children:y})}function it(e,t,n){let r=Math.sin(n*w),i=Math.cos(n*w);return{x:e*i-t*r,y:e*r+t*i}}function at(e,t,n,r,i,a){let o=e/2,s=a?t*.66:t/2,c=r*T/(Math.min(e,t)/2),l=256*tt*Math.cos(n.lat*w)/c,u=ye(n.lat,n.lon);return{w:e,h:t,cx:o,cy:s,center:n,metersPerPx:c,rotation:i,courseUp:a,toScreen:e=>{let t=ye(e.lat,e.lon),n=it(((t.x-u.x+1.5)%1-.5)*l,(t.y-u.y)*l,i);return{x:o+n.x,y:s+n.y}},toEarth:e=>{let t=it(e.x-o,e.y-s,-i),n=be(u.x+t.x/l,u.y+t.y/l);return{lat:n.lat,lon:(n.lon+540)%360-180}}}}var ot=[.01,.02,.05,.1,.2,.5,1,2,5,10,20,50,100,200];function st(e){return[...ot].reverse().find(t=>t<=e)??ot[0]}function V(e,t){return e===null||!Number.isFinite(e)?`—`:e<.1?`${Math.round(e*T)} m`:`${A(e,e<10?2:+(e<100),t)} NM`}function H(e){if(e===null||!Number.isFinite(e)||e>=6e3)return`—`;let t=Math.round(e);return t<60?`${t} min`:`${Math.floor(t/60)} h ${String(t%60).padStart(2,`0`)} min`}function ct(e){return e.map(e=>`${e.x.toFixed(1)},${e.y.toFixed(1)}`).join(` `)}var lt={layers:`Map layers`,ownChart:`Own chart`,depths:`Depths`,seamarks:`Sea marks`,aisTargets:`AIS targets`,boatsWithoutAis:`Boats without AIS`,boatWithoutAis:`Boat without AIS`,possible:`Possible`,lastSeen:`Last seen`,estimated:`Position estimated from the camera picture`,placeOfAis:`Place according to AIS, boat not recognized`,enlarge:`Enlarge the picture`,route:`Route`,track:`Track`,rangeRings:`Range rings`,night:`Night colors`,fullscreen:`Full screen`,centerBoat:`Follow the boat`,close:`Close`,noData:`No NMEA data`,shallow:`Shallow water`,collision:`Risk of collision`,shipType:`Type`,shipSize:`Size`,destination:`Destination`,bearing:`Bearing`,timeAtSog:`Time at SOG`,chartDepth:`Depth on the chart`,land:`Land`,waterDepth:`Depth`,wind:`Wind`,autopilot:`Autopilot`,rudder:`Rudder`,noReading:`No reading`,compact:`Compact`,details:`Details`,waypoint:`Waypoint`,position:`Position`,copyPosition:`Copy the position`,copied:`Copied`,notCopied:`Not copied`,notConfirmed:`The autopilot does not confirm`,substitutes:`Substitute values`,notForNavigation:`Not for navigation`,planRoute:`Plan a route`,planHint:`Tap on the water to set waypoints. The adapter finds the way between them where it is deep enough. Drag a point to move it, drag the line to add one.`,routeLength:`Length`,duration:`Duration`,shallowest:`Shallowest place`,neededDepth:`Needed depth`,searching:`Looking for the way…`,noDeepWay:`No way with enough water`,overLand:`Leads over land`,tooShallow:`Too shallow`,depthUnknown:`Depth unknown`,noDepths:`The depths could not be loaded. The route is a straight line.`,harborPart:`Dashed: in the harbor the depths are not detailed enough.`,planNote:`Planning aid only. The depths are a grid of 100 m: narrow spits, piers and bridges are missing, as well as tides, restricted areas and traffic lanes. Check the official chart.`,undo:`Undo`,reverse:`Reverse`,straightLine:`Straight line`,findWay:`Find the way`,detour:`Long detour. Is there a canal? Tap here, then “Straight line”`,deletePoint:`Delete point {n}`,deleteAll:`Delete all`,recordTrack:`Record the track`,passed:`Passed`,speed:`Speed`,takeRoute:`Take over the route of the plotter`,openGpx:`Open GPX`,saveGpx:`Save as GPX`,gpxNoRoute:`The file contains no route`,tooManyPoints:`The route has more than {n} points`,whichRoute:`Which route?`,points:`{n} points`},ut={en:lt,de:{layers:`Kartenebenen`,ownChart:`Eigene Karte`,depths:`Tiefen`,seamarks:`Seezeichen`,aisTargets:`AIS-Ziele`,boatsWithoutAis:`Boote ohne AIS`,boatWithoutAis:`Boot ohne AIS`,possible:`Möglich`,lastSeen:`Zuletzt gesehen`,estimated:`Position aus dem Kamerabild geschätzt`,placeOfAis:`Stelle laut AIS, Boot nicht erkannt`,enlarge:`Bild vergrößern`,route:`Route`,track:`Gefahrener Weg`,rangeRings:`Entfernungsringe`,night:`Nachtfarben`,fullscreen:`Vollbild`,centerBoat:`Boot verfolgen`,close:`Schließen`,noData:`Keine NMEA-Daten`,shallow:`Flachwasser`,collision:`Kollisionsgefahr`,shipType:`Typ`,shipSize:`Größe`,destination:`Ziel`,bearing:`Peilung`,timeAtSog:`Zeit bei SOG`,chartDepth:`Kartentiefe`,land:`Land`,waterDepth:`Tiefe`,wind:`Wind`,autopilot:`Autopilot`,rudder:`Ruder`,noReading:`Kein Messwert`,compact:`Kompakt`,details:`Details`,waypoint:`Wegpunkt`,position:`Position`,copyPosition:`Position kopieren`,copied:`Kopiert`,notCopied:`Nicht kopiert`,notConfirmed:`Der Autopilot bestätigt nicht`,substitutes:`Ersatzwerte`,notForNavigation:`Nicht zur Navigation`,planRoute:`Route planen`,planHint:`Tippen Sie auf das Wasser, um Wegpunkte zu setzen. Der Adapter sucht dazwischen den Weg, auf dem es tief genug ist. Ziehen Sie an einem Punkt, um ihn zu verschieben, oder an der Linie, um einen einzufügen.`,routeLength:`Länge`,duration:`Dauer`,shallowest:`Flachste Stelle`,neededDepth:`Nötige Tiefe`,searching:`Weg wird gesucht…`,noDeepWay:`Kein Weg mit genug Wasser`,overLand:`Führt über Land`,tooShallow:`Zu flach`,depthUnknown:`Tiefe unbekannt`,noDepths:`Die Tiefen konnten nicht geladen werden. Die Route ist eine gerade Linie.`,harborPart:`Gestrichelt: Im Hafen sind die Tiefen nicht genau genug.`,planNote:`Nur eine Planungshilfe. Die Tiefen sind ein Raster von 100 m: Schmale Landzungen, Molen und Brücken fehlen, ebenso Gezeiten, Sperrgebiete und Verkehrstrennung. In der amtlichen Seekarte prüfen.`,undo:`Rückgängig`,reverse:`Umkehren`,straightLine:`Gerade Linie`,findWay:`Weg suchen`,detour:`Großer Umweg. Gibt es einen Kanal? Hier tippen, dann „Gerade Linie“`,deletePoint:`Punkt {n} löschen`,deleteAll:`Alle löschen`,recordTrack:`Weg aufzeichnen`,passed:`Hier um`,speed:`Geschwindigkeit`,takeRoute:`Route des Plotters übernehmen`,openGpx:`GPX öffnen`,saveGpx:`Als GPX speichern`,gpxNoRoute:`Die Datei enthält keine Route`,tooManyPoints:`Die Route hat mehr als {n} Punkte`,whichRoute:`Welche Route?`,points:`{n} Punkte`},ru:{layers:`Слои карты`,ownChart:`Своя карта`,depths:`Глубины`,seamarks:`Навигационные знаки`,aisTargets:`Цели AIS`,boatsWithoutAis:`Лодки без AIS`,boatWithoutAis:`Лодка без AIS`,possible:`Возможно`,lastSeen:`Замечена`,estimated:`Положение оценено по изображению камеры`,placeOfAis:`Место по данным AIS, лодка не распознана`,enlarge:`Увеличить изображение`,route:`Маршрут`,track:`Пройденный путь`,rangeRings:`Кольца дальности`,night:`Ночные цвета`,fullscreen:`Полный экран`,centerBoat:`Следовать за судном`,close:`Закрыть`,noData:`Нет данных NMEA`,shallow:`Мелководье`,collision:`Опасность столкновения`,shipType:`Тип`,shipSize:`Размер`,destination:`Назначение`,bearing:`Пеленг`,timeAtSog:`Время при SOG`,chartDepth:`Глубина на карте`,land:`Суша`,waterDepth:`Глубина`,wind:`Ветер`,autopilot:`Автопилот`,rudder:`Руль`,noReading:`Нет данных`,compact:`Компактно`,details:`Подробно`,waypoint:`Путевая точка`,position:`Позиция`,copyPosition:`Скопировать координаты`,copied:`Скопировано`,notCopied:`Не скопировано`,notConfirmed:`Автопилот не подтверждает`,substitutes:`Замещающие значения`,notForNavigation:`Не для навигации`,planRoute:`Проложить маршрут`,planHint:`Нажмите на воду, чтобы поставить путевые точки. Адаптер найдёт между ними путь с достаточной глубиной. Потяните точку, чтобы передвинуть её, или линию, чтобы добавить новую.`,routeLength:`Длина`,duration:`Время в пути`,shallowest:`Самое мелкое место`,neededDepth:`Нужная глубина`,searching:`Поиск пути…`,noDeepWay:`Нет пути с достаточной глубиной`,overLand:`Проходит по суше`,tooShallow:`Слишком мелко`,depthUnknown:`Глубина неизвестна`,noDepths:`Не удалось загрузить глубины. Маршрут показан прямой линией.`,harborPart:`Пунктир: в гавани данные о глубинах недостаточно точны.`,planNote:`Только для планирования. Сетка глубин 100 м: узких кос, молов и мостов в ней нет, как и приливов, запретных зон и систем разделения движения. Проверяйте по официальной карте.`,undo:`Отменить`,reverse:`Обратно`,straightLine:`Прямая линия`,findWay:`Искать путь`,detour:`Большой крюк. Есть канал? Нажмите здесь, затем «Прямая линия»`,deletePoint:`Удалить точку {n}`,deleteAll:`Удалить всё`,recordTrack:`Записывать путь`,passed:`Здесь в`,speed:`Скорость`,takeRoute:`Взять маршрут плоттера`,openGpx:`Открыть GPX`,saveGpx:`Сохранить как GPX`,gpxNoRoute:`В файле нет маршрута`,tooManyPoints:`В маршруте больше {n} точек`,whichRoute:`Какой маршрут?`,points:`Точек: {n}`},pt:{layers:`Camadas do mapa`,ownChart:`Carta própria`,depths:`Profundidades`,seamarks:`Sinais marítimos`,aisTargets:`Alvos AIS`,boatsWithoutAis:`Barcos sem AIS`,boatWithoutAis:`Barco sem AIS`,possible:`Possível`,lastSeen:`Visto por último`,estimated:`Posição estimada a partir da imagem da câmara`,placeOfAis:`Local segundo o AIS, barco não reconhecido`,enlarge:`Ampliar a imagem`,route:`Rota`,track:`Rasto`,rangeRings:`Anéis de distância`,night:`Cores noturnas`,fullscreen:`Ecrã inteiro`,centerBoat:`Seguir o barco`,close:`Fechar`,noData:`Sem dados NMEA`,shallow:`Águas rasas`,collision:`Risco de colisão`,shipType:`Tipo`,shipSize:`Tamanho`,destination:`Destino`,bearing:`Marcação`,timeAtSog:`Tempo a SOG`,chartDepth:`Profundidade na carta`,land:`Terra`,waterDepth:`Profundidade`,wind:`Vento`,autopilot:`Piloto`,rudder:`Leme`,noReading:`Sem leitura`,compact:`Compacto`,details:`Detalhes`,waypoint:`Ponto de passagem`,position:`Posição`,copyPosition:`Copiar a posição`,copied:`Copiado`,notCopied:`Não copiado`,notConfirmed:`O piloto automático não confirma`,substitutes:`Valores de substituição`,notForNavigation:`Não usar para navegação`,planRoute:`Planear uma rota`,planHint:`Toque na água para colocar pontos. O adaptador procura entre eles o caminho com profundidade suficiente. Arraste um ponto para o mover ou a linha para acrescentar um.`,routeLength:`Comprimento`,duration:`Duração`,shallowest:`Ponto menos fundo`,neededDepth:`Profundidade necessária`,searching:`A procurar o caminho…`,noDeepWay:`Nenhum caminho com água suficiente`,overLand:`Passa por terra`,tooShallow:`Pouco fundo`,depthUnknown:`Profundidade desconhecida`,noDepths:`Não foi possível carregar as profundidades. A rota é uma linha reta.`,harborPart:`Tracejado: no porto as profundidades não são precisas.`,planNote:`Apenas uma ajuda. As profundidades são uma grelha de 100 m: faltam línguas de terra estreitas, molhes e pontes, assim como marés, áreas restritas e separação de tráfego. Verifique na carta oficial.`,undo:`Anular`,reverse:`Inverter`,straightLine:`Linha reta`,findWay:`Procurar caminho`,detour:`Grande desvio. Há um canal? Toque aqui e depois em “Linha reta”`,deletePoint:`Apagar ponto {n}`,deleteAll:`Apagar tudo`,recordTrack:`Gravar o rasto`,passed:`Aqui às`,speed:`Velocidade`,takeRoute:`Usar a rota do plotter`,openGpx:`Abrir GPX`,saveGpx:`Guardar como GPX`,gpxNoRoute:`O ficheiro não contém nenhuma rota`,tooManyPoints:`A rota tem mais de {n} pontos`,whichRoute:`Qual rota?`,points:`{n} pontos`},nl:{layers:`Kaartlagen`,ownChart:`Eigen kaart`,depths:`Dieptes`,seamarks:`Zeetekens`,aisTargets:`AIS-doelen`,boatsWithoutAis:`Boten zonder AIS`,boatWithoutAis:`Boot zonder AIS`,possible:`Mogelijk`,lastSeen:`Laatst gezien`,estimated:`Positie geschat uit het camerabeeld`,placeOfAis:`Plaats volgens AIS, boot niet herkend`,enlarge:`Afbeelding vergroten`,route:`Route`,track:`Gevaren spoor`,rangeRings:`Afstandsringen`,night:`Nachtkleuren`,fullscreen:`Volledig scherm`,centerBoat:`Boot volgen`,close:`Sluiten`,noData:`Geen NMEA-gegevens`,shallow:`Ondiep water`,collision:`Aanvaringsgevaar`,shipType:`Type`,shipSize:`Grootte`,destination:`Bestemming`,bearing:`Peiling`,timeAtSog:`Tijd bij SOG`,chartDepth:`Kaartdiepte`,land:`Land`,waterDepth:`Diepte`,wind:`Wind`,autopilot:`Autopilot`,rudder:`Roer`,noReading:`Geen meetwaarde`,compact:`Compact`,details:`Details`,waypoint:`Waypoint`,position:`Positie`,copyPosition:`Positie kopiëren`,copied:`Gekopieerd`,notCopied:`Niet gekopieerd`,notConfirmed:`De stuurautomaat bevestigt niet`,substitutes:`Vervangende waarden`,notForNavigation:`Niet voor navigatie`,planRoute:`Route plannen`,planHint:`Tik op het water om waypoints te plaatsen. De adapter zoekt daartussen de weg waar het diep genoeg is. Sleep een punt om het te verplaatsen of de lijn om er een toe te voegen.`,routeLength:`Lengte`,duration:`Duur`,shallowest:`Ondiepste plek`,neededDepth:`Benodigde diepte`,searching:`Weg wordt gezocht…`,noDeepWay:`Geen weg met genoeg water`,overLand:`Gaat over land`,tooShallow:`Te ondiep`,depthUnknown:`Diepte onbekend`,noDepths:`De diepten konden niet worden geladen. De route is een rechte lijn.`,harborPart:`Gestippeld: in de haven zijn de diepten niet nauwkeurig genoeg.`,planNote:`Alleen een hulpmiddel. De diepten zijn een raster van 100 m: smalle landtongen, pieren en bruggen ontbreken, net als getij, verboden gebieden en verkeersscheiding. Controleer de officiële kaart.`,undo:`Ongedaan`,reverse:`Omkeren`,straightLine:`Rechte lijn`,findWay:`Weg zoeken`,detour:`Grote omweg. Is er een kanaal? Tik hier, dan op “Rechte lijn”`,deletePoint:`Punt {n} verwijderen`,deleteAll:`Alles wissen`,recordTrack:`Spoor opnemen`,passed:`Hier om`,speed:`Snelheid`,takeRoute:`Route van de plotter overnemen`,openGpx:`GPX openen`,saveGpx:`Opslaan als GPX`,gpxNoRoute:`Het bestand bevat geen route`,tooManyPoints:`De route heeft meer dan {n} punten`,whichRoute:`Welke route?`,points:`{n} punten`},fr:{layers:`Couches de la carte`,ownChart:`Carte propre`,depths:`Profondeurs`,seamarks:`Balises`,aisTargets:`Cibles AIS`,boatsWithoutAis:`Bateaux sans AIS`,boatWithoutAis:`Bateau sans AIS`,possible:`Possible`,lastSeen:`Vu à`,estimated:`Position estimée d’après l’image de la caméra`,placeOfAis:`Lieu selon l’AIS, bateau non reconnu`,enlarge:`Agrandir l’image`,route:`Route`,track:`Trace`,rangeRings:`Cercles de distance`,night:`Couleurs de nuit`,fullscreen:`Plein écran`,centerBoat:`Suivre le bateau`,close:`Fermer`,noData:`Pas de données NMEA`,shallow:`Eau peu profonde`,collision:`Risque de collision`,shipType:`Type`,shipSize:`Taille`,destination:`Destination`,bearing:`Relèvement`,timeAtSog:`Temps à SOG`,chartDepth:`Profondeur sur la carte`,land:`Terre`,waterDepth:`Profondeur`,wind:`Vent`,autopilot:`Pilote`,rudder:`Barre`,noReading:`Aucune mesure`,compact:`Compact`,details:`Détails`,waypoint:`Point de route`,position:`Position`,copyPosition:`Copier la position`,copied:`Copié`,notCopied:`Non copié`,notConfirmed:`Le pilote automatique ne confirme pas`,substitutes:`Valeurs de remplacement`,notForNavigation:`Ne pas utiliser pour la navigation`,planRoute:`Planifier une route`,planHint:`Touchez l'eau pour placer des points de route. L'adaptateur cherche entre eux le chemin assez profond. Faites glisser un point pour le déplacer ou la ligne pour en ajouter un.`,routeLength:`Longueur`,duration:`Durée`,shallowest:`Point le moins profond`,neededDepth:`Profondeur nécessaire`,searching:`Recherche du chemin…`,noDeepWay:`Aucun chemin avec assez d'eau`,overLand:`Passe sur la terre`,tooShallow:`Pas assez profond`,depthUnknown:`Profondeur inconnue`,noDepths:`Les profondeurs n'ont pas pu être chargées. La route est une ligne droite.`,harborPart:`Pointillé : dans le port, les profondeurs ne sont pas assez précises.`,planNote:`Aide à la planification seulement. Les profondeurs sont une grille de 100 m : les langues de terre étroites, les jetées et les ponts manquent, comme les marées, les zones interdites et la séparation du trafic. Vérifiez sur la carte officielle.`,undo:`Annuler`,reverse:`Inverser`,straightLine:`Ligne droite`,findWay:`Chercher le chemin`,detour:`Grand détour. Y a-t-il un canal ? Touchez ici, puis « Ligne droite »`,deletePoint:`Supprimer le point {n}`,deleteAll:`Tout supprimer`,recordTrack:`Enregistrer la trace`,passed:`Ici à`,speed:`Vitesse`,takeRoute:`Reprendre la route du traceur`,openGpx:`Ouvrir un GPX`,saveGpx:`Enregistrer en GPX`,gpxNoRoute:`Le fichier ne contient aucune route`,tooManyPoints:`La route a plus de {n} points`,whichRoute:`Quelle route ?`,points:`{n} points`},it:{layers:`Livelli della mappa`,ownChart:`Carta propria`,depths:`Profondità`,seamarks:`Segnalamenti marittimi`,aisTargets:`Bersagli AIS`,boatsWithoutAis:`Barche senza AIS`,boatWithoutAis:`Barca senza AIS`,possible:`Possibile`,lastSeen:`Vista alle`,estimated:`Posizione stimata dall’immagine della telecamera`,placeOfAis:`Luogo secondo l’AIS, barca non riconosciuta`,enlarge:`Ingrandire l’immagine`,route:`Rotta`,track:`Traccia`,rangeRings:`Cerchi di distanza`,night:`Colori notturni`,fullscreen:`Schermo intero`,centerBoat:`Segui la barca`,close:`Chiudi`,noData:`Nessun dato NMEA`,shallow:`Acqua bassa`,collision:`Rischio di collisione`,shipType:`Tipo`,shipSize:`Dimensioni`,destination:`Destinazione`,bearing:`Rilevamento`,timeAtSog:`Tempo a SOG`,chartDepth:`Profondità sulla carta`,land:`Terra`,waterDepth:`Profondità`,wind:`Vento`,autopilot:`Autopilota`,rudder:`Timone`,noReading:`Nessuna misura`,compact:`Compatto`,details:`Dettagli`,waypoint:`Waypoint`,position:`Posizione`,copyPosition:`Copia la posizione`,copied:`Copiato`,notCopied:`Non copiato`,notConfirmed:`L'autopilota non conferma`,substitutes:`Valori sostitutivi`,notForNavigation:`Non per la navigazione`,planRoute:`Pianifica una rotta`,planHint:`Tocca l'acqua per mettere i waypoint. L'adattatore cerca tra loro la via abbastanza profonda. Trascina un punto per spostarlo o la linea per aggiungerne uno.`,routeLength:`Lunghezza`,duration:`Durata`,shallowest:`Punto meno profondo`,neededDepth:`Profondità necessaria`,searching:`Ricerca della via…`,noDeepWay:`Nessuna via con abbastanza acqua`,overLand:`Passa sulla terra`,tooShallow:`Troppo basso`,depthUnknown:`Profondità sconosciuta`,noDepths:`Impossibile caricare le profondità. La rotta è una linea retta.`,harborPart:`Tratteggio: nel porto le profondità non sono abbastanza precise.`,planNote:`Solo un aiuto. Le profondità sono una griglia di 100 m: mancano lingue di terra strette, moli e ponti, come anche maree, zone vietate e separazione del traffico. Controlla sulla carta ufficiale.`,undo:`Annulla`,reverse:`Inverti`,straightLine:`Linea retta`,findWay:`Cerca la via`,detour:`Lunga deviazione. C’è un canale? Tocca qui, poi “Linea retta”`,deletePoint:`Elimina punto {n}`,deleteAll:`Elimina tutto`,recordTrack:`Registra la traccia`,passed:`Qui alle`,speed:`Velocità`,takeRoute:`Prendi la rotta del plotter`,openGpx:`Apri GPX`,saveGpx:`Salva come GPX`,gpxNoRoute:`Il file non contiene alcuna rotta`,tooManyPoints:`La rotta ha più di {n} punti`,whichRoute:`Quale rotta?`,points:`{n} punti`},es:{layers:`Capas del mapa`,ownChart:`Carta propia`,depths:`Profundidades`,seamarks:`Señales marítimas`,aisTargets:`Objetivos AIS`,boatsWithoutAis:`Barcos sin AIS`,boatWithoutAis:`Barco sin AIS`,possible:`Posible`,lastSeen:`Visto a las`,estimated:`Posición estimada a partir de la imagen de la cámara`,placeOfAis:`Lugar según el AIS, barco no reconocido`,enlarge:`Ampliar la imagen`,route:`Ruta`,track:`Estela`,rangeRings:`Anillos de distancia`,night:`Colores nocturnos`,fullscreen:`Pantalla completa`,centerBoat:`Seguir el barco`,close:`Cerrar`,noData:`Sin datos NMEA`,shallow:`Aguas poco profundas`,collision:`Riesgo de colisión`,shipType:`Tipo`,shipSize:`Tamaño`,destination:`Destino`,bearing:`Demora`,timeAtSog:`Tiempo a SOG`,chartDepth:`Profundidad en la carta`,land:`Tierra`,waterDepth:`Profundidad`,wind:`Viento`,autopilot:`Piloto`,rudder:`Timón`,noReading:`Sin lectura`,compact:`Compacto`,details:`Detalles`,waypoint:`Punto de ruta`,position:`Posición`,copyPosition:`Copiar la posición`,copied:`Copiado`,notCopied:`No copiado`,notConfirmed:`El piloto automático no confirma`,substitutes:`Valores de sustitución`,notForNavigation:`No usar para navegar`,planRoute:`Planificar una ruta`,planHint:`Toque el agua para poner puntos de ruta. El adaptador busca entre ellos el camino con suficiente profundidad. Arrastre un punto para moverlo o la línea para añadir uno.`,routeLength:`Longitud`,duration:`Duración`,shallowest:`Punto menos profundo`,neededDepth:`Profundidad necesaria`,searching:`Buscando el camino…`,noDeepWay:`Ningún camino con agua suficiente`,overLand:`Pasa por tierra`,tooShallow:`Poca profundidad`,depthUnknown:`Profundidad desconocida`,noDepths:`No se pudieron cargar las profundidades. La ruta es una línea recta.`,harborPart:`Discontinua: en el puerto las profundidades no son precisas.`,planNote:`Solo una ayuda. Las profundidades son una cuadrícula de 100 m: faltan lenguas de tierra estrechas, muelles y puentes, igual que mareas, zonas prohibidas y separación de tráfico. Compruébelo en la carta oficial.`,undo:`Deshacer`,reverse:`Invertir`,straightLine:`Línea recta`,findWay:`Buscar camino`,detour:`Gran rodeo. ¿Hay un canal? Toque aquí y luego “Línea recta”`,deletePoint:`Borrar punto {n}`,deleteAll:`Borrar todo`,recordTrack:`Grabar la estela`,passed:`Aquí a las`,speed:`Velocidad`,takeRoute:`Tomar la ruta del plóter`,openGpx:`Abrir GPX`,saveGpx:`Guardar como GPX`,gpxNoRoute:`El archivo no contiene ninguna ruta`,tooManyPoints:`La ruta tiene más de {n} puntos`,whichRoute:`¿Qué ruta?`,points:`{n} puntos`},pl:{layers:`Warstwy mapy`,ownChart:`Własna mapa`,depths:`Głębokości`,seamarks:`Znaki nawigacyjne`,aisTargets:`Cele AIS`,boatsWithoutAis:`Łodzie bez AIS`,boatWithoutAis:`Łódź bez AIS`,possible:`Możliwe`,lastSeen:`Ostatnio widziana`,estimated:`Pozycja oszacowana z obrazu kamery`,placeOfAis:`Miejsce według AIS, łódź nierozpoznana`,enlarge:`Powiększ obraz`,route:`Trasa`,track:`Ślad`,rangeRings:`Pierścienie odległości`,night:`Kolory nocne`,fullscreen:`Pełny ekran`,centerBoat:`Śledź łódź`,close:`Zamknij`,noData:`Brak danych NMEA`,shallow:`Płytka woda`,collision:`Ryzyko kolizji`,shipType:`Typ`,shipSize:`Wymiary`,destination:`Cel podróży`,bearing:`Namiar`,timeAtSog:`Czas przy SOG`,chartDepth:`Głębokość na mapie`,land:`Ląd`,waterDepth:`Głębokość`,wind:`Wiatr`,autopilot:`Autopilot`,rudder:`Ster`,noReading:`Brak pomiaru`,compact:`Kompaktowo`,details:`Szczegóły`,waypoint:`Punkt trasy`,position:`Pozycja`,copyPosition:`Kopiuj pozycję`,copied:`Skopiowano`,notCopied:`Nie skopiowano`,notConfirmed:`Autopilot nie potwierdza`,substitutes:`Wartości zastępcze`,notForNavigation:`Nie do nawigacji`,planRoute:`Zaplanuj trasę`,planHint:`Dotknij wody, aby postawić punkty trasy. Adapter znajdzie między nimi drogę o wystarczającej głębokości. Przeciągnij punkt, aby go przesunąć, lub linię, aby dodać nowy.`,routeLength:`Długość`,duration:`Czas`,shallowest:`Najpłytsze miejsce`,neededDepth:`Potrzebna głębokość`,searching:`Szukanie drogi…`,noDeepWay:`Brak drogi o wystarczającej głębokości`,overLand:`Prowadzi przez ląd`,tooShallow:`Za płytko`,depthUnknown:`Głębokość nieznana`,noDepths:`Nie udało się wczytać głębokości. Trasa jest linią prostą.`,harborPart:`Linia przerywana: w porcie głębokości nie są dość dokładne.`,planNote:`Tylko pomoc w planowaniu. Głębokości to siatka 100 m: brakuje wąskich mierzei, pirsów i mostów, a także pływów, stref zamkniętych i rozgraniczenia ruchu. Sprawdź na oficjalnej mapie.`,undo:`Cofnij`,reverse:`Odwróć`,straightLine:`Linia prosta`,findWay:`Szukaj drogi`,detour:`Duży objazd. Jest kanał? Dotknij tutaj, potem „Linia prosta”`,deletePoint:`Usuń punkt {n}`,deleteAll:`Usuń wszystko`,recordTrack:`Zapisuj ślad`,passed:`Tutaj o`,speed:`Prędkość`,takeRoute:`Przejmij trasę plotera`,openGpx:`Otwórz GPX`,saveGpx:`Zapisz jako GPX`,gpxNoRoute:`Plik nie zawiera trasy`,tooManyPoints:`Trasa ma więcej niż {n} punktów`,whichRoute:`Która trasa?`,points:`Punkty: {n}`},uk:{layers:`Шари карти`,ownChart:`Власна карта`,depths:`Глибини`,seamarks:`Навігаційні знаки`,aisTargets:`Цілі AIS`,boatsWithoutAis:`Човни без AIS`,boatWithoutAis:`Човен без AIS`,possible:`Можливо`,lastSeen:`Помічено`,estimated:`Положення оцінене за зображенням камери`,placeOfAis:`Місце за даними AIS, човен не розпізнано`,enlarge:`Збільшити зображення`,route:`Маршрут`,track:`Пройдений шлях`,rangeRings:`Кільця дальності`,night:`Нічні кольори`,fullscreen:`На весь екран`,centerBoat:`Стежити за судном`,close:`Закрити`,noData:`Немає даних NMEA`,shallow:`Мілководдя`,collision:`Небезпека зіткнення`,shipType:`Тип`,shipSize:`Розмір`,destination:`Призначення`,bearing:`Пеленг`,timeAtSog:`Час за SOG`,chartDepth:`Глибина на карті`,land:`Суходіл`,waterDepth:`Глибина`,wind:`Вітер`,autopilot:`Автопілот`,rudder:`Стерно`,noReading:`Немає даних`,compact:`Компактно`,details:`Докладно`,waypoint:`Шляхова точка`,position:`Позиція`,copyPosition:`Скопіювати координати`,copied:`Скопійовано`,notCopied:`Не скопійовано`,notConfirmed:`Автопілот не підтверджує`,substitutes:`Замісні значення`,notForNavigation:`Не для навігації`,planRoute:`Прокласти маршрут`,planHint:`Торкніться води, щоб поставити шляхові точки. Адаптер знайде між ними шлях із достатньою глибиною. Потягніть точку, щоб пересунути її, або лінію, щоб додати нову.`,routeLength:`Довжина`,duration:`Час у дорозі`,shallowest:`Наймілкіше місце`,neededDepth:`Потрібна глибина`,searching:`Пошук шляху…`,noDeepWay:`Немає шляху з достатньою глибиною`,overLand:`Проходить суходолом`,tooShallow:`Замілко`,depthUnknown:`Глибина невідома`,noDepths:`Не вдалося завантажити глибини. Маршрут показано прямою лінією.`,harborPart:`Пунктир: у гавані дані про глибини недостатньо точні.`,planNote:`Лише для планування. Сітка глибин 100 м: вузьких кіс, молів і мостів у ній немає, як і припливів, заборонених зон та розділення руху. Перевіряйте за офіційною картою.`,undo:`Скасувати`,reverse:`Назад`,straightLine:`Пряма лінія`,findWay:`Шукати шлях`,detour:`Великий гак. Є канал? Торкніться тут, потім «Пряма лінія»`,deletePoint:`Видалити точку {n}`,deleteAll:`Видалити все`,recordTrack:`Записувати шлях`,passed:`Тут о`,speed:`Швидкість`,takeRoute:`Взяти маршрут плотера`,openGpx:`Відкрити GPX`,saveGpx:`Зберегти як GPX`,gpxNoRoute:`У файлі немає маршруту`,tooManyPoints:`У маршруті понад {n} точок`,whichRoute:`Який маршрут?`,points:`Точок: {n}`},"zh-cn":{layers:`地图图层`,ownChart:`自有海图`,depths:`水深`,seamarks:`航标`,aisTargets:`AIS 目标`,boatsWithoutAis:`无 AIS 的船只`,boatWithoutAis:`无 AIS 的船`,possible:`可能范围`,lastSeen:`上次看到`,estimated:`位置根据摄像头图像估算`,placeOfAis:`AIS 报告的位置，未识别到船只`,enlarge:`放大图片`,route:`航线`,track:`航迹`,rangeRings:`距离圈`,night:`夜间配色`,fullscreen:`全屏`,centerBoat:`跟随本船`,close:`关闭`,noData:`没有 NMEA 数据`,shallow:`浅水`,collision:`碰撞危险`,shipType:`类型`,shipSize:`尺寸`,destination:`目的地`,bearing:`方位`,timeAtSog:`按 SOG 用时`,chartDepth:`海图水深`,land:`陆地`,waterDepth:`水深`,wind:`风`,autopilot:`自动舵`,rudder:`舵角`,noReading:`无读数`,compact:`紧凑`,details:`详细`,waypoint:`航点`,position:`位置`,copyPosition:`复制位置`,copied:`已复制`,notCopied:`未复制`,notConfirmed:`自动驾驶仪未确认`,substitutes:`替代值`,notForNavigation:`不可用于导航`,planRoute:`规划航线`,planHint:`点击水面设置航点。适配器会在航点之间寻找水深足够的路线。拖动航点可移动，拖动线条可添加新航点。`,routeLength:`长度`,duration:`时长`,shallowest:`最浅处`,neededDepth:`所需水深`,searching:`正在寻找路线…`,noDeepWay:`没有水深足够的路线`,overLand:`经过陆地`,tooShallow:`水太浅`,depthUnknown:`水深未知`,noDepths:`无法加载水深数据，航线为直线。`,harborPart:`虚线：港内水深数据不够精确。`,planNote:`仅供规划参考。水深数据为 100 米网格：不含狭窄的沙嘴、码头和桥梁，也不含潮汐、禁航区和分道通航。请在官方海图上核对。`,undo:`撤销`,reverse:`反向`,straightLine:`直线`,findWay:`寻找路线`,detour:`绕行很远。有运河吗？点击此处，然后选“直线”`,deletePoint:`删除航点 {n}`,deleteAll:`全部删除`,recordTrack:`记录航迹`,passed:`经过时间`,speed:`速度`,takeRoute:`采用海图仪的航线`,openGpx:`打开 GPX`,saveGpx:`另存为 GPX`,gpxNoRoute:`文件中没有航线`,tooManyPoints:`航线超过 {n} 个点`,whichRoute:`哪条航线？`,points:`{n} 个点`}};function dt(e,t){return(ut[e]||lt)[t]}function ft(e){return`iob-nmea-${e}`}var pt=40,mt={amp:`&`,lt:`<`,gt:`>`,quot:`"`,apos:`'`};function ht(e){let t=/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(e);return t?t[1].trim():e.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(e,t)=>{if(t[0]!==`#`)return mt[t]??e;let n=t[1]===`x`||t[1]===`X`?parseInt(t.slice(2),16):parseInt(t.slice(1),10);return n>0&&n<=1114111?String.fromCodePoint(n):e}).replace(/\s+/g,` `).trim()}function gt(e){return e.replace(/[&<>"']/g,e=>`&${Object.keys(mt).find(t=>mt[t]===e)};`)}function _t(e,t){let n=RegExp(`<(?:[\\w.-]+:)?${t}(\\s[^>]*?)?(?:/>|>([\\s\\S]*?)</(?:[\\w.-]+:)?${t}\\s*>)`,`g`);return[...e.matchAll(n)].map(e=>({attributes:e[1]||``,content:e[2]||``}))}function vt(e,t){let n=RegExp(`(?:^|\\s)${t}\\s*=\\s*["']\\s*([-+]?[0-9.]+(?:e[-+]?\\d+)?)\\s*["']`,`i`).exec(e);return n?Number(n[1]):NaN}function yt(e,t){let n=e.replace(/<(?:[\w.-]+:)?extensions\b[\s\S]*?<\/(?:[\w.-]+:)?extensions\s*>/g,``);for(let e of t)n=n.replace(RegExp(`<(?:[\\w.-]+:)?${e}\\b(?:[^>]*?/>|[\\s\\S]*?</(?:[\\w.-]+:)?${e}\\s*>)`,`g`),``);let r=/<(?:[\w.-]+:)?name\s*>([\s\S]*?)<\/(?:[\w.-]+:)?name\s*>/.exec(n);return r?ht(r[1]).substring(0,pt):``}function bt(e,t){let n=[];for(let{attributes:r,content:i}of _t(e,t)){let e=vt(r,`lat`),t=vt(r,`lon`);if(Math.abs(e)<=90&&Math.abs(t)<=180){let r=yt(i,[]),a=e=>Math.round(e*1e6)/1e6;n.push({lat:a(e),lon:a(t),...r?{name:r}:void 0})}}return n}function xt(e){let t=e.replace(/<!--[\s\S]*?-->/g,``),n=_t(t,`rte`).map(({content:e})=>({name:yt(e,[`rtept`]),points:bt(e,`rtept`)})).filter(e=>e.points.length>1);if(n.length)return n;let r=t.replace(/<(?:[\w.-]+:)?trk\b[\s\S]*?<\/(?:[\w.-]+:)?trk\s*>/g,``),i=bt(r,`wpt`),a=_t(r,`metadata`)[0];return i.length>1?[{name:a?yt(a.content,[`author`]):``,points:i}]:[]}function St(e,t){let n=[];return e.forEach((e,r)=>{n.push({lat:e.lat,lon:e.lon,name:e.name||`WP${r+1}`}),(t[r]?.points.slice(1,-1)||[]).forEach(({lat:e,lon:t},i)=>n.push({lat:e,lon:t,name:`WP${r+1}-${i+1}`}))}),n}function Ct(e,t,n){return[`<?xml version="1.0" encoding="UTF-8"?>`,`<gpx version="1.1" creator="ioBroker.nmea" xmlns="http://www.topografix.com/GPX/1/1">`,`  <metadata><name>${gt(e)}</name><time>${n.toISOString().replace(/\.\d+Z$/,`Z`)}</time></metadata>`,`  <rte>`,`    <name>${gt(e)}</name>`,...t.map(e=>`    <rtept lat="${e.lat.toFixed(6)}" lon="${e.lon.toFixed(6)}">${e.name?`<name>${gt(e.name)}</name>`:``}</rtept>`),`  </rte>`,`</gpx>`,``].join(`
`)}var wt=[`esri`,`bing`,`google`],Tt={esri:{url:`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`,maxZoom:19,attribution:`© Esri`,label:`Esri`},bing:{url:`https://ecn.t{s}.tiles.virtualearth.net/tiles/a{q}.jpeg?g=15000`,maxZoom:19,attribution:`Imagery © Microsoft`,label:`Bing`},google:{url:`https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}`,maxZoom:20,attribution:`Imagery © Google`,label:`Google`}},Et=6,Dt=600,Ot=1e4;function kt(e){return Tt[e].label}function At(e){return typeof e==`string`&&wt.includes(e)}function jt(e,t,n){let r=``;for(let i=e;i>0;i--){let e=1<<i-1;r+=String((t&e?1:0)+(n&e?2:0))}return r}function Mt(e,t,n,r){return Tt[e].url.replace(`{z}`,String(t)).replace(`{x}`,String(n)).replace(`{y}`,String(r)).replace(`{q}`,jt(t,n,r)).replace(`{s}`,String(n+r&3))}function Nt(e){if(typeof e?.type!=`string`||typeof e.data!=`string`||!e.data)return null;let t=atob(e.data),n=new Uint8Array(t.length);for(let e=0;e<t.length;e++)n[e]=t.charCodeAt(e);return new Blob([n],{type:e.type})}var Pt=class{#e=/* @__PURE__ */ new Map;#t=[];#n=/* @__PURE__ */ new Set;#r=/* @__PURE__ */ new Set;#i=!1;#a=!1;#o;#s;constructor(e,t){this.#o=e,this.#s=t}source(e){let{maxZoom:t,attribution:n}=Tt[e];return{maxZoom:t,attribution:n,url:(t,n,r)=>this.#c(e,t,n,r)}}clear(){for(let e of this.#e.values())e.startsWith(`blob:`)&&URL.revokeObjectURL(e);this.#e.clear(),this.#t.length=0,this.#n.clear()}#c(e,t,n,r){if(this.#a||!this.#o())return Mt(e,t,n,r);let i=`${e}/${t}/${n}/${r}`,a=this.#e.get(i);return a===void 0?(!this.#r.has(i)&&!this.#n.has(i)&&(this.#t.push({key:i,name:e,z:t,x:n,y:r}),this.#n.add(i),this.#t.length>4*Dt&&this.#n.delete(this.#t.shift().key),this.#l()),``):(this.#e.delete(i),this.#e.set(i,a),a)}#l(){for(;this.#r.size<Et&&this.#t.length;){let e=this.#t.pop();this.#n.delete(e.key),this.#r.add(e.key),this.#u(e).finally(()=>{this.#r.delete(e.key),this.#l()})}}async#u(e){let t=this.#o();if(!t)return;let n,r;try{r=await Promise.race([t.socket.sendTo(t.instance,`getSatelliteTile`,{source:e.name,z:e.z,x:e.x,y:e.y}),new Promise(e=>{n=setTimeout(e,Ot,`late`)})])}catch{r=`late`}finally{clearTimeout(n)}if(r===`late`&&!this.#i){this.#a=!0,this.#s();return}this.#i||=r!==`late`;let i=r===`late`?null:Nt(r);for(this.#e.set(e.key,i?URL.createObjectURL(i):Mt(e.name,e.z,e.x,e.y));this.#e.size>Dt;){let[e,t]=this.#e.entries().next().value;this.#e.delete(e),t.startsWith(`blob:`)&&URL.revokeObjectURL(t)}this.#s()}},Ft={chooseInstance:`Choose an instance of the NMEA adapter in the settings`,chooseState:`Choose a state in the settings`,noValues:`Choose the states to show in the settings`,waiting:`waiting for samples…`,min:`min`,avg:`avg`,max:`max`,noPosition:`No own position`,targets:`targets`,seen:`seen`,distance:`distance`,chain:`chain`,atDrop:`at drop`,depth:`depth`,alarm:`Alarm`,armed:`armed`,off:`off`,radius:`Radius`,dropHere:`Anchor here`,map:`Map`,satellite:`Satellite`,noAnchor:`No anchor position`,zoomIn:`Zoom in`,zoomOut:`Zoom out`,northUp:`North up`,courseUp:`Course up`,mode:`Mode`,lock:`Lock`,modeStandby:`Standby`,modeAuto:`Auto`,modeWind:`Wind`,modeTrack:`Track`,modeNoDrift:`No drift`,confirmTitle:`Confirm large change`,lockedHeading:`Locked heading`,now:`now`,new:`new`,autoCancel:`Cancelled automatically in`,cancel:`Cancel`,confirm:`Confirm`,port:`PORT`,starboard:`STBD`},It={en:Ft,de:{chooseInstance:`Wählen Sie in den Einstellungen eine Instanz des NMEA-Adapters`,chooseState:`Wählen Sie in den Einstellungen einen Datenpunkt`,noValues:`Wählen Sie in den Einstellungen die anzuzeigenden Datenpunkte`,waiting:`warte auf Werte…`,min:`Min`,avg:`Mittel`,max:`Max`,noPosition:`Keine eigene Position`,targets:`Ziele`,seen:`gesehen`,distance:`Abstand`,chain:`Kette`,atDrop:`beim Ankern`,depth:`Tiefe`,alarm:`Alarm`,armed:`scharf`,off:`aus`,radius:`Radius`,dropHere:`Anker hier`,map:`Karte`,satellite:`Satellit`,noAnchor:`Keine Ankerposition`,zoomIn:`Vergrößern`,zoomOut:`Verkleinern`,northUp:`Norden oben`,courseUp:`Kurs oben`,mode:`Modus`,lock:`Soll`,modeStandby:`Standby`,modeAuto:`Auto`,modeWind:`Wind`,modeTrack:`Track`,modeNoDrift:`Ohne Drift`,confirmTitle:`Große Änderung bestätigen`,lockedHeading:`Gehaltener Kurs`,now:`jetzt`,new:`neu`,autoCancel:`Automatischer Abbruch in`,cancel:`Abbrechen`,confirm:`Bestätigen`,port:`BB`,starboard:`STB`},ru:{chooseInstance:`Выберите в настройках экземпляр адаптера NMEA`,chooseState:`Выберите в настройках состояние`,noValues:`Выберите в настройках отображаемые состояния`,waiting:`ожидание данных…`,min:`мин`,avg:`сред`,max:`макс`,noPosition:`Нет собственной позиции`,targets:`целей`,seen:`замечен`,distance:`расстояние`,chain:`цепь`,atDrop:`при отдаче`,depth:`глубина`,alarm:`Тревога`,armed:`включена`,off:`выкл`,radius:`Радиус`,dropHere:`Якорь здесь`,map:`Карта`,satellite:`Спутник`,noAnchor:`Нет позиции якоря`,zoomIn:`Приблизить`,zoomOut:`Отдалить`,northUp:`Север вверху`,courseUp:`Курс вверху`,mode:`Режим`,lock:`Задан`,modeStandby:`Ожидание`,modeAuto:`Авто`,modeWind:`Ветер`,modeTrack:`Трек`,modeNoDrift:`Без дрейфа`,confirmTitle:`Подтвердите большое изменение`,lockedHeading:`Заданный курс`,now:`сейчас`,new:`новый`,autoCancel:`Автоматическая отмена через`,cancel:`Отмена`,confirm:`Подтвердить`,port:`ЛБ`,starboard:`ПБ`},pt:{chooseInstance:`Escolha uma instância do adaptador NMEA nas definições`,chooseState:`Escolha um estado nas definições`,noValues:`Escolha os estados a mostrar nas definições`,waiting:`aguardando dados…`,min:`mín`,avg:`méd`,max:`máx`,noPosition:`Sem posição própria`,targets:`alvos`,seen:`visto`,distance:`distância`,chain:`corrente`,atDrop:`ao fundear`,depth:`profundidade`,alarm:`Alarme`,armed:`ativo`,off:`desligado`,radius:`Raio`,dropHere:`Âncora aqui`,map:`Mapa`,satellite:`Satélite`,noAnchor:`Sem posição da âncora`,zoomIn:`Aproximar`,zoomOut:`Afastar`,northUp:`Norte para cima`,courseUp:`Rumo para cima`,mode:`Modo`,lock:`Fixo`,modeStandby:`Espera`,modeAuto:`Auto`,modeWind:`Vento`,modeTrack:`Rota`,modeNoDrift:`Sem deriva`,confirmTitle:`Confirmar grande alteração`,lockedHeading:`Rumo fixado`,now:`agora`,new:`novo`,autoCancel:`Cancelamento automático em`,cancel:`Cancelar`,confirm:`Confirmar`,port:`BB`,starboard:`EB`},nl:{chooseInstance:`Kies in de instellingen een instantie van de NMEA-adapter`,chooseState:`Kies in de instellingen een status`,noValues:`Kies in de instellingen de te tonen statussen`,waiting:`wachten op gegevens…`,min:`min`,avg:`gem`,max:`max`,noPosition:`Geen eigen positie`,targets:`doelen`,seen:`gezien`,distance:`afstand`,chain:`ketting`,atDrop:`bij ankeren`,depth:`diepte`,alarm:`Alarm`,armed:`actief`,off:`uit`,radius:`Straal`,dropHere:`Anker hier`,map:`Kaart`,satellite:`Satelliet`,noAnchor:`Geen ankerpositie`,zoomIn:`Inzoomen`,zoomOut:`Uitzoomen`,northUp:`Noord boven`,courseUp:`Koers boven`,mode:`Modus`,lock:`Vast`,modeStandby:`Stand-by`,modeAuto:`Auto`,modeWind:`Wind`,modeTrack:`Track`,modeNoDrift:`Geen drift`,confirmTitle:`Grote wijziging bevestigen`,lockedHeading:`Vastgezette koers`,now:`nu`,new:`nieuw`,autoCancel:`Automatisch geannuleerd over`,cancel:`Annuleren`,confirm:`Bevestigen`,port:`BB`,starboard:`SB`},fr:{chooseInstance:`Choisissez une instance de l'adaptateur NMEA dans les paramètres`,chooseState:`Choisissez un état dans les paramètres`,noValues:`Choisissez les états à afficher dans les paramètres`,waiting:`en attente de données…`,min:`min`,avg:`moy`,max:`max`,noPosition:`Pas de position propre`,targets:`cibles`,seen:`vu`,distance:`distance`,chain:`chaîne`,atDrop:`au mouillage`,depth:`profondeur`,alarm:`Alarme`,armed:`armée`,off:`arrêt`,radius:`Rayon`,dropHere:`Ancre ici`,map:`Carte`,satellite:`Satellite`,noAnchor:`Pas de position d'ancre`,zoomIn:`Zoom avant`,zoomOut:`Zoom arrière`,northUp:`Nord en haut`,courseUp:`Cap en haut`,mode:`Mode`,lock:`Consigne`,modeStandby:`Veille`,modeAuto:`Auto`,modeWind:`Vent`,modeTrack:`Route`,modeNoDrift:`Sans dérive`,confirmTitle:`Confirmer un grand changement`,lockedHeading:`Cap verrouillé`,now:`actuel`,new:`nouveau`,autoCancel:`Annulation automatique dans`,cancel:`Annuler`,confirm:`Confirmer`,port:`BÂB`,starboard:`TRIB`},it:{chooseInstance:`Scegli un'istanza dell'adattatore NMEA nelle impostazioni`,chooseState:`Scegli uno stato nelle impostazioni`,noValues:`Scegli gli stati da mostrare nelle impostazioni`,waiting:`in attesa di dati…`,min:`min`,avg:`media`,max:`max`,noPosition:`Nessuna posizione propria`,targets:`bersagli`,seen:`visto`,distance:`distanza`,chain:`catena`,atDrop:`all'ancoraggio`,depth:`profondità`,alarm:`Allarme`,armed:`attivo`,off:`spento`,radius:`Raggio`,dropHere:`Ancora qui`,map:`Mappa`,satellite:`Satellite`,noAnchor:`Nessuna posizione dell'ancora`,zoomIn:`Ingrandisci`,zoomOut:`Riduci`,northUp:`Nord in alto`,courseUp:`Rotta in alto`,mode:`Modalità`,lock:`Impostata`,modeStandby:`Standby`,modeAuto:`Auto`,modeWind:`Vento`,modeTrack:`Rotta`,modeNoDrift:`Senza deriva`,confirmTitle:`Conferma grande modifica`,lockedHeading:`Rotta bloccata`,now:`ora`,new:`nuovo`,autoCancel:`Annullamento automatico tra`,cancel:`Annulla`,confirm:`Conferma`,port:`SX`,starboard:`DX`},es:{chooseInstance:`Elija una instancia del adaptador NMEA en la configuración`,chooseState:`Elija un estado en la configuración`,noValues:`Elija los estados a mostrar en la configuración`,waiting:`esperando datos…`,min:`mín`,avg:`med`,max:`máx`,noPosition:`Sin posición propia`,targets:`objetivos`,seen:`visto`,distance:`distancia`,chain:`cadena`,atDrop:`al fondear`,depth:`profundidad`,alarm:`Alarma`,armed:`activa`,off:`apagada`,radius:`Radio`,dropHere:`Ancla aquí`,map:`Mapa`,satellite:`Satélite`,noAnchor:`Sin posición del ancla`,zoomIn:`Acercar`,zoomOut:`Alejar`,northUp:`Norte arriba`,courseUp:`Rumbo arriba`,mode:`Modo`,lock:`Fijado`,modeStandby:`En espera`,modeAuto:`Auto`,modeWind:`Viento`,modeTrack:`Ruta`,modeNoDrift:`Sin deriva`,confirmTitle:`Confirmar cambio grande`,lockedHeading:`Rumbo fijado`,now:`ahora`,new:`nuevo`,autoCancel:`Cancelación automática en`,cancel:`Cancelar`,confirm:`Confirmar`,port:`BB`,starboard:`EB`},pl:{chooseInstance:`Wybierz w ustawieniach instancję adaptera NMEA`,chooseState:`Wybierz w ustawieniach stan`,noValues:`Wybierz w ustawieniach stany do wyświetlenia`,waiting:`oczekiwanie na dane…`,min:`min`,avg:`śr`,max:`maks`,noPosition:`Brak własnej pozycji`,targets:`celów`,seen:`widziany`,distance:`odległość`,chain:`łańcuch`,atDrop:`przy kotwiczeniu`,depth:`głębokość`,alarm:`Alarm`,armed:`uzbrojony`,off:`wył.`,radius:`Promień`,dropHere:`Kotwica tutaj`,map:`Mapa`,satellite:`Satelita`,noAnchor:`Brak pozycji kotwicy`,zoomIn:`Powiększ`,zoomOut:`Pomniejsz`,northUp:`Północ u góry`,courseUp:`Kurs u góry`,mode:`Tryb`,lock:`Zadany`,modeStandby:`Czuwanie`,modeAuto:`Auto`,modeWind:`Wiatr`,modeTrack:`Trasa`,modeNoDrift:`Bez dryfu`,confirmTitle:`Potwierdź dużą zmianę`,lockedHeading:`Zablokowany kurs`,now:`teraz`,new:`nowy`,autoCancel:`Automatyczne anulowanie za`,cancel:`Anuluj`,confirm:`Potwierdź`,port:`LB`,starboard:`PB`},uk:{chooseInstance:`Виберіть у налаштуваннях екземпляр адаптера NMEA`,chooseState:`Виберіть у налаштуваннях стан`,noValues:`Виберіть у налаштуваннях стани для відображення`,waiting:`очікування даних…`,min:`мін`,avg:`сер`,max:`макс`,noPosition:`Немає власної позиції`,targets:`цілей`,seen:`помічено`,distance:`відстань`,chain:`ланцюг`,atDrop:`при віддачі`,depth:`глибина`,alarm:`Тривога`,armed:`увімкнено`,off:`вимк`,radius:`Радіус`,dropHere:`Якір тут`,map:`Карта`,satellite:`Супутник`,noAnchor:`Немає позиції якоря`,zoomIn:`Наблизити`,zoomOut:`Віддалити`,northUp:`Північ угорі`,courseUp:`Курс угорі`,mode:`Режим`,lock:`Задано`,modeStandby:`Очікування`,modeAuto:`Авто`,modeWind:`Вітер`,modeTrack:`Трек`,modeNoDrift:`Без дрейфу`,confirmTitle:`Підтвердьте велику зміну`,lockedHeading:`Заданий курс`,now:`зараз`,new:`новий`,autoCancel:`Автоматичне скасування через`,cancel:`Скасувати`,confirm:`Підтвердити`,port:`ЛБ`,starboard:`ПБ`},"zh-cn":{chooseInstance:`请在设置中选择一个 NMEA 适配器实例`,chooseState:`请在设置中选择一个状态`,noValues:`请在设置中选择要显示的状态`,waiting:`等待数据…`,min:`最小`,avg:`平均`,max:`最大`,noPosition:`没有本船位置`,targets:`个目标`,seen:`最后出现`,distance:`距离`,chain:`锚链`,atDrop:`抛锚时`,depth:`水深`,alarm:`警报`,armed:`已启用`,off:`关闭`,radius:`半径`,dropHere:`在此抛锚`,map:`地图`,satellite:`卫星`,noAnchor:`没有锚位`,zoomIn:`放大`,zoomOut:`缩小`,northUp:`北向上`,courseUp:`航向向上`,mode:`模式`,lock:`锁定`,modeStandby:`待机`,modeAuto:`自动`,modeWind:`风向`,modeTrack:`航迹`,modeNoDrift:`无漂移`,confirmTitle:`确认大幅更改`,lockedHeading:`锁定航向`,now:`当前`,new:`新`,autoCancel:`自动取消倒计时`,cancel:`取消`,confirm:`确认`,port:`左舷`,starboard:`右舷`}};function Lt(e,t){return(It[e]||Ft)[t]||Ft[t]}var Rt={en:{port:`P`,starboard:`S`},de:{port:`B`,starboard:`S`},ru:{port:`Л`,starboard:`П`},uk:{port:`Л`,starboard:`П`},pl:{port:`L`,starboard:`P`},nl:{port:`B`,starboard:`S`},fr:{port:`B`,starboard:`T`},it:{port:`B`,starboard:`T`},pt:{port:`B`,starboard:`E`},es:{port:`B`,starboard:`E`},"zh-cn":{port:`左`,starboard:`右`}};function zt(e){return Rt[e]||Rt.en}var Bt=35;function Vt(){return/* @__PURE__ */ t(`span`,{className:`substitute`,children:`≈`})}function U(e){return/* @__PURE__ */ n(`div`,{className:`reading ${e.className}`,children:[/* @__PURE__ */ n(`div`,{className:`name`,children:[e.name,e.unit?/* @__PURE__ */ t(`small`,{children:e.unit}):null]}),/* @__PURE__ */ n(`div`,{className:`num`,children:[e.substitute?/* @__PURE__ */ t(Vt,{}):null,e.value]})]})}function Ht(e){let{angle:r}=e,i=r===null?null:Math.round(Math.abs(r)),a=(r??0)<0,o=zt(e.lang),s=Math.min(Bt,Math.abs(r??0))/Bt*50;return/* @__PURE__ */ n(`div`,{className:`rudder`,children:[/* @__PURE__ */ t(`span`,{className:`name`,children:e.name}),/* @__PURE__ */ t(`div`,{className:`track`,"aria-hidden":`true`,children:r===null?null:/* @__PURE__ */ t(`i`,{className:a?`port`:`starboard`,style:{width:`${s}%`,left:`${a?50-s:50}%`}})}),/* @__PURE__ */ t(`b`,{children:i===null?`—`:`${i}°${i?` ${a?o.port:o.starboard}`:``}`})]})}var Ut=`M -6 -14 C -4.2 -10 -3.6 -7 -3.5 -4 H 3.5 C 3.6 -7 4.2 -10 6 -14 C 7.8 -10 8.5 -5 8.5 1 V 14 H 3.8 V 9.5 H -3.8 V 14 H -8.5 V 1 C -8.5 -5 -7.8 -10 -6 -14 Z`,Wt=`M 0 -14 C 3.4 -11.5 5 -9.5 5 -7 V 12 Q 5 14 3 14 H -3 Q -5 14 -5 12 V -7 C -5 -9.5 -3.4 -11.5 0 -14 Z`,Gt={sail:{hull:`M 0 -14 C 3.6 -8.5 5 -3 5 3 C 5 7.5 4.4 11 3.6 14 H -3.6 C -4.4 11 -5 7.5 -5 3 C -5 -3 -3.6 -8.5 0 -14 Z`,deck:`M 0 -11 Q 3.4 -6 0 -3 Q 3.6 3.5 0.6 11`,width:10,badge:`M 0.7 -6.6 V 2.6 H 5.4 Z M -0.7 -4.4 V 2.6 H -4.4 Z M -5.6 3.8 H 5.8 L 4.4 6 H -4 Z`},sailCat:{hull:Ut,deck:`M 0 -4 Q 3.6 2 0.6 9 M -6 -7 V 11 M 6 -7 V 11`,width:17,badge:`M 0 -7.4 L 4.4 0.6 H -4.4 Z M -6 1.8 H 6 V 5.8 H 3.6 V 3.6 H -3.6 V 5.8 H -6 Z`},motor:{hull:`M 0 -14 C 4 -10 6 -5 6 1 V 12 Q 6 14 4 14 H -4 Q -6 14 -6 12 V 1 C -6 -5 -4 -10 0 -14 Z`,deck:`M -3.6 -1.5 Q 0 -5 3.6 -1.5 V 7 H -3.6 Z M -3.6 2 H 3.6`,width:12,badge:`M -6.4 0.8 H 7 L 4.6 5 H -5.2 Z M -4 -0.4 L -2.4 -4.2 H 1.2 L 3.6 -0.4 Z`},motorCat:{hull:Ut,deck:`M -3.6 -1 Q 0 -3.4 3.6 -1 V 6 H -3.6 Z M -6 -7 V 11 M 6 -7 V 11`,width:17,badge:`M -3.2 -5 H 3.2 L 4.4 -0.6 H -4.4 Z M -6 0.8 H 6 V 5.4 H 3.6 V 3.2 H -3.6 V 5.4 H -6 Z`},ferry:{hull:`M 0 -14 C 4 -12.4 6 -10 6 -7 V 9 C 6 12 4 14 0 14 C -4 14 -6 12 -6 9 V -7 C -6 -10 -4 -12.4 0 -14 Z`,deck:`M -3.4 -7 H 3.4 V 8 H -3.4 Z M -3.4 -2 H 3.4 M -3.4 3 H 3.4`,width:12,badge:`M -6.6 1.6 H 6.6 L 5 5.2 H -5 Z M -5 -1.5 H 5 V 0.5 H -5 Z M -3 -4.6 H 3 V -2.6 H -3 Z`},fast:{hull:`M 0 -14 L 5.5 0 V 14 H 2.6 V 11 H -2.6 V 14 H -5.5 V 0 Z`,deck:`M -3 1 L 0 -4 L 3 1 V 7 H -3 Z`,width:11,badge:`M -6 0.8 H 7.4 L 3.4 4.6 H -6 Z M -4.6 -0.4 V -3.4 H 0 L 3.6 -0.4 Z`},cargo:{hull:Wt,deck:`M -2.6 -7 H 2.6 V -3 H -2.6 Z M -2.6 -1 H 2.6 V 3 H -2.6 Z M -2.6 5 H 2.6 M -3 9 H 3 V 11 H -3 Z`,width:10,badge:`M -6.8 1.6 H 7 L 5.2 5.2 H -5.8 Z M -5.8 -4.6 H -3.4 V 0.5 H -5.8 Z M -2.4 -2.4 H 0.8 V 0.5 H -2.4 Z M 1.8 -2.4 H 5 V 0.5 H 1.8 Z`},tanker:{hull:Wt,deck:`M 0 -9 V 6 M -2.6 -4 H 2.6 M -2.6 1 H 2.6 M -3 9 H 3 V 11 H -3 Z`,width:10,badge:`M -6.8 1.2 H 7 L 5.2 5.2 H -5.8 Z M -5.8 -4.6 H -3.4 V 0.2 H -5.8 Z M -2.4 -1 H 5.4 V 0.2 H -2.4 Z`},fishing:{hull:`M 0 -14 C 4 -11 5.5 -7 5.5 -2 V 12 Q 5.5 14 3.5 14 H -3.5 Q -5.5 14 -5.5 12 V -2 C -5.5 -7 -4 -11 0 -14 Z`,deck:`M -3 -6 H 3 V -1 H -3 Z M -3 11 L 0 3 L 3 11`,width:11,badge:`M -6 0 Q -1 -5.4 3.6 0 L 6.4 -3 V 3 L 3.6 0 Q -1 5.4 -6 0 Z`},work:{hull:`M 0 -14 C 4.6 -12 6.5 -8 6.5 -3 V 10 Q 6.5 14 2.5 14 H -2.5 Q -6.5 14 -6.5 10 V -3 C -6.5 -8 -4.6 -12 0 -14 Z`,deck:`M -3.4 -6 H 3.4 V 1 H -3.4 Z M 0 5 V 11 M -2.6 8 H 2.6`,width:13,badge:`M -6 0.8 H 6.4 L 5 5 H -5 Z M -1.4 -4.8 H 3.6 V -0.4 H -1.4 Z M -3.6 -2.4 H -2.4 V -0.4 H -3.6 Z`},other:{hull:`M 0 -14 L 7.5 10 L -7.5 10 Z`,deck:``,width:15,badge:``}},Kt=[`ferry`,`cargo`,`tanker`],qt=28;function Jt(e,t,n,r){let{length:i=0,beam:a=0,fromBow:o,fromStarboard:s}=t,c=i/n/qt;if(!(c>r))return`scale(${r})`;let l=a>0?a/n/Gt[e].width:c,u=s!==void 0&&a>0?(s-a/2)/n:0,d=o===void 0?0:(i/2-o)/n;return`translate(${u.toFixed(1)} ${d.toFixed(1)}) scale(${l.toFixed(2)} ${c.toFixed(2)})`}function Yt(e){let{kind:r,details:i,direction:a,metersPerPx:o,ink:s,size:c=Kt.includes(r)?1.5:1.25}=e,{hull:l,deck:u}=Gt[r];return/* @__PURE__ */ n(`g`,{transform:`rotate(${a.toFixed(1)}) ${Jt(r,i,o,c)}`,children:[/* @__PURE__ */ t(`path`,{d:l,vectorEffect:`non-scaling-stroke`}),u?/* @__PURE__ */ t(`path`,{d:u,fill:`none`,stroke:s,strokeWidth:1.1,vectorEffect:`non-scaling-stroke`}):null]})}function Xt(r){let{target:i,details:a={},direction:o,metersPerPx:s,ink:c,isDot:l}=r;if(i.cls===`AtoN`)return/* @__PURE__ */ t(`path`,{d:`M 0 -8 L 8 0 L 0 8 L -8 0 Z M 0 -3 V 3 M -3 0 H 3`});if(i.cls===`SAR`)return/* @__PURE__ */ t(`path`,{d:`M 0 -9 A 9 9 0 1 0 0.01 -9 M -5 0 H 5 M 0 -5 V 5`});let u=Fe(a),{badge:d}=Gt[u];return o===null?l||!d?/* @__PURE__ */ t(`circle`,{r:l?5.5:7}):/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ t(`circle`,{r:11}),/* @__PURE__ */ t(`path`,{d,transform:`scale(1.2)`,fill:c,fillOpacity:1,stroke:`none`})]}):/* @__PURE__ */ t(Yt,{kind:u,details:a,direction:o,metersPerPx:s,ink:c})}var Zt=`M11 3 4 15h7V3zm2 1v11h7L13 4zM3 17l1.5 3h15l1.5-3H3z`;function Qt({text:e,editMode:r}){return/* @__PURE__ */ n(`div`,{className:`hint${r?` edit`:``}`,children:[/* @__PURE__ */ t(`svg`,{viewBox:`0 0 24 24`,"aria-hidden":`true`,children:/* @__PURE__ */ t(`path`,{d:Zt})}),/* @__PURE__ */ t(`span`,{children:e})]})}var $t=`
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
`,en=`system.config`,tn=64,nn=class extends se{#e;#t;#n=/* @__PURE__ */ new Set;#r=null;#i=null;#a=0;tickMs=0;throttleMs=0;constructor(e){super();let t=this.attachShadow({mode:`open`}),n=document.createElement(`style`);n.textContent=$t+e,this.#t=document.createElement(`div`),this.#t.className=`mount`,t.append(n,this.#t),this.#e=r(this.#t)}connectedCallback(){super.connectedCallback(),this.tickMs&&!this.#r&&(this.#r=setInterval(()=>{!document.hidden&&this.isConnected&&this.render()},this.tickMs))}disconnectedCallback(){super.disconnectedCallback(),this.#r&&=(clearInterval(this.#r),null),this.#i&&=(clearTimeout(this.#i),null)}getObjectIds(e){return[en]}get isFloatComma(){return!!this.objects[en]?.common?.isFloatComma}get defaultHistory(){return this.objects[`system.config`]?.common?.defaultHistory||``}word(e){return Lt(this.systemLang,e)}num(e){if(!e)return null;let t=this.states[e]?.val;if(t==null||t===``)return null;let n=typeof t==`string`?parseFloat(t.replace(`,`,`.`)):Number(t);return Number.isFinite(n)?n:null}isSubstitute(e){return this.states[e]?.q===tn}render(){if(this.throttleMs){let e=this.#a+this.throttleMs-Date.now();if(e>0){this.#i||=setTimeout(()=>{this.#i=null,this.isConnected&&this.render()},e);return}}this.#a=Date.now(),this.#t.classList.toggle(`light`,this.theme.type===`light`),this.#e.render(this.renderContent());for(let e of this.#n)e()}async showElementDialog(e){if(this.editMode)return null;let t=document.createElement(`div`);t.style.width=`100%`,t.style.height=`100%`;let n=t.attachShadow({mode:`open`}),a=document.createElement(`style`);a.textContent=$t+e.css;let o=document.createElement(`div`);o.className=e.fit?`mount dialog fit`:`mount dialog`,n.append(a,o);let s=r(o),c=(e=null)=>{t.dispatchEvent(new CustomEvent(i,{detail:e,bubbles:!0,composed:!0}))},l=()=>{for(let[e,n]of Object.entries(x(this.theme)))t.style.setProperty(e,n);o.classList.toggle(`light`,this.theme.type===`light`),s.render(e.draw(c))};this.#n.add(l),l();try{return await this.openDialog({title:e.title,element:t,width:e.width,height:e.height})}finally{this.#n.delete(l),s.unmount()}}},rn=1e3,an=500,on=80,sn=480,cn=465,ln=370,un=sn*2,dn=20,fn=530,pn=32,mn=35,hn=[{val:0,word:`modeStandby`,color:`#d32f2f`},{val:1,word:`modeAuto`,color:`#2e7d32`},{val:2,word:`modeWind`,color:`#29b6f6`},{val:3,word:`modeTrack`,color:`#ed6c02`},{val:4,word:`modeNoDrift`,color:`#9c27b0`}],gn=[-10,-1,1,10];function _n(e,t){return e===null||e===0||e===3?null:e===2?{id:`windAngleChange`,val:t}:{id:`heading${t>0?`Plus`:`Minus`}${Math.abs(t)}`,val:!0}}function vn(e){return e>0?`+${e}`:`−${-e}`}var W={port:`#c62828`,starboard:`#2e7d32`,grey:`#888888`,yellow:`#FFD700`,yellowDark:`#B38600`,drag:`#ff7a00`,north:`#3a8dff`,south:`#ff3b3b`},yn=`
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
`;function bn(e,t){if(e===null)return{digits:`---`,side:``};let n=Math.round(D(e))%360;if(n===0||n===180)return{digits:String(n),side:``};let r=zt(t);return n<180?{digits:String(n),side:r.starboard}:{digits:String(360-n),side:r.port}}function xn(r){let{showAwa:i,showRudder:a,word:o,unwrapper:s,dragAngle:c=null,dragTarget:l=null,handlers:u}=r,{mode:d,heading:f,locked:p,awa:m,rudder:h,windAngle:g}=r.values,_=an+(a?on:0),v=`${r.uid}-clip`,y=hn.find(e=>e.val===d),b=[];for(let e=0;e<360;e+=10){let n=e%30==0,r=n?22:12,i=k(500,500,cn-r/2,e),a=k(500,500,cn+r/2,e);if(b.push(/* @__PURE__ */ t(`line`,{className:`fg-stroke`,x1:i.x,y1:i.y,x2:a.x,y2:a.y,strokeWidth:n?6:3},`t${e}`)),n){let n=k(500,500,415,e),r=e%90==0,i=e===0?`N`:e===90?`E`:e===180?`S`:e===270?`W`:String(e);b.push(/* @__PURE__ */ t(`text`,{className:e===0||e===180?void 0:`fg`,x:n.x,y:n.y,fill:e===0?W.north:e===180?W.south:void 0,fontSize:r?38:32,fontWeight:r?700:400,textAnchor:`middle`,dominantBaseline:`central`,transform:`rotate(${e} ${n.x} ${n.y})`,children:i},`l${e}`))}}let x=(e,t)=>{let n=k(500,500,465,e),r=k(500,500,465,t);return`M ${n.x} ${n.y} A 465 465 0 0 1 ${r.x} ${r.y}`},S=null;if(a){let e=un/2,r=null;if(h!==null){let n=Math.max(-35,Math.min(mn,h))/mn*e;r=/* @__PURE__ */ t(`rect`,{x:n>=0?500:500+n,y:532,width:Math.abs(n),height:28,fill:n>=0?W.starboard:W.port,style:{transition:`all 0.3s linear`}})}S=/* @__PURE__ */ n(`g`,{children:[/* @__PURE__ */ t(`rect`,{className:`fg-stroke`,x:dn,y:fn,width:un,height:pn,fill:`none`,strokeWidth:2}),[.25,.5,.75].map(e=>/* @__PURE__ */ t(`line`,{className:`fg-stroke`,x1:dn+un*e,y1:fn,x2:dn+un*e,y2:562,strokeWidth:2},e)),r]})}let C;if(l!==null)C=/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ n(`text`,{x:500,y:400,fill:W.drag,fontSize:140,fontWeight:700,textAnchor:`middle`,children:[j(l),`°`]}),/* @__PURE__ */ t(`text`,{className:`dim`,x:500,y:470,fontSize:48,textAnchor:`middle`,children:`${o(`now`)} ${j(p)}°`})]});else if(d===2){let{digits:i,side:a}=bn(g,r.lang);C=/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ n(`g`,{transform:`translate(260, 330)`,children:[/* @__PURE__ */ t(`line`,{className:`fg-stroke`,x1:8,y1:0,x2:8,y2:110,strokeWidth:5,strokeLinecap:`round`}),/* @__PURE__ */ t(`path`,{d:`M 8 5 Q 55 55 8 95 Z`,fill:W.yellow,stroke:W.yellowDark,strokeWidth:2}),/* @__PURE__ */ t(`path`,{className:`fg`,d:`M -10 102 L 48 102 Q 38 118 -5 112 Z`})]}),/* @__PURE__ */ t(`text`,{className:`fg`,x:500,y:440,fontSize:150,fontWeight:700,textAnchor:`middle`,children:`${i}°${a}`})]})}else C=/* @__PURE__ */ t(`text`,{className:`fg`,x:500,y:440,fontSize:150,fontWeight:700,textAnchor:`middle`,children:`${j(d!==null&&d!==0?p:f)}°`});return/* @__PURE__ */ n(`svg`,{className:u&&d===1?`pilot-dial drag`:`pilot-dial`,viewBox:`0 0 ${rn} ${_}`,preserveAspectRatio:`xMidYMid meet`,...u,children:[/* @__PURE__ */ t(`defs`,{children:/* @__PURE__ */ t(`clipPath`,{id:v,children:/* @__PURE__ */ t(`rect`,{x:0,y:0,width:rn,height:500})})}),/* @__PURE__ */ t(`rect`,{x:0,y:0,width:rn,height:_,fill:`transparent`}),/* @__PURE__ */ t(`path`,{className:`ring`,d:`M 20 500 A ${sn} ${sn} 0 0 1 980 500 L 870 500 A ${ln} ${ln} 0 0 0 130 500 Z`,strokeWidth:3}),/* @__PURE__ */ t(`path`,{d:x(-90,90),fill:`none`,stroke:W.grey,strokeWidth:30}),/* @__PURE__ */ t(`path`,{d:x(-66,-30),fill:`none`,stroke:W.port,strokeWidth:30}),/* @__PURE__ */ t(`path`,{d:x(30,66),fill:`none`,stroke:W.starboard,strokeWidth:30}),/* @__PURE__ */ t(`g`,{clipPath:`url(#${v})`,children:/* @__PURE__ */ t(`g`,{className:`rot`,style:{transform:`rotate(${s.get(`heading`,f===null?null:-f)}deg)`},children:b})}),d===2&&m!==null?/* @__PURE__ */ t(`g`,{clipPath:`url(#${v})`,children:/* @__PURE__ */ t(`g`,{className:`rot`,style:{transform:`rotate(${s.get(`awa`,m)}deg)`},children:/* @__PURE__ */ t(`path`,{d:`M 500 25 L 482 70 L 518 70 Z`,fill:W.yellow,stroke:W.yellowDark,strokeWidth:3})})}):null,c===null?null:/* @__PURE__ */ t(`g`,{clipPath:`url(#${v})`,children:/* @__PURE__ */ n(`g`,{transform:`rotate(${c} 500 500)`,children:[/* @__PURE__ */ t(`line`,{x1:500,y1:160,x2:500,y2:70,stroke:W.drag,strokeWidth:6,strokeLinecap:`round`,opacity:.8}),/* @__PURE__ */ t(`path`,{d:`M 500 25 L 478 76 L 522 76 Z`,fill:W.drag,stroke:`#a04a00`,strokeWidth:3})]})}),/* @__PURE__ */ t(`path`,{className:`fg`,d:`M 500 91 L 474 131 L 526 131 Z`,opacity:.5}),r.bare?null:/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ t(`text`,{className:`dim`,x:90,y:50,fontSize:28,fontWeight:700,textAnchor:`middle`,children:`HDG`}),/* @__PURE__ */ t(`text`,{className:`fg`,x:90,y:108,fontSize:56,fontWeight:700,textAnchor:`middle`,children:`${j(f)}°`})]}),i?/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ t(`text`,{className:d===2?void 0:`dim`,fill:d===2?W.yellowDark:void 0,x:910,y:50,fontSize:28,fontWeight:700,textAnchor:`middle`,children:`AWA`}),/* @__PURE__ */ t(`text`,{className:d===2?void 0:`dim`,fill:d===2?W.yellow:void 0,x:910,y:108,fontSize:56,fontWeight:700,textAnchor:`middle`,children:`${m===null?`--`:Math.abs(Math.round(m))}°`})]}):null,/* @__PURE__ */ t(`text`,{className:y?void 0:`dim`,fill:y?.color,x:500,y:300,fontSize:r.bare?60:42,fontWeight:700,textAnchor:`middle`,children:y?o(y.word).toUpperCase():`---`}),C,S]})}var Sn=[[`noWay`,`noDeepWay`],[`land`,`overLand`],[`shallow`,`tooShallow`],[`unknown`,`depthUnknown`]];function Cn(e){let{view:r,plan:i,colors:a,isEditing:o}=e,s=e=>ct(e.map(r.toScreen)),c=i.legs.flatMap(e=>e.problems),l=o?13:10;return/* @__PURE__ */ n(`g`,{className:`plan`,fill:`none`,strokeLinejoin:`round`,strokeLinecap:`round`,children:[i.legs.map((e,n)=>/* @__PURE__ */ t(`polyline`,{points:s(e.points),stroke:a.halo,strokeOpacity:e.isReady?.85:.4,strokeWidth:7},`halo${n}`)),i.legs.map((e,n)=>/* @__PURE__ */ t(`polyline`,{className:e.isReady?void 0:`searching`,points:s(e.points),stroke:a.route,strokeWidth:3.5,strokeDasharray:e.isReady?void 0:`1 9`},`leg${n}`)),c.map((e,r)=>/* @__PURE__ */ n(`g`,{children:[/* @__PURE__ */ t(`polyline`,{points:s(e.points),stroke:a.halo,strokeWidth:7}),/* @__PURE__ */ t(`polyline`,{points:s(e.points),stroke:e.type===`harbor`?a.route:z,strokeWidth:e.type===`harbor`?2.5:4.5,strokeDasharray:e.type===`harbor`?`3 6`:`7 8`})]},`problem${r}`)),i.waypoints.map((i,s)=>{let c=r.toScreen(i);return/* @__PURE__ */ n(`g`,{transform:`translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})`,children:[s===e.selected?/* @__PURE__ */ t(`circle`,{r:l+6,stroke:a.route,strokeWidth:3,fill:a.halo,fillOpacity:.6}):null,/* @__PURE__ */ t(`circle`,{r:l,fill:a.route,stroke:a.halo,strokeWidth:2}),/* @__PURE__ */ t(`text`,{fill:a.halo,stroke:`none`,fontSize:o?14:12,fontWeight:700,textAnchor:`middle`,dy:`0.36em`,children:s+1}),i.name?/* @__PURE__ */ t(`text`,{x:l+6,y:-6,fill:a.route,stroke:a.halo,fontSize:13,fontWeight:600,children:i.name}):null]},s)})]})}function wn(e){let{plan:r,selected:i,comma:a,word:o}=e,{isReady:s,distance:c,minDepth:l,safeDepth:u,speed:d}=r,f=r.waypoints.length>1,p=r.legs.flatMap(e=>e.problems),m=r.legs.findIndex(e=>e.isDetour)+1,h=e=>e===null?`—`:`${A(e,1,a)} m`,g=[[o(`routeLength`),V(c,a)],[`${o(`duration`)}${d?` (${A(d,d%1?1:0,a)} kn)`:``}`,H(d?c/d*60:null)]];r.hasNoDepths||g.push([o(`shallowest`),h(l),l!==null&&u!==null&&l<u],[o(`neededDepth`),h(u)]);let _=(t,i)=>{let a=t===`noWay`?r.legs.filter(e=>e.noWay).map(({points:e})=>({type:`land`,points:e})):p.filter(e=>e.type===t);return a.length?/* @__PURE__ */ n(`button`,{type:`button`,className:`bad`,onClick:()=>e.onShow(a),children:[o(i),a.length>1?` (${a.length})`:``]},t):null},v=[[`undo`,o(`undo`),e.onUndo,r.canUndo],i?[r.waypoints[i].direct?`route`:`straight`,o(r.waypoints[i].direct?`findWay`:`straightLine`),()=>e.onDirect(i),!0]:[`reverse`,o(`reverse`),e.onReverse,f],[`trash`,i===null?o(`deleteAll`):o(`deletePoint`).replace(`{n}`,String(i+1)),e.onDelete,r.waypoints.length>0]],y=(e,r,i,a=!0)=>/* @__PURE__ */ n(`button`,{type:`button`,disabled:!a,"aria-label":r,title:r,onClick:i,children:[/* @__PURE__ */ t(`svg`,{viewBox:`0 0 24 24`,"aria-hidden":`true`,children:/* @__PURE__ */ t(`path`,{d:B[e]})}),/* @__PURE__ */ t(`span`,{children:r})]},e),{active:b,choice:x}=e;return/* @__PURE__ */ n(`div`,{className:f?`card planner routed`:`card planner`,children:[/* @__PURE__ */ n(`header`,{children:[/* @__PURE__ */ t(`h3`,{children:o(`planRoute`)}),/* @__PURE__ */ t(`button`,{type:`button`,"aria-label":o(`close`),onClick:e.onClose,children:`×`})]}),f?/* @__PURE__ */ t(`dl`,{children:g.map(([e,n,r])=>[/* @__PURE__ */ t(`dt`,{children:e},`${e}-name`),/* @__PURE__ */ t(`dd`,{className:s&&r?`bad`:void 0,children:s?n:`…`},`${e}-value`)])}):/* @__PURE__ */ t(`p`,{children:o(`planHint`)}),f&&!s?/* @__PURE__ */ t(`p`,{role:`status`,children:o(`searching`)}):null,s&&r.hasNoDepths?/* @__PURE__ */ t(`p`,{className:`bad`,children:o(`noDepths`)}):null,s&&!r.hasNoDepths?Sn.map(([e,t])=>_(e,t)):null,s&&m>0&&m!==i?/* @__PURE__ */ t(`button`,{type:`button`,className:`bad`,onClick:()=>e.onSelect(m),children:o(`detour`)}):null,s&&p.some(e=>e.type===`harbor`)?/* @__PURE__ */ t(`p`,{children:o(`harborPart`)}):null,x?/* @__PURE__ */ n(`div`,{className:`choice`,children:[/* @__PURE__ */ t(`p`,{children:o(`whichRoute`)}),x.map((r,i)=>/* @__PURE__ */ n(`button`,{type:`button`,onClick:()=>e.onChoose(r),children:[r.name||`${o(`route`)} ${i+1}`,/* @__PURE__ */ t(`span`,{children:o(`points`).replace(`{n}`,String(r.points.length))})]},i)),/* @__PURE__ */ t(`button`,{type:`button`,onClick:()=>e.onChoose(null),children:o(`cancel`)})]}):null,e.note?/* @__PURE__ */ t(`p`,{className:`bad`,children:e.note}):null,b?/* @__PURE__ */ t(`div`,{className:`offer`,children:/* @__PURE__ */ n(`button`,{type:`button`,onClick:e.onTakeActive,children:[/* @__PURE__ */ t(`svg`,{viewBox:`0 0 24 24`,"aria-hidden":`true`,children:/* @__PURE__ */ t(`path`,{d:B.take})}),/* @__PURE__ */ t(`b`,{children:b.name?`${o(`takeRoute`)}: ${b.name}`:o(`takeRoute`)}),/* @__PURE__ */ t(`span`,{children:o(`points`).replace(`{n}`,String(b.count))})]})}):null,/* @__PURE__ */ t(`footer`,{children:v.map(([e,t,n,r])=>y(e,t,n,r))}),/* @__PURE__ */ n(`footer`,{children:[y(`open`,o(`openGpx`),e=>e.currentTarget.nextElementSibling?.click()),/* @__PURE__ */ t(`input`,{type:`file`,accept:`.gpx,application/gpx+xml,application/xml,text/xml`,hidden:!0,onChange:t=>{let n=t.currentTarget,r=n.files?.[0];n.value=``,r?.text().then(e.onOpenGpx,()=>e.onOpenGpx(``))}}),y(`save`,o(`saveGpx`),e.onSaveGpx,s)]}),/* @__PURE__ */ t(`small`,{children:o(`planNote`)})]})}var Tn=6e3,En=50,Dn={factor:2.5,distance:2},On=1,kn=4;function An(e){try{return typeof e==`string`?JSON.parse(e):e}catch{return null}}function jn(e){let t=An(e),n=[];for(let e of Array.isArray(t)?t:[])if(typeof e?.lat==`number`&&typeof e.lon==`number`){let{lat:t,lon:r,name:i,direct:a}=e;n.push({lat:t,lon:r,...i?{name:String(i)}:void 0,...a?{direct:!0}:void 0})}return n}var Mn=([e,t])=>({lat:e,lon:t});function Nn(e,t,n){let r=(t,n)=>{let r=n,i=1/0;for(let a=n;a<e.length-1;a++){let[n,o]=[e[a],e[a+1]],s=Math.cos(t.lat*Math.PI/180),[c,l]=[(o.lon-n.lon)*s,o.lat-n.lat],[u,d]=[(t.lon-n.lon)*s,t.lat-n.lat],f=c*c+l*l,p=f?Math.max(0,Math.min(1,(u*c+d*l)/f)):0,m=Math.hypot(u-p*c,d-p*l);m<i-2e-6&&(i=m,r=a)}return r},i=r(t,0);return[t,...e.slice(i+1,r(n,i)+1),n]}var Pn=class{waypoints=[];legs=[];isCalculating=!1;hasNoDepths=!1;#e=null;#t=null;#n=null;#r=[];#i;constructor(e){this.#i=e}get canUndo(){return!!this.#r.length}get isReady(){return!this.isCalculating&&this.legs.length>0&&this.legs.every(e=>e.isReady)}get distance(){return this.legs.reduce((e,t)=>e+t.distance,0)}get minDepth(){return this.#e?.minDepth??null}get safeDepth(){return this.#e?.safeDepth??null}get speed(){return this.#e?.speed||0}update(e,t,n,r=Date.now()){let i=jn(e);this.#t&&(JSON.stringify(i)===this.#t.json||r>this.#t.until)&&(this.#t=null),!this.#t&&!this.#n&&(this.waypoints=i);let a=An(t);this.#e=Array.isArray(a?.waypoints)&&Array.isArray(a.legs)?a:null,this.isCalculating=n===On,this.hasNoDepths=n===kn,this.#a()}#a(){let e=/* @__PURE__ */ new Map,t=(e,t)=>[e.lat,e.lon,t.lat,t.lon,!!t.direct].join();this.#e?.waypoints.forEach((n,r,i)=>{let a=r?this.#e.legs[r-1]:void 0;a&&e.set(t(i[r-1],n),a)});let{waypoints:n}=this;this.legs=n.slice(1).map((r,i)=>{let a=n[i],o=e.get(t(a,r));if(!o)return{points:[a,r],distance:0,problems:[],noWay:!1,isReady:!1,isDetour:!1};let s=o.points.map(Mn),c=M(a.lat,a.lon,r.lat,r.lon)/T;return{points:s,distance:o.distance,problems:o.problems.map(e=>({type:e.type,points:Nn(s,Mn(e.from),Mn(e.to))})),noWay:!!o.noWay,isReady:!0,isDetour:o.distance>c*Dn.factor&&o.distance>c+Dn.distance}})}#o(e){let t=JSON.stringify(e);this.waypoints=e,this.#n=null,this.#t={json:t,until:Date.now()+Tn},this.#a(),this.#i(t)}change(e){if(e.length>100){this.cancelDrag();return}this.#r.push(this.#n||this.waypoints),this.#r.splice(0,this.#r.length-En);let t=e=>Math.round(e*1e6)/1e6;this.#o(e.map(e=>({...e,lat:t(e.lat),lon:t(e.lon)})))}reverse(){let{waypoints:e}=this;this.change([...e].reverse().map(({direct:t,...n},r)=>({...n,...e[e.length-r]?.direct?{direct:!0}:void 0})))}toggleDirect(e){this.change(this.waypoints.map((t,n)=>{let{direct:r,...i}=t;return n===e?r?i:{...i,direct:!0}:t}))}insert(e,t){let n=[...this.waypoints],r=n[e]?.direct;return n.splice(e,0,{lat:t.lat,lon:t.lon,...r?{direct:r}:void 0}),n}undo(){let e=this.#r.pop();e&&this.#o(e)}drag(e){this.#n||=this.waypoints,this.waypoints=e,this.#a()}drop(){this.#n&&this.change(this.waypoints)}cancelDrag(){this.#n&&(this.waypoints=this.#n,this.#n=null,this.#a())}},Fn=15e3,In=3e5,Ln=[.5,1,1.5,2,3,4,5,8,10,15],Rn=[1,2,5,10,15,30,60,120,180,360,720,1440],zn=34,Bn=6;async function Vn(e,t,n,r,i){if(!e)return null;let a;try{let o=await Promise.race([e.sendTo(t,`getTrack`,{from:n,to:r,max:i}),new Promise(e=>{a=setTimeout(e,Fn,null)})]);return Array.isArray(o?.points)?o.points.map(([e,t,n,r])=>({lat:t,lon:n,ts:e,sog:r})):null}catch{return null}finally{clearTimeout(a)}}function Hn(e,t){let n=t.ts-e.ts;return n>In||n<=0?null:typeof e.sog==`number`&&typeof t.sog==`number`?(e.sog+t.sog)/2:t.sog??M(e.lat,e.lon,t.lat,t.lon)/1852/n*36e5}function Un(e){let t=[];for(let n=1;n<e.length;n++){let r=Hn(e[n-1],e[n]);r!==null&&t.push(r)}t.sort((e,t)=>e-t);let n=t.length?t[Math.floor((t.length-1)*.98)]:0;return Ln.find(e=>e*5>=n)??Ln[Ln.length-1]}function Wn(e){let t=e.reduce((e,{a:t,b:n})=>e+Math.hypot(n.x-t.x,n.y-t.y),0),n=e.reduce((e,{from:t,to:n})=>e+n-t,0)/6e4,r=Rn.find(e=>t/n*e>=zn)??0,i=r*6e4,a=[];for(let{a:t,b:n,from:r,to:o}of i?e:[]){let[e,s]=[n.x-t.x,n.y-t.y],c=Math.hypot(e,s),l={x:-s/c*Bn,y:e/c*Bn};for(let n=Math.ceil((r+1)/i)*i;c>.5&&n<=o;n+=i){let i=(n-r)/(o-r),[c,u]=[t.x+e*i,t.y+s*i];a.push([{x:c-l.x,y:u-l.y},{x:c+l.x,y:u+l.y}])}}return{marks:a,markMinutes:r}}function Gn(e,t,n,r){let i=[],a=[],o=[],s=[],c=({x:e,y:t})=>e>-50&&t>-50&&e<r.w+50&&t<r.h+50,l=0,u=e.length?t(e[0]):{x:0,y:0},d=null,f=0,p=0;for(let r=1;r<e.length;r++){let m=t(e[r]),h=Hn(e[r-1],e[r]),g=Math.hypot(m.x-u.x,m.y-u.y);if(h===null)g>1&&o.push([u,m]),d=null;else{let t=M(e[r-1].lat,e[r-1].lon,e[r].lat,e[r].lon)+.01;f+=t,p+=t*h;let o=r===e.length-1||Hn(e[r],e[r+1])===null;if(g<2&&!o)continue;let _=Math.min(4,Math.floor(p/f/n));d?a[a.length-1].speed!==_&&a.push({speed:_,points:[u]}):(d=[u],i.push(d),a.push({speed:_,points:[u]})),d.push(m),a[a.length-1].points.push(m),(c(u)||c(m))&&s.push({a:u,b:m,from:e[l].ts,to:e[r].ts})}u=m,l=r,f=0,p=0}return{lines:i,parts:a,gaps:o,...Wn(s)}}function Kn(e,t,n,r){let i=null,a=r,o=e.length?t(e[0]):n;for(let r=1;r<e.length;r++){let[s,c]=[e[r-1],e[r]],l=t(c),[u,d]=[l.x-o.x,l.y-o.y],f=u*u+d*d,p=f?Math.max(0,Math.min(1,((n.x-o.x)*u+(n.y-o.y)*d)/f)):0,m=Math.hypot(o.x+p*u-n.x,o.y+p*d-n.y);o=l;let h=m<a?Hn(s,c):null;h!==null&&(a=m,i={lat:s.lat+(c.lat-s.lat)*p,lon:s.lon+(c.lon-s.lon)*p,ts:s.ts+(c.ts-s.ts)*p,sog:h})}return i}async function qn(e,t,n,r,i,a,o){let s=n[r],c=n[i];if(!e||!t||!s?.common?.custom?.[t]||!c?.common?.custom?.[t])return null;try{if(!(await e.getState(`system.adapter.${t}.alive`))?.val)return null;let n=Date.now(),s={instance:t,start:n-a,end:n,aggregate:`none`,...o?{count:o,limit:o,returnNewestEntries:!0}:void 0},[c,l]=await Promise.all([e.getHistory(r,s),e.getHistory(i,s)]);if(!Array.isArray(c)||!Array.isArray(l))return null;let u=/* @__PURE__ */ new Map;for(let e of c){let t=fe(e.val);t!==null&&e.ts&&u.set(Math.floor(e.ts/1e3),t)}let d=[];for(let e of l){let t=fe(e.val),n=e.ts?u.get(Math.floor(e.ts/1e3)):void 0;t!==null&&n!==void 0&&e.ts&&d.push({lat:n,lon:t,ts:e.ts})}return d}catch{return null}}function Jn(e,t){let n=Math.ceil(e.length/t);return n<2?e:e.filter((t,r)=>r%n===0||r===e.length-1)}function Yn(e,t){let n=Un(t);return{...Gn(t,e.toScreen,n,e),step:n}}function Xn(r){let{track:i,colors:a}=r,o=([e,t])=>`M${e.x.toFixed(1)},${e.y.toFixed(1)}L${t.x.toFixed(1)},${t.y.toFixed(1)}`,s=i.marks.map(o).join(``);return/* @__PURE__ */ n(`g`,{className:`track`,fill:`none`,strokeLinejoin:`round`,strokeLinecap:`round`,children:[i.gaps.length?/* @__PURE__ */ t(`path`,{d:i.gaps.map(o).join(``),stroke:a.ink,strokeOpacity:.6,strokeWidth:2,strokeDasharray:`0.1 6`}):null,s?/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ t(`path`,{d:s,stroke:a.halo,strokeWidth:4.5}),/* @__PURE__ */ t(`path`,{d:s,stroke:a.ink,strokeWidth:1.8})]}):null,i.lines.map((e,n)=>/* @__PURE__ */ t(`polyline`,{points:ct(e),stroke:a.halo,strokeWidth:6.5},`line${n}`)),i.parts.map((e,n)=>/* @__PURE__ */ t(`polyline`,{points:ct(e.points),stroke:a.speeds[e.speed],strokeWidth:3.8},`part${n}`))]})}function Zn(e){return e<60?`${e} min`:`${e/60} h`}function Qn(e){let{step:r,markMinutes:i}=e.track;return/* @__PURE__ */ n(`div`,{className:`speeds`,style:{color:e.colors.ink},children:[e.colors.speeds.map((i,a)=>/* @__PURE__ */ n(`span`,{children:[/* @__PURE__ */ t(`i`,{style:{background:i}}),A(a*r,r%1?1:0,e.comma),a===4?`+ kn`:``]},i)),i?/* @__PURE__ */ n(`span`,{className:`mark`,children:[/* @__PURE__ */ t(`b`,{}),Zn(i)]}):null]})}var $n=15e3,er=3e4,tr=40,nr=/^marine-vision\.\d+\.boats\.list$/;async function rr(e){try{let t=await e.getObjectViewSystem(`state`,`marine-vision.`,`marine-vision.香`);return Object.keys(t||{}).filter(e=>nr.test(e)).sort().flatMap(e=>[e,`system.adapter.${e.replace(`.boats.list`,``)}.alive`])}catch{return[]}}function ir(e,t){return typeof t!=`string`||t===`*`?e:e.filter(e=>e===`${t}.boats.list`||e===`system.adapter.${t}.alive`)}function G(e){return typeof e==`number`&&Number.isFinite(e)?e:null}function ar(e,t){let n=e;if(typeof e==`string`)try{n=JSON.parse(e)}catch{return[]}if(!Array.isArray(n))return[];let r=[];for(let e of n){let n=G(e?.lat),i=G(e?.lon);e&&typeof e.id==`string`&&e.id&&n!==null&&i!==null&&r.push({key:`${t}/${e.id}`,instance:t,id:e.id,mmsi:typeof e.mmsi==`number`||typeof e.mmsi==`string`?String(e.mmsi):``,name:typeof e.name==`string`?e.name.trim():``,lat:n,lon:i,estimated:e.source===`image`,certain:e.certain===!0,distance:G(e.distance),min:G(e.min),max:G(e.max),bearing:G(e.bearing),seen:G(e.seen)??0,image:G(e.image),approx:e.approx===!0})}return r}async function or(e,t,n){let r;try{let i=await Promise.race([e.sendTo(t.instance,`boatImage`,{id:t.id}),new Promise(e=>{r=setTimeout(()=>e(null),$n)})]);if(i?.data){n.src=`data:${i.contentType||`image/jpeg`};base64,${i.data}`,n.time=i.time||n.asked,n.approx=!!i.approx;return}}catch{}finally{clearTimeout(r)}n.failed=Date.now()}var sr=class{#e=[];#t=/* @__PURE__ */ new Map;#n=/* @__PURE__ */ new Map;update(e,t,n,r){let i=[];for(let a of e){if(!nr.test(a))continue;let e=t[a]?.val,o=this.#t.get(a),s=a.replace(`.boats.list`,``);o&&o.val===e||(o={val:e,boats:ar(e,s)},this.#t.set(a,o));let c=!!t[`system.adapter.${s}.alive`]?.val;i.push(...o.boats.filter(e=>c||n-e.seen<=r))}this.#e=i}getEstimated(e){return this.#e.filter(t=>t.estimated&&!(t.mmsi&&e(t.mmsi)))}getShip(e){let t=this.#e.filter(t=>t.mmsi===e);return t.find(e=>e.image!==null)??t[0]}getPhoto(e,t,n){if(t.image===null)return null;let r=this.#n.get(t.key),i=r?.asked!==t.image,a=!!r?.failed&&Date.now()-r.failed>er;if(e&&(i||a)){r={src:r?.src||``,time:r?.time||t.image,approx:r?.src?r.approx:t.approx,asked:t.image,failed:0},this.#n.delete(t.key),this.#n.set(t.key,r);for(let e of this.#n.keys()){if(this.#n.size<=tr)break;this.#n.delete(e)}or(e,t,r).then(n)}return r&&(r.src||!r.failed)?r:null}},K=500,q=500,cr=451,lr=25,ur=390,dr=128,fr=118,pr=447,mr=428,hr=40,gr=`m 451.77021,55.078207 42.08541,-33.202814 a 12.555638,12.555638 0.26446337 0 1 15.64423,0.07221 l 42.20046,33.930296 a 15.557694,15.557694 71.53185 0 1 5.32954,15.957795 L 504.17034,279.76529 a 2.5373267,2.5373267 0.02614114 0 1 -4.91879,-0.002 L 446.37431,70.966036 a 15.416336,15.416336 108.75875 0 1 5.3959,-15.887829 z`,J={face:`#000000`,ring:`#191c1d`,grey:`#B5B5B5`,contrast:`#FFFFFF`,port:`#8F0000`,starboard:`#008700`,yellow:`#ffdf00b6`,orange:`#ff9100`,pink:`#FC0FC0`,blue:`#3298ff`,north:`#3a8dff`,south:`#ff3b3b`},_r=`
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
`;function vr(e){if(e.heading===null||e.cog===null||e.sog===null||e.stw===null)return null;let t=e.sog*Math.sin(e.cog*w)-e.stw*Math.sin(e.heading*w),n=e.sog*Math.cos(e.cog*w)-e.stw*Math.cos(e.heading*w),r=Math.sqrt(t*t+n*n);return r<.05?null:{setRel:O(D(Math.atan2(t,n)*180/Math.PI)-e.heading),drift:r}}function yr(e,t){let{heading:n,cog:r}=e,i=vr(e);return{dial:t.get(`dial`,n===null?null:-n),awa:t.get(`awa`,e.awa),twa:t.get(`twa`,e.twa),cog:t.get(`cog`,r!==null&&n!==null?O(r-n):null),set:t.get(`set`,i?i.setRel:null)}}function br(e,t,n,r,i){let a=r-i*1e3,o=e.filter(e=>e.ts>=a);return t!==null&&i>0&&n>=a&&!o.some(e=>e.ts===n)&&o.push({val:t,ts:n}),o}function Y({angle:e,className:n,children:r}){return/* @__PURE__ */ t(`g`,{className:`rot${n?` ${n}`:``}`,style:{transform:`rotate(${e}deg)`},children:r})}function xr({x:e,y:r,name:i,value:a,unit:o,color:s}){return/* @__PURE__ */ n(`g`,{className:`corner ${s}`,textAnchor:`middle`,children:[/* @__PURE__ */ t(`text`,{x:e,y:r,fontSize:42,fontWeight:700,children:i}),/* @__PURE__ */ t(`text`,{x:e,y:r+70,fontSize:72,fontWeight:800,children:a}),/* @__PURE__ */ t(`text`,{x:e,y:r+115,fontSize:36,fontWeight:600,children:o})]})}function Sr(r){let{values:i,angles:a,closeHauled:o,uid:s}=r,{heading:c,awa:l,twa:u}=i,d=vr(i),f=k(K,q,351,320),p=k(K,q,351,hr),m=r.now,h=r.historySeconds*1e3,g=[];h>0&&r.history.forEach((e,n)=>{let r=m-e.ts,i=.85*(1-r/h);r>=0&&i>.02&&g.push(/* @__PURE__ */ t(`rect`,{x:483,y:154,width:34,height:226,fill:`url(#${s}-heat)`,fillOpacity:i,transform:`rotate(${D(e.val)} ${K} ${q})`},`h${e.ts}-${n}`))});let _=null;if(r.showSail&&l!==null){let e=180+l/2,r=k(K,400,220,e),i=220*Math.min(.5,Math.abs(l)/180*.5),a=k((K+r.x)/2,(400+r.y)/2,2*i,e+(l>=0?90:-90));_=/* @__PURE__ */ n(`g`,{opacity:.92,children:[/* @__PURE__ */ t(`line`,{x1:K,y1:400,x2:r.x,y2:r.y,stroke:`#888`,strokeWidth:5,strokeLinecap:`round`}),/* @__PURE__ */ t(`circle`,{cx:K,cy:400,r:7,fill:`#fff`}),/* @__PURE__ */ t(`path`,{d:`M ${K} 400 Q ${a.x} ${a.y} ${r.x} ${r.y} Z`,fill:`rgba(255,255,255,0.22)`,stroke:`#fff`,strokeWidth:4,strokeLinejoin:`round`})]})}let v=null;if(d){let e=Math.min(1,d.drift/3)*180+80,r=q-e,i=q-(e-140);v=/* @__PURE__ */ n(Y,{angle:a.set,className:`set`,children:[/* @__PURE__ */ t(`line`,{x1:K,y1:i,x2:K,y2:r,stroke:`url(#${s}-set)`,strokeWidth:7,strokeLinecap:`round`}),/* @__PURE__ */ t(`polygon`,{points:`${K},${r-10} 468,${r+50} ${K},${r+40} 532,${r+50}`,fill:J.blue})]})}let y=[0,30,60,90,120,150,180,210,240,270,300,330];return/* @__PURE__ */ n(`svg`,{className:`dial wind-dial`,viewBox:`0 0 1000 1000`,preserveAspectRatio:`xMidYMid meet`,children:[/* @__PURE__ */ n(`defs`,{children:[/* @__PURE__ */ n(`linearGradient`,{id:`${s}-port`,x1:`500`,y1:`500`,x2:`640`,y2:`500`,gradientUnits:`userSpaceOnUse`,children:[/* @__PURE__ */ t(`stop`,{offset:`0`,stopColor:J.grey,stopOpacity:.75}),/* @__PURE__ */ t(`stop`,{offset:`1`,stopColor:J.grey,stopOpacity:0})]}),/* @__PURE__ */ n(`linearGradient`,{id:`${s}-stbd`,x1:`500`,y1:`500`,x2:`360`,y2:`500`,gradientUnits:`userSpaceOnUse`,children:[/* @__PURE__ */ t(`stop`,{offset:`0`,stopColor:J.grey,stopOpacity:.75}),/* @__PURE__ */ t(`stop`,{offset:`1`,stopColor:J.grey,stopOpacity:0})]}),/* @__PURE__ */ n(`radialGradient`,{id:`${s}-heat`,cx:`0.5`,cy:`0.2`,r:`0.7`,children:[/* @__PURE__ */ t(`stop`,{offset:`0`,stopColor:J.port,stopOpacity:1}),/* @__PURE__ */ t(`stop`,{offset:`0.45`,stopColor:J.port,stopOpacity:.55}),/* @__PURE__ */ t(`stop`,{offset:`1`,stopColor:J.port,stopOpacity:0})]}),/* @__PURE__ */ n(`linearGradient`,{id:`${s}-set`,gradientUnits:`userSpaceOnUse`,x1:K,y1:240,x2:K,y2:420,children:[/* @__PURE__ */ t(`stop`,{offset:`0`,stopColor:J.blue,stopOpacity:1}),/* @__PURE__ */ t(`stop`,{offset:`1`,stopColor:J.blue,stopOpacity:.1})]})]}),/* @__PURE__ */ t(`circle`,{cx:K,cy:q,r:cr,fill:J.face}),/* @__PURE__ */ t(`circle`,{cx:K,cy:q,r:cr-lr/2,fill:`none`,stroke:J.grey,strokeWidth:lr}),/* @__PURE__ */ t(`circle`,{cx:K,cy:q,r:386,fill:`none`,stroke:J.ring,strokeWidth:80}),/* @__PURE__ */ t(`path`,{d:ue(K,q,mr,450,360-o,360),fill:J.port}),/* @__PURE__ */ t(`path`,{d:ue(K,q,mr,450,0,o),fill:J.starboard}),/* @__PURE__ */ n(Y,{angle:a.dial,children:[/* @__PURE__ */ t(`g`,{children:Array.from({length:36},(e,t)=>t*10).filter(e=>e%30).map(e=>{let n=k(K,q,448.5,e),r=k(K,q,437,e);return/* @__PURE__ */ t(`line`,{x1:n.x,y1:n.y,x2:r.x,y2:r.y,stroke:J.contrast,strokeWidth:3},`m${e}`)})}),/* @__PURE__ */ t(`g`,{children:y.map(e=>{let n=k(K,q,432,e),r=k(K,q,pr,e);return/* @__PURE__ */ t(`line`,{x1:n.x,y1:n.y,x2:r.x,y2:r.y,stroke:J.contrast,strokeWidth:8},`M${e}`)})}),/* @__PURE__ */ t(`g`,{children:y.map(e=>{let n=e%90==0,r=e===0?`N`:e===90?`E`:e===180?`S`:e===270?`W`:String(e),i=k(K,q,ur,e),a=e===0||e===180?62:n?54:44;if(c!==null){let t=k(K,q,ur,e-c);if(t.y-a/2<fr&&Math.abs(t.x-K)<dr+a)return null}return/* @__PURE__ */ t(`text`,{x:i.x,y:i.y,textAnchor:`middle`,dominantBaseline:`central`,fontSize:a,fontWeight:n?700:400,fill:e===0?J.north:e===180?J.south:J.contrast,transform:`rotate(${e} ${i.x} ${i.y})`,children:r},`l${e}`)})})]}),/* @__PURE__ */ t(`path`,{d:`M 500 200 C 615 270, 680 500, 570 790`,fill:`none`,stroke:`url(#${s}-port)`,strokeWidth:6,strokeLinecap:`round`}),/* @__PURE__ */ t(`path`,{d:`M 500 200 C 385 270, 320 500, 430 790`,fill:`none`,stroke:`url(#${s}-stbd)`,strokeWidth:6,strokeLinecap:`round`}),/* @__PURE__ */ t(`line`,{x1:430,y1:790,x2:570,y2:790,stroke:J.grey,strokeOpacity:.3,strokeWidth:6,strokeLinecap:`round`}),_,g.length?/* @__PURE__ */ t(`g`,{className:`heat`,children:g}):null,l===null?null:/* @__PURE__ */ n(Y,{angle:a.awa,children:[/* @__PURE__ */ t(`line`,{x1:K,y1:q,x2:f.x,y2:f.y,stroke:J.contrast,strokeWidth:3,strokeDasharray:`40 20`,strokeOpacity:.6}),/* @__PURE__ */ t(`line`,{x1:K,y1:q,x2:p.x,y2:p.y,stroke:J.contrast,strokeWidth:3,strokeDasharray:`40 20`,strokeOpacity:.6}),/* @__PURE__ */ t(`path`,{d:gr,transform:`matrix(0.6745560,0,0,0.7878389,161.63,57)`,fill:J.orange}),/* @__PURE__ */ t(`text`,{x:K,y:142,textAnchor:`middle`,dominantBaseline:`central`,fontSize:60,fontWeight:700,fill:J.face,children:`A`})]}),u===null?null:/* @__PURE__ */ n(Y,{angle:a.twa,className:`twa`,children:[/* @__PURE__ */ t(`path`,{d:gr,transform:`matrix(0.5134876,0,0,0.5997212,242.38,67)`,fill:J.yellow}),/* @__PURE__ */ t(`text`,{x:K,y:134,textAnchor:`middle`,dominantBaseline:`central`,fontSize:51,fontWeight:700,fill:J.face,children:`T`})]}),c!==null&&i.cog!==null?/* @__PURE__ */ n(Y,{angle:a.cog,children:[/* @__PURE__ */ t(`path`,{d:`M ${K} 69 L 485 99 L 515 99 Z`,fill:J.pink}),/* @__PURE__ */ t(`rect`,{x:492,y:99,width:16,height:80,fill:J.pink})]}):null,v,/* @__PURE__ */ t(`text`,{x:K,y:q,textAnchor:`middle`,dominantBaseline:`central`,fontSize:56,fontWeight:700,fill:J.contrast,children:r.speed(i.sog)}),/* @__PURE__ */ t(`text`,{x:K,y:542,textAnchor:`middle`,dominantBaseline:`central`,fontSize:24,fontWeight:500,fill:J.contrast,opacity:.6,children:r.unit}),/* @__PURE__ */ t(`rect`,{x:372,y:10,width:256,height:108,rx:24,fill:J.face,stroke:J.grey,strokeWidth:5,opacity:.7}),/* @__PURE__ */ n(`text`,{x:K,y:99,textAnchor:`middle`,fontSize:100,fontWeight:700,fill:J.contrast,children:[/* @__PURE__ */ t(`tspan`,{fontSize:60,children:r.mark(`heading`)}),c===null?`---°`:`${Math.round(D(c))}°`]}),r.bare?null:/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ t(xr,{x:95,y:60,name:`${r.mark(`aws`)}AWS`,value:r.speed(i.aws),unit:r.unit,color:`c-orange`}),/* @__PURE__ */ t(xr,{x:905,y:60,name:`${r.mark(`tws`)}TWS`,value:r.speed(i.tws),unit:r.unit,color:`c-yellow`}),/* @__PURE__ */ t(xr,{x:95,y:825,name:`${r.mark(`stw`)}STW`,value:r.speed(i.stw),unit:r.unit,color:`c-blue`}),/* @__PURE__ */ t(xr,{x:905,y:825,name:`${r.mark(`sog`)}SOG`,value:r.speed(i.sog),unit:r.unit,color:`c-pink`})]})]})}var X={rangeNm:2,safetyDepth:3,vectorMinutes:6,staleMinutes:10,cpaNm:.5,tcpaMinutes:12,trackHours:4},Cr=.03,wr=400,Tr=9e4,Er=6e5,Dr=1,Or=2500,kr=7,Ar=5,jr=`#0A1B30`,Z=.5,Mr=24,Nr=8,Pr=24,Fr=40,Q=12,Ir=20,Lr=1e4,Rr=2e3,zr=[4,24,168,720],Br=10,Vr=14,Hr=2,Ur=60,Wr=1.6,Gr=`M 0 -22 C 8 -12 10 0 9 15 Q 0 19 -9 15 C -10 0 -8 -12 0 -22 Z`,Kr=5e3,qr=1e4,Jr=[[`depths`,`depths`],[`seamarks`,`seamarks`],[`ais`,`aisTargets`],[`seen`,`boatsWithoutAis`],[`route`,`route`],[`track`,`track`],[`wind`,`wind`],[`rings`,`rangeRings`]],Yr=[[`heading`,[`vesselHeading.headingTrue`]],[`cog`,[`cogSogRapidUpdate.cogTrue`]],[`sog`,[`cogSogRapidUpdate.sog`]],[`stw`,[`speed.speedWaterReferenced`]],[`depth`,[`waterDepth.waterDepthTrue`,`waterDepth.depth`]],[`tws`,[`windData.windSpeedTrue`]],[`aws`,[`windData.windSpeedApparent`]],[`twd`,[`windData.windDirectionTrue`]]];function Xr(e,t){let n=1/0;for(let r=1;r<t.length;r++){let[i,a]=[t[r-1],t[r]],[o,s]=[a.x-i.x,a.y-i.y],c=o*o+s*s,l=c?Math.max(0,Math.min(1,((e.x-i.x)*o+(e.y-i.y)*s)/c)):0;n=Math.min(n,Math.hypot(i.x+l*o-e.x,i.y+l*s-e.y))}return n}function Zr({path:e}){return/* @__PURE__ */ t(`svg`,{viewBox:`0 0 24 24`,"aria-hidden":`true`,children:/* @__PURE__ */ t(`path`,{d:e})})}function $(e){return/* @__PURE__ */ n(`div`,{className:`cell ${e.className||``}`,children:[/* @__PURE__ */ t(`div`,{className:`name`,children:e.name}),/* @__PURE__ */ n(`div`,{className:`num`,children:[e.substitute?/* @__PURE__ */ t(Vt,{}):null,e.value,e.unit?/* @__PURE__ */ t(`small`,{children:e.unit}):null]})]})}function Qr(e){let[n,r]=V(e.nm,e.comma).split(` `);return/* @__PURE__ */ t($,{name:e.name,value:`${e.prefix||``}${n}`,unit:r})}function $r(e){let t=new Date(e),n=t.toLocaleTimeString([],{hour:`2-digit`,minute:`2-digit`,hourCycle:`h23`});return t.toDateString()===(/* @__PURE__ */ new Date()).toDateString()?n:`${t.toLocaleDateString([],{day:`2-digit`,month:`2-digit`})} ${n}`}var ei=0,ti=class extends nn{#e=`nmea-chart-${++ei}`;#t=new de;#n=new ze;#r=[];#i=``;#a=new sr;#o=[];#s=!1;#c=null;#l=``;#u=null;#d={w:0,h:0};#f=null;#p=null;#m=null;#h=null;#g=null;#_=null;#v=null;#y=null;#b=null;#x=null;#S=null;#C;#w=null;#T=null;#E=new Pt(()=>this.socket&&this.settings.instance?{socket:this.socket,instance:this.settings.instance}:null,()=>this.#ae());#D={};#O=!1;#k=null;#A=null;#j;#M=[];#N=[];#P=/* @__PURE__ */ new Map;#F=[];#I=``;#L=``;#R=null;#z=new Pn(e=>{this.setState(`${this.settings.instance}.route.waypoints`,e).catch(()=>{})});#B=!1;#V=null;#H=null;#U=0;#W=null;#G=null;#K=[];#q=[];#J=/* @__PURE__ */ new Map;#Y=``;#X=0;#Z=0;#Q=Date.now();#$=/* @__PURE__ */ new Map;#ee=null;#te=0;constructor(){super(`${et}${_r}${yn}`),this.throttleMs=250,this.tickMs=5e3}connectedCallback(){super.connectedCallback(),this.#u||=setInterval(()=>void this.#ie(),je)}disconnectedCallback(){super.disconnectedCallback(),this.#u&&=(clearInterval(this.#u),null),clearTimeout(this.#j),this.#A=null,clearTimeout(this.#C),this.#E.clear(),this.#S=null,cancelAnimationFrame(this.#te),this.#te=0,this.#$.clear(),this.#c=null}word(e){return dt(this.systemLang,e)??super.word(e)}getObjectIds(e){return[en,e.instance?`system.adapter.${e.instance}`:void 0]}getStateIds(e){let t=e.instance;return t?[`system.adapter.${t}.alive`,...(/* @__PURE__ */ `info.connection,info.boatName,info.boatType,info.catamaran,info.length,info.beam,info.draft,gnssPositionData.latitude,gnssPositionData.longitude,positionRapidUpdate.latitude,positionRapidUpdate.longitude,vesselHeading.headingTrue,seatalkPilotHeading.headingMagneticTrue,cogSogRapidUpdate.cogTrue,cogSogRapidUpdate.cog,cogSogRapidUpdate.sog,speed.speedWaterReferenced,waterDepth.waterDepthTrue,waterDepth.depth,windData.windAngleApparent,windData.windSpeedApparent,windData.windAngleTrue,windData.windSpeedTrue,windData.windDirectionTrue,rudder.position,autoPilot.available,autoPilot.state,autoPilot.heading,autoPilot.windAngle,navigationData.destinationLatitude,navigationData.destinationLongitude,navigationData.destinationWaypointNumber,crossTrackError.xte,navigationRouteWpInformation.routeName,navigationRouteWpInformation.list,route.waypoints,route.path,route.status,track.recording`.split(`,`)).map(e=>`${t}.${e}`),...this.#i===t?this.#r:[],...this.#re]:[]}get#ne(){return this.objects[`system.adapter.${this.settings.instance}`]?.native||{}}get#re(){return ir(this.#o,this.#ne.visionInstance)}async#ie(){let e=this.socket,t=this.settings.instance;if(!e||!t)return;let n=()=>e===this.socket&&t===this.settings.instance,r=()=>{let e=this.settings;this.settings=e};await Promise.all([Le(e,t,[...ke,...Ae]).then(e=>{n()&&(t!==this.#i||e.join()!==this.#r.join())&&(this.#r=e,this.#i=t,r())}),rr(e).then(e=>{n()&&e.join()!==this.#o.join()&&(this.#o=e,r())})])}#ae(){this.#te||=requestAnimationFrame(()=>{if(this.#te=0,this.isConnected){let e=this.throttleMs;this.throttleMs=0,this.render(),this.throttleMs=e}})}#oe=e=>{this.#p?.disconnect(),this.#p=null,this.#f?.removeEventListener(`wheel`,this.#He),this.#f=e,e&&(this.#p=new ResizeObserver(e=>{let{width:t,height:n}=e[0].contentRect;(t!==this.#d.w||n!==this.#d.h)&&(this.#d={w:t,h:n},this.#ae())}),this.#p.observe(e),e.addEventListener(`wheel`,this.#He,{passive:!1}))};get#se(){let{draft:e}=this.#ce;return this.settings.safetyDepth||(e?e+Dr:X.safetyDepth)}get#ce(){let{instance:e}=this.settings,t=t=>this.num(`${e}.info.${t}`)||void 0,n=this.states[`${e}.info.boatType`]?.val,r=!!this.states[`${e}.info.catamaran`]?.val,i;return n===`motor`?i=r?`motorCat`:`motor`:(n===`sail`||r)&&(i=r?`sailCat`:`sail`),{kind:i,length:t(`length`),beam:t(`beam`),draft:t(`draft`)}}get#le(){return(this.settings.vectorMinutes||X.vectorMinutes)/60}#ue(){let e=Date.now();for(let[t,n]of Object.entries(this.states))n&&n.ts>this.#Z&&!this.#o.includes(t)&&(this.#Z=n.ts,this.#X=e-n.ts);this.#Q=e-this.#X}get#de(){let e=Number(this.#ne.updateAtLeastEveryMs);return Math.max(Tr,Number.isFinite(e)?e*1.5:0)}#fe(e){let t=this.states[e];return!!t&&!t.val}get#pe(){return this.#fe(`system.adapter.${this.settings.instance}.alive`)}get#me(){return this.#pe||this.#fe(`${this.settings.instance}.info.connection`)}#he(e){let t=`${this.settings.instance}.${e}`,n=this.#me&&(this.#pe||!this.isSubstitute(t))?null:this.states[t];return n&&this.#Q-n.ts<=this.#de?n:null}#ge(...e){for(let t of e){let e=this.#he(t)?this.num(`${this.settings.instance}.${t}`):null;if(e!==null)return e}return null}#_e(e){let t=this.#ge(`${e}.latitude`),n=this.#ge(`${e}.longitude`);return t!==null&&n!==null&&(t||n)?{lat:t,lon:n,ts:this.#he(`${e}.latitude`)?.ts||0}:null}#ve(){let e=this.#_e(`gnssPositionData`),t=this.#_e(`positionRapidUpdate`),n=this.#ge(`vesselHeading.headingTrue`,`seatalkPilotHeading.headingMagneticTrue`),r=t&&(!e||t.ts>=e.ts)?t:e,i=this.#ge(`windData.windAngleTrue`),a=/* @__PURE__ */ new Set;r&&r===e&&this.isSubstitute(`${this.settings.instance}.gnssPositionData.latitude`)&&a.add(`pos`);for(let[e,t]of Yr){let n=t.find(e=>this.#ge(e)!==null);n&&this.isSubstitute(`${this.settings.instance}.${n}`)&&a.add(e)}return{substitutes:a,pos:r,heading:n,cog:this.#ge(`cogSogRapidUpdate.cogTrue`,`cogSogRapidUpdate.cog`),sog:this.#ge(`cogSogRapidUpdate.sog`),stw:this.#ge(`speed.speedWaterReferenced`),depth:this.#ge(`waterDepth.waterDepthTrue`,`waterDepth.depth`),awa:this.#ge(`windData.windAngleApparent`),aws:this.#ge(`windData.windSpeedApparent`),twa:i,tws:this.#ge(`windData.windSpeedTrue`),twd:this.#ge(`windData.windDirectionTrue`)??(i!==null&&n!==null?D(n+i):null),rudder:this.#ge(`rudder.position`)}}#ye(e){let t=e=>this.#me?null:this.num(`${this.settings.instance}.autoPilot.${e}`),n=this.states[`${this.settings.instance}.autoPilot.state`];return!n||n.ack?this.#x=t(`state`):this.#me&&(this.#x=null),this.#S?.mode===this.#x&&(clearTimeout(this.#C),this.#S=null),{mode:this.#x,locked:t(`heading`),windAngle:t(`windAngle`),heading:e.heading,awa:e.awa,rudder:e.rudder,stw:e.stw,sog:e.sog}}get#be(){let{instance:e}=this.settings,t=this.num(`${e}.autoPilot.state`);return t===null||this.states[`${e}.autoPilot.available`]?.val===!1?!1:!this.#me||t>0}#xe(e){this.#q=br(this.#q,e.awa,this.#he(`windData.windAngleApparent`)?.ts||0,this.#Q,60)}#Se(e){let t=this.#K[this.#K.length-1];e.depth!==null&&(!t||this.#Q-t.ts>=2e3)&&this.#K.push({ts:this.#Q,depth:e.depth});let n=this.#Q-Er;this.#K.length&&this.#K[0].ts<n&&(this.#K=this.#K.filter(e=>e.ts>=n))}get#Ce(){return(this.#R??this.settings.trackHours??X.trackHours)*36e5}get#we(){let e=this.states[`${this.settings.instance}.track.recording`];return e&&e.val!==null?!!e.val:null}#Te(e){let t=this.settings.instance||``;if(this.#I!==t&&(this.#I=t,this.#F=[]),e.pos){let t=this.#F[this.#F.length-1];(!t||M(t.lat,t.lon,e.pos.lat,e.pos.lon)>=5)&&(this.#F.push({lat:e.pos.lat,lon:e.pos.lon,ts:this.#Q,sog:e.sog}),this.#F.length>2*Rr&&(this.#F=Jn(this.#F,Rr)))}let n=this.#Ce,r=this.#Q-n;this.#F.length&&this.#F[0].ts<r&&(this.#F=this.#F.filter(e=>e.ts>=r));let i=this.defaultHistory,a=!!i&&!!this.objects[`${t}.gnssPositionData.latitude`]&&!!this.objects[`${t}.gnssPositionData.longitude`],o=this.#we!==null,s=[t,o,a?i:``,n].join(`|`);n&&(o||a)&&this.#L!==s&&(this.#L=s,this.#Ee(o,a?i:``,n).then(e=>{if(e.length&&this.#L===s){let t=this.#F.find(t=>t.ts>e[e.length-1].ts)?.ts??1/0;this.#F=[...e,...this.#F.filter(e=>e.ts>=t)],this.#ae()}}))}async#Ee(e,t,n){let{instance:r}=this.settings,i=this.#Q,a=e&&await Vn(this.socket,r||``,i-n,i+6e4,Rr)||[],o=`${r}.gnssPositionData.latitude`,s=`${r}.gnssPositionData.longitude`,c=t?await qn(this.socket,t,this.objects,o,s,n,Lr):null,l=a[0]?.ts??1/0;return[...Jn(c?.filter(e=>e.ts<l&&(e.lat||e.lon))||[],Rr),...a]}#De(){let e=e=>this.states[`${this.settings.instance}.route.${e}`]?.val;this.#z.update(e(`waypoints`),e(`path`),e(`status`)),this.#V!==null&&this.#V>=this.#z.waypoints.length&&(this.#V=null)}get#Oe(){return typeof this.states[`${this.settings.instance}.route.waypoints`]?.val==`string`}get#ke(){let e=this.#he(`navigationRouteWpInformation.routeName`);return typeof e?.val==`string`?e.val.trim():``}#Ae(){let e=this.#he(`navigationRouteWpInformation.list`),t=`${this.settings.instance}|${this.#ke}`;t!==this.#Y&&(this.#Y=t,this.#J.clear());let n=e?.val;if(typeof n==`string`)try{n=JSON.parse(n)}catch{n=null}if(e&&Array.isArray(n))for(let t of n)typeof t?.wpId==`number`&&typeof t.wpLatitude==`number`&&typeof t.wpLongitude==`number`&&this.#J.set(t.wpId,{id:t.wpId,name:typeof t.wpName==`string`?t.wpName.trim():``,lat:t.wpLatitude,lon:t.wpLongitude,ts:e.ts});for(let[e,t]of this.#J)this.#Q-t.ts>this.#de&&this.#J.delete(e)}#je(e){this.#Ae();let t=this.#ge(`navigationData.destinationLatitude`),n=this.#ge(`navigationData.destinationLongitude`);if(t===null||n===null)return null;let r=[...this.#J.values()].sort((e,t)=>e.id-t.id),i=this.#ge(`navigationData.destinationWaypointNumber`),a=e=>M(e.lat,e.lon,t,n)<=50,o=r.findIndex(e=>e.id===i&&a(e));o<0&&(o=r.findIndex(a));let s=o<0?{id:i??0,name:``,lat:t,lon:n}:r[o],c=o>0?r[o-1]:null,{pos:l,sog:u,cog:d}=e,f=l?M(l.lat,l.lon,t,n)/T:null,p=l?N(l.lat,l.lon,t,n):null,m=u!==null&&d!==null&&p!==null?u*Math.cos((d-p)*w):0;return{waypoints:r,active:o,destination:s,routeName:r.length?this.#ke:``,distance:f,bearing:p,xte:c&&l?me(c,s,l):this.#ge(`crossTrackError.xte`),xteSide:!!c&&!!l,minutes:f!==null&&m>.3?f/m*60:null}}#Me(e){let t=this.settings,n=t.staleMinutes||X.staleMinutes;this.#n.update(this.#r,this.states,e=>{let t=this.objects[e]?.common?.name;return t?this.text(t):``},n,this.#Q);let r=t.cpaNm??X.cpaNm,i=t.tcpaMinutes??X.tcpaMinutes,a=[];for(let t of this.#n.targets.values()){let o=Math.max(0,this.#Q-t.lastSeen);if(t.own||o>n*6e4)continue;let s=null;if(e.pos){let n=Number.isFinite(t.cog)?t.sog*T*o/36e5:0;s=_e({...e.pos,cog:e.cog,sog:e.sog},{...P(t.lat,t.lon,t.cog||0,n),cog:t.cog,sog:t.sog})}let c=t.cls!==`AtoN`&&t.sog>=Z&&s!==null&&s.cpa!==null&&s.tcpa!==null&&s.cpa<=r&&s.tcpa<=i;a.push({target:t,approach:s,risk:c})}return a.sort((e,t)=>e.risk&&t.risk?(e.approach?.tcpa??0)-(t.approach?.tcpa??0):Number(t.risk)-Number(e.risk))}#Ne(e){let t=(this.settings.staleMinutes||X.staleMinutes)*6e4;this.#a.update(this.#re,this.states,this.#Q,t);let n=new Set(e.map(({target:e})=>e.mmsi));return this.#a.getEstimated(e=>n.has(e)).sort((e,t)=>t.seen-e.seen)}#Pe(e){return this.#n.details.get(e.mmsi)?.name||e.name||e.mmsi}get#Fe(){return this.#g??(this.settings.rangeNm||X.rangeNm)}#Ie(e){let t=this.settings,n={depths:t.showDepths??!0,seamarks:t.showSeamarks??!0,ais:t.showAis??!0,seen:!0,route:!0,track:!0,wind:t.showWind??!0,rings:t.showRings??!1};return this.#D[e]??n[e]}#Le(e){let t=this.#f?.getBoundingClientRect();return!t?.width||!t.height?{x:0,y:0}:{x:(e.clientX-t.left)*this.#d.w/t.width,y:(e.clientY-t.top)*this.#d.h/t.height}}#Re(e,t,n){this.#m={lat:Math.max(-84,Math.min(84,t.lat)),lon:t.lon},this.#h=at(e.w,e.h,this.#m,n,e.rotation,e.courseUp)}#ze(e,t){let n=this.#h,r=Math.max(Cr,Math.min(wr,this.#Fe*e));if(n&&t&&this.#m){let e=at(n.w,n.h,n.toEarth(t),r,n.rotation,n.courseUp);this.#Re(n,e.toEarth({x:2*n.cx-t.x,y:2*n.cy-t.y}),r)}this.#g=r,this.#ae()}#Be(e,t){let n=this.#h;n&&(this.#Re(n,n.toEarth({x:n.cx-e,y:n.cy-t}),this.#Fe),this.#ae())}#Ve(){let e=this.#h,t=e&&this.#m?this.#ve().pos:null;if(e&&t){let n=e.toScreen(t);Math.hypot(n.x-e.cx,n.y-e.cy)<Pr&&(this.#m=null,this.#ae())}}#He=e=>{this.editMode||(e.preventDefault(),this.#ze(2**(Math.max(-100,Math.min(100,e.deltaY))/250),this.#Le(e)),this.#Ve())};#Ue=e=>{if(e.pointerType===`mouse`&&e.button)return;e.currentTarget.setPointerCapture(e.pointerId);let t=this.#Le(e);this.#$.set(e.pointerId,t),this.#ee={start:t,moved:this.#$.size>1},this.#z.cancelDrag(),this.#H=this.#B&&this.#$.size===1?this.#Ke(t):null,this.#O&&(this.#O=!1,this.#ee.moved=!0,this.#ae())};#We=e=>{let t=this.#$.get(e.pointerId),n=this.#ee;if(!t||!n)return;let r=this.#Le(e);if(!n.moved&&Math.hypot(r.x-n.start.x,r.y-n.start.y)<Nr)return;n.moved=!0,this.#$.set(e.pointerId,r);let i=[...this.#$].find(([t])=>t!==e.pointerId)?.[1];if(i){let e=Math.hypot(t.x-i.x,t.y-i.y),n=Math.hypot(r.x-i.x,r.y-i.y);e>10&&n>10&&this.#ze(e/n,{x:(r.x+i.x)/2,y:(r.y+i.y)/2})}else if(this.#H&&this.#h){let{index:e,isNew:t}=this.#H,n=this.#h.toEarth(r),i=t?this.#z.insert(e,n):this.#z.waypoints.map((t,r)=>r===e?{...t,...n}:t);this.#H.isNew=!1,this.#V=e,this.#z.drag(i),this.#ae()}else this.#Be(r.x-t.x,r.y-t.y)};#Ge=e=>{let t=this.#$.delete(e.pointerId);if(this.#$.size)return;let n=this.#ee,r=this.#H;this.#ee=null,this.#H=null,e.type===`pointerup`?t&&n?.moved?(this.#z.drop(),r||this.#Ve()):t&&n&&this.#et(n.start):(this.#z.cancelDrag(),this.#ae())};#Ke(e){let t=this.#h;if(!t)return null;let{waypoints:n,legs:r}=this.#z,i=Mr,a=-1;return n.forEach((n,r)=>{let o=t.toScreen(n),s=Math.hypot(o.x-e.x,o.y-e.y);s<i&&(i=s,a=r)}),a>=0?{index:a,isNew:!1}:(a=r.findIndex(n=>Xr(e,n.points.map(t.toScreen))<Vr),a<0?null:{index:a+1,isNew:!0})}#qe(e){let t=this.#h;if(!t)return;let n=this.#Ke(e);if(n&&!n.isNew)this.#V=this.#V===n.index?null:n.index;else{let r=t.toEarth(e),i;if(n)i=this.#z.insert(n.index,r);else{let e=this.#z.waypoints.length?null:this.#ve().pos;i=[...e?[{lat:e.lat,lon:e.lon}]:this.#z.waypoints,r]}this.#V=null,this.#z.change(i)}this.#ae()}#Je(e){this.#B=e,this.#V=null,this.#W=null,this.#G=null,this.#O=!1,this.#k=null,e&&(this.#D.route=!0),this.#ae()}#Ye=e=>{let{points:t}=e[this.#U++%e.length],[n,r]=[t[0],t[t.length-1]];this.#m={lat:(n.lat+r.lat)/2,lon:(n.lon+r.lon)/2},this.#g=Math.max(.3,M(n.lat,n.lon,r.lat,r.lon)/T),this.#ae()};#Xe(e){let t=e.map(e=>e.lat),n=e.map(e=>e.lon),[r,i,a,o]=[Math.min(...t),Math.max(...t),Math.min(...n),Math.max(...n)];this.#m={lat:(r+i)/2,lon:(a+o)/2},this.#g=Math.max(.3,M(r,a,i,o)/T/2*1.25)}#Ze(e){this.#W=null,this.#G=null,e.length>100?this.#G=this.word(`tooManyPoints`).replace(`{n}`,`100`):(this.#V=null,this.#z.change(e.map(({lat:e,lon:t,name:n},r)=>({lat:e,lon:t,...n?{name:n}:void 0,...r?{direct:!0}:void 0}))),this.#Xe(e)),this.#ae()}#Qe=e=>{let t=xt(e);t.length===1?this.#Ze(t[0].points):(this.#W=t.length?t:null,this.#G=t.length?null:this.word(`gpxNoRoute`),this.#ae())};#$e=()=>{let e=/* @__PURE__ */ new Date,t=e=>String(e).padStart(2,`0`),n=`${e.getFullYear()}-${t(e.getMonth()+1)}-${t(e.getDate())}`,r=Ct(`Route ${t(e.getDate())}.${t(e.getMonth()+1)} ${t(e.getHours())}:${t(e.getMinutes())}`,St(this.#z.waypoints,this.#z.legs),e),i=URL.createObjectURL(new Blob([r],{type:`application/gpx+xml`})),a=document.createElement(`a`);a.href=i,a.download=`route-${n}-${t(e.getHours())}${t(e.getMinutes())}.gpx`,a.style.display=`none`,document.body.appendChild(a),a.click(),a.remove(),setTimeout(()=>URL.revokeObjectURL(i),6e4)};#et(e){if(this.#B){this.#qe(e);return}let t=``,n=Mr;for(let r of this.#M){let i=Math.hypot(r.at.x-e.x,r.at.y-e.y);i<n&&(t=r.mmsi,n=i)}let r=``;for(let t of this.#N){let i=Math.hypot(t.at.x-e.x,t.at.y-e.y);i<n&&(r=t.key,n=i)}if(this.#s=!1,r)this.#k={kind:`seen`,key:r};else if(t)this.#k={kind:`ship`,mmsi:t};else if(this.#k)this.#k=null;else if(this.#h){let t=this.#Ie(`track`)?Kn(this.#F,this.#h.toScreen,e,Br):null,{lat:n,lon:r}=t||this.#h.toEarth(e),i={lat:n,lon:r,...t?{passed:t}:void 0},a={kind:`point`,...i};this.#k=a;let o=e=>{this.#k===a&&(this.#k={kind:`point`,...i,depth:e},this.#ae())};this.#Ie(`depths`)&&Je(i.lat,i.lon).then(o,()=>o(null))}this.#ae()}#tt=e=>{switch(e.key){case`ArrowLeft`:this.#Be(Ur,0);break;case`ArrowRight`:this.#Be(-60,0);break;case`ArrowUp`:this.#Be(0,Ur);break;case`ArrowDown`:this.#Be(0,-60);break;case`+`:this.#ze(.5);break;case`-`:this.#ze(2);break;case`Delete`:if(!this.#B||this.#V===null)return;this.#nt();break;case`Escape`:this.#V===null&&(this.#B=!1),this.#V=null,this.#k=null,this.#O=!1,this.#ae();break;default:return}e.key.startsWith(`Arrow`)&&this.#Ve(),e.preventDefault()};#nt=()=>{let e=this.#V;this.#V=null,this.#z.change(e===null?[]:this.#z.waypoints.filter((t,n)=>n!==e)),this.#ae()};#rt=()=>{(document.fullscreenElement?document.exitFullscreen():this.requestFullscreen()).catch(()=>{})};#it(){let e=!!Ye(this.settings.customChart),t=this.#w??(e?`chart`:this.settings.map||`street`);return t===`chart`&&!e?`street`:t}#at(){let e=this.settings.satellite;return this.#T??(At(e)?e:`esri`)}#ot(e){let t=this.#it();return(t===`chart`?Ye(this.settings.customChart):null)||(t===`satellite`?this.#E.source(this.#at()):e?nt.dark:nt.street)}#st(e,r){let i=this.#ot(r),a=this.#it()===`satellite`,{w:o,h:s,cx:c,cy:l,center:u,metersPerPx:d,rotation:f}=e,p=f?Math.hypot(Math.max(c,o-c),Math.max(l,s-l)):void 0,m={lat:u.lat,lon:u.lon,cx:c,cy:l,metersPerUnit:d,x0:p?c-p:0,y0:p?l-p:0,x1:p?c+p:o,y1:p?l+p:s,radius:p},h=Math.max(.45,Math.min(.92,.45+(d-4)/30))*(a?.5:1);return/* @__PURE__ */ n(`g`,{transform:`rotate(${f} ${c} ${l})`,children:[/* @__PURE__ */ t(rt,{...m,source:i,tileUnits:1400}),/* @__PURE__ */ t(rt,{...m,source:i,tileUnits:210}),this.#Ie(`depths`)?/* @__PURE__ */ t(`g`,{opacity:h,children:/* @__PURE__ */ t(rt,{...m,source:qe(this.#se,r),tileUnits:380})}):null,this.#Ie(`seamarks`)?/* @__PURE__ */ t(rt,{...m,source:He,tileUnits:210}):null]})}#ct(e,r,i){if(!r.pos||!this.#Ie(`rings`))return null;let a=st(this.#Fe/2),o=e.toScreen(r.pos),s=a*T/e.metersPerPx;return/* @__PURE__ */ t(`g`,{children:[1,2,3,4].map(e=>/* @__PURE__ */ n(`g`,{children:[/* @__PURE__ */ t(`circle`,{cx:o.x,cy:o.y,r:s*e,fill:`none`,stroke:i.rings,strokeOpacity:.55,strokeDasharray:`5 5`}),/* @__PURE__ */ t(`text`,{x:o.x,y:o.y-s*e+4,fill:i.ink,stroke:i.halo,fontSize:11,textAnchor:`middle`,children:V(a*e,this.isFloatComma)})]},e))})}#lt(e,t){if(!this.#Ce||!this.#Ie(`track`))return null;let n=this.#F[this.#F.length-1],r=Yn(e,t.pos&&n&&this.#Q>n.ts?[...this.#F,{...t.pos,ts:this.#Q,sog:t.sog??n.sog}]:this.#F);return r.lines.length||r.gaps.length?r:null}#ut(e,r,i,a){if(!i||!this.#Ie(`route`))return null;let o=(n,r,i,o)=>{let s=e.toScreen(r),c=e.toScreen(i);return/* @__PURE__ */ t(`line`,{x1:s.x,y1:s.y,x2:c.x,y2:c.y,stroke:a.route,strokeWidth:o?4:2,strokeOpacity:o?.9:.65,strokeLinecap:`round`},n)},s=e.toScreen(i.destination),c=i.active<0?[...i.waypoints,i.destination]:i.waypoints;return/* @__PURE__ */ n(`g`,{children:[i.waypoints.slice(1).map((e,t)=>o(`leg${e.id}`,i.waypoints[t],e,t+1===i.active)),i.active<=0&&r.pos?o(`direct`,r.pos,i.destination,!0):null,c.map((r,i)=>{let o=e.toScreen(r);return/* @__PURE__ */ n(`g`,{children:[/* @__PURE__ */ t(`circle`,{cx:o.x,cy:o.y,r:6,fill:a.halo,stroke:a.route,strokeWidth:2.5}),/* @__PURE__ */ t(`text`,{x:o.x+14,y:o.y-8,fill:a.route,stroke:a.halo,fontSize:13,fontWeight:600,children:r.name||`WP ${r.id}`})]},`${r.id}-${i}`)}),/* @__PURE__ */ t(`circle`,{cx:s.x,cy:s.y,r:12,fill:`none`,stroke:a.route,strokeWidth:2})]})}#dt(e,t,n,r){let i=this.#P,a=({target:e,risk:t})=>(t?8:0)+(e.mmsi===n?4:0)+(e.cls!==`AtoN`&&e.sog>=Z?2:0)+ +!!i.has(e.mmsi),o=e=>e.approach?.distance??0,s=[...t].sort((e,t)=>a(t)-a(e)||o(e)-o(t)),c=Oe(s.map(({target:e,risk:t,at:r})=>({...r,width:Ee(this.#Pe(e),Q)*(t?1.08:1),always:t||e.mmsi===n,place:i.get(e.mmsi)})),[...r,...t.map(({at:e})=>({x:e.x-11,y:e.y-11,w:22,h:22}))],e,Fr);return this.#P=/* @__PURE__ */ new Map,c.forEach((e,t)=>{e!==null&&this.#P.set(s[t].target.mmsi,e)}),this.#P}#ft(e,r,i){if(this.#N=[],!this.#Ie(`seen`))return null;let a=this.#k?.kind===`seen`?this.#k.key:``,o=[];for(let s of[...r].sort((e,t)=>Number(t.key===a)-Number(e.key===a))){let r=e.toScreen(s);if(r.x<-10||r.y<-10||r.x>e.w+10||r.y>e.h+10||this.#N.some(e=>Math.hypot(e.at.x-r.x,e.at.y-r.y)<kr))continue;this.#N.push({key:s.key,at:r});let c=null;if(s.key===a&&s.bearing!==null&&s.distance!==null&&s.min!==null){let n=e.toScreen(P(s.lat,s.lon,s.bearing,s.min-s.distance)),r=s.max??s.distance,a=e.toScreen(P(s.lat,s.lon,s.bearing,r-s.distance));c=/* @__PURE__ */ t(`line`,{x1:n.x,y1:n.y,x2:a.x,y2:a.y,stroke:i.seen,strokeWidth:3,strokeLinecap:`round`})}o.push(/* @__PURE__ */ n(`g`,{children:[c,/* @__PURE__ */ t(`circle`,{cx:r.x,cy:r.y,r:6,fill:s.certain?i.seen:i.halo,stroke:s.certain?i.halo:i.seen,strokeWidth:s.certain?1.5:2.5}),s.key===a?/* @__PURE__ */ t(`circle`,{cx:r.x,cy:r.y,r:16,fill:`none`,stroke:i.ink,strokeWidth:2.5}):null]},s.key))}return/* @__PURE__ */ t(`g`,{children:o.reverse()})}#pt(e,r,i,a,o,s){if(this.#M=[],!this.#Ie(`ais`))return o&&o.drop;let c=this.#k?.kind===`ship`?this.#k.mmsi:``,l=r.map(t=>({...t,at:e.toScreen(t.target)})).filter(({at:t})=>t.x>-60&&t.y>-60&&t.x<e.w+60&&t.y<e.h+60),u=this.isFloatComma,d=/* @__PURE__ */ new Map;for(let{target:e,risk:t,approach:n,at:r}of l)if(t&&n?.tcpa){let t=`CPA ${V(n.cpa,u)} · ${H(n.tcpa)}`,i=Ee(t,Q)*1.08;d.set(e.mmsi,{text:t,box:{x:r.x-i/2,y:r.y+Ir+3,w:i,h:14}})}let f=this.#dt(e,l,c,[...a?[{x:a.x-16,y:a.y-16,w:32,h:32}]:[],...o?.covers??[],...s,...[...d.values()].map(({box:e})=>e)]),p=[],m=/* @__PURE__ */ new Set;for(let{target:e,at:t}of l)p.some(e=>Math.abs(e.x-t.x)<19&&Math.abs(e.y-t.y)<19)?m.add(e.mmsi):p.push(t);let h=[],g=[];for(let{target:r,risk:a,approach:o,at:s}of l.reverse()){this.#M.push({mmsi:r.mmsi,at:s});let l=Te[f.get(r.mmsi)??-1],u=d.get(r.mmsi),p=r.cls!==`AtoN`&&r.cls!==`SAR`,_=a?z:r.cls===`AtoN`?i.aton:i.ais,v=r.sog>=Z&&Number.isFinite(r.cog),y=Number.isFinite(r.heading)?r.heading:v?r.cog:null,b=(a||r.mmsi===c)&&o?.tcpa,x=b?Math.max(this.#le,(b/60+this.#_t(r))*1.25):this.#le,S=v?e.toScreen(P(r.lat,r.lon,r.cog,r.sog*x*T)):null;(a?g:h).push(/* @__PURE__ */ n(`g`,{children:[S?/* @__PURE__ */ t(`line`,{x1:s.x,y1:s.y,x2:S.x,y2:S.y,stroke:_,strokeWidth:2}):null,/* @__PURE__ */ n(`g`,{transform:`translate(${s.x} ${s.y})`,children:[a||r.mmsi===c?/* @__PURE__ */ t(`circle`,{className:a?`risk`:void 0,r:Ir,fill:`none`,stroke:a?z:i.ink,strokeWidth:2.5}):null,/* @__PURE__ */ t(`g`,{fill:p?_:i.halo,fillOpacity:v||a||!p?1:.72,stroke:p?i.halo:_,strokeWidth:p?1.5:2,strokeLinejoin:`round`,children:/* @__PURE__ */ t(Xt,{target:r,details:this.#n.details.get(r.mmsi),direction:y===null?null:y+e.rotation,metersPerPx:e.metersPerPx,ink:i.halo,isDot:m.has(r.mmsi)})}),l?/* @__PURE__ */ t(`text`,{x:l.x,y:l.y+11,textAnchor:l.anchor,fill:a?z:i.ink,stroke:i.halo,fontSize:Q,fontWeight:a?700:400,children:this.#Pe(r)}):null,u?/* @__PURE__ */ t(`text`,{y:34,textAnchor:`middle`,fill:z,stroke:i.halo,fontSize:Q,fontWeight:700,children:u.text}):null]})]},r.mmsi))}return/* @__PURE__ */ n(`g`,{children:[h,o?.drop,g]})}#mt(e,r,i){if(!r.pos||r.twd===null||!this.#Ie(`wind`))return null;let a=e.toScreen(r.pos),o=r.twd+e.rotation,s=Math.min(1,Math.max(.75,Math.min(e.w,e.h)/400)),c=Math.max(28,((this.#ce.length??0)/2/e.metersPerPx+6)/s),{path:l,radius:u,center:d}=we(r.tws,c),f=k(a.x,a.y,d*s,o),p=k(a.x,a.y,(d-u*1.4)*s,o),m=r.substitutes.has(`tws`),h=this.#t.get(`wind`,r.twd);return{drop:/* @__PURE__ */ n(`g`,{className:`wind-drop`,pointerEvents:`none`,children:[/* @__PURE__ */ t(`defs`,{children:/* @__PURE__ */ n(`linearGradient`,{id:`wind-drop`,x1:`0`,y1:`1`,x2:`0`,y2:`0`,children:[/* @__PURE__ */ t(`stop`,{offset:`0`,stopColor:`#FFDD55`}),/* @__PURE__ */ t(`stop`,{offset:`0.55`,stopColor:`#FFC60A`}),/* @__PURE__ */ t(`stop`,{offset:`1`,stopColor:`#FFB300`})]})}),/* @__PURE__ */ t(`g`,{transform:`translate(${a.x} ${a.y}) rotate(${e.rotation}) scale(${s})`,children:/* @__PURE__ */ n(`g`,{className:`wind-turn`,style:{transform:`rotate(${h}deg)`},children:[/* @__PURE__ */ n(`g`,{opacity:.7,strokeLinejoin:`round`,children:[/* @__PURE__ */ t(`path`,{d:l,fill:`none`,stroke:i.halo,strokeWidth:4}),/* @__PURE__ */ t(`path`,{d:l,fill:`url(#wind-drop) ${$e}`,stroke:jr,strokeWidth:1.4})]}),r.tws===null?null:/* @__PURE__ */ t(`g`,{transform:`translate(0 ${-d})`,children:/* @__PURE__ */ t(`g`,{className:`wind-turn`,style:{transform:`rotate(${-h}deg)`},children:/* @__PURE__ */ n(`text`,{className:`wind-speed`,transform:`rotate(${-e.rotation})`,y:m?11:6,fill:jr,fontSize:17,fontWeight:700,textAnchor:`middle`,children:[A(r.tws,1,this.isFloatComma),m?/* @__PURE__ */ t(`tspan`,{x:0,y:-3,fontSize:16,children:`≈`}):null]})})})]})})]}),covers:[{...f,r:u+2},{...p,r:u*.55}].map(({x:e,y:t,r:n})=>({x:e-n*s,y:t-n*s,w:2*n*s,h:2*n*s}))}}#ht(e,r,i){if(!r.pos)return null;let a=e.toScreen(r.pos),o=r.heading??r.cog,{kind:s,length:c,beam:l}=this.#ce,u=/* @__PURE__ */ t(`circle`,{r:9});o!==null&&s?u=/* @__PURE__ */ t(Yt,{kind:s,details:{length:c,beam:l},direction:o+e.rotation,metersPerPx:e.metersPerPx,ink:i.halo,size:Wr}):o!==null&&(u=/* @__PURE__ */ t(`path`,{d:Gr,transform:`rotate(${o+e.rotation})`}));let d=r.heading===null?null:k(a.x,a.y,Math.max(e.w,e.h),r.heading+e.rotation),f=null;if(r.cog!==null&&r.sog!==null&&r.sog>=Z){let o=e.toScreen(P(r.pos.lat,r.pos.lon,r.cog,r.sog*this.#le*T));f=/* @__PURE__ */ n(`g`,{stroke:i.cog,strokeWidth:3,fill:`none`,children:[/* @__PURE__ */ t(`line`,{x1:a.x,y1:a.y,x2:o.x,y2:o.y}),/* @__PURE__ */ t(`path`,{d:`M -6 9 L 0 0 L 6 9`,transform:`translate(${o.x} ${o.y}) rotate(${r.cog+e.rotation})`})]})}return/* @__PURE__ */ n(`g`,{children:[d?/* @__PURE__ */ t(`line`,{x1:a.x,y1:a.y,x2:d.x,y2:d.y,stroke:i.boat,strokeOpacity:.7}):null,f,/* @__PURE__ */ t(`g`,{transform:`translate(${a.x} ${a.y})`,fill:i.boat,stroke:i.halo,strokeWidth:2.5,children:u})]})}#gt(e,r,i){let a=this.#k;if(a?.kind===`point`){let o=e.toScreen(a),s=r.pos?e.toScreen(r.pos):null;return/* @__PURE__ */ n(`g`,{stroke:i.ink,fill:`none`,children:[s?/* @__PURE__ */ t(`line`,{x1:s.x,y1:s.y,x2:o.x,y2:o.y,strokeWidth:1.5,strokeDasharray:`7 5`}):null,/* @__PURE__ */ t(`path`,{d:`M ${o.x-14} ${o.y} h 10 m 8 0 h 10 M ${o.x} ${o.y-14} v 10 m 0 8 v 10`,strokeWidth:2.5})]})}return null}#_t(e){return Math.max(0,this.#Q-e.lastSeen)/36e5}#vt(e,r,i,a){let o=[];if(!this.#Ie(`ais`)||!r.pos)return{lines:null,covers:o};let s=this.#k?.kind===`ship`?this.#k.mmsi:``,c=e.toScreen(r.pos),l=this.isFloatComma,u=[];for(let{target:d,approach:f,risk:p}of[...i].reverse()){let i=f?.tcpa;if(!i||!p&&d.mmsi!==s)continue;let m=ve({...r.pos,cog:r.cog,sog:r.sog},d,i,this.#_t(d)),h=e.toScreen(m.own),g=e.toScreen(m.other),_=p?z:a.ink,v=V(f.cpa,l),y=Ee(v,Q)*1.08,b={x:(h.x+g.x)/2,y:(h.y+g.y)/2},x=p&&Math.hypot(g.x-h.x,g.y-h.y)>y+24;x&&o.push({x:b.x-y/2,y:b.y-7,w:y,h:14}),u.push(/* @__PURE__ */ n(`g`,{children:[Math.hypot(h.x-c.x,h.y-c.y)>6?/* @__PURE__ */ t(`line`,{x1:c.x,y1:c.y,x2:h.x,y2:h.y,stroke:a.cog,strokeWidth:1.5,strokeDasharray:`2 4`}):null,/* @__PURE__ */ n(`g`,{stroke:_,fill:a.halo,strokeWidth:2,children:[/* @__PURE__ */ t(`line`,{x1:h.x,y1:h.y,x2:g.x,y2:g.y,strokeDasharray:`6 4`}),/* @__PURE__ */ t(`circle`,{cx:h.x,cy:h.y,r:5}),/* @__PURE__ */ t(`circle`,{cx:g.x,cy:g.y,r:5})]}),x?/* @__PURE__ */ t(`text`,{x:b.x,y:b.y+4,textAnchor:`middle`,fill:_,stroke:a.halo,fontSize:Q,fontWeight:700,children:v}):null]},d.mmsi))}return{lines:u.length?/* @__PURE__ */ t(`g`,{children:u}):null,covers:o}}#yt(e,r){let i=e.courseUp?this.word(`courseUp`):this.word(`northUp`);return/* @__PURE__ */ t(`button`,{type:`button`,className:`rose`,title:i,"aria-label":i,onClick:()=>{this.#_=!e.courseUp,this.#ae()},children:/* @__PURE__ */ n(`svg`,{viewBox:`-50 -50 100 100`,children:[/* @__PURE__ */ t(`circle`,{r:48,fill:`#0B1218`,fillOpacity:.86}),/* @__PURE__ */ n(`g`,{transform:`rotate(${e.rotation})`,children:[[45,90,135,180,225,270,315].map(e=>/* @__PURE__ */ t(`line`,{y1:-44,y2:e%90?-40:-36,stroke:`#93A7B8`,strokeWidth:2,transform:`rotate(${e})`},e)),/* @__PURE__ */ t(`path`,{d:`M 0 -47 L 8 -30 L -8 -30 Z`,fill:`#FF5A52`}),/* @__PURE__ */ t(`text`,{y:-16,fill:`#E9EFF4`,fontSize:14,fontWeight:700,textAnchor:`middle`,children:`N`})]}),r.twd===null?null:/* @__PURE__ */ t(`g`,{transform:`rotate(${e.rotation})`,children:/* @__PURE__ */ t(`path`,{className:`wind-turn`,style:{transform:`rotate(${this.#t.get(`wind`,r.twd)}deg)`},d:`M 0 24 L -9 4 L -3 6 L -3 -24 L 3 -24 L 3 6 L 9 4 Z`,fill:$e,stroke:`#0B1218`,strokeWidth:1.5})})]})})}#bt(e,{target:t,approach:n,risk:r}){let i=this.isFloatComma,a=this.#n.details.get(t.mmsi),o=[[`MMSI`,t.mmsi]];if(a?.type&&o.push([this.word(`shipType`),a.type]),a?.length){let e=a.beam?` × ${A(a.beam,0,i)}`:``;o.push([this.word(`shipSize`),`${A(a.length,0,i)}${e} m`])}a?.destination&&o.push([this.word(`destination`),a.destination]);let s=t.cls!==`AtoN`;if(s&&(o.push([`SOG`,`${A(t.sog,1,i)} kn`]),o.push([`COG`,Number.isFinite(t.cog)?`${j(t.cog)}°`:`—`])),e.pos&&n){let a=N(e.pos.lat,e.pos.lon,t.lat,t.lon);if(o.push([this.word(`bearing`),`${j(a)}°`]),o.push([this.word(`distance`),V(n.distance,i)]),s){let e=n.tcpa!==null;o.push([`CPA`,e?V(n.cpa,i):`—`,r]),o.push([`TCPA`,e?H(n.tcpa):`—`,r])}}return o}#xt(e,t){let n=this.isFloatComma,r=[];if(e.pos){let i=M(e.pos.lat,e.pos.lon,t.lat,t.lon)/T,a=N(e.pos.lat,e.pos.lon,t.lat,t.lon);r.push([this.word(`bearing`),`${j(a)}°`]),r.push([this.word(`distance`),`≈ ${V(i,n)}`])}if(t.min!==null){let e=V(t.min/T,n);r.push([this.word(`possible`),t.max===null?`> ${e}`:`${e} … ${V(t.max/T,n)}`])}return t.seen&&r.push([this.word(`lastSeen`),$r(t.seen)]),r}#St(e,t){let n=this.isFloatComma,r=[],{passed:i}=t;if(i&&(r.push([this.word(`passed`),$r(i.ts+this.#X)]),r.push([this.word(`speed`),`${A(i.sog??null,1,n)} kn`])),this.#Ie(`depths`)){let{depth:e}=t;e===void 0?r.push([this.word(`chartDepth`),`…`]):e===null?r.push([this.word(`chartDepth`),`—`]):e<=0?r.push([this.word(`chartDepth`),this.word(`land`)]):r.push([this.word(`chartDepth`),`${A(e,+(e<20),n)} m`,e<this.#se])}if(e.pos){let i=M(e.pos.lat,e.pos.lon,t.lat,t.lon)/T,a=N(e.pos.lat,e.pos.lon,t.lat,t.lon);r.push([this.word(`bearing`),`${j(a)}°`]),r.push([this.word(`distance`),V(i,n)]),e.sog!==null&&e.sog>=Z&&r.push([this.word(`timeAtSog`),H(i/e.sog*60)])}return r}async#Ct(e,{lat:t,lon:n}){let r=`${F(t,`lat`,!1)} ${F(n,`lon`,!1)}`,i=!!this.shadowRoot&&await Be(r,this.shadowRoot);clearTimeout(this.#j),this.#A={of:e,ok:i},this.#ae(),this.#j=setTimeout(()=>{this.#A=null,this.#ae()},Or)}#wt(r,i,a=``,o=null,s=!1){let c=this.isFloatComma,l=this.#A?.of===r?this.#A:null,u=/* @__PURE__ */ t(Zr,{path:B.copy});return l&&(u=/* @__PURE__ */ n(e,{children:[l.ok?/* @__PURE__ */ t(Zr,{path:B.check}):null,this.word(l.ok?`copied`:`notCopied`)]})),/* @__PURE__ */ n(`button`,{type:`button`,className:`copy ${a}`,title:this.word(`copyPosition`),disabled:!i,onClick:()=>i&&void this.#Ct(r,i),children:[o,/* @__PURE__ */ n(`div`,{children:[s?/* @__PURE__ */ t(Vt,{}):null,i?F(i.lat,`lat`,c):`—`,/* @__PURE__ */ t(`br`,{}),i?F(i.lon,`lon`,c):`—`]}),/* @__PURE__ */ t(`span`,{className:`state${l?l.ok?` copied`:` failed`:``}`,role:`status`,children:u})]})}#Tt(e,r,i){let a=e.approx?this.word(`placeOfAis`):``;return/* @__PURE__ */ n(`button`,{type:`button`,className:r?`photo beside`:`photo`,style:r?{gridRow:`${i} / span ${r}`}:void 0,title:a||this.word(`enlarge`),"aria-label":this.word(`enlarge`),"aria-expanded":this.#s,onClick:()=>{this.#s=!this.#s,this.#ae()},children:[e.src?/* @__PURE__ */ t(`img`,{src:e.src,alt:``}):`…`,r?a&&/* @__PURE__ */ t(`span`,{children:`≈`}):/* @__PURE__ */ t(`span`,{children:[$r(e.time),a].filter(Boolean).join(` · `)})]})}#Et(e,r,i,a){if(this.#B){let e=a&&a.waypoints.length>1?a.waypoints:null;return/* @__PURE__ */ t(wn,{plan:this.#z,selected:this.#V,comma:this.isFloatComma,word:e=>this.word(e),onUndo:()=>{this.#V=null,this.#z.undo(),this.#ae()},onReverse:()=>{this.#V=null,this.#z.reverse(),this.#ae()},onDirect:e=>{this.#z.toggleDirect(e),this.#ae()},onSelect:e=>{this.#V=e;let[t,n]=this.#z.waypoints.slice(e-1,e+1);this.#Ye([{type:`land`,points:[t,n]}])},onDelete:this.#nt,onShow:this.#Ye,active:e&&{name:a.routeName,count:e.length},onTakeActive:()=>e&&this.#Ze(e),onOpenGpx:this.#Qe,onSaveGpx:this.#$e,choice:this.#W,onChoose:e=>{e?this.#Ze(e.points):(this.#W=null,this.#ae())},note:this.#G,onClose:()=>this.#Je(!1)})}let o=this.#k;if(!o)return null;let s,c,l=null,u=e=>e?this.#a.getPhoto(this.socket,e,()=>this.#ae()):null;if(o.kind===`seen`){let t=i.find(({key:e})=>e===o.key);if(!t)return null;s=t.name||this.word(`boatWithoutAis`),c=this.#xt(e,t),l=u(t)}else if(o.kind===`ship`){let t=r.find(e=>e.target.mmsi===o.mmsi);if(!t)return null;s=this.#Pe(t.target),c=this.#bt(e,t),l=u(this.#a.getShip(o.mmsi))}else s=this.#wt(`point`,o),c=this.#St(e,o);let d=l&&o.kind===`ship`&&!this.#s?Math.min(Ar,c.length):0,f=c.length-d;return/* @__PURE__ */ n(`div`,{className:`card${l?` pictured`:``}${l&&this.#s?` large`:``}`,children:[/* @__PURE__ */ n(`header`,{children:[/* @__PURE__ */ t(`h3`,{children:s}),/* @__PURE__ */ t(`button`,{type:`button`,"aria-label":this.word(`close`),onClick:()=>{this.#k=null,this.#ae()},children:`×`})]}),l&&!d?this.#Tt(l,0,0):null,/* @__PURE__ */ n(`dl`,{className:d?`shot`:void 0,children:[c.map(([e,n,r],i)=>[/* @__PURE__ */ t(`dt`,{children:e},`${e}-name`),/* @__PURE__ */ t(`dd`,{className:`${r?`bad`:``}${d&&i>=f?` short`:``}`,children:n},`${e}-value`)]),l&&d?this.#Tt(l,d,f+1):null]}),o.kind===`seen`?/* @__PURE__ */ t(`small`,{children:this.word(`estimated`)}):null]})}#Dt(e){return[this.#ot(e).attribution,this.#Ie(`depths`)?qe(this.#se,e).attribution:``,this.#Ie(`seamarks`)?He.attribution:``].filter(Boolean).join(` · `)}#Ot(){let e=this.#Ce/36e5,n=[.../* @__PURE__ */ new Set([...zr,this.settings.trackHours||X.trackHours])];return/* @__PURE__ */ t(`div`,{className:`hours`,children:n.sort((e,t)=>e-t).map(n=>/* @__PURE__ */ t(`button`,{type:`button`,className:n===e?`on`:void 0,"aria-pressed":n===e,onClick:()=>{this.#R=n,this.#ae()},children:n<48?`${n} h`:`${Math.round(n/24)} d`},n))},`hours`)}#kt(){let e=this.#at();return/* @__PURE__ */ t(`div`,{className:`hours sources`,children:wt.map(n=>/* @__PURE__ */ t(`button`,{type:`button`,className:n===e?`on`:void 0,"aria-pressed":n===e,onClick:()=>{this.#T=n,this.#ae()},children:kt(n)},n))})}#At(r){let i=this.#it(),a=this.#we,o=[[`street`,`map`],[`satellite`,`satellite`]];return Ye(this.settings.customChart)&&o.unshift([`chart`,`ownChart`]),/* @__PURE__ */ n(`div`,{className:`menu`,children:[/* @__PURE__ */ t(`div`,{className:`maps`,children:o.map(([e,n])=>/* @__PURE__ */ t(`button`,{type:`button`,className:e===i?`on`:void 0,"aria-pressed":e===i,onClick:()=>{this.#w=e,this.#ae()},children:this.word(n)},e))}),i===`satellite`?this.#kt():null,Jr.filter(([e])=>e!==`seen`||this.#re.length).map(([e,r])=>[/* @__PURE__ */ n(`label`,{children:[/* @__PURE__ */ t(`input`,{type:`checkbox`,checked:this.#Ie(e),onChange:()=>{this.#D[e]=!this.#Ie(e),this.#ae()}}),this.word(r)]},e),e===`track`&&this.#Ie(e)?this.#Ot():null]),a===null?null:/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ t(`hr`,{}),/* @__PURE__ */ n(`label`,{children:[/* @__PURE__ */ t(`input`,{type:`checkbox`,checked:a,disabled:this.editMode,onChange:()=>{this.setState(`${this.settings.instance}.track.recording`,!a).catch(()=>{})}}),this.word(`recordTrack`)]})]}),r?/* @__PURE__ */ t(`small`,{children:r}):null]})}#jt(e,n,r,i=!1){return/* @__PURE__ */ t(`button`,{type:`button`,className:`tool ${e}${i?` on`:``}`,title:this.word(n),"aria-label":this.word(n),onClick:r,children:/* @__PURE__ */ t(Zr,{path:B[e]})})}#Mt(e){return e===`pos`?this.word(`position`):e===`depth`?this.word(`waterDepth`):e===`heading`?`HDG`:e.toUpperCase()}#Nt(e,r){let i=this.isFloatComma,a=this.#me,o=r.filter(e=>e.risk);return/* @__PURE__ */ n(`div`,{className:`alarms`,role:`status`,children:[a?/* @__PURE__ */ t(`div`,{className:`quiet`,children:this.word(`noData`)}):null,!a&&!e.pos?/* @__PURE__ */ t(`div`,{className:`quiet`,children:this.word(`noPosition`)}):null,e.substitutes.size?/* @__PURE__ */ t(`div`,{className:`quiet substitute`,children:`≈ ${this.word(`substitutes`)}: ${[...e.substitutes].map(e=>this.#Mt(e)).join(`, `)}`}):null,this.#S?.isLate?/* @__PURE__ */ t(`div`,{children:`${this.word(`notConfirmed`)}: ${this.word(hn[this.#S.mode].word)}`}):null,e.depth!==null&&e.depth<this.#se?/* @__PURE__ */ t(`div`,{children:`${this.word(`shallow`)}: ${A(e.depth,1,i)} m`}):null,o.slice(0,Hr).map(({target:e,approach:n})=>/* @__PURE__ */ t(`div`,{children:`${this.word(`collision`)}: ${this.#Pe(e)}, CPA ${V(n?.cpa??null,i)}, ${H(n?.tcpa??null)}`},e.mmsi)),o.length>Hr?/* @__PURE__ */ t(`div`,{children:`+${o.length-Hr}`}):null]})}#Pt(r,i,a){let o=this.#Ne(a),s=this.#v??!!this.settings.night,c=this.#_??!!this.settings.courseUp,l=s?Ze:Xe,{w:u,h:d}=this.#d,f=c?r.heading??r.cog:null,p=this.#m??r.pos??this.#F[this.#F.length-1]??i?.destination,m=u&&d?at(u,d,p??{lat:52,lon:5},p?this.#Fe:wr,f===null?0:-f,c):null;this.#h=m;let h=this.#Dt(s),g=m?st(110*m.metersPerPx/T):0,_=m&&this.#lt(m,r),v=this.#Et(r,a,o,i),y=m&&this.#vt(m,r,a,l);return/* @__PURE__ */ n(`div`,{className:`chart${s?` night`:``}${this.#B?` planning`:``}`,children:[/* @__PURE__ */ n(`svg`,{ref:this.#oe,viewBox:`0 0 ${u||1} ${d||1}`,tabIndex:this.editMode?void 0:0,role:`application`,"aria-label":this.word(`map`),onPointerDown:this.#Ue,onPointerMove:this.#We,onPointerUp:this.#Ge,onPointerCancel:this.#Ge,onKeyDown:this.#tt,children:[/* @__PURE__ */ t(`rect`,{width:u,height:d,fill:l.water}),m?/* @__PURE__ */ n(e,{children:[this.#st(m,s),this.#ct(m,r,l),_?/* @__PURE__ */ t(Xn,{track:_,colors:l}):null,this.#ut(m,r,i,l),this.#Ie(`route`)&&this.#z.waypoints.length?/* @__PURE__ */ t(Cn,{view:m,plan:this.#z,colors:l,isEditing:this.#B,selected:this.#V}):null,this.#gt(m,r,l),y?.lines,this.#ft(m,o,l),this.#pt(m,a,l,r.pos&&m.toScreen(r.pos),this.#mt(m,r,l),y?.covers??[]),this.#ht(m,r,l)]}):null]}),m?this.#yt(m,r):null,this.#Nt(r,a),/* @__PURE__ */ n(`div`,{className:`tools top`,children:[this.#Oe?this.#jt(`route`,`planRoute`,()=>this.#Je(!this.#B),this.#B):null,this.#jt(`layers`,`layers`,()=>{this.#O=!this.#O,this.#ae()},this.#O),this.#jt(`night`,`night`,()=>{this.#v=!s,this.#ae()},s),document.fullscreenEnabled?this.#jt(`fullscreen`,`fullscreen`,this.#rt):null]}),this.#O?this.#At(h):null,/* @__PURE__ */ n(`div`,{className:`tools bottom`,children:[this.#m||r.pos?this.#jt(`center`,`centerBoat`,()=>{this.#m=null,this.#ae()},!this.#m):null,this.#jt(`plus`,`zoomIn`,()=>this.#ze(.5)),this.#jt(`minus`,`zoomOut`,()=>this.#ze(2))]}),v,_&&!v?/* @__PURE__ */ t(Qn,{track:_,colors:l,comma:this.isFloatComma}):null,m?/* @__PURE__ */ n(`div`,{className:`scale`,style:{color:l.ink},children:[/* @__PURE__ */ t(`i`,{style:{width:g*T/m.metersPerPx}}),V(g,this.isFloatComma)]}):null,/* @__PURE__ */ n(`div`,{className:`copyright`,children:[this.word(`notForNavigation`),h?/* @__PURE__ */ t(`span`,{className:`long`,children:` · ${h}`}):null]})]})}#Ft(){if(this.#K.length<2)return null;let e=Math.max(...this.#K.map(e=>e.depth),this.#se)*1.1,r=this.#K.map(t=>({x:100-(this.#Q-t.ts)/Er*100,y:t.depth/e*30})),i=this.#se/e*30;return/* @__PURE__ */ n(`svg`,{className:`spark`,viewBox:`0 0 100 30`,preserveAspectRatio:`none`,"aria-hidden":`true`,children:[/* @__PURE__ */ t(`polygon`,{points:`${r[0].x.toFixed(1)},30 ${ct(r)} 100,${r[r.length-1].y.toFixed(1)} 100,30`,fill:`#B9925A`,fillOpacity:.6}),/* @__PURE__ */ t(`line`,{x2:100,y1:i,y2:i,stroke:`#FF7A73`,strokeWidth:1.5,strokeDasharray:`3 3`,vectorEffect:`non-scaling-stroke`})]})}#It(e){return/* @__PURE__ */ t(Sr,{values:e,angles:yr(e,this.#t),history:this.#q,historySeconds:60,closeHauled:60,showSail:!this.#ce.kind?.startsWith(`motor`),unit:`kn`,speed:e=>A(e,1,this.isFloatComma),uid:this.#e,mark:t=>e.substitutes.has(t)?`≈`:``,now:this.#Q,bare:!0})}#Lt(e){let t=e===this.#x;if(t&&e!==0)return;clearTimeout(this.#C),this.#S=t?null:{mode:e,isLate:!1};let n=()=>{clearTimeout(this.#C),this.#S={mode:e,isLate:!0},this.#ae(),this.#C=setTimeout(()=>{this.#S=null,this.#ae()},qr)};t||(this.#C=setTimeout(n,Kr)),this.setState(`${this.settings.instance}.autoPilot.state`,e).catch(n),this.#ae()}#Rt(e){let r=this.#S;return/* @__PURE__ */ n(`div`,{className:`steer`,role:`group`,"aria-label":this.word(`autopilot`),children:[/* @__PURE__ */ t(`div`,{className:`modes`,children:hn.slice(0,3).map(n=>/* @__PURE__ */ t(`button`,{type:`button`,className:r?.mode===n.val&&!r.isLate?`pending`:void 0,style:{"--mode":n.color},"aria-pressed":e===n.val,"aria-label":`${this.word(`autopilot`)}: ${this.word(n.word)}`,disabled:this.editMode||this.#me,onClick:()=>this.#Lt(n.val),children:this.word(n.word)},n.val))}),gn.map(n=>{let r=this.editMode?null:_n(e,n);return/* @__PURE__ */ t(`button`,{type:`button`,disabled:!r,onClick:()=>r&&void this.setState(`${this.settings.instance}.autoPilot.${r.id}`,r.val),children:vn(n)},n)})]})}#zt(r,i){let a=this.isFloatComma,o=this.#ye(r),s=xe(r.tws),c=hn.find(e=>e.val===o.mode),l=this.#be,u=l&&!i&&(this.#b??this.settings.dial)===`autopilot`,d=e=>{this.#b=e,this.#ae()},f=e=>r.substitutes.has(e),p=e=>/* @__PURE__ */ t(U,{className:`${e} yellow`,name:`TWS`,value:A(r.tws,1,a),unit:`kn`,substitute:f(`tws`)}),m=e=>/* @__PURE__ */ t(U,{className:`${e} blue extra`,name:`STW`,value:A(r.stw,1,a),unit:`kn`,substitute:f(`stw`)}),h=e=>/* @__PURE__ */ t(U,{className:`${e} yellow extra`,name:`TWD`,value:`${j(r.twd)}°`,substitute:f(`twd`)}),g=s===null?null:/* @__PURE__ */ t(`small`,{children:`${s} Bft`}),_=u?/* @__PURE__ */ t(xn,{values:o,showAwa:!1,showRudder:!1,word:e=>this.word(e),lang:this.systemLang,uid:this.#e,unwrapper:this.#t,bare:!0}):this.#It(r);return/* @__PURE__ */ n(`section`,{className:u?`gauge pilot`:`gauge`,children:[l?/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ n(`div`,{className:`tabs`,children:[/* @__PURE__ */ n(`button`,{type:`button`,"aria-pressed":!u,onClick:()=>d(`wind`),children:[this.word(`wind`),g]}),/* @__PURE__ */ n(`button`,{type:`button`,"aria-pressed":u,onClick:()=>d(`autopilot`),children:[c?.val?/* @__PURE__ */ t(`i`,{title:this.word(c.word),style:{background:c.color}}):null,this.word(`autopilot`)]})]}),/* @__PURE__ */ t(`button`,{type:`button`,className:`face`,"aria-label":this.word(u?`wind`:`autopilot`),onClick:()=>d(u?`wind`:`autopilot`),children:_})]}):/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ n(`div`,{className:`tabs title`,children:[this.word(`wind`),g]}),/* @__PURE__ */ t(`div`,{className:`face`,children:_})]}),u?/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ t(U,{className:`tl`,name:`HDG`,value:`${j(r.heading)}°`,substitute:f(`heading`)}),/* @__PURE__ */ t(U,{className:`tr orange`,name:`AWA`,value:r.awa===null?`—`:`${Math.abs(Math.round(r.awa))}°`}),p(`bl`),h(`bm`),m(`br`)]}):/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ t(U,{className:`tl orange`,name:`AWS`,value:A(r.aws,1,a),unit:`kn`,substitute:f(`aws`)}),p(`tr`),m(`bl`),h(`br`)]}),r.rudder===null?null:/* @__PURE__ */ t(Ht,{name:this.word(`rudder`),angle:r.rudder,lang:this.systemLang}),u?this.#Rt(o.mode):null]})}#Bt(e){let r=this.isFloatComma,{minutes:i,xte:a}=e,o=i===null||i>6e3?`—`:new Date(Date.now()+i*6e4).toLocaleTimeString([],{hour:`2-digit`,minute:`2-digit`,hourCycle:`h23`}),s=a===null||!e.xteSide||Math.abs(a)<5?``:a>0?`◀ `:`▶ `;return/* @__PURE__ */ n(`section`,{className:`route`,children:[/* @__PURE__ */ t($,{className:`target`,name:e.routeName||this.word(`waypoint`),value:e.destination.name||`WP ${e.destination.id}`}),/* @__PURE__ */ n(`div`,{className:`pair`,children:[/* @__PURE__ */ t(Qr,{name:`DTW`,nm:e.distance,comma:r}),/* @__PURE__ */ t($,{name:`BTW`,value:`${j(e.bearing)}°`})]}),/* @__PURE__ */ n(`div`,{className:`pair extra`,children:[/* @__PURE__ */ t(Qr,{name:`XTE`,nm:a===null?null:Math.abs(a)/T,comma:r,prefix:s}),/* @__PURE__ */ t($,{name:`ETA`,value:o})]})]})}#Vt(e,r,i){let a=this.isFloatComma,o=e.depth!==null&&e.depth<this.#se,s=String(this.states[`${this.settings.instance}.info.boatName`]?.val||``);return/* @__PURE__ */ t(`div`,{className:`panel`,children:/* @__PURE__ */ n(`div`,{className:r?`values routed`:`values`,children:[/* @__PURE__ */ n(`header`,{children:[/* @__PURE__ */ t(`svg`,{viewBox:`0 0 24 24`,"aria-hidden":`true`,children:/* @__PURE__ */ t(`path`,{d:B.boat})}),/* @__PURE__ */ t(`h2`,{title:s,children:s}),/* @__PURE__ */ t(`button`,{type:`button`,onClick:()=>{this.#y=!i,this.#ae()},children:this.word(i?`details`:`compact`)})]}),/* @__PURE__ */ n(`div`,{className:o?`depth bad`:`depth`,children:[/* @__PURE__ */ t($,{className:e.depth===null?`none`:``,name:this.word(`waterDepth`),value:A(e.depth,e.depth!==null&&e.depth>=100?0:1,a),unit:`m`,substitute:e.substitutes.has(`depth`)}),e.depth===null?/* @__PURE__ */ t(`span`,{children:this.word(`noReading`)}):this.#Ft()]}),/* @__PURE__ */ n(`div`,{className:`pair`,children:[/* @__PURE__ */ t($,{name:`SOG`,value:A(e.sog,1,a),unit:`kn`,substitute:e.substitutes.has(`sog`)}),/* @__PURE__ */ t($,{name:`COG`,value:`${j(e.cog)}°`,substitute:e.substitutes.has(`cog`)})]}),this.#zt(e,i),r?this.#Bt(r):null,this.#wt(`boat`,e.pos,`position extra`,/* @__PURE__ */ n(`svg`,{viewBox:`-13 -13 26 26`,"aria-hidden":`true`,children:[/* @__PURE__ */ t(`path`,{d:`M 0 -13 V -6 M 0 13 V 6 M -13 0 H -6 M 13 0 H 6`}),/* @__PURE__ */ t(`circle`,{r:9}),/* @__PURE__ */ t(`circle`,{r:2.2})]}),e.substitutes.has(`pos`))]})})}renderContent(){let e=this.settings.instance;if(!e)return/* @__PURE__ */ t(Qt,{text:this.word(`chooseInstance`),editMode:this.editMode});this.socket&&(this.#c!==this.socket||this.#l!==e)&&(this.#l!==e&&(this.#n.clear(),this.#K=[],this.#q=[],this.#k=null,this.#m=null,this.#B=!1,this.#V=null),this.#c=this.socket,this.#l=e,this.#Z=0,this.#ie()),this.#ue();let r=this.#ve();this.#Se(r),this.#xe(r),this.#Te(r),this.#De();let i=this.#je(r),a=this.#Me(r),o=this.#y??!!this.settings.compact;return/* @__PURE__ */ n(`div`,{className:`plotter${this.editMode?` edit`:``}${o?` compact`:``}`,children:[this.#Pt(r,i,a),this.settings.showInstruments??!0?this.#Vt(r,i,o):null]})}};ce(ft(`chart-plotter`),ti);