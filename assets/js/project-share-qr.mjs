// QR Model 2, version 3-L, byte mode, mask 0. Local generation for short share URLs.
export function qrMatrix(value) {
  const bytes=Array.from(value,c=>c.charCodeAt(0));
  if(bytes.length>53||bytes.some(b=>b>127))throw new Error("QR URL too long or non-ASCII");
  const bits=[];const append=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1);};
  append(4,4);append(bytes.length,8);for(const b of bytes)append(b,8);
  append(0,Math.min(4,440-bits.length));while(bits.length%8)bits.push(0);
  const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>(a<<1)|b,0));
  for(let i=0;data.length<55;i++)data.push(i%2?17:236);
  const mul=(a,b)=>{let r=0;while(b){if(b&1)r^=a;a=(a<<1)^((a&128)?285:0);b>>=1;}return r;};
  let gen=[1],root=1;
  for(let i=0;i<15;i++){const next=Array(gen.length+1).fill(0);for(let j=0;j<gen.length;j++){next[j]^=gen[j];next[j+1]^=mul(gen[j],root);}gen=next;root=mul(root,2);}
  const rem=[...data,...Array(15).fill(0)];
  for(let i=0;i<data.length;i++){const c=rem[i];for(let j=0;j<gen.length;j++)rem[i+j]^=mul(gen[j],c);}
  const words=[...data,...rem.slice(55)];
  const n=29,m=Array.from({length:n},()=>Array(n).fill(null));
  for(const [r,c] of [[0,0],[0,n-7],[n-7,0]])for(let y=-1;y<=7;y++)for(let x=-1;x<=7;x++){if(r+y<0||r+y>=n||c+x<0||c+x>=n)continue;m[r+y][c+x]=Number(x>=0&&x<=6&&y>=0&&y<=6&&(x===0||x===6||y===0||y===6||(x>=2&&x<=4&&y>=2&&y<=4)));}
  for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)m[22+y][22+x]=Number(Math.max(Math.abs(x),Math.abs(y))!==1);
  for(let i=8;i<n-8;i++){if(m[i][6]===null)m[i][6]=Number(i%2===0);if(m[6][i]===null)m[6][i]=Number(i%2===0);}
  const format=0x77c4;
  for(let i=0;i<15;i++){const b=(format>>>i)&1;m[i<6?i:i<8?i+1:n-15+i][8]=b;m[8][i<8?n-i-1:i===8?7:14-i]=b;}
  m[n-8][8]=1;
  let index=0,up=true;
  for(let col=n-1;col>0;col-=2){if(col===6)col--;for(let k=0;k<n;k++){const row=up?n-1-k:k;for(let dx=0;dx<2;dx++){const c=col-dx;if(m[row][c]!==null)continue;const bit=index<words.length*8?(words[index>>3]>>>(7-index%8))&1:0;index++;m[row][c]=bit^Number((row+c)%2===0);}}up=!up;}
  return m;
}
