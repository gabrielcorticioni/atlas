(function(root){
function plan({x,z,level,cols,rows}){
const size=128*2**level;
const startX=Math.floor((x+64)/size)*size-64, startZ=Math.floor((z+64)/size)*size-64;
const hx=Math.floor(cols/2),hz=Math.floor(rows/2);
const left=startX-hx*size,top=startZ-hz*size;
const cells=Array.from({length:cols*rows},(_,i)=>{
const row=Math.floor(i/cols),col=i%cols,minX=left+col*size,minZ=top+row*size;
return {id:i+1,row,col,x:minX+size/2,z:minZ+size/2,minX,minZ,maxX:minX+size-1,maxZ:minZ+size-1,home:col===hx&&row===hz,key:level+':'+minX+':'+minZ};
});
const candidates=[];
for(const horizontal of [true,false])for(const backwards of [true,false])for(const flip of [true,false]){
const a=horizontal?rows:cols,b=horizontal?cols:rows,order=[];
for(let i=0;i<a;i++){const line=backwards?a-1-i:i;for(let j=0;j<b;j++){const pos=((i%2===1)!==flip)?b-1-j:j;order.push(cells[horizontal?line*cols+pos:pos*cols+line]);}}
candidates.push(order);
}
const distance=c=>Math.abs(c.x-x)+Math.abs(c.z-z);
candidates.sort((a,b)=>distance(a[0])-distance(b[0]));
return {size,cells,order:candidates[0],left,top,right:left+cols*size-1,bottom:top+rows*size-1};
}
if(typeof module!=='undefined')module.exports={plan};else root.Atlas={plan};
})(typeof window==='undefined'?globalThis:window);
