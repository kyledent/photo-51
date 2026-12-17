// Runs in the browser through index.html, or with: node tests/check.js
const inNode=typeof module!=='undefined',LOG=inNode?console.log:(...a)=>{document.getElementById('out').textContent+=a.join(' ')+'\n';};
const N=inNode?require('../dna.js'):DNA;let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;LOG(c?'ok  ':'FAIL',n,x)},near=(a,b,t)=>Math.abs(a-b)<t,D=Math.PI/180;
// Structure: bonds and base pairs must have chemical lengths
const at=(list,n)=>list.find(a=>a[0]===n),xyz=(a,k=0,flip=1)=>{const p=flip*(a[2]+36*k)*D;return[a[1]*Math.cos(p),a[1]*Math.sin(p),flip*(a[3]+3.38*k)]},gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const K=N.BACKBONE,bond=(a,b)=>gap(xyz(at(K,a)),xyz(at(K,b)));
for(const [a,b,d] of [['P','O1P',1.48],['P','O2P',1.48],['P',"O5'",1.6],["O5'","C5'",1.44],["C5'","C4'",1.51],["C4'","C3'",1.53],["C3'","O3'",1.43],["C3'","C2'",1.53],["C2'","C1'",1.53],["C1'","O1'",1.42]])ok('bond '+a+'-'+b,near(bond(a,b),d,.06),bond(a,b).toFixed(3));
{const d=gap(xyz(at(K,'P')),xyz(at(K,"O3'"),1));ok('chain joins to the next nucleotide',near(d,1.6,.06),d.toFixed(3));}
for(const [x,a,y,b] of [['A','N1','T','N3'],['A','N6','T','O4'],['G','N1','C','N3'],['G','O6','C','N4'],['G','N2','C','O2']]){const d=gap(xyz(at(N.BASES[x],a)),xyz(at(N.BASES[y],b),0,-1));ok('hydrogen bond '+x+' '+a+' to '+y+' '+b,d>2.7&&d<3.1,d.toFixed(2));}
// Mathematics
ok('Bessel values',near(N.bessel(5,1)[0],.7651976866,1e-9)&&near(N.bessel(5,10)[5],-.2340615282,1e-9)&&near(N.bessel(46,40)[46],.0222,.03),N.bessel(5,10)[5]);
ok('scaled I0',near(N.i0e(1),.4657596,1e-6)&&near(N.i0e(10),.1278333,1e-6));
// The transform against a direct sum over 10 nucleotide pairs, averaged over rotation
{const P=inNode?require('../physics.js'):Physics,full=N.layers('full'),one=N.layers('single'),bb=N.layers('backbone');
 const brute=(l,R,two)=>{const A=N.atoms('full'),s2=R*R+(l/33.8)**2,V={C:16.44,N:2.49,O:9.13,P:5.73},f={};for(const e in V)f[e]=(P.formFactor(e,s2/4)-.334*V[e]*Math.exp(-Math.PI*V[e]**(2/3)*s2))*Math.exp(-6*s2/4);
  let t=0;const M=360;for(let m=0;m<M;m++){const psi=m/M*2*Math.PI;let re=0,im=0;for(let k=0;k<10;k++)for(const a of A)for(const g of two?[1,-1]:[1]){const ph=g*(a.phi+k*36*D),z=g*(a.z+k*3.38),p=2*Math.PI*(R*a.r*Math.cos(psi-ph)+l*z/33.8);re+=a.w*f[a.el]*Math.cos(p);im+=a.w*f[a.el]*Math.sin(p);}t+=re*re+im*im;}return t/M/100;};
 for(const [l,i] of [[0,30],[1,25],[2,40],[3,60],[5,80],[8,30],[10,5]]){const R=i*N.DS,a=full[l][i],b=brute(l,R,true),c=one[l][i],d=brute(l,R,false);ok('layer '+l+' at R='+R.toFixed(3)+' equals a direct sum',near(a/b,1,1e-6)&&near(c/d,1,1e-6),a.toFixed(3)+' '+b.toFixed(3));}
 // Photo 51's features
 const top=(L,l,lim=.2)=>{let m=0,at=0;L[l].forEach((v,i)=>{if(i*N.DS<lim&&v>m){m=v;at=i*N.DS}});return[m,at];},pk=[0,1,2,3,4,5,6,7,8,9,10].map(l=>top(full,l));
 LOG('     peaks by layer, strength @ R:',pk.map((p,l)=>l+': '+p[0].toFixed(0)+' @ '+p[1].toFixed(3)).join('  '));
 LOG('     one strand:                  ',pk.map((p,l)=>l+': '+top(one,l)[0].toFixed(0)).join('  '));
 LOG('     no bases:                    ',pk.map((p,l)=>l+': '+top(bb,l)[0].toFixed(0)).join('  '));
 ok('fourth layer line is missing',pk[4][0]<.2*pk[3][0]&&pk[4][0]<.35*pk[5][0],(pk[4][0]/pk[3][0]).toFixed(3));
 ok('one strand brings it back',top(one,4)[0]/top(one,3)[0]>2*pk[4][0]/pk[3][0],(top(one,4)[0]/top(one,3)[0]).toFixed(3));
 ok('nothing on the meridian before the tenth layer',[1,2,3,4,5,6,7,8,9].every(l=>full[l][0]<1e-6*full[10][0]));
 // The backbone partly cancels the bases exactly on the axis, so the tenth line peaks just beside it
 ok('tenth layer outshines every other away from the equator, close to the axis',pk[10][0]>2*Math.max(...pk.slice(1,10).map(p=>p[0]))&&pk[10][1]<.06,pk[10][1].toFixed(3));
 ok('arms of the cross move outwards',pk[1][1]<pk[2][1]&&pk[2][1]<pk[3][1]);
 // Orientation smearing
 const T=N.smear(full,5);{let a=0,b=0;const i=100,s=i*N.DS;for(let q=0;q<=180;q++)a+=T[i*181+q]*Math.sin(q/2*D)*(q&&q<180?1:.5)*.5*D;for(let q=0;q<60000;q++){const t=(q+.5)/60000*Math.PI/2,Z=s*Math.cos(t),l=Math.round(Z*33.8),d=(Z-l/33.8)/.0016,u=s*Math.sin(t)/N.DS,j=u|0;b+=(full[l][j]+(u-j)*(full[l][j+1]-full[l][j]))*Math.exp(-d*d/2)*Math.sin(t)*Math.PI/2/60000;}ok('leaning molecules conserve scattering',near(a/b,1,.01),(a/b).toFixed(4));}
 const L=1.5418,z=N.toFilm(L,90,.075,1/3.38);ok('an upright fibre cannot record the axis itself',N.toFilm(L,90,0,1/3.38)===null);ok('3.4 angstrom arc lands on the 100 mm plate',!!z&&z[1]<50&&z[1]>40,z&&z[1].toFixed(1)+' mm');
 const q=N.fromFilm(L,90,...N.toFilm(L,90,.05,2/33.8));ok('film round trip',near(q.Z,2/33.8,1e-9)&&near(q.s,Math.hypot(.05,2/33.8),1e-9));
 const r3=Math.tan(2*Math.asin(L/2/3.38))*90,up=N.dose(T,L,90,13.2,0,r3),flat=N.dose(T,L,90,0,0,r3),dn=N.dose(T,L,90,13.2,0,-r3);ok('leaning the fibre 13 degrees lights one 3.4 angstrom arc and dims the other',up>3*flat&&dn<flat*.1,(up/flat).toFixed(1)+', '+(dn/flat).toExponential(1));
}
{ // The micro-camera against Franklin's own print of Photo 51 (pixels measured on Fig. 1 of Sponsel and Sutton, 2026)
 const L=1.5418,c=N.CAMERAS.philips,EDGE=585.6,rows=[[1,.038,44.7],[2,.058,89],[3,.080,136],[10,.0715,501]],per=rows.map(([l,R,px])=>px/N.toFilm(L,1,R,l/33.8)[1]),mean=per.reduce((a,b)=>a+b)/4;
 ok('four rows of the real print agree on one distance',per.every(p=>near(p/mean,1,.015)),per.map(p=>(p/EDGE).toFixed(3)).join(' ')+' opening radii');
 ok('18 mm opening matches the print at 15 mm',near(c.d/c.open,mean/EDGE,.02),(c.d/c.open).toFixed(3)+' vs '+(mean/EDGE).toFixed(3));
 const a=N.toFilm(L,c.d,.0715,1/3.38)[1];ok('both 3.4 angstrom arcs fall inside the opening',a>7&&a<c.open-1,a.toFixed(2)+' mm');
 ok('first row clears the punched hole',Math.hypot(...N.toFilm(L,c.d,.038,1/33.8))>c.hole*1.5);
}
LOG(bad?bad+' FAILED':'all passed');
