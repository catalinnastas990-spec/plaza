(function(root){
function mergeStock(primary,secondary){const map=new Map();for(const c of [...(primary||[]),...(secondary||[])]){if(!c||!c.id)continue;const id=String(c.id),old=map.get(id);if(!old||Number(c.mod||0)>=Number(old.mod||0))map.set(id,c)}return [...map.values()]}
function getChangedCars(local,remote){const byId=new Map((remote||[]).filter(c=>c&&c.id).map(c=>[String(c.id),c]));return(local||[]).filter(c=>{if(!c||!c.id)return false;const r=byId.get(String(c.id));return !r||Number(c.mod||0)>Number(r.mod||0)})}
function withoutDeleted(cars,ids){const deleted=new Set((ids||[]).map(String));return(cars||[]).filter(c=>c&&!deleted.has(String(c.id)))}
root.StockSync={mergeStock,getChangedCars,withoutDeleted};
})(globalThis);