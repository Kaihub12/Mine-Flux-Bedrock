// Núcleo independente da API Bedrock. Valores limitados a inteiros seguros JS.
export const PRICES = Object.freeze(Object.fromEntries(Object.entries({coal:2,raw_copper:3,raw_iron:6,redstone:4,lapis_lazuli:5,raw_gold:12,amethyst_shard:15,diamond:60,emerald:80,quartz:95,glowstone_dust:34,prismarine_crystals:42,echo_shard:180,ancient_debris:650}).map(([k,v])=>["minecraft:"+k,v])));
const MAX=Number.MAX_SAFE_INTEGER;
const cap=n=>Math.min(MAX,Math.max(0,n));
export function cost(base,level){
 if(!Number.isSafeInteger(base)||base<0||!Number.isSafeInteger(level)||level<0)throw new RangeError("Custo inválido");
 return base===0?0:cap(Math.ceil(base*1.65**level));
}
export function start(profile,id,now,duration,capacity,factors=[1,1,1,1,1]){
 if(profile.round && (profile.round.active || (!profile.round.sold && profile.round.payout>0)))return profile;
 if(typeof id!=="string"||!id||profile.round?.id===id||!Number.isSafeInteger(now)||!Number.isSafeInteger(duration)||duration<=0||!Number.isSafeInteger(now+duration)||!Number.isSafeInteger(capacity)||capacity<=0||factors.length!==5||factors.some(x=>!Number.isFinite(x)||x<0))throw new RangeError("Rodada inválida");
 return {...profile,round:{id,startedAt:now,endsAt:now+duration,capacity,factors:[...factors],resources:{},active:true,payout:0,sold:false}};
}
export function collect(profile,drops,now){
 const r=profile.round;if(!r?.active||now>=r.endsAt)return profile;
 const resources={...r.resources};let left=r.capacity-Object.values(resources).reduce((a,b)=>a+b,0);
 for(const k of Object.keys(PRICES)){const n=drops[k];if(!Number.isSafeInteger(n)||n<=0)continue;const take=Math.min(left,n);if(take>0){resources[k]=(resources[k]??0)+take;left-=take;}if(left===0)break;}
 return {...profile,round:{...r,resources}};
}
export function finish(profile,now){
 const r=profile.round;if(!r?.active)return profile;
 const base=Object.entries(r.resources).reduce((s,[k,v])=>cap(s+(PRICES[k]??0)*v),0);
 const factor=r.factors.includes(0)?0:r.factors.reduce((a,b)=>Math.min(Number.MAX_VALUE,a*b),1);
 return {...profile,round:{...r,active:false,duration:Math.floor(Math.max(0,Math.min(now,r.endsAt)-r.startedAt)/1000),payout:cap(Math.floor(base*factor)),sold:false}};
}
export function sell(profile,id){
 const r=profile.round;if(!r||r.active||r.sold||r.id!==id||r.payout<=0)return profile;
 return {...profile,balance:cap(profile.balance+r.payout),round:{...r,sold:true}};
}
