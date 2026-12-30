// Batches rebuild a contiguous prefix every frame. Replace any range left
// pending by a skipped draw. Three takes offsets in components, not bytes.
export function upload(attribute,count){
 if(!attribute||!count)return;
 attribute.clearUpdateRanges();
 attribute.addUpdateRange(0,count*attribute.itemSize);
 attribute.needsUpdate=true;
}
