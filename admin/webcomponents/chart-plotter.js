import{Fragment as e,jsx as t,jsxs as n,createRoot as r}from"../../../lib/esm/react-19.js";var i=`iob-dialog-close`;function a(e){return!!e.form}var o=[`header`,`staticText`,`divider`];function s(e,t){return e==null?``:typeof e==`object`?e[t]||e.en||Object.values(e).find(e=>!!e)||``:String(e)}function c(e){let t={};for(let[n,r]of Object.entries(e.items||{}))r&&!o.includes(r.type)&&(t[n]=r.type);return t}function l(e){return typeof e==`string`?e:typeof e==`number`||typeof e==`boolean`?e.toString():JSON.stringify(e)}function u(e,t){if(t!=null)switch(e){case`number`:case`slider`:{if(typeof t==`number`)return Number.isFinite(t)?t:void 0;let e=l(t).trim().replace(`,`,`.`);if(!e)return;let n=Number(e);return Number.isFinite(n)?n:void 0}case`checkbox`:return t===!0||t===`true`||t===1||t===`1`;default:return l(t)}}function d(e,t){let n={};for(let[r,i]of Object.entries(e)){let e=u(i,t[r]);e!==void 0&&(n[r]=e)}return n}var f=`"Roboto", "Helvetica", "Arial", sans-serif`,p=Object.freeze({type:`light`,primary:`#3399CC`,primaryContrast:`#FFFFFF`,secondary:`#164477`,secondaryContrast:`#FFFFFF`,background:`#FFFFFF`,paper:`#FFFFFF`,text:`rgba(0, 0, 0, 0.87)`,textSecondary:`rgba(0, 0, 0, 0.6)`,divider:`rgba(0, 0, 0, 0.12)`,error:`#D32F2F`,warning:`#ED6C02`,info:`#0288D1`,success:`#2E7D32`,fontFamily:f,fontSize:14,borderRadius:4}),m=Object.freeze({type:`dark`,primary:`#4DABF5`,primaryContrast:`rgba(0, 0, 0, 0.87)`,secondary:`#436A93`,secondaryContrast:`#FFFFFF`,background:`#121212`,paper:`#121212`,text:`#FFFFFF`,textSecondary:`rgba(255, 255, 255, 0.7)`,divider:`rgba(255, 255, 255, 0.12)`,error:`#F44336`,warning:`#FFA726`,info:`#29B6F6`,success:`#66BB6A`,fontFamily:f,fontSize:14,borderRadius:4}),h=[`primary`,`primaryContrast`,`secondary`,`secondaryContrast`,`background`,`paper`,`text`,`textSecondary`,`divider`,`error`,`warning`,`info`,`success`,`fontFamily`],g=[`fontSize`,`borderRadius`];function _(e){return{...e===`dark`?m:p}}function v(e){if(!e||typeof e!=`object`)return _(typeof e==`string`?e:`light`);let t=e,n=_(typeof t.type==`string`?t.type:`light`);for(let e of h){let r=t[e];typeof r==`string`&&r.trim()&&(n[e]=r.trim())}for(let e of g){let r=t[e],i=typeof r==`string`?parseFloat(r):r;typeof i==`number`&&Number.isFinite(i)&&i>=0&&(n[e]=i)}return n}function y(e,t){return e.type===t.type&&h.every(n=>e[n]===t[n])&&g.every(n=>e[n]===t[n])}function b(e){return`--iob-${e.replace(/[A-Z]/g,e=>`-${e.toLowerCase()}`)}`}function x(e){let t={};for(let n of h)t[b(n)]=e[n];for(let n of g)t[b(n)]=`${e[n]}px`;return t[`color-scheme`]=e.type,t}var ee={ok:{en:`OK`,"zh-cn":`确定`},cancel:{en:`Cancel`,de:`Abbrechen`,ru:`Отмена`,pt:`Cancelar`,nl:`Annuleren`,fr:`Annuler`,it:`Annulla`,es:`Cancelar`,pl:`Anuluj`,uk:`Скасувати`,"zh-cn":`取消`},close:{en:`Close`,de:`Schließen`,ru:`Закрыть`,pt:`Fechar`,nl:`Sluiten`,fr:`Fermer`,it:`Chiudi`,es:`Cerrar`,pl:`Zamknij`,uk:`Закрити`,"zh-cn":`关闭`}},te=`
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
`;function ne(e){if(!e)return null;try{let t=Function(`data`,`return (${e});`);return e=>{try{return!!t(e)}catch{return!1}}}catch{return null}}function re(e){return typeof e==`string`?e:typeof e==`number`||typeof e==`boolean`?String(e):``}function ie(e){let{input:t,setting:n}=e;if(t)return t instanceof HTMLInputElement&&t.type===`checkbox`?t.checked:t instanceof HTMLSelectElement?n.options?.[t.selectedIndex]?.value:t.value}function ae(e,t,n,r,i){let a={name:t,setting:n,box:e.createElement(`div`),hidden:ne(n.hidden),disabled:ne(n.disabled)},o=s(n.label,i);switch(n.type){case`header`:return a.box=e.createElement(`h3`),a.box.textContent=s(n.text,i)||o,a;case`staticText`:return a.box=e.createElement(`p`),a.box.textContent=s(n.text,i)||o,a;case`divider`:return a.box=e.createElement(`hr`),a}let c=e.createElement(`label`);a.box=c;let l=e.createElement(`span`);if(l.textContent=o||t,n.type===`checkbox`){let t=e.createElement(`input`);t.type=`checkbox`,t.checked=r===!0||r===`true`,c.className=`check`,c.append(t,l),a.input=t}else if(n.type===`select`){let t=e.createElement(`select`);for(let r of n.options||[]){let n=e.createElement(`option`);n.textContent=s(r.label,i),t.append(n)}let o=(n.options||[]).findIndex(e=>String(e.value)===re(r));t.selectedIndex=o===-1?0:o,c.append(l,t),a.input=t}else if(n.type===`text`&&(n.minRows||1)>1){let t=e.createElement(`textarea`);t.rows=n.minRows||2,t.value=re(r),c.append(l,t),a.input=t}else{let t=e.createElement(`input`),i=re(r);switch(n.type){case`number`:case`slider`:t.type=n.type===`slider`?`range`:`number`,n.min!==void 0&&(t.min=String(n.min)),n.max!==void 0&&(t.max=String(n.max)),t.step=n.step===void 0?`any`:String(n.step);break;case`password`:t.type=`password`;break;case`color`:t.type=!i||/^#[0-9a-f]{6}$/i.test(i)?`color`:`text`;break;default:t.type=`text`}if(t.value=i,t.type===`range`){let n=e.createElement(`output`);n.textContent=t.value,t.addEventListener(`input`,()=>n.textContent=t.value),l.append(`: `,n)}c.append(l,t),a.input=t}if(n.help){let t=e.createElement(`span`);t.className=`help`,t.textContent=s(n.help,i),c.append(t)}return a}function oe(e,t={}){let n=t.lang||`en`,r=document,o=e=>ee[e][n]||ee[e].en||e,l=r.createElement(`div`);l.setAttribute(`data-iob-dialog`,``);let u=l.attachShadow({mode:`open`}),f=r.createElement(`style`);f.textContent=te;let p=r.createElement(`dialog`),m=v(t.theme);p.className=m.type===`dark`?`dark`:``;for(let[e,t]of Object.entries(x(m)))p.style.setProperty(e,t);e.width&&(p.style.width=`${e.width}px`),e.height&&(p.style.height=`${e.height}px`);let h=r.createElement(`form`),g=r.createElement(`header`),_=r.createElement(`span`);_.textContent=s(e.title,n);let y=r.createElement(`button`);y.type=`button`,y.className=`close`,y.title=o(`close`),y.setAttribute(`aria-label`,o(`close`)),y.textContent=`×`,g.append(_,y);let b=r.createElement(`div`);return b.className=`body`,h.append(g,b),p.append(h),u.append(f,p),new Promise(t=>{let f=!1,m=e=>{f||(f=!0,p.open&&p.close(),l.remove(),t(e))};if(y.addEventListener(`click`,()=>m(null)),p.addEventListener(`close`,()=>m(null)),h.addEventListener(`submit`,e=>e.preventDefault()),a(e)){let t={},i=[];for(let[t,a]of Object.entries(e.form.items||{})){let o=e.data?.[t]??a.default,s=ae(r,t,a,o,n);i.push(s),b.append(s.box)}let a=()=>{for(let e of i)e.input&&(t[e.name]=ie(e));return t},l=()=>{let e=a();for(let t of i)t.box.hidden=t.hidden?t.hidden(e):!1,t.input&&(t.input.disabled=t.disabled?t.disabled(e):!1)};h.addEventListener(`input`,l),h.addEventListener(`change`,l),l();let u=i.find(e=>e.input&&!e.box.hidden&&!e.input.disabled);u?.input&&(u.input.autofocus=!0);let f=r.createElement(`footer`),p=r.createElement(`button`);p.type=`button`,p.textContent=s(e.cancel,n)||o(`cancel`),p.addEventListener(`click`,()=>m(null));let g=r.createElement(`button`);g.type=`submit`,g.className=`primary`,g.textContent=s(e.ok,n)||o(`ok`),f.append(p,g),h.append(f),h.addEventListener(`submit`,()=>m(d(c(e.form),a())))}else b.append(e.element),p.addEventListener(i,e=>m(e.detail??null));r.body.append(l),p.showModal(),u.activeElement&&u.activeElement!==y||(p.tabIndex=-1,p.focus())})}function se(e){return[...new Set(e.filter(e=>typeof e==`string`&&!!e))]}var ce=[`socket`,`dialogs`,`theme`,`editMode`,`settings`,`value`],le=class extends HTMLElement{states={};objects={};#e=null;#t={};#n=v(`light`);#r=!1;#i=null;#a=void 0;#o=null;#s=!1;#c=(e,t)=>{this.#o?.states.includes(e)&&(this.states[e]=t||null,this.#_())};#l=(e,t)=>{this.#o?.objects.includes(e)&&(this.objects[e]=t||null,this.#d())};get socket(){return this.#e}set socket(e){this.#e=e||null,this.#d()}get settings(){return this.#t}set settings(e){this.#t=e||{},this.#d()}get theme(){return this.#n}set theme(e){let t=v(e);y(t,this.#n)||(this.#n=t,this.#u(),this.#_())}get editMode(){return this.#r}set editMode(e){let t=!!e;t!==this.#r&&(this.#r=t,this.#_())}get dialogs(){return this.#i}set dialogs(e){this.#i=e||null}get value(){return this.#a}set value(e){e!==this.#a&&(this.#a=e,this.#_())}connectedCallback(){for(let e of ce)if(Object.prototype.hasOwnProperty.call(this,e)){let t=this[e];delete this[e],this[e]=t}this.#u(),this.#d()}disconnectedCallback(){this.#g()}getStateIds(e){return[]}getObjectIds(e){return[]}get systemLang(){return this.#e?.systemLang||`en`}text(e){return s(e,this.systemLang)}setState(e,t){return this.#e&&!this.#r?this.#e.setState(e,t):Promise.resolve()}changeValue(e){return this.#r||this.emit(`iob-change`,e)?!1:(this.value=e,!0)}emit(e,t){return this.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:!0,composed:!0,cancelable:!0}))}async openDialog(e){if(this.#r)return null;let t=this.#i?await this.#i.open(e):await oe(e,{lang:this.systemLang,theme:this.#n});return a(e)?t&&typeof t==`object`?d(c(e.form),t):null:t??null}#u(){for(let[e,t]of Object.entries(x(this.#n)))this.style.setProperty(e,t)}#d(){if(!this.isConnected)return;let e=this.#e,t=e?se(this.getStateIds(this.#t)):[],n=e?se(this.getObjectIds(this.#t)):[];this.#o&&this.#o.socket!==e&&this.#g();let r=this.#o?.states||[],i=this.#o?.objects||[],a=r.filter(e=>!t.includes(e)),o=i.filter(e=>!n.includes(e)),s=t.filter(e=>!r.includes(e)),c=n.filter(e=>!i.includes(e));e&&a.length&&e.unsubscribeState(a,this.#c),e&&o.length&&this.#h(e,o);for(let e of a)delete this.states[e];for(let e of[...a,...o])!t.includes(e)&&!n.includes(e)&&delete this.objects[e];this.#o=e&&(t.length||n.length)?{socket:e,states:t,objects:n}:null,e&&s.length&&this.#p(e,s),e&&c.length&&this.#m(e,c),this.#_()}#f(e,t,n){return this.#o?.socket===e&&this.#o[t].includes(n)}#p(e,t){e.subscribeState(t,this.#c).catch(e=>console.warn(`<${this.localName}>: cannot subscribe ${t.join(`, `)}: ${e}`));for(let n of t)e.getState(n).then(t=>{this.#f(e,`states`,n)&&this.states[n]===void 0&&(this.states[n]=t||null,this.#_())}).catch(()=>{}),e.getObject(n).then(t=>{this.#f(e,`states`,n)&&!this.#f(e,`objects`,n)&&(this.objects[n]=t||null,this.#_())}).catch(()=>{})}#m(e,t){e.subscribeObject(t,this.#l).catch(e=>console.warn(`<${this.localName}>: cannot subscribe the objects ${t.join(`, `)}: ${e}`));for(let n of t)e.getObject(n).then(t=>{this.#f(e,`objects`,n)&&(this.objects[n]=t||null,this.#d())}).catch(()=>{})}#h(e,t){e.unsubscribeObject(t,this.#l).catch(()=>{})}#g(){if(this.#o){let{socket:e,states:t,objects:n}=this.#o;t.length&&e.unsubscribeState(t,this.#c),n.length&&this.#h(e,n),this.#o=null}this.states={},this.objects={}}#_(){this.#s||(this.#s=!0,queueMicrotask(()=>{this.#s=!1,this.isConnected&&this.render()}))}};function ue(e,t){let n=typeof e==`string`?e:e.tag;customElements.get(n)||customElements.define(n,t)}var S=Math.PI/180,C=1.9438444924574,w=1852,T=6371e3;function E(e){return(e%360+360)%360}function de(e){let t=E(e);return t>180?t-360:t}function D(e,t,n,r){let i=r*S;return{x:e+n*Math.sin(i),y:t-n*Math.cos(i)}}function fe(e){if(e==null||e===``)return null;let t=typeof e==`string`?parseFloat(e.replace(`,`,`.`)):Number(e);return Number.isFinite(t)?t:null}function O(e,t,n){if(e==null||!Number.isFinite(e))return`—`;let r=e.toFixed(t);return n?r.replace(`.`,`,`):r}function k(e){return e==null||!Number.isFinite(e)?`---`:(Math.round(E(e))%360).toString().padStart(3,`0`)}function pe(e,t,n,r){let i=(e+n)*.5*S;return{east:(t-r)*S*Math.cos(i)*T,north:(e-n)*S*T}}function A(e,t,n,r){let i=(n-e)*S,a=(r-t)*S,o=Math.sin(i/2)**2+Math.cos(e*S)*Math.cos(n*S)*Math.sin(a/2)**2;return T*2*Math.atan2(Math.sqrt(o),Math.sqrt(1-o))}function j(e,t,n,r){let i=(r-t)*S,a=e*S,o=n*S;return E(Math.atan2(Math.sin(i)*Math.cos(o),Math.cos(a)*Math.sin(o)-Math.sin(a)*Math.cos(o)*Math.cos(i))/S)}function M(e,t,n,r){let i=r/T,a=e*S,o=n*S,s=Math.asin(Math.sin(a)*Math.cos(i)+Math.cos(a)*Math.sin(i)*Math.cos(o)),c=Math.atan2(Math.sin(o)*Math.sin(i)*Math.cos(a),Math.cos(i)-Math.sin(a)*Math.sin(s));return{lat:s/S,lon:(t+c/S+540)%360-180}}function me(e,t,n){let r=A(e.lat,e.lon,n.lat,n.lon)/T,i=(j(e.lat,e.lon,n.lat,n.lon)-j(e.lat,e.lon,t.lat,t.lon))*S;return Math.asin(Math.sin(r)*Math.sin(i))*T}var he=.15;function ge(e){let t=(e.sog??NaN)/C;return Number.isFinite(t)?e.cog===null||!Number.isFinite(e.cog)?t<.25?{east:0,north:0}:null:{east:t*Math.sin(e.cog*S),north:t*Math.cos(e.cog*S)}:null}function _e(e,t){let n=pe(t.lat,e.lon+de(t.lon-e.lon),e.lat,e.lon),r=Math.hypot(n.east,n.north)/w,i=ge(e),a=ge(t);if(!i||!a)return{distance:r,cpa:null,tcpa:null};let o=a.east-i.east,s=a.north-i.north,c=o*o+s*s;if(c<he**2)return{distance:r,cpa:r,tcpa:null};let l=-(n.east*o+n.north*s)/c;return l<=0?{distance:r,cpa:r,tcpa:null}:{distance:r,cpa:Math.hypot(n.east+o*l,n.north+s*l)/w,tcpa:l/60}}function N(e,t){let n=Math.sin(Math.max(-85,Math.min(85,e))*S);return{x:(t+180)/360,y:.5-Math.log((1+n)/(1-n))/(4*Math.PI)}}function ve(e,t){return{lat:Math.atan(Math.sinh(Math.PI*(1-2*t)))/S,lon:e*360-180}}function ye(e){return e===null||!Number.isFinite(e)?null:Math.min(12,Math.round((Math.max(0,e)/C/.836)**(2/3)))}var be=40;function xe(e,t){let n=Math.min(Math.max(e||0,0),be)/be,r=1.5+7.5*n,i=r+5+2*n,a=t+12+10*n,o=t+36+32*n;return{path:`M 0 ${-t} L ${i} ${-a} L ${r} ${-a} L ${r} ${-o} L ${-r} ${-o} L ${-r} ${-a} L ${-i} ${-a} Z`,tail:o}}function Se(e,t,n){let r=Math.abs(Math.sin(n*S)),i=Math.abs(Math.cos(n*S));return Math.min(r?e/2/r:1/0,i?t/2/i:1/0)}var Ce=[{x:17,y:3,anchor:`start`},{x:17,y:-17,anchor:`start`},{x:-17,y:3,anchor:`end`},{x:-17,y:-17,anchor:`end`},{x:0,y:16,anchor:`middle`},{x:0,y:-30,anchor:`middle`}];function we(e,t){let n=0;for(let t of e)/[\u1100-\uffff]/.test(t)?n+=1:/[\sIijl1.,:;'|!-]/.test(t)?n+=.36:n+=/[a-z]/.test(t)?.57:.71;return n*t}function Te(e,t){return e.x<t.x+t.w&&t.x<e.x+e.w&&e.y<t.y+t.h&&t.y<e.y+e.h}function Ee(e,t,n,r=1/0){let i=[];return e.map(e=>{if(!e.always&&i.length>=r)return null;let a=Ce.map(({x:t,y:n,anchor:r})=>({x:e.x+t-(r===`start`?0:r===`end`?e.width:e.width/2),y:e.y+n,w:e.width,h:14})),o=[...a.keys()];e.place!==void 0&&a[e.place]&&o.unshift(e.place);let s=o.filter(e=>{let t=a[e];return t.x>=0&&t.y>=0&&t.x+t.w<=n.w&&t.y+t.h<=n.h}),c=s.filter(e=>!i.some(t=>Te(a[e],t))),l=c.find(e=>!t.some(t=>Te(a[e],t)))??null;return l===null&&e.always&&(l=c[0]??s[0]??0),l!==null&&i.push(a[l]),l})}function P(e,t,n){let r=t===`lat`?e<0?`S`:`N`:e<0?`W`:`E`,i=Math.round(Math.abs(e)*6e4)/1e3,a=Math.floor(i/60),o=O(i-a*60,3,n).padStart(6,`0`);return`${String(a).padStart(t===`lat`?2:3,`0`)}°${o}' ${r}`}var De=[`aisClassAPositionReport`,`aisClassBPositionReport`,`aisAidsToNavigationAtonReport`,`aisUtcAndDateReport`],Oe=[`aisClassBExtendedPositionReport`,`aisSarAircraftPositionReport`,`aisClassAStaticAndVoyageRelatedData`,`aisClassBStaticDataMsg24PartA`,`aisClassBStaticDataMsg24PartB`],ke=6e4,Ae=18e5,je=180/Math.PI,Me=[[/^sailing/i,`sail`],[/^pleasure/i,`motor`],[/^passenger/i,`ferry`],[/^(high speed|wing in ground)/i,`fast`],[/^cargo/i,`cargo`],[/^tanker/i,`tanker`],[/^fishing/i,`fishing`],[/^(towing|tug|engaged in|pilot|sar$|port tender|anti-pollution|law|medical)/i,`work`]];function Ne(e){let{type:t=``,length:n=0,beam:r=0}=e,i=Me.find(([e])=>e.test(t))?.[1]??`other`,a=n>=8&&n<=40&&r>=n*.45;return a&&i===`sail`?`sailCat`:a&&i===`motor`?`motorCat`:i}function Pe(e){return e.includes(`aisAidsToNavigation`)?`AtoN`:e.includes(`SafetyRelatedBroadcast`)||e.includes(`aisSarAircraft`)?`SAR`:e.includes(`aisClassA`)?`A`:e.includes(`aisClassB`)?`B`:`Other`}async function Fe(e,t,n){let r=[];for(let i of n){let n=`${t}.${i}.`;try{let t=await e.getObjectViewSystem(`state`,n,`${n}香`);r.push(...Object.keys(t||{}))}catch{}}return r.sort()}function Ie(e){if(typeof e==`string`)try{let t=JSON.parse(e);return t&&typeof t==`object`?t:null}catch{return null}return e&&typeof e==`object`?e:null}function F(e){return typeof e==`number`||typeof e==`string`&&e.trim()?Number(e):NaN}function I(e){return typeof e==`string`?e.replace(/@+$/,``).trim():``}var Le=class{targets=/* @__PURE__ */ new Map;details=/* @__PURE__ */ new Map;#e=/* @__PURE__ */ new Map;clear(){this.targets.clear(),this.details.clear(),this.#e.clear()}update(e,t,n,r,i=Date.now()){for(let r of e){let e=t[r];if(!e?.val||this.#e.get(r)===e.ts)continue;this.#e.set(r,e.ts);let a=Ie(e.val);if(!a)continue;let o=a.userId,s=typeof o==`number`||typeof o==`string`?String(o):r.split(`.`).pop()||``;if(!s)continue;this.#t(s,a);let c=F(a.latitude),l=F(a.longitude);if(!Number.isFinite(c)||!Number.isFinite(l))continue;let u=F(a.cog??a.courseOverGroundReference),d=F(a.heading??a.trueHeading),f=F(a.sog),p=e.ts||i,m=(this.targets.get(s)?.trail||[]).filter(e=>e.ts>=p-Ae),h=m[m.length-1];(!h||Math.abs(h.lat-c)>=5e-5||Math.abs(h.lon-l)>=5e-5||p-h.ts>=1e3)&&m.push({lat:c,lon:l,ts:p});let g=I(a.aisTransceiverInformation);this.targets.set(s,{mmsi:s,lat:c,lon:l,cog:Number.isFinite(u)?E(u*je):NaN,heading:Number.isFinite(d)?E(d*je):NaN,sog:Number.isFinite(f)?f*C:0,cls:Pe(r),name:I(a.name)||I(a.atonName)||I(a.callsign)||n(r),own:g.startsWith(`Own information`)||g.endsWith(`transmission`),lastSeen:p,trail:m.slice(-60)})}let a=i-2*r*6e4;for(let[e,t]of this.targets)t.lastSeen<a&&this.targets.delete(e)}#t(e,t){let n=this.details.get(e)||{};n.name=I(t.name)||I(t.atonName)||n.name,n.callsign=I(t.callsign)||n.callsign,n.type=I(t.typeOfShip)||n.type,n.destination=I(t.destination)||n.destination;let r=F(t.length),i=F(t.beam);n.length=r>0?r:n.length,n.beam=i>0?i:n.beam;let a=F(t.positionReferenceFromBow),o=F(t.positionReferenceFromStarboard);a>0&&(n.fromBow=a),o>0&&(n.fromStarboard=o),this.details.set(e,n)}},L=20037508.342789244,Re=`https://ows.emodnet-bathymetry.eu/wms`,ze={url:(e,t,n)=>`https://tiles.openseamap.org/seamark/${e}/${t}/${n}.png`,minZoom:9,maxZoom:18,attribution:`© OpenSeaMap contributors`},Be={day:[`#5FA3D6`,`#94C8E8`,`#BFE0F3`,`#DCEEF9`,`#F7FBFE`],night:[`#2F6F9E`,`#215577`,`#183F5A`,`#112E43`,`#0B2030`]};function Ve(e,t,n){let r=2*L/2**e;return[t*r-L,L-(n+1)*r,(t+1)*r-L,L-n*r].map(e=>e.toFixed(2)).join(`,`)}function He(e){return[1,2,4,8].map(t=>Math.round(e*t*10)/10)}var Ue=/* @__PURE__ */ new Map;function We(e,t){let n=`${e}|${t}`,r=Ue.get(n);if(!r){let i=t?Be.night:Be.day,a=`<StyledLayerDescriptor version="1.0.0"><NamedLayer><Name>emodnet:mean</Name><UserStyle><FeatureTypeStyle><Rule><RasterSymbolizer><ColorMap type="intervals">${[...He(e).map((e,t)=>({quantity:-e,color:i[t+1]})).reverse(),{quantity:0,color:i[0]}].map(e=>`<ColorMapEntry color="${e.color}" quantity="${e.quantity}"/>`).join(``)}<ColorMapEntry color="#000000" quantity="9000" opacity="0"/></ColorMap></RasterSymbolizer></Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>`,o=new URLSearchParams({service:`WMS`,version:`1.1.1`,request:`GetMap`,layers:`emodnet:mean`,srs:`EPSG:3857`,width:`512`,height:`512`,format:`image/png`,transparent:`true`,interpolations:`bicubic`,SLD_BODY:a}).toString();r={url:(e,t,n)=>`${Re}?${o}&bbox=${Ve(e,t,n)}`,minZoom:5,maxZoom:13,attribution:`© EMODnet Bathymetry`},Ue.set(n,r)}return r}async function Ge(e,t){let n=N(e,t),r=(n.x*2-1)*L,i=(1-n.y*2)*L,a=new URLSearchParams({service:`WMS`,version:`1.1.1`,request:`GetFeatureInfo`,layers:`emodnet:mean`,query_layers:`emodnet:mean`,srs:`EPSG:3857`,bbox:[r-50,i-50,r+50,i+50].map(e=>e.toFixed(2)).join(`,`),width:`3`,height:`3`,x:`1`,y:`1`,info_format:`application/json`}),o=await fetch(`${Re}?${a.toString()}`);if(!o.ok)return null;let s=(await o.json()).features?.[0]?.properties?.Depth;return typeof s==`number`&&Number.isFinite(s)?-s:null}function R(e){let t=(e||``).trim(),n=t.includes(`{z}`)&&t.includes(`{x}`)&&(t.includes(`{y}`)||t.includes(`{-y}`));return!/^(https?:\/\/[^/{}]+\/|\/)/i.test(t)||!(n||t.includes(`{bbox}`))?null:{url:(e,n,r)=>t.replaceAll(`{z}`,String(e)).replaceAll(`{x}`,String(n)).replaceAll(`{y}`,String(r)).replaceAll(`{-y}`,String(2**e-1-r)).replaceAll(`{bbox}`,Ve(e,n,r)),maxZoom:18,attribution:t.startsWith(`/`)?``:new URL(t).host}}var Ke={water:`#D6EAF6`,ink:`#14222E`,halo:`#FFFFFF`,boat:`#12305A`,cog:`#0B62C4`,track:`#12305A`,route:`#C2006E`,ais:`#1E7B34`,aton:`#7A2BB8`,rings:`#33475A`},qe={water:`#0B1A26`,ink:`#D5DEE6`,halo:`#05090D`,boat:`#5AA2FF`,cog:`#5AA2FF`,track:`#5AA2FF`,route:`#FF5FB4`,ais:`#57C776`,aton:`#C48BF0`,rings:`#8CA0B3`},z=`#E5261F`,B=`#FFDF00`,Je=`#FFB454`,V=`#FFCB54`,Ye=`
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
    background: ${z};
    color: #fff;
    font-size: 14px;
    font-weight: 600;
    text-align: center;
}
.alarms div.quiet { background: rgba(11, 18, 24, 0.86); }
.alarms div.quiet.substitute { color: ${Je}; font-size: 12px; padding: 4px 10px; }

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
.card header button {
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
.cell .name, .position span {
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
.values .substitute { color: ${Je}; margin-right: 0.12em; }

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
.wind, .route, .position { border-top: 1px solid #314456; padding-top: calc(var(--u) * 5.5); }
.head {
    display: flex;
    align-items: baseline;
    gap: calc(var(--u) * 2.4);
    font-size: max(11px, calc(var(--u) * 4.5));
    color: #C0D0DE;
    white-space: nowrap;
}
.head h3 { flex: 1; color: #F4F9FF; }
.dial {
    width: calc(var(--u) * 70.8);
    height: calc(var(--u) * 70.8);
    margin: calc(var(--u) * 4) auto calc(var(--u) * 5);
}
.dial .face { fill: #091521; stroke: #304758; stroke-width: 3; }
.dial .port, .dial .starboard { fill: none; stroke: #FF6B62; stroke-width: 5; }
.dial .starboard { stroke: #43D9A0; }
.dial .tick { stroke: #7E97A9; stroke-width: 1.4; }
.dial .tick.big { stroke: #A9C0D0; stroke-width: 3.4; }
.dial text { font-size: 15px; font-weight: 600; fill: #BDD2DF; text-anchor: middle; }
.dial .hull { fill: #20394D; stroke: #CFDFEB; stroke-width: 2.6; stroke-linejoin: round; }
.dial .deck { fill: none; stroke: #668498; stroke-width: 1.6; }
.hand { fill: ${V}; stroke: ${V}; stroke-width: 2; stroke-linejoin: round; }
/* the apparent wind is hollow */
.hand.apparent { fill: #091521; }
.wind .cell .name { color: ${V}; }
.wind .cell .num { font-size: calc(var(--u) * 11.8); }
.key { display: inline-block !important; width: 0.6em; height: 0.8em; margin-left: 0.35em; }
.key .hand { stroke-width: 4; }

.route .num { font-size: calc(var(--u) * 9); }
.route .target { margin-bottom: calc(var(--u) * 2.5); }
.route .target .num { overflow: hidden; text-overflow: ellipsis; letter-spacing: 0; }
.route .pair + .pair { margin-top: calc(var(--u) * 2.5); }
.position { display: flex; align-items: center; gap: calc(var(--u) * 4.2); }
.position svg { width: calc(var(--u) * 7); height: calc(var(--u) * 7); fill: none; stroke: #60D9EF; stroke-width: 1.8; }
.position div {
    flex: 1;
    font-family: 'Courier New', Courier, monospace;
    font-size: max(11px, calc(var(--u) * 5.2));
    line-height: 1.45;
    white-space: nowrap;
    color: #DCEBF6;
}

/* with a route the dial makes room for it */
.routed { gap: calc(var(--u) * 3); padding-block: calc(var(--u) * 4); }
.routed .depth { min-height: 0; padding-block: calc(var(--u) * 1.5); }
.routed .wind, .routed .route, .routed .position { padding-top: calc(var(--u) * 3); }
.routed .wind, .half .wind { display: grid; grid-template-columns: auto 1fr; align-items: center; column-gap: calc(var(--u) * 5); }
.routed .head { grid-column: 1 / -1; }
.routed .dial { width: calc(var(--u) * 45); height: calc(var(--u) * 45); margin: calc(var(--u) * 1.5) 0 0; }
.routed .wind .pair { grid-template-columns: 1fr; gap: calc(var(--u) * 2); }
.routed .wind .pair .cell + .cell { border: 0; padding: 0; }

/* only what matters most, in one column */
.compact .panel { width: clamp(132px, min(14cqw, 26cqh), 230px); }
.compact .values { --u: 1.75cqi; }
.compact .extra, .compact .dial, .compact .spark, .compact h2, .compact .head { display: none; }
.compact header { justify-content: space-between; }
.compact .depth { flex-wrap: wrap; }
.compact .depth > span { text-align: left; }
.compact .pair, .compact .wind { grid-template-columns: 1fr; gap: calc(var(--u) * 4); }
.compact .pair .cell + .cell { border-left: 0; padding-left: 0; }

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
    .values .wind { grid-row: span 2; display: grid; grid-template-columns: auto 1fr; align-items: center; column-gap: calc(var(--u) * 4); }
    .values .head { grid-column: 1 / -1; }
    .values .dial { width: calc(var(--u) * 42); height: calc(var(--u) * 42); margin: calc(var(--u) * 2) 0 0; }
    .cell .num small { margin-left: calc(var(--u) * 1.8); }
    .values .wind .pair { grid-template-columns: 1fr; gap: calc(var(--u) * 2); }
    .values .wind .pair .cell + .cell { border: 0; padding: 0; }
    .values .wind, .values .route, .values .position { border-top: 0; padding-top: 0; }
    .compact .pair { grid-template-columns: 1fr 1fr; gap: 0; }
    .position { flex-wrap: wrap; }
    .position span { display: none; }
}
/* the copyright takes three lines */
@container (max-width: 480px) {
    .tools.bottom { bottom: 46px; }
}
/* a small tile: only what matters most; the copyright of the maps is in the menu of the layers */
@container ((max-width: 420px) and (max-height: 500px)) or (max-height: 300px) {
    .extra, .values header, .values .spark, .values .dial, .head, .copyright .long, .rose, .tool.night { display: none; }
    .values .wind { display: block; }
    .values .wind .pair { grid-template-columns: 1fr 1fr; }
    .alarms { left: 10px; right: 54px; }
    .alarms div { font-size: 12px; padding: 4px 8px; }
    .copyright { max-width: none; }
    .tools { right: 6px; gap: 6px; }
    .tools.bottom { bottom: 22px; }
    .tools.top { top: 6px; }
    button.tool { width: 38px; height: 38px; }
    .menu { right: 50px; top: 6px; }
}
`,Xe={boat:`M11 3 4 15h7V3zm2 1v11h7L13 4zM3 17l1.5 3h15l1.5-3H3z`,plus:`M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z`,minus:`M19,13H5V11H19V13Z`,center:`M12,8A4,4 0 0,1 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12A4,4 0 0,1 12,8M3.05,13H1V11H3.05C3.5,6.83 6.83,3.5 11,3.05V1H13V3.05C17.17,3.5 20.5,6.83 20.95,11H23V13H20.95C20.5,17.17 17.17,20.5 13,20.95V23H11V20.95C6.83,20.5 3.5,17.17 3.05,13M12,5A7,7 0 0,0 5,12A7,7 0 0,0 12,19A7,7 0 0,0 19,12A7,7 0 0,0 12,5Z`,layers:`M12,16L19.36,10.27L21,9L12,2L3,9L4.63,10.27M12,18.54L4.62,12.81L3,14.07L12,21.07L21,14.07L19.37,12.8L12,18.54Z`,night:`M17.75,4.09L15.22,6.03L16.13,9.09L13.5,7.28L10.87,9.09L11.78,6.03L9.25,4.09L12.44,4L13.5,1L14.56,4L17.75,4.09M21.25,11L19.61,12.25L20.2,14.23L18.5,13.06L16.8,14.23L17.39,12.25L15.75,11L17.81,10.95L18.5,9L19.19,10.95L21.25,11M18.97,15.95C19.8,15.87 20.69,17.05 20.16,17.8C19.84,18.25 19.5,18.67 19.08,19.07C15.17,23 8.84,23 4.94,19.07C1.03,15.17 1.03,8.83 4.94,4.93C5.34,4.53 5.76,4.17 6.21,3.85C6.96,3.32 8.14,4.21 8.06,5.04C7.79,7.9 8.75,10.87 10.95,13.06C13.14,15.26 16.1,16.22 18.97,15.95Z`,fullscreen:`M5,5H10V7H7V10H5V5M14,5H19V10H17V7H14V5M17,14H19V19H14V17H17V14M10,17V19H5V14H7V17H10Z`},H=156543.03392,U={dark:{url:(e,t,n)=>`https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${e}/${n}/${t}`,maxZoom:16,attribution:`© Esri, HERE, Garmin, © OpenStreetMap contributors`},street:{url:(e,t,n)=>`https://tile.openstreetmap.org/${e}/${t}/${n}.png`,maxZoom:19,attribution:`© OpenStreetMap contributors`},satellite:{url:(e,t,n)=>`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${e}/${n}/${t}`,maxZoom:19,attribution:`© Esri`}};function W(e){let{source:n,lat:r,lon:i,cx:a,cy:o,metersPerUnit:s}=e,c=e.tileUnits||400;if(!Number.isFinite(r)||!Number.isFinite(i)||!(s>0)||Math.abs(r)>85)return null;let l=Math.cos(r*S),u=Math.floor(Math.log2(256*H*l/(s*c)));if(n.minZoom&&u<n.minZoom)return null;u=Math.max(1,Math.min(n.maxZoom,u));let d=2**u,f=H*l/d/s,p=256*f,m=N(r,i),h=m.x*256*d,g=m.y*256*d,_=e=>Math.floor((h+(e-a)/f)/256),v=e=>Math.floor((g+(e-o)/f)/256),y=[];for(let r=Math.max(0,v(e.y0));r<=Math.min(d-1,v(e.y1));r++)for(let i=_(e.x0);i<=_(e.x1);i++){let s=a+(i*256-h)*f,c=o+(r*256-g)*f;if(e.radius){let t=Math.max(s,Math.min(a,s+p)),n=Math.max(c,Math.min(o,c+p));if((t-a)**2+(n-o)**2>e.radius**2)continue}let l=(i%d+d)%d;y.push(/* @__PURE__ */ t(`image`,{href:n.url(u,l,r),x:s,y:c,width:p+.6,height:p+.6,preserveAspectRatio:`none`},`${u}/${l}/${r}/${i}`))}return/* @__PURE__ */ t(`g`,{className:`tiles`,children:y})}function Ze(e,t,n){let r=Math.sin(n*S),i=Math.cos(n*S);return{x:e*i-t*r,y:e*r+t*i}}function G(e,t,n,r,i,a){let o=e/2,s=a?t*.66:t/2,c=r*w/(Math.min(e,t)/2),l=256*H*Math.cos(n.lat*S)/c,u=N(n.lat,n.lon);return{w:e,h:t,cx:o,cy:s,center:n,metersPerPx:c,rotation:i,courseUp:a,toScreen:e=>{let t=N(e.lat,e.lon),n=Ze(((t.x-u.x+1.5)%1-.5)*l,(t.y-u.y)*l,i);return{x:o+n.x,y:s+n.y}},toEarth:e=>{let t=Ze(e.x-o,e.y-s,-i),n=ve(u.x+t.x/l,u.y+t.y/l);return{lat:n.lat,lon:(n.lon+540)%360-180}}}}var Qe=[.01,.02,.05,.1,.2,.5,1,2,5,10,20,50,100,200];function $e(e){return[...Qe].reverse().find(t=>t<=e)??Qe[0]}function K(e,t){return e===null||!Number.isFinite(e)?`—`:e<.1?`${Math.round(e*w)} m`:`${O(e,e<10?2:+(e<100),t)} NM`}function q(e){if(e===null||!Number.isFinite(e)||e>=6e3)return`—`;let t=Math.round(e);return t<60?`${t} min`:`${Math.floor(t/60)} h ${String(t%60).padStart(2,`0`)} min`}function et(e){return e.map(e=>`${e.x.toFixed(1)},${e.y.toFixed(1)}`).join(` `)}var tt={layers:`Map layers`,ownChart:`Own chart`,depths:`Depths`,seamarks:`Sea marks`,aisTargets:`AIS targets`,route:`Route`,track:`Track`,rangeRings:`Range rings`,windArrow:`Wind arrow`,night:`Night colors`,fullscreen:`Full screen`,centerBoat:`Follow the boat`,close:`Close`,noData:`No NMEA data`,shallow:`Shallow water`,collision:`Risk of collision`,shipType:`Type`,shipSize:`Size`,destination:`Destination`,bearing:`Bearing`,timeAtSog:`Time at SOG`,chartDepth:`Depth on the chart`,land:`Land`,waterDepth:`Depth`,wind:`Wind`,noReading:`No reading`,compact:`Compact`,details:`Details`,waypoint:`Waypoint`,position:`Position`,substitutes:`Substitute values`,notForNavigation:`Not for navigation`},nt={en:tt,de:{layers:`Kartenebenen`,ownChart:`Eigene Karte`,depths:`Tiefen`,seamarks:`Seezeichen`,aisTargets:`AIS-Ziele`,route:`Route`,track:`Gefahrener Weg`,rangeRings:`Entfernungsringe`,windArrow:`Windpfeil`,night:`Nachtfarben`,fullscreen:`Vollbild`,centerBoat:`Boot verfolgen`,close:`Schließen`,noData:`Keine NMEA-Daten`,shallow:`Flachwasser`,collision:`Kollisionsgefahr`,shipType:`Typ`,shipSize:`Größe`,destination:`Ziel`,bearing:`Peilung`,timeAtSog:`Zeit bei SOG`,chartDepth:`Kartentiefe`,land:`Land`,waterDepth:`Tiefe`,wind:`Wind`,noReading:`Kein Messwert`,compact:`Kompakt`,details:`Details`,waypoint:`Wegpunkt`,position:`Position`,substitutes:`Ersatzwerte`,notForNavigation:`Nicht zur Navigation`},ru:{layers:`Слои карты`,ownChart:`Своя карта`,depths:`Глубины`,seamarks:`Навигационные знаки`,aisTargets:`Цели AIS`,route:`Маршрут`,track:`Пройденный путь`,rangeRings:`Кольца дальности`,windArrow:`Стрелка ветра`,night:`Ночные цвета`,fullscreen:`Полный экран`,centerBoat:`Следовать за судном`,close:`Закрыть`,noData:`Нет данных NMEA`,shallow:`Мелководье`,collision:`Опасность столкновения`,shipType:`Тип`,shipSize:`Размер`,destination:`Назначение`,bearing:`Пеленг`,timeAtSog:`Время при SOG`,chartDepth:`Глубина на карте`,land:`Суша`,waterDepth:`Глубина`,wind:`Ветер`,noReading:`Нет данных`,compact:`Компактно`,details:`Подробно`,waypoint:`Путевая точка`,position:`Позиция`,substitutes:`Замещающие значения`,notForNavigation:`Не для навигации`},pt:{layers:`Camadas do mapa`,ownChart:`Carta própria`,depths:`Profundidades`,seamarks:`Sinais marítimos`,aisTargets:`Alvos AIS`,route:`Rota`,track:`Rasto`,rangeRings:`Anéis de distância`,windArrow:`Seta do vento`,night:`Cores noturnas`,fullscreen:`Ecrã inteiro`,centerBoat:`Seguir o barco`,close:`Fechar`,noData:`Sem dados NMEA`,shallow:`Águas rasas`,collision:`Risco de colisão`,shipType:`Tipo`,shipSize:`Tamanho`,destination:`Destino`,bearing:`Marcação`,timeAtSog:`Tempo a SOG`,chartDepth:`Profundidade na carta`,land:`Terra`,waterDepth:`Profundidade`,wind:`Vento`,noReading:`Sem leitura`,compact:`Compacto`,details:`Detalhes`,waypoint:`Ponto de passagem`,position:`Posição`,substitutes:`Valores de substituição`,notForNavigation:`Não usar para navegação`},nl:{layers:`Kaartlagen`,ownChart:`Eigen kaart`,depths:`Dieptes`,seamarks:`Zeetekens`,aisTargets:`AIS-doelen`,route:`Route`,track:`Gevaren spoor`,rangeRings:`Afstandsringen`,windArrow:`Windpijl`,night:`Nachtkleuren`,fullscreen:`Volledig scherm`,centerBoat:`Boot volgen`,close:`Sluiten`,noData:`Geen NMEA-gegevens`,shallow:`Ondiep water`,collision:`Aanvaringsgevaar`,shipType:`Type`,shipSize:`Grootte`,destination:`Bestemming`,bearing:`Peiling`,timeAtSog:`Tijd bij SOG`,chartDepth:`Kaartdiepte`,land:`Land`,waterDepth:`Diepte`,wind:`Wind`,noReading:`Geen meetwaarde`,compact:`Compact`,details:`Details`,waypoint:`Waypoint`,position:`Positie`,substitutes:`Vervangende waarden`,notForNavigation:`Niet voor navigatie`},fr:{layers:`Couches de la carte`,ownChart:`Carte propre`,depths:`Profondeurs`,seamarks:`Balises`,aisTargets:`Cibles AIS`,route:`Route`,track:`Trace`,rangeRings:`Cercles de distance`,windArrow:`Flèche du vent`,night:`Couleurs de nuit`,fullscreen:`Plein écran`,centerBoat:`Suivre le bateau`,close:`Fermer`,noData:`Pas de données NMEA`,shallow:`Eau peu profonde`,collision:`Risque de collision`,shipType:`Type`,shipSize:`Taille`,destination:`Destination`,bearing:`Relèvement`,timeAtSog:`Temps à SOG`,chartDepth:`Profondeur sur la carte`,land:`Terre`,waterDepth:`Profondeur`,wind:`Vent`,noReading:`Aucune mesure`,compact:`Compact`,details:`Détails`,waypoint:`Point de route`,position:`Position`,substitutes:`Valeurs de remplacement`,notForNavigation:`Ne pas utiliser pour la navigation`},it:{layers:`Livelli della mappa`,ownChart:`Carta propria`,depths:`Profondità`,seamarks:`Segnalamenti marittimi`,aisTargets:`Bersagli AIS`,route:`Rotta`,track:`Traccia`,rangeRings:`Cerchi di distanza`,windArrow:`Freccia del vento`,night:`Colori notturni`,fullscreen:`Schermo intero`,centerBoat:`Segui la barca`,close:`Chiudi`,noData:`Nessun dato NMEA`,shallow:`Acqua bassa`,collision:`Rischio di collisione`,shipType:`Tipo`,shipSize:`Dimensioni`,destination:`Destinazione`,bearing:`Rilevamento`,timeAtSog:`Tempo a SOG`,chartDepth:`Profondità sulla carta`,land:`Terra`,waterDepth:`Profondità`,wind:`Vento`,noReading:`Nessuna misura`,compact:`Compatto`,details:`Dettagli`,waypoint:`Waypoint`,position:`Posizione`,substitutes:`Valori sostitutivi`,notForNavigation:`Non per la navigazione`},es:{layers:`Capas del mapa`,ownChart:`Carta propia`,depths:`Profundidades`,seamarks:`Señales marítimas`,aisTargets:`Objetivos AIS`,route:`Ruta`,track:`Estela`,rangeRings:`Anillos de distancia`,windArrow:`Flecha del viento`,night:`Colores nocturnos`,fullscreen:`Pantalla completa`,centerBoat:`Seguir el barco`,close:`Cerrar`,noData:`Sin datos NMEA`,shallow:`Aguas poco profundas`,collision:`Riesgo de colisión`,shipType:`Tipo`,shipSize:`Tamaño`,destination:`Destino`,bearing:`Demora`,timeAtSog:`Tiempo a SOG`,chartDepth:`Profundidad en la carta`,land:`Tierra`,waterDepth:`Profundidad`,wind:`Viento`,noReading:`Sin lectura`,compact:`Compacto`,details:`Detalles`,waypoint:`Punto de ruta`,position:`Posición`,substitutes:`Valores de sustitución`,notForNavigation:`No usar para navegar`},pl:{layers:`Warstwy mapy`,ownChart:`Własna mapa`,depths:`Głębokości`,seamarks:`Znaki nawigacyjne`,aisTargets:`Cele AIS`,route:`Trasa`,track:`Ślad`,rangeRings:`Pierścienie odległości`,windArrow:`Strzałka wiatru`,night:`Kolory nocne`,fullscreen:`Pełny ekran`,centerBoat:`Śledź łódź`,close:`Zamknij`,noData:`Brak danych NMEA`,shallow:`Płytka woda`,collision:`Ryzyko kolizji`,shipType:`Typ`,shipSize:`Wymiary`,destination:`Cel podróży`,bearing:`Namiar`,timeAtSog:`Czas przy SOG`,chartDepth:`Głębokość na mapie`,land:`Ląd`,waterDepth:`Głębokość`,wind:`Wiatr`,noReading:`Brak pomiaru`,compact:`Kompaktowo`,details:`Szczegóły`,waypoint:`Punkt trasy`,position:`Pozycja`,substitutes:`Wartości zastępcze`,notForNavigation:`Nie do nawigacji`},uk:{layers:`Шари карти`,ownChart:`Власна карта`,depths:`Глибини`,seamarks:`Навігаційні знаки`,aisTargets:`Цілі AIS`,route:`Маршрут`,track:`Пройдений шлях`,rangeRings:`Кільця дальності`,windArrow:`Стрілка вітру`,night:`Нічні кольори`,fullscreen:`На весь екран`,centerBoat:`Стежити за судном`,close:`Закрити`,noData:`Немає даних NMEA`,shallow:`Мілководдя`,collision:`Небезпека зіткнення`,shipType:`Тип`,shipSize:`Розмір`,destination:`Призначення`,bearing:`Пеленг`,timeAtSog:`Час за SOG`,chartDepth:`Глибина на карті`,land:`Суходіл`,waterDepth:`Глибина`,wind:`Вітер`,noReading:`Немає даних`,compact:`Компактно`,details:`Докладно`,waypoint:`Шляхова точка`,position:`Позиція`,substitutes:`Замісні значення`,notForNavigation:`Не для навігації`},"zh-cn":{layers:`地图图层`,ownChart:`自有海图`,depths:`水深`,seamarks:`航标`,aisTargets:`AIS 目标`,route:`航线`,track:`航迹`,rangeRings:`距离圈`,windArrow:`风向箭头`,night:`夜间配色`,fullscreen:`全屏`,centerBoat:`跟随本船`,close:`关闭`,noData:`没有 NMEA 数据`,shallow:`浅水`,collision:`碰撞危险`,shipType:`类型`,shipSize:`尺寸`,destination:`目的地`,bearing:`方位`,timeAtSog:`按 SOG 用时`,chartDepth:`海图水深`,land:`陆地`,waterDepth:`水深`,wind:`风`,noReading:`无读数`,compact:`紧凑`,details:`详细`,waypoint:`航点`,position:`位置`,substitutes:`替代值`,notForNavigation:`不可用于导航`}};function rt(e,t){return(nt[e]||tt)[t]}function it(e){return`iob-nmea-${e}`}var at=`M -6 -14 C -4.2 -10 -3.6 -7 -3.5 -4 H 3.5 C 3.6 -7 4.2 -10 6 -14 C 7.8 -10 8.5 -5 8.5 1 V 14 H 3.8 V 9.5 H -3.8 V 14 H -8.5 V 1 C -8.5 -5 -7.8 -10 -6 -14 Z`,ot=`M 0 -14 C 3.4 -11.5 5 -9.5 5 -7 V 12 Q 5 14 3 14 H -3 Q -5 14 -5 12 V -7 C -5 -9.5 -3.4 -11.5 0 -14 Z`,st={sail:{hull:`M 0 -14 C 3.6 -8.5 5 -3 5 3 C 5 7.5 4.4 11 3.6 14 H -3.6 C -4.4 11 -5 7.5 -5 3 C -5 -3 -3.6 -8.5 0 -14 Z`,deck:`M 0 -11 Q 3.4 -6 0 -3 Q 3.6 3.5 0.6 11`,width:10,badge:`M 0.7 -6.6 V 2.6 H 5.4 Z M -0.7 -4.4 V 2.6 H -4.4 Z M -5.6 3.8 H 5.8 L 4.4 6 H -4 Z`},sailCat:{hull:at,deck:`M 0 -4 Q 3.6 2 0.6 9 M -6 -7 V 11 M 6 -7 V 11`,width:17,badge:`M 0 -7.4 L 4.4 0.6 H -4.4 Z M -6 1.8 H 6 V 5.8 H 3.6 V 3.6 H -3.6 V 5.8 H -6 Z`},motor:{hull:`M 0 -14 C 4 -10 6 -5 6 1 V 12 Q 6 14 4 14 H -4 Q -6 14 -6 12 V 1 C -6 -5 -4 -10 0 -14 Z`,deck:`M -3.6 -1.5 Q 0 -5 3.6 -1.5 V 7 H -3.6 Z M -3.6 2 H 3.6`,width:12,badge:`M -6.4 0.8 H 7 L 4.6 5 H -5.2 Z M -4 -0.4 L -2.4 -4.2 H 1.2 L 3.6 -0.4 Z`},motorCat:{hull:at,deck:`M -3.6 -1 Q 0 -3.4 3.6 -1 V 6 H -3.6 Z M -6 -7 V 11 M 6 -7 V 11`,width:17,badge:`M -3.2 -5 H 3.2 L 4.4 -0.6 H -4.4 Z M -6 0.8 H 6 V 5.4 H 3.6 V 3.2 H -3.6 V 5.4 H -6 Z`},ferry:{hull:`M 0 -14 C 4 -12.4 6 -10 6 -7 V 9 C 6 12 4 14 0 14 C -4 14 -6 12 -6 9 V -7 C -6 -10 -4 -12.4 0 -14 Z`,deck:`M -3.4 -7 H 3.4 V 8 H -3.4 Z M -3.4 -2 H 3.4 M -3.4 3 H 3.4`,width:12,badge:`M -6.6 1.6 H 6.6 L 5 5.2 H -5 Z M -5 -1.5 H 5 V 0.5 H -5 Z M -3 -4.6 H 3 V -2.6 H -3 Z`},fast:{hull:`M 0 -14 L 5.5 0 V 14 H 2.6 V 11 H -2.6 V 14 H -5.5 V 0 Z`,deck:`M -3 1 L 0 -4 L 3 1 V 7 H -3 Z`,width:11,badge:`M -6 0.8 H 7.4 L 3.4 4.6 H -6 Z M -4.6 -0.4 V -3.4 H 0 L 3.6 -0.4 Z`},cargo:{hull:ot,deck:`M -2.6 -7 H 2.6 V -3 H -2.6 Z M -2.6 -1 H 2.6 V 3 H -2.6 Z M -2.6 5 H 2.6 M -3 9 H 3 V 11 H -3 Z`,width:10,badge:`M -6.8 1.6 H 7 L 5.2 5.2 H -5.8 Z M -5.8 -4.6 H -3.4 V 0.5 H -5.8 Z M -2.4 -2.4 H 0.8 V 0.5 H -2.4 Z M 1.8 -2.4 H 5 V 0.5 H 1.8 Z`},tanker:{hull:ot,deck:`M 0 -9 V 6 M -2.6 -4 H 2.6 M -2.6 1 H 2.6 M -3 9 H 3 V 11 H -3 Z`,width:10,badge:`M -6.8 1.2 H 7 L 5.2 5.2 H -5.8 Z M -5.8 -4.6 H -3.4 V 0.2 H -5.8 Z M -2.4 -1 H 5.4 V 0.2 H -2.4 Z`},fishing:{hull:`M 0 -14 C 4 -11 5.5 -7 5.5 -2 V 12 Q 5.5 14 3.5 14 H -3.5 Q -5.5 14 -5.5 12 V -2 C -5.5 -7 -4 -11 0 -14 Z`,deck:`M -3 -6 H 3 V -1 H -3 Z M -3 11 L 0 3 L 3 11`,width:11,badge:`M -6 0 Q -1 -5.4 3.6 0 L 6.4 -3 V 3 L 3.6 0 Q -1 5.4 -6 0 Z`},work:{hull:`M 0 -14 C 4.6 -12 6.5 -8 6.5 -3 V 10 Q 6.5 14 2.5 14 H -2.5 Q -6.5 14 -6.5 10 V -3 C -6.5 -8 -4.6 -12 0 -14 Z`,deck:`M -3.4 -6 H 3.4 V 1 H -3.4 Z M 0 5 V 11 M -2.6 8 H 2.6`,width:13,badge:`M -6 0.8 H 6.4 L 5 5 H -5 Z M -1.4 -4.8 H 3.6 V -0.4 H -1.4 Z M -3.6 -2.4 H -2.4 V -0.4 H -3.6 Z`},other:{hull:`M 0 -14 L 7.5 10 L -7.5 10 Z`,deck:``,width:15,badge:``}},ct=[`ferry`,`cargo`,`tanker`],lt=28;function ut(e,t,n){let{length:r=0,beam:i=0,fromBow:a,fromStarboard:o}=t,s=ct.includes(e)?1.5:1.25,c=r/n/lt;if(!(c>s))return`scale(${s})`;let l=i>0?i/n/st[e].width:c,u=o!==void 0&&i>0?(o-i/2)/n:0,d=a===void 0?0:(r/2-a)/n;return`translate(${u.toFixed(1)} ${d.toFixed(1)}) scale(${l.toFixed(2)} ${c.toFixed(2)})`}function dt(r){let{target:i,details:a={},direction:o,metersPerPx:s,ink:c,isDot:l}=r;if(i.cls===`AtoN`)return/* @__PURE__ */ t(`path`,{d:`M 0 -8 L 8 0 L 0 8 L -8 0 Z M 0 -3 V 3 M -3 0 H 3`});if(i.cls===`SAR`)return/* @__PURE__ */ t(`path`,{d:`M 0 -9 A 9 9 0 1 0 0.01 -9 M -5 0 H 5 M 0 -5 V 5`});let u=Ne(a),{hull:d,deck:f,badge:p}=st[u];return o===null?l||!p?/* @__PURE__ */ t(`circle`,{r:l?5.5:7}):/* @__PURE__ */ n(e,{children:[/* @__PURE__ */ t(`circle`,{r:11}),/* @__PURE__ */ t(`path`,{d:p,transform:`scale(1.2)`,fill:c,fillOpacity:1,stroke:`none`})]}):/* @__PURE__ */ n(`g`,{transform:`rotate(${o.toFixed(1)}) ${ut(u,a,s)}`,children:[/* @__PURE__ */ t(`path`,{d,vectorEffect:`non-scaling-stroke`}),f?/* @__PURE__ */ t(`path`,{d:f,fill:`none`,stroke:c,strokeWidth:1.1,vectorEffect:`non-scaling-stroke`}):null]})}var ft=`M11 3 4 15h7V3zm2 1v11h7L13 4zM3 17l1.5 3h15l1.5-3H3z`;function pt({text:e,editMode:r}){return/* @__PURE__ */ n(`div`,{className:`hint${r?` edit`:``}`,children:[/* @__PURE__ */ t(`svg`,{viewBox:`0 0 24 24`,"aria-hidden":`true`,children:/* @__PURE__ */ t(`path`,{d:ft})}),/* @__PURE__ */ t(`span`,{children:e})]})}var J={chooseInstance:`Choose an instance of the NMEA adapter in the settings`,chooseState:`Choose a state in the settings`,noValues:`Choose the states to show in the settings`,waiting:`waiting for samples…`,min:`min`,avg:`avg`,max:`max`,noPosition:`No own position`,targets:`targets`,seen:`seen`,distance:`distance`,chain:`chain`,atDrop:`at drop`,depth:`depth`,alarm:`Alarm`,armed:`armed`,off:`off`,radius:`Radius`,dropHere:`Anchor here`,map:`Map`,satellite:`Satellite`,noAnchor:`No anchor position`,zoomIn:`Zoom in`,zoomOut:`Zoom out`,northUp:`North up`,courseUp:`Course up`,mode:`Mode`,lock:`Lock`,modeStandby:`Standby`,modeAuto:`Auto`,modeWind:`Wind`,modeTrack:`Track`,modeNoDrift:`No drift`,confirmTitle:`Confirm large change`,lockedHeading:`Locked heading`,now:`now`,new:`new`,autoCancel:`Cancelled automatically in`,cancel:`Cancel`,confirm:`Confirm`,port:`PORT`,starboard:`STBD`},mt={en:J,de:{chooseInstance:`Wählen Sie in den Einstellungen eine Instanz des NMEA-Adapters`,chooseState:`Wählen Sie in den Einstellungen einen Datenpunkt`,noValues:`Wählen Sie in den Einstellungen die anzuzeigenden Datenpunkte`,waiting:`warte auf Werte…`,min:`Min`,avg:`Mittel`,max:`Max`,noPosition:`Keine eigene Position`,targets:`Ziele`,seen:`gesehen`,distance:`Abstand`,chain:`Kette`,atDrop:`beim Ankern`,depth:`Tiefe`,alarm:`Alarm`,armed:`scharf`,off:`aus`,radius:`Radius`,dropHere:`Anker hier`,map:`Karte`,satellite:`Satellit`,noAnchor:`Keine Ankerposition`,zoomIn:`Vergrößern`,zoomOut:`Verkleinern`,northUp:`Norden oben`,courseUp:`Kurs oben`,mode:`Modus`,lock:`Soll`,modeStandby:`Standby`,modeAuto:`Auto`,modeWind:`Wind`,modeTrack:`Track`,modeNoDrift:`Ohne Drift`,confirmTitle:`Große Änderung bestätigen`,lockedHeading:`Gehaltener Kurs`,now:`jetzt`,new:`neu`,autoCancel:`Automatischer Abbruch in`,cancel:`Abbrechen`,confirm:`Bestätigen`,port:`BB`,starboard:`STB`},ru:{chooseInstance:`Выберите в настройках экземпляр адаптера NMEA`,chooseState:`Выберите в настройках состояние`,noValues:`Выберите в настройках отображаемые состояния`,waiting:`ожидание данных…`,min:`мин`,avg:`сред`,max:`макс`,noPosition:`Нет собственной позиции`,targets:`целей`,seen:`замечен`,distance:`расстояние`,chain:`цепь`,atDrop:`при отдаче`,depth:`глубина`,alarm:`Тревога`,armed:`включена`,off:`выкл`,radius:`Радиус`,dropHere:`Якорь здесь`,map:`Карта`,satellite:`Спутник`,noAnchor:`Нет позиции якоря`,zoomIn:`Приблизить`,zoomOut:`Отдалить`,northUp:`Север вверху`,courseUp:`Курс вверху`,mode:`Режим`,lock:`Задан`,modeStandby:`Ожидание`,modeAuto:`Авто`,modeWind:`Ветер`,modeTrack:`Трек`,modeNoDrift:`Без дрейфа`,confirmTitle:`Подтвердите большое изменение`,lockedHeading:`Заданный курс`,now:`сейчас`,new:`новый`,autoCancel:`Автоматическая отмена через`,cancel:`Отмена`,confirm:`Подтвердить`,port:`ЛБ`,starboard:`ПБ`},pt:{chooseInstance:`Escolha uma instância do adaptador NMEA nas definições`,chooseState:`Escolha um estado nas definições`,noValues:`Escolha os estados a mostrar nas definições`,waiting:`aguardando dados…`,min:`mín`,avg:`méd`,max:`máx`,noPosition:`Sem posição própria`,targets:`alvos`,seen:`visto`,distance:`distância`,chain:`corrente`,atDrop:`ao fundear`,depth:`profundidade`,alarm:`Alarme`,armed:`ativo`,off:`desligado`,radius:`Raio`,dropHere:`Âncora aqui`,map:`Mapa`,satellite:`Satélite`,noAnchor:`Sem posição da âncora`,zoomIn:`Aproximar`,zoomOut:`Afastar`,northUp:`Norte para cima`,courseUp:`Rumo para cima`,mode:`Modo`,lock:`Fixo`,modeStandby:`Espera`,modeAuto:`Auto`,modeWind:`Vento`,modeTrack:`Rota`,modeNoDrift:`Sem deriva`,confirmTitle:`Confirmar grande alteração`,lockedHeading:`Rumo fixado`,now:`agora`,new:`novo`,autoCancel:`Cancelamento automático em`,cancel:`Cancelar`,confirm:`Confirmar`,port:`BB`,starboard:`EB`},nl:{chooseInstance:`Kies in de instellingen een instantie van de NMEA-adapter`,chooseState:`Kies in de instellingen een status`,noValues:`Kies in de instellingen de te tonen statussen`,waiting:`wachten op gegevens…`,min:`min`,avg:`gem`,max:`max`,noPosition:`Geen eigen positie`,targets:`doelen`,seen:`gezien`,distance:`afstand`,chain:`ketting`,atDrop:`bij ankeren`,depth:`diepte`,alarm:`Alarm`,armed:`actief`,off:`uit`,radius:`Straal`,dropHere:`Anker hier`,map:`Kaart`,satellite:`Satelliet`,noAnchor:`Geen ankerpositie`,zoomIn:`Inzoomen`,zoomOut:`Uitzoomen`,northUp:`Noord boven`,courseUp:`Koers boven`,mode:`Modus`,lock:`Vast`,modeStandby:`Stand-by`,modeAuto:`Auto`,modeWind:`Wind`,modeTrack:`Track`,modeNoDrift:`Geen drift`,confirmTitle:`Grote wijziging bevestigen`,lockedHeading:`Vastgezette koers`,now:`nu`,new:`nieuw`,autoCancel:`Automatisch geannuleerd over`,cancel:`Annuleren`,confirm:`Bevestigen`,port:`BB`,starboard:`SB`},fr:{chooseInstance:`Choisissez une instance de l'adaptateur NMEA dans les paramètres`,chooseState:`Choisissez un état dans les paramètres`,noValues:`Choisissez les états à afficher dans les paramètres`,waiting:`en attente de données…`,min:`min`,avg:`moy`,max:`max`,noPosition:`Pas de position propre`,targets:`cibles`,seen:`vu`,distance:`distance`,chain:`chaîne`,atDrop:`au mouillage`,depth:`profondeur`,alarm:`Alarme`,armed:`armée`,off:`arrêt`,radius:`Rayon`,dropHere:`Ancre ici`,map:`Carte`,satellite:`Satellite`,noAnchor:`Pas de position d'ancre`,zoomIn:`Zoom avant`,zoomOut:`Zoom arrière`,northUp:`Nord en haut`,courseUp:`Cap en haut`,mode:`Mode`,lock:`Consigne`,modeStandby:`Veille`,modeAuto:`Auto`,modeWind:`Vent`,modeTrack:`Route`,modeNoDrift:`Sans dérive`,confirmTitle:`Confirmer un grand changement`,lockedHeading:`Cap verrouillé`,now:`actuel`,new:`nouveau`,autoCancel:`Annulation automatique dans`,cancel:`Annuler`,confirm:`Confirmer`,port:`BÂB`,starboard:`TRIB`},it:{chooseInstance:`Scegli un'istanza dell'adattatore NMEA nelle impostazioni`,chooseState:`Scegli uno stato nelle impostazioni`,noValues:`Scegli gli stati da mostrare nelle impostazioni`,waiting:`in attesa di dati…`,min:`min`,avg:`media`,max:`max`,noPosition:`Nessuna posizione propria`,targets:`bersagli`,seen:`visto`,distance:`distanza`,chain:`catena`,atDrop:`all'ancoraggio`,depth:`profondità`,alarm:`Allarme`,armed:`attivo`,off:`spento`,radius:`Raggio`,dropHere:`Ancora qui`,map:`Mappa`,satellite:`Satellite`,noAnchor:`Nessuna posizione dell'ancora`,zoomIn:`Ingrandisci`,zoomOut:`Riduci`,northUp:`Nord in alto`,courseUp:`Rotta in alto`,mode:`Modalità`,lock:`Impostata`,modeStandby:`Standby`,modeAuto:`Auto`,modeWind:`Vento`,modeTrack:`Rotta`,modeNoDrift:`Senza deriva`,confirmTitle:`Conferma grande modifica`,lockedHeading:`Rotta bloccata`,now:`ora`,new:`nuovo`,autoCancel:`Annullamento automatico tra`,cancel:`Annulla`,confirm:`Conferma`,port:`SX`,starboard:`DX`},es:{chooseInstance:`Elija una instancia del adaptador NMEA en la configuración`,chooseState:`Elija un estado en la configuración`,noValues:`Elija los estados a mostrar en la configuración`,waiting:`esperando datos…`,min:`mín`,avg:`med`,max:`máx`,noPosition:`Sin posición propia`,targets:`objetivos`,seen:`visto`,distance:`distancia`,chain:`cadena`,atDrop:`al fondear`,depth:`profundidad`,alarm:`Alarma`,armed:`activa`,off:`apagada`,radius:`Radio`,dropHere:`Ancla aquí`,map:`Mapa`,satellite:`Satélite`,noAnchor:`Sin posición del ancla`,zoomIn:`Acercar`,zoomOut:`Alejar`,northUp:`Norte arriba`,courseUp:`Rumbo arriba`,mode:`Modo`,lock:`Fijado`,modeStandby:`En espera`,modeAuto:`Auto`,modeWind:`Viento`,modeTrack:`Ruta`,modeNoDrift:`Sin deriva`,confirmTitle:`Confirmar cambio grande`,lockedHeading:`Rumbo fijado`,now:`ahora`,new:`nuevo`,autoCancel:`Cancelación automática en`,cancel:`Cancelar`,confirm:`Confirmar`,port:`BB`,starboard:`EB`},pl:{chooseInstance:`Wybierz w ustawieniach instancję adaptera NMEA`,chooseState:`Wybierz w ustawieniach stan`,noValues:`Wybierz w ustawieniach stany do wyświetlenia`,waiting:`oczekiwanie na dane…`,min:`min`,avg:`śr`,max:`maks`,noPosition:`Brak własnej pozycji`,targets:`celów`,seen:`widziany`,distance:`odległość`,chain:`łańcuch`,atDrop:`przy kotwiczeniu`,depth:`głębokość`,alarm:`Alarm`,armed:`uzbrojony`,off:`wył.`,radius:`Promień`,dropHere:`Kotwica tutaj`,map:`Mapa`,satellite:`Satelita`,noAnchor:`Brak pozycji kotwicy`,zoomIn:`Powiększ`,zoomOut:`Pomniejsz`,northUp:`Północ u góry`,courseUp:`Kurs u góry`,mode:`Tryb`,lock:`Zadany`,modeStandby:`Czuwanie`,modeAuto:`Auto`,modeWind:`Wiatr`,modeTrack:`Trasa`,modeNoDrift:`Bez dryfu`,confirmTitle:`Potwierdź dużą zmianę`,lockedHeading:`Zablokowany kurs`,now:`teraz`,new:`nowy`,autoCancel:`Automatyczne anulowanie za`,cancel:`Anuluj`,confirm:`Potwierdź`,port:`LB`,starboard:`PB`},uk:{chooseInstance:`Виберіть у налаштуваннях екземпляр адаптера NMEA`,chooseState:`Виберіть у налаштуваннях стан`,noValues:`Виберіть у налаштуваннях стани для відображення`,waiting:`очікування даних…`,min:`мін`,avg:`сер`,max:`макс`,noPosition:`Немає власної позиції`,targets:`цілей`,seen:`помічено`,distance:`відстань`,chain:`ланцюг`,atDrop:`при віддачі`,depth:`глибина`,alarm:`Тривога`,armed:`увімкнено`,off:`вимк`,radius:`Радіус`,dropHere:`Якір тут`,map:`Карта`,satellite:`Супутник`,noAnchor:`Немає позиції якоря`,zoomIn:`Наблизити`,zoomOut:`Віддалити`,northUp:`Північ угорі`,courseUp:`Курс угорі`,mode:`Режим`,lock:`Задано`,modeStandby:`Очікування`,modeAuto:`Авто`,modeWind:`Вітер`,modeTrack:`Трек`,modeNoDrift:`Без дрейфу`,confirmTitle:`Підтвердьте велику зміну`,lockedHeading:`Заданий курс`,now:`зараз`,new:`новий`,autoCancel:`Автоматичне скасування через`,cancel:`Скасувати`,confirm:`Підтвердити`,port:`ЛБ`,starboard:`ПБ`},"zh-cn":{chooseInstance:`请在设置中选择一个 NMEA 适配器实例`,chooseState:`请在设置中选择一个状态`,noValues:`请在设置中选择要显示的状态`,waiting:`等待数据…`,min:`最小`,avg:`平均`,max:`最大`,noPosition:`没有本船位置`,targets:`个目标`,seen:`最后出现`,distance:`距离`,chain:`锚链`,atDrop:`抛锚时`,depth:`水深`,alarm:`警报`,armed:`已启用`,off:`关闭`,radius:`半径`,dropHere:`在此抛锚`,map:`地图`,satellite:`卫星`,noAnchor:`没有锚位`,zoomIn:`放大`,zoomOut:`缩小`,northUp:`北向上`,courseUp:`航向向上`,mode:`模式`,lock:`锁定`,modeStandby:`待机`,modeAuto:`自动`,modeWind:`风向`,modeTrack:`航迹`,modeNoDrift:`无漂移`,confirmTitle:`确认大幅更改`,lockedHeading:`锁定航向`,now:`当前`,new:`新`,autoCancel:`自动取消倒计时`,cancel:`取消`,confirm:`确认`,port:`左舷`,starboard:`右舷`}};function ht(e,t){return(mt[e]||J)[t]||J[t]}var gt=`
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
`,_t=`system.config`,vt=64,yt=class extends le{#e;#t;#n=/* @__PURE__ */ new Set;#r=null;#i=null;#a=0;tickMs=0;throttleMs=0;constructor(e){super();let t=this.attachShadow({mode:`open`}),n=document.createElement(`style`);n.textContent=gt+e,this.#t=document.createElement(`div`),this.#t.className=`mount`,t.append(n,this.#t),this.#e=r(this.#t)}connectedCallback(){super.connectedCallback(),this.tickMs&&!this.#r&&(this.#r=setInterval(()=>{!document.hidden&&this.isConnected&&this.render()},this.tickMs))}disconnectedCallback(){super.disconnectedCallback(),this.#r&&=(clearInterval(this.#r),null),this.#i&&=(clearTimeout(this.#i),null)}getObjectIds(e){return[_t]}get isFloatComma(){return!!this.objects[_t]?.common?.isFloatComma}get defaultHistory(){return this.objects[`system.config`]?.common?.defaultHistory||``}word(e){return ht(this.systemLang,e)}num(e){if(!e)return null;let t=this.states[e]?.val;if(t==null||t===``)return null;let n=typeof t==`string`?parseFloat(t.replace(`,`,`.`)):Number(t);return Number.isFinite(n)?n:null}isSubstitute(e){return this.states[e]?.q===vt}render(){if(this.throttleMs){let e=this.#a+this.throttleMs-Date.now();if(e>0){this.#i||=setTimeout(()=>{this.#i=null,this.isConnected&&this.render()},e);return}}this.#a=Date.now(),this.#t.classList.toggle(`light`,this.theme.type===`light`),this.#e.render(this.renderContent());for(let e of this.#n)e()}async showElementDialog(e){if(this.editMode)return null;let t=document.createElement(`div`);t.style.width=`100%`,t.style.height=`100%`;let n=t.attachShadow({mode:`open`}),a=document.createElement(`style`);a.textContent=gt+e.css;let o=document.createElement(`div`);o.className=e.fit?`mount dialog fit`:`mount dialog`,n.append(a,o);let s=r(o),c=(e=null)=>{t.dispatchEvent(new CustomEvent(i,{detail:e,bubbles:!0,composed:!0}))},l=()=>{for(let[e,n]of Object.entries(x(this.theme)))t.style.setProperty(e,n);o.classList.toggle(`light`,this.theme.type===`light`),s.render(e.draw(c))};this.#n.add(l),l();try{return await this.openDialog({title:e.title,element:t,width:e.width,height:e.height})}finally{this.#n.delete(l),s.unmount()}}};async function bt(e,t,n,r,i,a,o){let s=n[r],c=n[i];if(!e||!t||!s?.common?.custom?.[t]||!c?.common?.custom?.[t])return null;try{if(!(await e.getState(`system.adapter.${t}.alive`))?.val)return null;let n=Date.now(),s={instance:t,start:n-a,end:n,aggregate:`none`,...o?{count:o,limit:o,returnNewestEntries:!0}:void 0},[c,l]=await Promise.all([e.getHistory(r,s),e.getHistory(i,s)]);if(!Array.isArray(c)||!Array.isArray(l))return null;let u=/* @__PURE__ */ new Map;for(let e of c){let t=fe(e.val);t!==null&&e.ts&&u.set(Math.floor(e.ts/1e3),t)}let d=[];for(let e of l){let t=fe(e.val),n=e.ts?u.get(Math.floor(e.ts/1e3)):void 0;t!==null&&n!==void 0&&e.ts&&d.push({lat:n,lon:t,ts:e.ts})}return d}catch{return null}}function xt(e,t){let n=Math.ceil(e.length/t);return n<2?e:e.filter((t,r)=>r%n===0||r===e.length-1)}var Y={rangeNm:2,safetyDepth:3,vectorMinutes:6,staleMinutes:10,cpaNm:.5,tcpaMinutes:12,trackHours:4},St=.03,Ct=400,wt=9e4,Tt=6e5,X=.5,Et=24,Dt=8,Ot=40,kt=12,At=1e4,jt=2e3,Z=2,Mt=60,Nt=`M 0 -22 C 8 -12 10 0 9 15 Q 0 19 -9 15 C -10 0 -8 -12 0 -22 Z`,Pt=[[`depths`,`depths`],[`seamarks`,`seamarks`],[`ais`,`aisTargets`],[`route`,`route`],[`track`,`track`],[`wind`,`windArrow`],[`rings`,`rangeRings`]],Ft=[[`heading`,[`vesselHeading.headingTrue`]],[`cog`,[`cogSogRapidUpdate.cogTrue`]],[`sog`,[`cogSogRapidUpdate.sog`]],[`stw`,[`speed.speedWaterReferenced`]],[`depth`,[`waterDepth.waterDepthTrue`,`waterDepth.depth`]],[`tws`,[`windData.windSpeedTrue`]],[`aws`,[`windData.windSpeedApparent`]],[`twd`,[`windData.windDirectionTrue`]]];function It({path:e}){return/* @__PURE__ */ t(`svg`,{viewBox:`0 0 24 24`,"aria-hidden":`true`,children:/* @__PURE__ */ t(`path`,{d:e})})}function Q(){return/* @__PURE__ */ t(`span`,{className:`substitute`,children:`≈`})}function $(e){return/* @__PURE__ */ n(`div`,{className:`cell ${e.className||``}`,children:[/* @__PURE__ */ t(`div`,{className:`name`,children:e.name}),/* @__PURE__ */ n(`div`,{className:`num`,children:[e.substitute?/* @__PURE__ */ t(Q,{}):null,e.value,e.unit?/* @__PURE__ */ t(`small`,{children:e.unit}):null]})]})}function Lt(e){let[n,r]=K(e.nm,e.comma).split(` `);return/* @__PURE__ */ t($,{name:e.name,value:`${e.prefix||``}${n}`,unit:r})}var Rt=class extends yt{#e=new Le;#t=[];#n=``;#r=null;#i=``;#a=null;#o={w:0,h:0};#s=null;#c=null;#l=null;#u=null;#d=null;#f=null;#p=null;#m=null;#h=null;#g={};#_=!1;#v=null;#y=[];#b=/* @__PURE__ */ new Map;#x=[];#S=``;#C=``;#w=[];#T=/* @__PURE__ */ new Map;#E=``;#D=0;#O=0;#k=Date.now();#A=/* @__PURE__ */ new Map;#j=null;#M=0;constructor(){super(Ye),this.throttleMs=250,this.tickMs=5e3}connectedCallback(){super.connectedCallback(),this.#a||=setInterval(()=>void this.#N(),ke)}disconnectedCallback(){super.disconnectedCallback(),this.#a&&=(clearInterval(this.#a),null),cancelAnimationFrame(this.#M),this.#M=0,this.#A.clear(),this.#r=null}word(e){return rt(this.systemLang,e)??super.word(e)}getObjectIds(e){return[_t,e.instance?`system.adapter.${e.instance}`:void 0]}getStateIds(e){let t=e.instance;return t?[`system.adapter.${t}.alive`,...[`info.connection`,`info.boatName`,`gnssPositionData.latitude`,`gnssPositionData.longitude`,`positionRapidUpdate.latitude`,`positionRapidUpdate.longitude`,`vesselHeading.headingTrue`,`seatalkPilotHeading.headingMagneticTrue`,`cogSogRapidUpdate.cogTrue`,`cogSogRapidUpdate.cog`,`cogSogRapidUpdate.sog`,`speed.speedWaterReferenced`,`waterDepth.waterDepthTrue`,`waterDepth.depth`,`windData.windAngleApparent`,`windData.windSpeedApparent`,`windData.windAngleTrue`,`windData.windSpeedTrue`,`windData.windDirectionTrue`,`navigationData.destinationLatitude`,`navigationData.destinationLongitude`,`navigationData.destinationWaypointNumber`,`crossTrackError.xte`,`navigationRouteWpInformation.routeName`,`navigationRouteWpInformation.list`].map(e=>`${t}.${e}`),...this.#n===t?this.#t:[]]:[]}async#N(){let e=this.socket,t=this.settings.instance;if(!e||!t)return;let n=await Fe(e,t,[...De,...Oe]);if(e===this.socket&&t===this.settings.instance&&(t!==this.#n||n.join()!==this.#t.join())){this.#t=n,this.#n=t;let e=this.settings;this.settings=e}}#P(){this.#M||=requestAnimationFrame(()=>{if(this.#M=0,this.isConnected){let e=this.throttleMs;this.throttleMs=0,this.render(),this.throttleMs=e}})}#F=e=>{this.#c?.disconnect(),this.#c=null,this.#s?.removeEventListener(`wheel`,this.#oe),this.#s=e,e&&(this.#c=new ResizeObserver(e=>{let{width:t,height:n}=e[0].contentRect;(t!==this.#o.w||n!==this.#o.h)&&(this.#o={w:t,h:n},this.#P())}),this.#c.observe(e),e.addEventListener(`wheel`,this.#oe,{passive:!1}))};get#I(){return this.settings.safetyDepth||Y.safetyDepth}get#L(){return(this.settings.vectorMinutes||Y.vectorMinutes)/60}#R(){let e=Date.now();for(let t of Object.values(this.states))t&&t.ts>this.#O&&(this.#O=t.ts,this.#D=e-t.ts);this.#k=e-this.#D}get#z(){let e=this.objects[`system.adapter.${this.settings.instance}`],t=Number(e?.native?.updateAtLeastEveryMs);return Math.max(wt,Number.isFinite(t)?t*1.5:0)}#B(e){let t=this.states[e];return!!t&&!t.val}get#V(){return this.#B(`system.adapter.${this.settings.instance}.alive`)}get#H(){return this.#V||this.#B(`${this.settings.instance}.info.connection`)}#U(e){let t=`${this.settings.instance}.${e}`,n=this.#H&&(this.#V||!this.isSubstitute(t))?null:this.states[t];return n&&this.#k-n.ts<=this.#z?n:null}#W(...e){for(let t of e){let e=this.#U(t)?this.num(`${this.settings.instance}.${t}`):null;if(e!==null)return e}return null}#G(e){let t=this.#W(`${e}.latitude`),n=this.#W(`${e}.longitude`);return t!==null&&n!==null&&(t||n)?{lat:t,lon:n,ts:this.#U(`${e}.latitude`)?.ts||0}:null}#K(){let e=this.#G(`gnssPositionData`),t=this.#G(`positionRapidUpdate`),n=this.#W(`vesselHeading.headingTrue`,`seatalkPilotHeading.headingMagneticTrue`),r=t&&(!e||t.ts>=e.ts)?t:e,i=this.#W(`windData.windAngleTrue`),a=/* @__PURE__ */ new Set;r&&r===e&&this.isSubstitute(`${this.settings.instance}.gnssPositionData.latitude`)&&a.add(`pos`);for(let[e,t]of Ft){let n=t.find(e=>this.#W(e)!==null);n&&this.isSubstitute(`${this.settings.instance}.${n}`)&&a.add(e)}return{substitutes:a,pos:r,heading:n,cog:this.#W(`cogSogRapidUpdate.cogTrue`,`cogSogRapidUpdate.cog`),sog:this.#W(`cogSogRapidUpdate.sog`),stw:this.#W(`speed.speedWaterReferenced`),depth:this.#W(`waterDepth.waterDepthTrue`,`waterDepth.depth`),awa:this.#W(`windData.windAngleApparent`),aws:this.#W(`windData.windSpeedApparent`),twa:i,tws:this.#W(`windData.windSpeedTrue`),twd:this.#W(`windData.windDirectionTrue`)??(i!==null&&n!==null?E(n+i):null)}}#q(e){let t=this.#w[this.#w.length-1];e.depth!==null&&(!t||this.#k-t.ts>=2e3)&&this.#w.push({ts:this.#k,depth:e.depth});let n=this.#k-Tt;this.#w.length&&this.#w[0].ts<n&&(this.#w=this.#w.filter(e=>e.ts>=n))}#J(e){let t=this.settings.instance||``;this.#S!==t&&(this.#S=t,this.#x=[]);let n=(this.settings.trackHours??Y.trackHours)*36e5;if(e.pos){let t=this.#x[this.#x.length-1];(!t||A(t.lat,t.lon,e.pos.lat,e.pos.lon)>=5)&&(this.#x.push({lat:e.pos.lat,lon:e.pos.lon,ts:this.#k}),this.#x.length>2*jt&&(this.#x=xt(this.#x,jt)))}let r=this.#k-n;this.#x.length&&this.#x[0].ts<r&&(this.#x=this.#x.filter(e=>e.ts>=r));let i=this.defaultHistory,a=`${t}.gnssPositionData.latitude`,o=`${t}.gnssPositionData.longitude`,s=`${t}|${i}|${n}`;n&&i&&this.objects[a]&&this.objects[o]&&this.#C!==s&&(this.#C=s,bt(this.socket,i,this.objects,a,o,n,At).then(e=>{if(e?.length&&this.#C===s){let t=this.#x[0]?.ts??1/0,n=e.filter(e=>e.ts<t&&(e.lat||e.lon));this.#x=[...xt(n,jt),...this.#x],this.#P()}}))}get#Y(){let e=this.#U(`navigationRouteWpInformation.routeName`);return typeof e?.val==`string`?e.val.trim():``}#X(){let e=this.#U(`navigationRouteWpInformation.list`),t=`${this.settings.instance}|${this.#Y}`;t!==this.#E&&(this.#E=t,this.#T.clear());let n=e?.val;if(typeof n==`string`)try{n=JSON.parse(n)}catch{n=null}if(e&&Array.isArray(n))for(let t of n)typeof t?.wpId==`number`&&typeof t.wpLatitude==`number`&&typeof t.wpLongitude==`number`&&this.#T.set(t.wpId,{id:t.wpId,name:typeof t.wpName==`string`?t.wpName.trim():``,lat:t.wpLatitude,lon:t.wpLongitude,ts:e.ts});for(let[e,t]of this.#T)this.#k-t.ts>this.#z&&this.#T.delete(e)}#Z(e){this.#X();let t=this.#W(`navigationData.destinationLatitude`),n=this.#W(`navigationData.destinationLongitude`);if(t===null||n===null)return null;let r=[...this.#T.values()].sort((e,t)=>e.id-t.id),i=this.#W(`navigationData.destinationWaypointNumber`),a=e=>A(e.lat,e.lon,t,n)<=50,o=r.findIndex(e=>e.id===i&&a(e));o<0&&(o=r.findIndex(a));let s=o<0?{id:i??0,name:``,lat:t,lon:n}:r[o],c=o>0?r[o-1]:null,{pos:l,sog:u,cog:d}=e,f=l?A(l.lat,l.lon,t,n)/w:null,p=l?j(l.lat,l.lon,t,n):null,m=u!==null&&d!==null&&p!==null?u*Math.cos((d-p)*S):0;return{waypoints:r,active:o,destination:s,routeName:r.length?this.#Y:``,distance:f,bearing:p,xte:c&&l?me(c,s,l):this.#W(`crossTrackError.xte`),xteSide:!!c&&!!l,minutes:f!==null&&m>.3?f/m*60:null}}#Q(e){let t=this.settings,n=t.staleMinutes||Y.staleMinutes;this.#e.update(this.#t,this.states,e=>{let t=this.objects[e]?.common?.name;return t?this.text(t):``},n,this.#k);let r=t.cpaNm??Y.cpaNm,i=t.tcpaMinutes??Y.tcpaMinutes,a=[];for(let t of this.#e.targets.values()){let o=Math.max(0,this.#k-t.lastSeen);if(t.own||o>n*6e4)continue;let s=null;if(e.pos){let n=Number.isFinite(t.cog)?t.sog*w*o/36e5:0;s=_e({...e.pos,cog:e.cog,sog:e.sog},{...M(t.lat,t.lon,t.cog||0,n),cog:t.cog,sog:t.sog})}let c=t.cls!==`AtoN`&&t.sog>=X&&s!==null&&s.cpa!==null&&s.tcpa!==null&&s.cpa<=r&&s.tcpa<=i;a.push({target:t,approach:s,risk:c})}return a.sort((e,t)=>e.risk&&t.risk?(e.approach?.tcpa??0)-(t.approach?.tcpa??0):Number(t.risk)-Number(e.risk))}#$(e){return this.#e.details.get(e.mmsi)?.name||e.name||e.mmsi}get#ee(){return this.#d??(this.settings.rangeNm||Y.rangeNm)}#te(e){let t=this.settings,n={depths:t.showDepths??!0,seamarks:t.showSeamarks??!0,ais:t.showAis??!0,route:!0,track:!0,wind:t.showWind??!0,rings:t.showRings??!1};return this.#g[e]??n[e]}#ne(e){let t=this.#s?.getBoundingClientRect();return!t?.width||!t.height?{x:0,y:0}:{x:(e.clientX-t.left)*this.#o.w/t.width,y:(e.clientY-t.top)*this.#o.h/t.height}}#re(e,t,n){this.#l={lat:Math.max(-84,Math.min(84,t.lat)),lon:t.lon},this.#u=G(e.w,e.h,this.#l,n,e.rotation,e.courseUp)}#ie(e,t){let n=this.#u,r=Math.max(St,Math.min(Ct,this.#ee*e));if(n&&t&&this.#l){let e=G(n.w,n.h,n.toEarth(t),r,n.rotation,n.courseUp);this.#re(n,e.toEarth({x:2*n.cx-t.x,y:2*n.cy-t.y}),r)}this.#d=r,this.#P()}#ae(e,t){let n=this.#u;n&&(this.#re(n,n.toEarth({x:n.cx-e,y:n.cy-t}),this.#ee),this.#P())}#oe=e=>{this.editMode||(e.preventDefault(),this.#ie(2**(Math.max(-100,Math.min(100,e.deltaY))/250),this.#ne(e)))};#se=e=>{if(e.pointerType===`mouse`&&e.button)return;e.currentTarget.setPointerCapture(e.pointerId);let t=this.#ne(e);this.#A.set(e.pointerId,t),this.#j={start:t,moved:this.#A.size>1},this.#_&&(this.#_=!1,this.#j.moved=!0,this.#P())};#ce=e=>{let t=this.#A.get(e.pointerId),n=this.#j;if(!t||!n)return;let r=this.#ne(e);if(!n.moved&&Math.hypot(r.x-n.start.x,r.y-n.start.y)<Dt)return;n.moved=!0,this.#A.set(e.pointerId,r);let i=[...this.#A].find(([t])=>t!==e.pointerId)?.[1];if(i){let e=Math.hypot(t.x-i.x,t.y-i.y),n=Math.hypot(r.x-i.x,r.y-i.y);e>10&&n>10&&this.#ie(e/n,{x:(r.x+i.x)/2,y:(r.y+i.y)/2})}else this.#ae(r.x-t.x,r.y-t.y)};#le=e=>{let t=this.#A.delete(e.pointerId);if(this.#A.size)return;let n=this.#j;this.#j=null,t&&n&&!n.moved&&e.type===`pointerup`&&this.#ue(n.start)};#ue(e){let t=``,n=Et;for(let r of this.#y){let i=Math.hypot(r.at.x-e.x,r.at.y-e.y);i<n&&(t=r.mmsi,n=i)}if(t)this.#v={kind:`ship`,mmsi:t};else if(this.#v)this.#v=null;else if(this.#u){let t=this.#u.toEarth(e),n={kind:`point`,...t};this.#v=n;let r=e=>{this.#v===n&&(this.#v={kind:`point`,...t,depth:e},this.#P())};this.#te(`depths`)&&Ge(t.lat,t.lon).then(r,()=>r(null))}this.#P()}#de=e=>{switch(e.key){case`ArrowLeft`:this.#ae(Mt,0);break;case`ArrowRight`:this.#ae(-60,0);break;case`ArrowUp`:this.#ae(0,Mt);break;case`ArrowDown`:this.#ae(0,-60);break;case`+`:this.#ie(.5);break;case`-`:this.#ie(2);break;case`Escape`:this.#v=null,this.#_=!1,this.#P();break;default:return}e.preventDefault()};#fe=()=>{(document.fullscreenElement?document.exitFullscreen():this.requestFullscreen()).catch(()=>{})};#pe(){let e=!!R(this.settings.customChart),t=this.#h??(e?`chart`:this.settings.map||`street`);return t===`chart`&&!e?`street`:t}#me(e){let t=this.#pe();return(t===`chart`?R(this.settings.customChart):null)||(t===`satellite`?U.satellite:e?U.dark:U.street)}#he(e,r){let i=this.#me(r),a=this.#pe()===`satellite`,{w:o,h:s,cx:c,cy:l,center:u,metersPerPx:d,rotation:f}=e,p=f?Math.hypot(Math.max(c,o-c),Math.max(l,s-l)):void 0,m={lat:u.lat,lon:u.lon,cx:c,cy:l,metersPerUnit:d,x0:p?c-p:0,y0:p?l-p:0,x1:p?c+p:o,y1:p?l+p:s,radius:p},h=Math.max(.45,Math.min(.92,.45+(d-4)/30))*(a?.5:1);return/* @__PURE__ */ n(`g`,{transform:`rotate(${f} ${c} ${l})`,children:[/* @__PURE__ */ t(W,{...m,source:i,tileUnits:1400}),/* @__PURE__ */ t(W,{...m,source:i,tileUnits:210}),this.#te(`depths`)?/* @__PURE__ */ t(`g`,{opacity:h,children:/* @__PURE__ */ t(W,{...m,source:We(this.#I,r),tileUnits:380})}):null,this.#te(`seamarks`)?/* @__PURE__ */ t(W,{...m,source:ze,tileUnits:210}):null]})}#ge(e,r,i){if(!r.pos||!this.#te(`rings`))return null;let a=$e(this.#ee/2),o=e.toScreen(r.pos),s=a*w/e.metersPerPx;return/* @__PURE__ */ t(`g`,{children:[1,2,3,4].map(e=>/* @__PURE__ */ n(`g`,{children:[/* @__PURE__ */ t(`circle`,{cx:o.x,cy:o.y,r:s*e,fill:`none`,stroke:i.rings,strokeOpacity:.55,strokeDasharray:`5 5`}),/* @__PURE__ */ t(`text`,{x:o.x,y:o.y-s*e+4,fill:i.ink,stroke:i.halo,fontSize:11,textAnchor:`middle`,children:K(a*e,this.isFloatComma)})]},e))})}#_e(e,n,r){if(!this.#te(`track`))return null;let i=[];for(let t of n.pos?[...this.#x,n.pos]:this.#x){let n=e.toScreen(t),r=i[i.length-1];(!r||Math.hypot(n.x-r.x,n.y-r.y)>=2)&&i.push(n)}return i.length<2?null:/* @__PURE__ */ t(`polyline`,{points:et(i),fill:`none`,stroke:r.track,strokeOpacity:.8,strokeWidth:2.5,strokeDasharray:`0.1 5`,strokeLinecap:`round`,strokeLinejoin:`round`})}#ve(e,r,i,a){if(!i||!this.#te(`route`))return null;let o=(n,r,i,o)=>{let s=e.toScreen(r),c=e.toScreen(i);return/* @__PURE__ */ t(`line`,{x1:s.x,y1:s.y,x2:c.x,y2:c.y,stroke:a.route,strokeWidth:o?4:2,strokeOpacity:o?.9:.65,strokeLinecap:`round`},n)},s=e.toScreen(i.destination),c=i.active<0?[...i.waypoints,i.destination]:i.waypoints;return/* @__PURE__ */ n(`g`,{children:[i.waypoints.slice(1).map((e,t)=>o(`leg${e.id}`,i.waypoints[t],e,t+1===i.active)),i.active<=0&&r.pos?o(`direct`,r.pos,i.destination,!0):null,c.map((r,i)=>{let o=e.toScreen(r);return/* @__PURE__ */ n(`g`,{children:[/* @__PURE__ */ t(`circle`,{cx:o.x,cy:o.y,r:6,fill:a.halo,stroke:a.route,strokeWidth:2.5}),/* @__PURE__ */ t(`text`,{x:o.x+14,y:o.y-8,fill:a.route,stroke:a.halo,fontSize:13,fontWeight:600,children:r.name||`WP ${r.id}`})]},`${r.id}-${i}`)}),/* @__PURE__ */ t(`circle`,{cx:s.x,cy:s.y,r:12,fill:`none`,stroke:a.route,strokeWidth:2})]})}#ye(e,t,n,r){let i=this.#b,a=({target:e,risk:t})=>(t?8:0)+(e.mmsi===n?4:0)+(e.cls!==`AtoN`&&e.sog>=X?2:0)+ +!!i.has(e.mmsi),o=e=>e.approach?.distance??0,s=[...t].sort((e,t)=>a(t)-a(e)||o(e)-o(t)),c=Ee(s.map(({target:e,risk:t,at:r})=>({...r,width:we(this.#$(e),kt)*(t?1.08:1),always:t||e.mmsi===n,place:i.get(e.mmsi)})),[...r,...t.map(({at:e})=>({x:e.x-11,y:e.y-11,w:22,h:22}))],e,Ot);return this.#b=/* @__PURE__ */ new Map,c.forEach((e,t)=>{e!==null&&this.#b.set(s[t].target.mmsi,e)}),this.#b}#be(e,r,i,a,o){if(this.#y=[],!this.#te(`ais`))return o&&o.arrow;let s=this.#v?.kind===`ship`?this.#v.mmsi:``,c=r.map(t=>({...t,at:e.toScreen(t.target)})).filter(({at:t})=>t.x>-60&&t.y>-60&&t.x<e.w+60&&t.y<e.h+60),l=this.#ye(e,c,s,[...a?[{x:a.x-16,y:a.y-16,w:32,h:32}]:[],...o?.covers??[]]),u=[],d=/* @__PURE__ */ new Set;for(let{target:e,at:t}of c)u.some(e=>Math.abs(e.x-t.x)<19&&Math.abs(e.y-t.y)<19)?d.add(e.mmsi):u.push(t);let f=[],p=[];for(let{target:r,risk:a,at:o}of c.reverse()){this.#y.push({mmsi:r.mmsi,at:o});let c=Ce[l.get(r.mmsi)??-1],u=r.cls!==`AtoN`&&r.cls!==`SAR`,m=a?z:r.cls===`AtoN`?i.aton:i.ais,h=r.sog>=X&&Number.isFinite(r.cog),g=Number.isFinite(r.heading)?r.heading:h?r.cog:null,_=h?e.toScreen(M(r.lat,r.lon,r.cog,r.sog*this.#L*w)):null;(a?p:f).push(/* @__PURE__ */ n(`g`,{children:[_?/* @__PURE__ */ t(`line`,{x1:o.x,y1:o.y,x2:_.x,y2:_.y,stroke:m,strokeWidth:2}):null,/* @__PURE__ */ n(`g`,{transform:`translate(${o.x} ${o.y})`,children:[a||r.mmsi===s?/* @__PURE__ */ t(`circle`,{className:a?`risk`:void 0,r:20,fill:`none`,stroke:a?z:i.ink,strokeWidth:2.5}):null,/* @__PURE__ */ t(`g`,{fill:u?m:i.halo,fillOpacity:h||a||!u?1:.72,stroke:u?i.halo:m,strokeWidth:u?1.5:2,strokeLinejoin:`round`,children:/* @__PURE__ */ t(dt,{target:r,details:this.#e.details.get(r.mmsi),direction:g===null?null:g+e.rotation,metersPerPx:e.metersPerPx,ink:i.halo,isDot:d.has(r.mmsi)})}),c?/* @__PURE__ */ t(`text`,{x:c.x,y:c.y+11,textAnchor:c.anchor,fill:a?z:i.ink,stroke:i.halo,fontSize:kt,fontWeight:a?700:400,children:this.#$(r)}):null]})]},r.mmsi))}return/* @__PURE__ */ n(`g`,{children:[f,o?.arrow,p]})}#xe(e,r){if(!r.pos||r.twd===null||!this.#te(`wind`))return null;let i=e.toScreen(r.pos),a=r.twd+e.rotation,o=Math.min(1,Math.max(.6,Math.min(e.w,e.h)/400)),{path:s,tail:c}=xe(r.tws,30),l=`${r.substitutes.has(`tws`)?`≈ `:``}${O(r.tws,1,this.isFloatComma)}`,u=30+l.length*9,d=D(i.x,i.y,(c+4+Se(u,24,a))*o,a),f=[];for(let e=30;e<=c;e+=12){let t=D(i.x,i.y,e*o,a);f.push({x:t.x-10*o,y:t.y-10*o,w:20*o,h:20*o})}return r.tws!==null&&f.push({x:d.x-u/2*o,y:d.y-12*o,w:u*o,h:24*o}),{arrow:/* @__PURE__ */ n(`g`,{className:`wind-arrow`,children:[/* @__PURE__ */ t(`path`,{d:s,transform:`translate(${i.x} ${i.y}) rotate(${a}) scale(${o})`,fill:B,stroke:`#0B1218`,strokeWidth:1.5,strokeLinejoin:`round`}),r.tws===null?null:/* @__PURE__ */ n(`g`,{transform:`translate(${d.x} ${d.y}) scale(${o})`,children:[/* @__PURE__ */ t(`rect`,{x:-u/2,y:-12,width:u,height:24,rx:5,fill:`#0B1218`,fillOpacity:.86}),/* @__PURE__ */ n(`text`,{y:6,fill:B,fontSize:11,textAnchor:`middle`,children:[/* @__PURE__ */ t(`tspan`,{fontSize:16,fontWeight:700,children:l}),` kn`]})]})]}),covers:f}}#Se(e,r,i){if(!r.pos)return null;let a=e.toScreen(r.pos),o=r.heading??r.cog,s=r.heading===null?null:D(a.x,a.y,Math.max(e.w,e.h),r.heading+e.rotation),c=null;if(r.cog!==null&&r.sog!==null&&r.sog>=X){let o=e.toScreen(M(r.pos.lat,r.pos.lon,r.cog,r.sog*this.#L*w));c=/* @__PURE__ */ n(`g`,{stroke:i.cog,strokeWidth:3,fill:`none`,children:[/* @__PURE__ */ t(`line`,{x1:a.x,y1:a.y,x2:o.x,y2:o.y}),/* @__PURE__ */ t(`path`,{d:`M -6 9 L 0 0 L 6 9`,transform:`translate(${o.x} ${o.y}) rotate(${r.cog+e.rotation})`})]})}return/* @__PURE__ */ n(`g`,{children:[s?/* @__PURE__ */ t(`line`,{x1:a.x,y1:a.y,x2:s.x,y2:s.y,stroke:i.boat,strokeOpacity:.7}):null,c,/* @__PURE__ */ t(`g`,{transform:`translate(${a.x} ${a.y}) rotate(${(o??0)+e.rotation})`,fill:i.boat,stroke:i.halo,strokeWidth:2.5,children:o===null?/* @__PURE__ */ t(`circle`,{r:9}):/* @__PURE__ */ t(`path`,{d:Nt})})]})}#Ce(e,r,i,a){let o=this.#v;if(o?.kind===`point`){let i=e.toScreen(o),s=r.pos?e.toScreen(r.pos):null;return/* @__PURE__ */ n(`g`,{stroke:a.ink,fill:`none`,children:[s?/* @__PURE__ */ t(`line`,{x1:s.x,y1:s.y,x2:i.x,y2:i.y,strokeWidth:1.5,strokeDasharray:`7 5`}):null,/* @__PURE__ */ t(`path`,{d:`M ${i.x-14} ${i.y} h 10 m 8 0 h 10 M ${i.x} ${i.y-14} v 10 m 0 8 v 10`,strokeWidth:2.5})]})}let s=o&&i.find(e=>e.target.mmsi===o.mmsi),c=s?.approach?.tcpa;if(!s||!c||!r.pos)return null;let{target:l}=s,u=Math.max(0,this.#k-l.lastSeen)/36e5,d=e.toScreen(M(r.pos.lat,r.pos.lon,r.cog??0,(r.sog??0)*(c/60)*w)),f=e.toScreen(M(l.lat,l.lon,l.cog||0,l.sog*(c/60+u)*w));return/* @__PURE__ */ n(`g`,{stroke:s.risk?z:a.ink,fill:a.halo,strokeWidth:2,children:[/* @__PURE__ */ t(`line`,{x1:d.x,y1:d.y,x2:f.x,y2:f.y,strokeDasharray:`4 4`}),/* @__PURE__ */ t(`circle`,{cx:d.x,cy:d.y,r:5}),/* @__PURE__ */ t(`circle`,{cx:f.x,cy:f.y,r:5})]})}#we(e,r){let i=e.courseUp?this.word(`courseUp`):this.word(`northUp`);return/* @__PURE__ */ t(`button`,{type:`button`,className:`rose`,title:i,"aria-label":i,onClick:()=>{this.#f=!e.courseUp,this.#P()},children:/* @__PURE__ */ n(`svg`,{viewBox:`-50 -50 100 100`,children:[/* @__PURE__ */ t(`circle`,{r:48,fill:`#0B1218`,fillOpacity:.86}),/* @__PURE__ */ n(`g`,{transform:`rotate(${e.rotation})`,children:[[45,90,135,180,225,270,315].map(e=>/* @__PURE__ */ t(`line`,{y1:-44,y2:e%90?-40:-36,stroke:`#93A7B8`,strokeWidth:2,transform:`rotate(${e})`},e)),/* @__PURE__ */ t(`path`,{d:`M 0 -47 L 8 -30 L -8 -30 Z`,fill:`#FF5A52`}),/* @__PURE__ */ t(`text`,{y:-16,fill:`#E9EFF4`,fontSize:14,fontWeight:700,textAnchor:`middle`,children:`N`})]}),r.twd===null?null:/* @__PURE__ */ t(`path`,{d:`M 0 24 L -9 4 L -3 6 L -3 -24 L 3 -24 L 3 6 L 9 4 Z`,fill:B,stroke:`#0B1218`,strokeWidth:1.5,transform:`rotate(${r.twd+e.rotation})`})]})})}#Te(e,{target:t,approach:n,risk:r}){let i=this.isFloatComma,a=this.#e.details.get(t.mmsi),o=[[`MMSI`,t.mmsi]];if(a?.type&&o.push([this.word(`shipType`),a.type]),a?.length){let e=a.beam?` × ${O(a.beam,0,i)}`:``;o.push([this.word(`shipSize`),`${O(a.length,0,i)}${e} m`])}a?.destination&&o.push([this.word(`destination`),a.destination]);let s=t.cls!==`AtoN`;if(s&&(o.push([`SOG`,`${O(t.sog,1,i)} kn`]),o.push([`COG`,Number.isFinite(t.cog)?`${k(t.cog)}°`:`—`])),e.pos&&n){let a=j(e.pos.lat,e.pos.lon,t.lat,t.lon);if(o.push([this.word(`bearing`),`${k(a)}°`]),o.push([this.word(`distance`),K(n.distance,i)]),s){let e=n.tcpa!==null;o.push([`CPA`,e?K(n.cpa,i):`—`,r]),o.push([`TCPA`,e?q(n.tcpa):`—`,r])}}return o}#Ee(e,t){let n=this.isFloatComma,r=[];if(this.#te(`depths`)){let{depth:e}=t;e===void 0?r.push([this.word(`chartDepth`),`…`]):e===null?r.push([this.word(`chartDepth`),`—`]):e<=0?r.push([this.word(`chartDepth`),this.word(`land`)]):r.push([this.word(`chartDepth`),`${O(e,+(e<20),n)} m`,e<this.#I])}if(e.pos){let i=A(e.pos.lat,e.pos.lon,t.lat,t.lon)/w,a=j(e.pos.lat,e.pos.lon,t.lat,t.lon);r.push([this.word(`bearing`),`${k(a)}°`]),r.push([this.word(`distance`),K(i,n)]),e.sog!==null&&e.sog>=X&&r.push([this.word(`timeAtSog`),q(i/e.sog*60)])}return r}#De(r,i){let a=this.#v;if(!a)return null;let o=this.isFloatComma,s,c;if(a.kind===`ship`){let e=i.find(e=>e.target.mmsi===a.mmsi);if(!e)return null;s=this.#$(e.target),c=this.#Te(r,e)}else s=/* @__PURE__ */ n(e,{children:[P(a.lat,`lat`,o),/* @__PURE__ */ t(`br`,{}),P(a.lon,`lon`,o)]}),c=this.#Ee(r,a);return/* @__PURE__ */ n(`div`,{className:`card`,children:[/* @__PURE__ */ n(`header`,{children:[/* @__PURE__ */ t(`h3`,{children:s}),/* @__PURE__ */ t(`button`,{type:`button`,"aria-label":this.word(`close`),onClick:()=>{this.#v=null,this.#P()},children:`×`})]}),/* @__PURE__ */ t(`dl`,{children:c.map(([e,n,r])=>[/* @__PURE__ */ t(`dt`,{children:e},`${e}-name`),/* @__PURE__ */ t(`dd`,{className:r?`bad`:void 0,children:n},`${e}-value`)])})]})}#Oe(e){return[this.#me(e).attribution,this.#te(`depths`)?We(this.#I,e).attribution:``,this.#te(`seamarks`)?ze.attribution:``].filter(Boolean).join(` · `)}#ke(e){let r=this.#pe(),i=[[`street`,`map`],[`satellite`,`satellite`]];return R(this.settings.customChart)&&i.unshift([`chart`,`ownChart`]),/* @__PURE__ */ n(`div`,{className:`menu`,children:[/* @__PURE__ */ t(`div`,{className:`maps`,children:i.map(([e,n])=>/* @__PURE__ */ t(`button`,{type:`button`,className:e===r?`on`:void 0,"aria-pressed":e===r,onClick:()=>{this.#h=e,this.#P()},children:this.word(n)},e))}),Pt.map(([e,r])=>/* @__PURE__ */ n(`label`,{children:[/* @__PURE__ */ t(`input`,{type:`checkbox`,checked:this.#te(e),onChange:()=>{this.#g[e]=!this.#te(e),this.#P()}}),this.word(r)]},e)),e?/* @__PURE__ */ t(`small`,{children:e}):null]})}#Ae(e,n,r,i=!1){return/* @__PURE__ */ t(`button`,{type:`button`,className:`tool ${e}${i?` on`:``}`,title:this.word(n),"aria-label":this.word(n),onClick:r,children:/* @__PURE__ */ t(It,{path:Xe[e]})})}#je(e){return e===`pos`?this.word(`position`):e===`depth`?this.word(`waterDepth`):e===`heading`?`HDG`:e.toUpperCase()}#Me(e,r){let i=this.isFloatComma,a=this.#H,o=r.filter(e=>e.risk);return/* @__PURE__ */ n(`div`,{className:`alarms`,role:`status`,children:[a?/* @__PURE__ */ t(`div`,{className:`quiet`,children:this.word(`noData`)}):null,!a&&!e.pos?/* @__PURE__ */ t(`div`,{className:`quiet`,children:this.word(`noPosition`)}):null,e.substitutes.size?/* @__PURE__ */ t(`div`,{className:`quiet substitute`,children:`≈ ${this.word(`substitutes`)}: ${[...e.substitutes].map(e=>this.#je(e)).join(`, `)}`}):null,e.depth!==null&&e.depth<this.#I?/* @__PURE__ */ t(`div`,{children:`${this.word(`shallow`)}: ${O(e.depth,1,i)} m`}):null,o.slice(0,Z).map(({target:e,approach:n})=>/* @__PURE__ */ t(`div`,{children:`${this.word(`collision`)}: ${this.#$(e)}, CPA ${K(n?.cpa??null,i)}, ${q(n?.tcpa??null)}`},e.mmsi)),o.length>Z?/* @__PURE__ */ t(`div`,{children:`+${o.length-Z}`}):null]})}#Ne(r,i,a){let o=this.#p??!!this.settings.night,s=this.#f??!!this.settings.courseUp,c=o?qe:Ke,{w:l,h:u}=this.#o,d=s?r.heading??r.cog:null,f=this.#l??r.pos??this.#x[this.#x.length-1]??i?.destination,p=l&&u?G(l,u,f??{lat:52,lon:5},f?this.#ee:Ct,d===null?0:-d,s):null;this.#u=p;let m=this.#Oe(o),h=p?$e(110*p.metersPerPx/w):0;return/* @__PURE__ */ n(`div`,{className:o?`chart night`:`chart`,children:[/* @__PURE__ */ n(`svg`,{ref:this.#F,viewBox:`0 0 ${l||1} ${u||1}`,tabIndex:this.editMode?void 0:0,role:`application`,"aria-label":this.word(`map`),onPointerDown:this.#se,onPointerMove:this.#ce,onPointerUp:this.#le,onPointerCancel:this.#le,onKeyDown:this.#de,children:[/* @__PURE__ */ t(`rect`,{width:l,height:u,fill:c.water}),p?/* @__PURE__ */ n(e,{children:[this.#he(p,o),this.#ge(p,r,c),this.#_e(p,r,c),this.#ve(p,r,i,c),this.#Ce(p,r,a,c),this.#be(p,a,c,r.pos&&p.toScreen(r.pos),this.#xe(p,r)),this.#Se(p,r,c)]}):null]}),p?this.#we(p,r):null,this.#Me(r,a),/* @__PURE__ */ n(`div`,{className:`tools top`,children:[this.#Ae(`layers`,`layers`,()=>{this.#_=!this.#_,this.#P()},this.#_),this.#Ae(`night`,`night`,()=>{this.#p=!o,this.#P()},o),document.fullscreenEnabled?this.#Ae(`fullscreen`,`fullscreen`,this.#fe):null]}),this.#_?this.#ke(m):null,/* @__PURE__ */ n(`div`,{className:`tools bottom`,children:[this.#l?this.#Ae(`center`,`centerBoat`,()=>{this.#l=null,this.#P()}):null,this.#Ae(`plus`,`zoomIn`,()=>this.#ie(.5)),this.#Ae(`minus`,`zoomOut`,()=>this.#ie(2))]}),this.#De(r,a),p?/* @__PURE__ */ n(`div`,{className:`scale`,style:{color:c.ink},children:[/* @__PURE__ */ t(`i`,{style:{width:h*w/p.metersPerPx}}),K(h,this.isFloatComma)]}):null,/* @__PURE__ */ n(`div`,{className:`copyright`,children:[this.word(`notForNavigation`),m?/* @__PURE__ */ t(`span`,{className:`long`,children:` · ${m}`}):null]})]})}#Pe(){if(this.#w.length<2)return null;let e=Math.max(...this.#w.map(e=>e.depth),this.#I)*1.1,r=this.#w.map(t=>({x:100-(this.#k-t.ts)/Tt*100,y:t.depth/e*30})),i=this.#I/e*30;return/* @__PURE__ */ n(`svg`,{className:`spark`,viewBox:`0 0 100 30`,preserveAspectRatio:`none`,"aria-hidden":`true`,children:[/* @__PURE__ */ t(`polygon`,{points:`${r[0].x.toFixed(1)},30 ${et(r)} 100,${r[r.length-1].y.toFixed(1)} 100,30`,fill:`#B9925A`,fillOpacity:.6}),/* @__PURE__ */ t(`line`,{x2:100,y1:i,y2:i,stroke:`#FF7A73`,strokeWidth:1.5,strokeDasharray:`3 3`,vectorEffect:`non-scaling-stroke`})]})}#Fe(r){let i=this.isFloatComma,a=ye(r.tws),o=r.twa!==null&&r.awa!==null&&Math.abs(de(r.twa-r.awa))>=5,s=(e,r)=>e===null?null:/* @__PURE__ */ n(`g`,{className:r?`hand`:`hand apparent`,transform:`rotate(${e})`,children:[/* @__PURE__ */ t(`path`,{d:`M 0 -130 V -60`}),/* @__PURE__ */ t(`path`,{d:`M 0 -76 L 11 -107 H -11 Z`})]}),c=(r,i)=>/* @__PURE__ */ n(e,{children:[r,o?/* @__PURE__ */ t(`svg`,{className:`key`,viewBox:`-12 -110 24 36`,"aria-hidden":`true`,children:/* @__PURE__ */ t(`g`,{className:i?`hand`:`hand apparent`,children:/* @__PURE__ */ t(`path`,{d:`M 0 -76 L 11 -107 H -11 Z`})})}):null]});return/* @__PURE__ */ n(`section`,{className:`wind`,children:[/* @__PURE__ */ n(`div`,{className:`head`,children:[/* @__PURE__ */ t(`h3`,{children:this.word(`wind`)}),/* @__PURE__ */ n(`span`,{children:[`TWD `,r.substitutes.has(`twd`)?/* @__PURE__ */ t(Q,{}):null,`${k(r.twd)}°`]}),a===null?null:/* @__PURE__ */ n(`span`,{children:[`· `,a,` Bft`]})]}),/* @__PURE__ */ n(`svg`,{className:`dial`,viewBox:`-132 -132 264 264`,"aria-hidden":`true`,children:[/* @__PURE__ */ t(`circle`,{className:`face`,r:119.5}),/* @__PURE__ */ t(`path`,{className:`port`,d:`M -110.4 -45.7 A 119.5 119.5 0 0 1 -20.8 -117.7`}),/* @__PURE__ */ t(`path`,{className:`starboard`,d:`M 20.8 -117.7 A 119.5 119.5 0 0 1 110.4 -45.7`}),Array.from({length:72},(e,t)=>t*5).map(e=>/* @__PURE__ */ t(`path`,{className:e%30?`tick`:`tick big`,d:e%30?`M 0 -111 V -105.5`:`M 0 -111.5 V -99.5`,transform:`rotate(${e})`},e)),[0,45,90,135,180,225,270,315].map(e=>/* @__PURE__ */ t(`text`,{x:85*Math.sin(e*Math.PI/180),y:-85*Math.cos(e*Math.PI/180)+5.5,children:e>180?360-e:e},e)),/* @__PURE__ */ t(`path`,{className:`hull`,d:`M 0 -56 C 15 -39 21.5 -12 21.5 10 C 21.5 24 19.5 35 18.5 45 Q 0 52 -18.5 45 C -19.5 35 -21.5 24 -21.5 10 C -21.5 -12 -15 -39 0 -56 Z`}),/* @__PURE__ */ t(`path`,{className:`deck`,d:`M 0 -39 V 35 M -12.5 14 H 12.5`}),s(r.awa,!1),s(r.twa,!0)]}),/* @__PURE__ */ n(`div`,{className:`pair`,children:[/* @__PURE__ */ t($,{name:c(`TWS`,!0),value:O(r.tws,1,i),unit:`kn`,substitute:r.substitutes.has(`tws`)}),/* @__PURE__ */ t($,{name:c(`AWS`,!1),value:O(r.aws,1,i),unit:`kn`,substitute:r.substitutes.has(`aws`)})]})]})}#Ie(e){let r=this.isFloatComma,{minutes:i,xte:a}=e,o=i===null||i>6e3?`—`:new Date(Date.now()+i*6e4).toLocaleTimeString([],{hour:`2-digit`,minute:`2-digit`,hourCycle:`h23`}),s=a===null||!e.xteSide||Math.abs(a)<5?``:a>0?`◀ `:`▶ `;return/* @__PURE__ */ n(`section`,{className:`route`,children:[/* @__PURE__ */ t($,{className:`target`,name:e.routeName||this.word(`waypoint`),value:e.destination.name||`WP ${e.destination.id}`}),/* @__PURE__ */ n(`div`,{className:`pair`,children:[/* @__PURE__ */ t(Lt,{name:`DTW`,nm:e.distance,comma:r}),/* @__PURE__ */ t($,{name:`BTW`,value:`${k(e.bearing)}°`})]}),/* @__PURE__ */ n(`div`,{className:`pair extra`,children:[/* @__PURE__ */ t(Lt,{name:`XTE`,nm:a===null?null:Math.abs(a)/w,comma:r,prefix:s}),/* @__PURE__ */ t($,{name:`ETA`,value:o})]})]})}#Le(e,r,i){let a=this.isFloatComma,o=e.depth!==null&&e.depth<this.#I,s=String(this.states[`${this.settings.instance}.info.boatName`]?.val||``);return/* @__PURE__ */ t(`div`,{className:`panel`,children:/* @__PURE__ */ n(`div`,{className:r?`values routed`:`values`,children:[/* @__PURE__ */ n(`header`,{children:[/* @__PURE__ */ t(`svg`,{viewBox:`0 0 24 24`,"aria-hidden":`true`,children:/* @__PURE__ */ t(`path`,{d:Xe.boat})}),/* @__PURE__ */ t(`h2`,{title:s,children:s}),/* @__PURE__ */ t(`button`,{type:`button`,onClick:()=>{this.#m=!i,this.#P()},children:this.word(i?`details`:`compact`)})]}),/* @__PURE__ */ n(`div`,{className:o?`depth bad`:`depth`,children:[/* @__PURE__ */ t($,{className:e.depth===null?`none`:``,name:this.word(`waterDepth`),value:O(e.depth,e.depth!==null&&e.depth>=100?0:1,a),unit:`m`,substitute:e.substitutes.has(`depth`)}),e.depth===null?/* @__PURE__ */ t(`span`,{children:this.word(`noReading`)}):this.#Pe()]}),/* @__PURE__ */ n(`div`,{className:`pair`,children:[/* @__PURE__ */ t($,{name:`SOG`,value:O(e.sog,1,a),unit:`kn`,substitute:e.substitutes.has(`sog`)}),/* @__PURE__ */ t($,{name:`COG`,value:`${k(e.cog)}°`,substitute:e.substitutes.has(`cog`)})]}),/* @__PURE__ */ n(`div`,{className:`pair extra`,children:[/* @__PURE__ */ t($,{name:`STW`,value:O(e.stw,1,a),unit:`kn`,substitute:e.substitutes.has(`stw`)}),/* @__PURE__ */ t($,{name:`HDG`,value:`${k(e.heading)}°`,substitute:e.substitutes.has(`heading`)})]}),this.#Fe(e),r?this.#Ie(r):null,/* @__PURE__ */ n(`section`,{className:`position extra`,children:[/* @__PURE__ */ n(`svg`,{viewBox:`-13 -13 26 26`,"aria-hidden":`true`,children:[/* @__PURE__ */ t(`path`,{d:`M 0 -13 V -6 M 0 13 V 6 M -13 0 H -6 M 13 0 H 6`}),/* @__PURE__ */ t(`circle`,{r:9}),/* @__PURE__ */ t(`circle`,{r:2.2})]}),/* @__PURE__ */ n(`div`,{children:[e.substitutes.has(`pos`)?/* @__PURE__ */ t(Q,{}):null,e.pos?P(e.pos.lat,`lat`,a):`—`,/* @__PURE__ */ t(`br`,{}),e.pos?P(e.pos.lon,`lon`,a):`—`]}),/* @__PURE__ */ t(`span`,{children:this.word(`position`)})]})]})})}renderContent(){let e=this.settings.instance;if(!e)return/* @__PURE__ */ t(pt,{text:this.word(`chooseInstance`),editMode:this.editMode});this.socket&&(this.#r!==this.socket||this.#i!==e)&&(this.#i!==e&&(this.#e.clear(),this.#w=[],this.#v=null,this.#l=null),this.#r=this.socket,this.#i=e,this.#O=0,this.#N()),this.#R();let r=this.#K();this.#q(r),this.#J(r);let i=this.#Z(r),a=this.#Q(r),o=this.#m??!!this.settings.compact;return/* @__PURE__ */ n(`div`,{className:`plotter${this.editMode?` edit`:``}${o?` compact`:``}`,children:[this.#Ne(r,i,a),this.settings.showInstruments??!0?this.#Le(r,i,o):null]})}};ue(it(`chart-plotter`),Rt);