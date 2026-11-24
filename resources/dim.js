// Pausierte Figuren deutlich grau und dunkler zeichnen – gemeinsam für alle Designs.
// PixelDim.figure(c, dim, [x,y,w,h], draw): zeichnet die Figur erst in einen Puffer,
// nimmt im Kasten (Szenenkoordinaten) Farbe heraus und setzt sie dann auf die Szene.
// Der Kasten begrenzt nur die Rechenarbeit; er muss die ganze Figur umfassen.
(function(){
  const KEEP=.1;    // Anteil der Farbsättigung, der bleibt (fast grau)
  const LIGHT=.62;  // deutlich abdunkeln
  let buf=null, bc=null;
  function figure(c, dim, box, draw){
    if(!dim) return draw(c);
    const w=c.canvas.width, h=c.canvas.height, m=c.getTransform();
    if(!buf){buf=document.createElement('canvas');bc=buf.getContext('2d',{willReadFrequently:true});}
    if(buf.width!==w||buf.height!==h){buf.width=w;buf.height=h;}
    bc.setTransform(1,0,0,1,0,0);
    bc.clearRect(0,0,w,h);
    bc.save();
    bc.setTransform(m);
    bc.imageSmoothingEnabled=c.imageSmoothingEnabled;
    const out=draw(bc);
    bc.restore();
    const x0=Math.max(0,Math.floor(m.a*box[0]+m.e)), y0=Math.max(0,Math.floor(m.d*box[1]+m.f));
    const x1=Math.min(w,Math.ceil(m.a*(box[0]+box[2])+m.e)), y1=Math.min(h,Math.ceil(m.d*(box[1]+box[3])+m.f));
    if(x1<=x0||y1<=y0) return out;
    const img=bc.getImageData(x0,y0,x1-x0,y1-y0), d=img.data;
    for(let i=0;i<d.length;i+=4){
      if(!d[i+3])continue;
      const r=d[i],g=d[i+1],b=d[i+2],l=.299*r+.587*g+.114*b;
      d[i]=(l+(r-l)*KEEP)*LIGHT; d[i+1]=(l+(g-l)*KEEP)*LIGHT; d[i+2]=(l+(b-l)*KEEP)*LIGHT;
    }
    bc.putImageData(img,x0,y0);
    c.save();
    c.setTransform(1,0,0,1,0,0);
    c.drawImage(buf,x0,y0,x1-x0,y1-y0,x0,y0,x1-x0,y1-y0);
    c.restore();
    return out;
  }
  window.PixelDim={figure};
})();
