const assert=require('node:assert/strict');
const {alley:A}=require('../public/night-street');
const P=A.parking;
assert.equal(P.rows.length*P.columns,8);
assert(A.contains(13,-11));assert(A.contains(24.5,5));assert(A.contains(13.05,13.05));
assert(!A.beyond(20,-8));assert(A.beyond(25,-8));assert(A.beyond(20,-11.5));
assert(!A.contains(20,12.6),'theater wall must still block entry');
assert(A.outside(18,-8),'parking is outdoors even when nightclub is closed');
const cars=[];
for(const row of P.rows)for(let i=0;i<P.columns;i++)if(i!==2){
 const x=P.x0+(i+.5)*(P.x1-P.x0)/P.columns,z=(row.z0+row.z1)/2;
 cars.push({x0:x-1.1,x1:x+1.1,z0:z-2.55,z1:z+2.55});
}
const blocked=(x,z)=>cars.some(r=>x>r.x0-.25&&x<r.x1+.25&&z>r.z0-.25&&z<r.z1+.25);
const dest=[(P.x0+2.5*(P.x1-P.x0)/P.columns),-8.1],start=A.entrance;
const way=A.parkingPath(start,dest,blocked);assert(way&&way.length>0);
const route=[start,...way,dest];for(let i=1;i<route.length;i++){
 const a=route[i-1],b=route[i],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.08);
 for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;assert(A.contains(x,z)&&!blocked(x,z));}
}
assert(A.parkingPath(dest,start,blocked));
assert(A.waypoints(start[0],start[1],dest[0],dest[1],blocked).length>0);
console.log('Eight stalls, reopened shared alley boundaries, collision-free click path to back row and return');
