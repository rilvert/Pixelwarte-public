/* Hand-painted rooms and figures in logical pixels. */
(() => {
  'use strict';
  const W = 480;
  // Höhere Welten (stretch.js): Jede Welt bleibt in 480×165 gezeichnet, aber um TOP nach unten
  // verschoben. Wand und Decke laufen oben bis y = -TOP weiter, der Boden unten bis H, die vordere
  // Platzreihe rückt um FRONT nach vorne. Bei 165 ist TOP = FRONT = 0 und H = 165 (wie früher).
  let H = 165, TOP = 0, FRONT = 0;
  const ink = '#312843', edge = '#423249', wood = '#a96d57', honey = '#d89a69';
  const skinTones = [
    ['#f3c8a9','#c68b7b'],['#efb78a','#b77766'],['#dca67c','#a87159'],
    ['#c18a67','#89584f'],['#ab6f51','#794948'],['#925a47','#66404a'],
    ['#784938','#563448'],['#d39a84','#a66c66']
  ];
  const hairColors = {
    black:['#2c293b','#554857'],espresso:['#4d303a','#774e49'],chestnut:['#713e37','#ad6951'],
    copper:['#a05241','#dc8d57'],blond:['#b98b5a','#f3ca87'],silver:['#777685','#d4c5c6'],
    berry:['#76415c','#ad7184'],navy:['#33455d','#657b9b']
  };
  const outfits = {
    mint:['#73ae9a','#4c7e72','#4d5b72','#728498'],rust:['#d48b62','#a96152','#5c4e68','#856d7c'],
    rose:['#ca829b','#94516e','#5a4662','#85677d'],pine:['#7b9a70','#506b59','#454d5a','#647279'],
    amber:['#e2b064','#ac7d4d','#685058','#8e716e'],ink:['#646981','#48495f','#454257','#70657d'],
    lilac:['#ab92cb','#746387','#536178','#7b8299'],blue:['#79a6c3','#4e7496','#43566e','#70889d'],
    cream:['#e1c9a7','#a48276','#684f64','#8d7287'],plum:['#a06c8d','#70485f','#524a62','#776c86'],
    brick:['#bc6b65','#864c53','#4d515e','#77747e'],lime:['#b2bc78','#78894f','#4d6160','#6f8582'],
    teal:['#5f9fa4','#436c77','#454b61','#6c7087'],sky:['#a7bfd8','#6d88a8','#5a5676','#817e9a'],
    denim:['#6589a0','#4b657b','#48576d','#70859c'],peach:['#e7a08a','#a86866','#625672','#8d798f']
  };
  const people = [
    ['Mara','Kupferbob',1,'bob','copper','mint','cardigan','round','freckles'],
    ['Malik','Glattrasiert',6,'shaved','black','amber','jacket','angular','beard'],
    ['Lina','Dutt und Brille',2,'bun','black','rose','blouse','oval','roundGlasses'],
    ['Sam','Pinke Strähne',0,'sidecut','berry','pine','hoodie','angular','piercing'],
    ['Amara','Afro',5,'afro','black','amber','dress','round','earrings'],
    ['Ravi','Seitenfrisur',4,'smart','black','blue','vest','oval','glasses'],
    ['Nora','Blonde Wellen',0,'waves','blond','plum','dress','oval','earrings'],
    ['Theo','Strickmütze',2,'beanie','navy','mint','sweater','round','beard'],
    ['Yuna','Gerader Pony',1,'fringe','black','sky','blouse','round','earrings'],
    ['Alex','Locken',3,'curl','chestnut','rust','overalls','round','freckles'],
    ['Leila','Kopftuch und Brille',4,'scarf','berry','cream','cardigan','oval','roundGlasses'],
    ['Jonas','Wuschelhaar',1,'shag','espresso','lime','hoodie','angular','none'],
    ['Imani','Lange Zöpfe',6,'braids','black','peach','jacket','oval','earrings'],
    ['Milan','Silberhaar',0,'smart','silver','plum','vest','angular','moustache'],
    ['Sofia','Pferdeschwanz',3,'pony','chestnut','teal','dress','round','freckles'],
    ['Eli','Rasierte Seiten',5,'crop','black','lilac','jacket','angular','piercing'],
    ['Zoe','Roter Pixie',0,'pixie','copper','ink','overalls','oval','glasses'],
    ['Luis','Locken und Bart',3,'curl','espresso','peach','cardigan','round','beard'],
    ['Mina','Langes glattes Haar',4,'straight','black','sky','blouse','oval','earrings'],
    ['Noah','Kappe',2,'cap','navy','brick','hoodie','round','none'],
    ['Asha','Hoher Haarpuff',5,'puff','black','rose','dress','oval','earrings'],
    ['Kai','Dutt und Stehkragen',2,'knot','espresso','teal','jacket','angular','piercing'],
    ['Eva','Silberner Bob',7,'bob','silver','brick','cardigan','round','roundGlasses'],
    ['Omar','Krauses Kurzhaar',6,'shortCurl','black','lime','sweater','angular','glasses'],
    ['Iris','Zwei Dutts',1,'doubleBun','berry','denim','overalls','round','none'],
    ['Hugo','Blonde Tolle',1,'quiff','blond','pine','vest','oval','moustache'],
    ['Dalia','Kopftuch in Nachtblau',5,'scarf','navy','amber','blouse','round','none'],
    ['Morgan','Seitenschnitt',7,'sidecut','black','sky','hoodie','angular','glasses'],
    ['Alba','Lockiger Bob',2,'curlyBob','chestnut','teal','cardigan','round','freckles'],
    ['Ben','Kurzer Bart',0,'crop','copper','denim','sweater','angular','beard'],
    ['Jasmin','Zopf zur Seite',4,'braids','espresso','lime','blouse','oval','earrings'],
    ['Robin','Kopfhörer',3,'buzz','navy','lilac','jacket','round','headphones'],
    ['Cleo','Krause Locken',6,'afro','espresso','sky','overalls','angular','roundGlasses'],
    ['Jules','Kupferne Mütze',2,'beanie','copper','mint','hoodie','oval','glasses'],
    ['Tara','Flechtkranz',5,'crown','black','cream','dress','round','earrings'],
    ['Nuri','Schwarze Kappe',4,'cap','black','rose','cardigan','oval','none'],
    ['Ayla','Blonder Seitenscheitel',0,'straight','blond','rust','jacket','round','freckles'],
    ['Leon','Silberne Wellen',2,'waves','silver','plum','sweater','angular','moustache'],
    ['Nia','Pony und Haarband',6,'fringe','espresso','brick','blouse','oval','earrings'],
    ['Sven','Runder Pony',1,'shag','chestnut','teal','overalls','round','roundGlasses']
  ].map(([name,description,skinIndex,shape,hairName,outfitName,garment,face,accessory])=>{
    const [skin,dark]=skinTones[skinIndex];
    const [hair,strand]=hairColors[hairName];
    const [shirt,shade,leg,legLight]=outfits[outfitName];
    return {name,description,shape,skin,dark,hair,strand,shirt,shade,leg,legLight,garment,face,accessory};
  });
  const appearances=people.map(({name,description,shape})=>({name,description,shape}));
  const figureStyles={classic:{name:'Klassisch',description:'Klassische Figuren mit warmem Abendlicht.'}};
  const backdrops = new Map();
  // Hintergrund einmal je Welt und Höhe zeichnen: ganze Fläche W × (TOP+H), Raumkoordinaten um TOP verschoben.
  function surfaceFor(key,paint){
    key+='@'+(TOP+H);
    if(!backdrops.has(key)){
      const surface=document.createElement('canvas');surface.width=W;surface.height=TOP+H;
      const c=surface.getContext('2d');c.translate(0,TOP);paint(c);
      backdrops.set(key,surface);
      if(backdrops.size>60)backdrops.delete(backdrops.keys().next().value);
    }
    return backdrops.get(key);
  }
  const mod = (n,m) => ((Number(n)||0)%m+m)%m;
  const noise = (a,b) => {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const box = (c,x,y,w,h,color) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  };
  // Pausierte Figuren dezent entsättigen (dim.js)
  const dimFigure = (c,agent,x,y,fn) => window.PixelDim ? PixelDim.figure(c,Boolean(agent?.dim),[x-50,y-85,100,115],fn) : fn(c);
  function poly(c, points, color) {
    const ys = points.map(p => p[1]);
    const min = Math.floor(Math.min(...ys)), max = Math.ceil(Math.max(...ys));
    for (let y=min; y<max; y++) {
      const scan = y+.5, cuts=[];
      for (let i=0;i<points.length;i++) {
        const a=points[i], b=points[(i+1)%points.length];
        if ((a[1]>scan)===(b[1]>scan)) continue;
        cuts.push(a[0]+(scan-a[1])*(b[0]-a[0])/(b[1]-a[1]));
      }
      cuts.sort((a,b)=>a-b);
      for (let i=0;i<cuts.length;i+=2) {
        const start=Math.ceil(cuts[i]-.5);
        box(c,start,y,Math.ceil(cuts[i+1]-.5)-start,1,color);
      }
    }
  }
  function line(c,x1,y1,x2,y2,color,size=1) {
    const dx=x2-x1,dy=y2-y1,n=Math.max(1,Math.abs(dx),Math.abs(dy));
    for (let i=0;i<=n;i++) box(c,x1+dx*i/n,y1+dy*i/n,size,size,color);
  }
  function sprite(c,x,y,rows,colors) {
    rows.forEach((row, j) => {
      for(let i=0;i<row.length;i++) if(colors[row[i]]) box(c,x+i,y+j,1,1,colors[row[i]]);
    });
  }
  function mixColor(base,light,amount){
    const a=Number.parseInt(base.slice(1),16), b=Number.parseInt(light.slice(1),16);
    return '#'+[16,8,0].map(shift=>{
      const from=(a>>shift)&255, to=(b>>shift)&255;
      return Math.round(from+(to-from)*amount).toString(16).padStart(2,'0');
    }).join('');
  }
  function finePixels(c,x,y,draw){
    c.save();
    c.translate(Math.round(x*2)/2,Math.round(y*2)/2);
    c.scale(.5,.5);
    draw();
    c.restore();
  }
  function floor(c,top,library=false){
    const colors=library?['#8e6459','#966a5d','#a37360','#865f5a']:['#946c78','#a2777e','#ab7c7e','#996e77'];
    let y=top,row=0;
    while(y<H){
      const step=5+Math.floor((y-top)/9);
      let x=-Math.floor(noise(row,13)*59);
      while(x<W){
        const w=51+Math.floor(noise(x,row)*27);
        box(c,x,y,w,step,colors[Math.floor(noise(row,x+9)*4)]);
        box(c,x,y+step-1,w,1,library?'#674b50':'#765869');
        box(c,x+w-1,y+1,1,step-2,library?'#735357':'#805e6a');
        if(noise(x,y)>.7)box(c,x+3,y+1,8+noise(x,y)*12,1,library?'#98715f':'#a17a7f');
        x+=w;
      }
      y+=step;row++;
    }
  }
  function windowView(c,x,y,w,h){
    box(c,x-4,y-4,w+8,h+8,'#4a3c55');box(c,x,y,w,h,'#4e527d');
    const sky=['#434d78','#5b5889','#786495','#9a7098','#bd839b'];
    sky.forEach((color,i)=>box(c,x,y+i*Math.ceil(h/5),w,Math.ceil(h/5),color));
    for(let i=0;i<7;i++)box(c,x+noise(i,2)*w,y+noise(i,7)*h*.55,1,1,'#c3b9b2');
    for(let i=0;i<12;i++){
      const bx=x+i*w/12,bh=8+noise(i,12)*20;
      box(c,bx,y+h-bh,w/12-1,bh,i%2?'#46435f':'#5b4e69');
      if(i%3===0)box(c,bx+2,y+h-bh+4,1,2,'#d3a77f');
    }
    if(x===204||x===188)sprite(c,x+Math.floor(w*.63),y+5,['...ooo....','..ooo.....','.oooo.....','.oooo.....','.ooooo....','.oooooo..o','..ooooooo.','...ooooo..'],{o:'#ffe1a1'});
    for(let i=1;i<3;i++)box(c,x+Math.round(i*w/3)-1,y,3,h,'#3b344d');box(c,x,y+Math.floor(h*.30),w,2,'#43374f');
    box(c,x-5,y+h+2,w+10,3,'#b0807d');
  }
  function books(c,x,y,w,seed){
    const colors=['#89585f','#61717a','#92715a','#706782','#798064','#9b756c'];
    let p=0,i=0;
    while(p<w){
      const bw=3+Math.floor(noise(i,seed)*3),bh=6+Math.floor(noise(i,seed+2)*9);
      if(p+bw>w)break;
      box(c,x+p,y-bh,bw,bh,colors[i%colors.length]);
      if(i%3===0)box(c,x+p,y-bh+2,bw,1,'#b29479');
      p+=bw+(i%3===2?7:2);i++;
    }
  }
  function plant(c,x,y){
    box(c,x-4,y-7,9,7,'#a66d5e');box(c,x-5,y-8,11,2,'#d09470');
    line(c,x,y-8,x,y-29,'#315b54');
    [[-8,-27],[-6,-20],[4,-30],[5,-22],[-1,-34],[7,-16]].forEach(([dx,dy],i)=>{line(c,x,y-15,x+dx,y+dy,'#416f60');box(c,x+dx-2,y+dy-2,5,3,i%2?'#6b9880':'#4e826d');});
  }
  function lamp(c,x,y,cord=0){ // cord: längeres Kabel, damit die Lampe weiter an der Decke hängt
    box(c,x,y-20-cord,1,12+cord,'#554052');box(c,x-6,y-9,13,2,'#826072');box(c,x-9,y-7,19,4,'#b47d70');box(c,x-6,y-3,13,2,'#f3c993');
  }
  function seatLamp(c,x,y,on){
    if(on){
      poly(c,[[x-3,y-8],[x+4,y-8],[x+7,y],[x-8,y]],'#f6c88738');
      box(c,x-5,y-1,11,1,'#ffd99372');
    }
    box(c,x+4,y-12,1,12,on?'#76515a':'#4c4051');
    box(c,x+1,y,7,1,on?'#8e665b':'#514350');
    box(c,x-2,y-14,6,2,on?'#bc8c71':'#635361');
    box(c,x-4,y-12,10,3,on?'#d9a476':'#6d5b69');
    box(c,x-3,y-9,8,1,on?'#ffe3a1':'#3d3343');
  }
  // Runde Wanduhr (nur in höheren Welten, wo oben Wand dazukommt).
  function wallClock(c,x,y,rim,face,hand=ink){
    oval(c,x,y,7,7,rim);oval(c,x,y,6,6,face);
    for(const [dx,dy] of [[0,-5],[5,0],[0,5],[-5,0]])box(c,x+dx,y+dy,1,1,rim);
    box(c,x,y-4,1,5,hand);box(c,x,y,3,1,hand);
    box(c,x-2,y+6,5,1,mixColor(rim,'#000000',.25));
  }
  // Höhere Bürowand: Lüftungsrohr unter der Decke, Uhr über der Pinnwand, kleines Bild über der Teeküche.
  function officeUpperWall(c){
    const ceil=6-TOP;
    if(TOP>=24){
      const y=ceil+5;
      for(let x=30;x<W;x+=96)box(c,x,ceil,1,5,'#4f4057');
      box(c,0,y,W,7,'#5f4f67');box(c,0,y,W,1,'#8b7790');box(c,0,y+6,W,1,'#493b51');
      for(let x=18;x<W;x+=48)box(c,x,y+1,1,5,'#4f4158');
    }
    const free=y0=>Math.round((ceil+(TOP>=24?12:0)+y0)/2);
    wallClock(c,372,free(21),'#4b3b50','#d8c6ad');
    if(TOP>=28){
      const y=free(18)-8;
      box(c,9,y,24,17,'#4b3b50');box(c,11,y+2,20,13,'#a77f70');
      box(c,13,y+4,16,9,'#7c86a2');poly(c,[[13,y+13],[19,y+7],[23,y+10],[25,y+8],[29,y+12],[29,y+13]],'#5d6a7e');
      box(c,25,y+5,2,2,'#e8d3a8');
    }
  }
  function office(c){
    box(c,0,-TOP,W,99+TOP,'#75637d');box(c,0,67,W,30,'#69566e');
    for(let x=4;x<W;x+=40){box(c,x,70,1,24,'#59485f');box(c,x+1,70,1,24,'#786278');}
    windowView(c,65,17,118,44);windowView(c,204,17,120,44);
    box(c,350,21,45,34,'#4b3b50');box(c,353,24,39,28,'#a77f70');
    [[358,29,12,10],[376,38,12,12]].forEach(([x,y,w,h])=>{box(c,x,y,w,h,'#b99c84');box(c,x+w/2,y,1,1,ink);});
    box(c,422,18,44,76,'#493749');for(let y of [37,56,75]){books(c,427,y,34,y);box(c,422,y,44,3,'#a17261');}
    box(c,0,67,48,28,'#9d7269');for(let x=2;x<45;x+=15){box(c,x,70,12,21,'#89625f');box(c,x+8,73,2,3,'#caa284');}
    box(c,0,64,50,3,'#bf907a');box(c,8,44,21,21,ink);box(c,9,45,18,4,'#92a1a6');
    box(c,9,49,18,13,'#6d6d7e');box(c,11,51,11,8,'#343246');box(c,22,46,2,2,'#a1cfac');
    box(c,14,56,6,4,'#e4b589');box(c,20,56,2,2,'#c79e83');box(c,10,61,16,2,'#a3a0a0');
    box(c,34,59,5,6,'#ead1a7');box(c,39,60,2,3,'#d3ac93');books(c,8,32,19,82);box(c,6,32,39,3,'#b48473');
    if(TOP>=20)officeUpperWall(c);
    box(c,0,-TOP,W,4,'#483b53');box(c,0,4-TOP,W,2,'#9c8190');
    plant(c,463,98);floor(c,99);lamp(c,188,18,TOP);lamp(c,339,17,TOP);
  }
  function library(c){
    box(c,0,-TOP,W,99+TOP,'#6e5861');floor(c,99,true);
    // Höher: die Regale reichen weiter bis unter die Decke, mit weiteren Böden im gleichen Abstand.
    const extra=Math.floor((TOP+3)/19), shelves=[33,52,71,90];
    for(let k=1;k<=extra;k++)shelves.unshift(33-19*k);
    for(const [x,w] of [[3,83],[98,75],[304,72],[389,88]]){
      box(c,x,12-TOP,w,82+TOP,'#493747');box(c,x+3,15-TOP,w-6,75+TOP,'#59434a');
      for(let y of shelves){books(c,x+5,y,w-10,x+y);box(c,x,y,w,3,'#9b705b');}
      box(c,x,11-TOP,w,4,'#b18769');
    }
    windowView(c,188,20,102,55);plant(c,470,99);
    if(TOP>=20){
      // Leiter an einer Messingstange, damit man an die hohen Böden kommt.
      const rail=11-TOP+7;
      box(c,98,rail,75,1,'#c49a6a');box(c,98,rail+1,75,1,'#5a3f45');
      for(const x of [101,169])box(c,x,rail-1,2,3,'#c49a6a');
      line(c,107,rail+1,102,98,'#6f4d48',2);line(c,121,rail+1,116,98,'#6f4d48',2);
      line(c,108,rail+1,103,98,'#a87563');line(c,122,rail+1,117,98,'#a87563');
      for(let y=rail+7;y<96;y+=7){const s=(y-rail)*5/(98-rail);box(c,Math.round(108-s),y,13,1,'#a87563');box(c,Math.round(108-s),y+1,13,1,'#5e4245');}
      box(c,101,98,4,1,'#3b2d3a');box(c,115,98,4,1,'#3b2d3a');
    }
    if(TOP>=26){
      // Zwei kleine Bildnisse über dem Fenster, links und rechts vom Lampenkabel.
      const y=Math.round((27-TOP)/2-11.5);
      for(const [x,coat,hair] of [[205,'#61717a','#3b2d3a'],[255,'#89585f','#5a3f45']]){
        box(c,x,y,19,23,'#b18769');box(c,x+1,y+1,17,21,'#7e5a4c');box(c,x+2,y+2,15,19,'#3f3340');
        oval(c,x+9,y+18,6,4,coat);box(c,x+3,y+19,13,2,coat);
        oval(c,x+9,y+10,3,4,'#c9a083');box(c,x+6,y+6,7,2,hair);box(c,x+6,y+8,1,3,hair);
      }
    }
    // Teppich: hintere Kante bleibt, vordere rückt mit der vorderen Reihe (gerade Kanten weitergeführt).
    const f=FRONT;
    poly(c,[[95,116],[385,116],[406+f*21/42,158+f],[74-f*21/42,158+f]],'#694951');
    poly(c,[[101,119],[379,119],[399+f*20/35,154+f],[82-f*19/35,154+f]],'#a87768');
    lamp(c,94,22,TOP);lamp(c,239,18,TOP);lamp(c,383,24,TOP);
  }
  function oval(c, x, y, rx, ry, color) {
    for (let dy = -ry; dy <= ry; dy++) {
      const span = Math.floor(rx * Math.sqrt(1 - (dy / ry) ** 2));
      box(c, x - span, y + dy, span * 2 + 1, 1, color);
    }
  }
  function planks(c,top,colors,seam,joint){
    for(let row=0,y=top;y<H;row++,y+=9){
      for(let x=row%2?-30:0;x<W;x+=63){
        box(c,x,y,63,9,colors[Math.floor(noise(x,row)*colors.length)]);
        box(c,x,y+8,63,1,seam);
        box(c,x+62,y,1,8,joint);
      }
    }
  }
  const catPanes=[[166,12,71,23],[241,12,77,23],[166,38,71,21],[241,38,77,21]];
  function clipPanes(c,panes){
    c.beginPath();
    for(const pane of panes)c.rect(...pane);
    c.clip();
  }
  function winterPine(c,x,y,h){
    box(c,x-1,y-5,3,6,'#566078');
    for(let tier=0;tier<3;tier++){
      const peak=y-h+tier*5, span=3+tier*3;
      poly(c,[[x,peak],[x+span,peak+9],[x-span,peak+9]],'#515e7b');
      poly(c,[[x,peak],[x+span-1,peak+7],[x+1,peak+6],[x-span+2,peak+7]],'#a9b9cb');
    }
  }
  function fireplace(c){
    // Der Kamin läuft bis an die Decke; weitere Ziegelreihen setzen den Verband nach oben fort.
    const up=Math.floor(TOP/6);
    box(c,22,4-TOP,70,74+TOP,'#4e3542');
    box(c,25,4-TOP,64,72+TOP,'#74504d');
    for(let y=7-up*6,row=-up;y<74;y+=6,row++){
      for(let x=25-mod(row,2)*8;x<89;x+=16){
        const left=Math.max(25,x+1), right=Math.min(89,x+15);
        box(c,left,y,right-left,5,['#855b55','#925d53','#795050'][Math.floor(noise(x,y)*3)]);
      }
    }
    box(c,18,34,78,5,'#4c3441');box(c,18,32,78,3,'#b07a60');
    box(c,33,48,47,28,'#4b343a');
    poly(c,[[37,74],[37,51],[43,45],[69,45],[76,51],[76,74]],'#292331');
    box(c,39,69,35,5,'#513439');
    box(c,41,71,30,2,'#914c40');
    box(c,16,75,82,6,'#5d474b');box(c,16,75,82,2,'#a46c55');
  }
  function catRoom(c) {
    box(c,0,-TOP,W,82+TOP,'#5f4b59');
    box(c,0,-TOP,W,5,'#453743');
    box(c,0,62,W,20,'#6e4c53');
    box(c,0,62,W,2,'#9c6a61');
    for(let x=6;x<W;x+=28)box(c,x,66,1,12,'#5d414e');
    box(c,0,79,W,3,'#503a46');
    planks(c,82,['#946858','#9f715c','#a97a61'],'#795450','#8a6053');
    box(c,152,8,176,57,'#513c4b');
    box(c,157,12,166,48,'#485775');
    box(c,157,34,166,25,'#536986');
    poly(c,[[157,44],[192,40],[222,46],[262,42],[280,45],[323,38],[323,60],[157,60]],'#7589a4');
    poly(c,[[157,54],[182,51],[212,53],[235,48],[262,51],[283,47],[301,51],[323,45],[323,60],[157,60]],'#a7bacb');
    for(const [x,y,h] of [[175,56,18],[191,54,22],[212,58,18],[286,57,20],[307,53,25]])winterPine(c,x,y,h);
    box(c,237,12,4,48,'#936b6c');
    box(c,157,35,166,3,'#936b6c');
    box(c,150,59,180,4,'#ad7669');
    for(const x of [147,318]){
      const left=x<200;
      poly(c,[[x,8],[x+18,8],[x+(left?14:4),35],[x+17,56],[x,56],[x+(left?3:10),36]],'#83536d');
      line(c,x+(left?6:14),10,x+7,34,'#a66580',2);
      line(c,x+7,36,x+10,55,'#9b6079',2);
      box(c,x+3,33,12,2,'#c1866e');
    }
    box(c,143,7,194,2,'#a87871');
    box(c,141,6,4,4,'#a87871');box(c,335,6,4,4,'#a87871');

    fireplace(c);
    plant(c,122,79);
    box(c,351,19,34,28,'#4e3b48');box(c,353,21,30,24,'#a97d75');
    sprite(c,364,29,['.o.o.o.','.......','..ooo..','.ooooo.','..ooo..'],{o:'#6a4f62'});

    box(c,426,36,7,46,'#8d655e');
    for(let y=43;y<81;y+=3)box(c,426,y,7,1,'#bc8b72');
    box(c,410,33,38,5,'#74566d');box(c,415,30,28,4,'#a67e95');
    box(c,414,57,35,4,'#78596e');box(c,418,55,27,3,'#9d748a');
    box(c,412,80,39,4,'#75566d');
    box(c,445,37,1,10,'#966c68');oval(c,445,48,2,2,'#a96f88');
    oval(c,394,77,11,5,'#805b60');oval(c,394,75,11,4,'#a07178');
    oval(c,394,74,7,2,'#be8d7f');
    if(TOP>=20){
      // Höhere Wand: Winterkranz über dem Fenster und Kletterstufen über dem Kratzbaum.
      const wx=240, wy=Math.round((11-TOP)/2);
      box(c,wx,5-TOP,1,wy-9-(5-TOP),'#8a6a6a');
      oval(c,wx,wy,9,9,'#3e5450');oval(c,wx,wy,8,8,'#536b60');oval(c,wx,wy,4,4,'#3e5450');oval(c,wx,wy,3,3,'#5f4b59');
      for(let i=0;i<14;i++){const a=i*Math.PI/7;box(c,Math.round(wx+Math.cos(a)*6),Math.round(wy+Math.sin(a)*6),1,1,i%2?'#7d957f':'#435a52');}
      for(const [dx,dy] of [[-6,-3],[4,-6],[6,1],[-3,6],[-7,3]])box(c,wx+dx,wy+dy,2,2,'#a9545e');
      sprite(c,wx-4,wy+6,['rr.rr','rrrrr','.r.r.','.r.r.'],{r:'#b1606a'});
      for(let k=0,y=12;y>=14-TOP;k++,y-=20){
        const x=k%2?394:418;
        box(c,x+3,y+4,2,5,'#5d414e');box(c,x+17,y+4,2,5,'#5d414e');box(c,x+3,y+4,16,1,'#5d414e');
        box(c,x,y,22,4,'#74566d');box(c,x+2,y-2,18,3,'#a67e95');box(c,x+2,y-2,18,1,'#b8919f');
      }
    }

    // Der große Teppich reicht wie früher bis an den unteren Rand: Vorderkante rückt um den
    // zusätzlichen Boden nach vorne, die Ecken bleiben, damit er nicht aus dem Bild läuft.
    const d=H-165;
    poly(c,[[31,88],[450,88],[475,157+d],[463,164+d],[18,164+d],[5,157+d]],'#6e536c');
    poly(c,[[36,90],[445,90],[466,155+d],[457,160+d],[23,160+d],[13,155+d]],'#bf9f9a');
    poly(c,[[40,93],[440,93],[459,154+d],[451,157+d],[28,157+d],[20,154+d]],'#a18098');
    for(let y=100;y<153+d;y+=12){
      for(let x=46+(y%4)*5;x<448;x+=17){
        if(noise(x,y)>.84)box(c,x,y,2,1,'#aa889d');
      }
    }
    for(const x of [231]){
      sprite(c,x,148+FRONT,['.o.o.o.','.......','..ooo..','.ooooo.','..ooo..'],{o:'#906f89'});
    }
  }
  function winterEffects(c,time,ownWeather=false){
    c.save();
    clipPanes(c,catPanes);
    if(!ownWeather)for(let i=0;i<25;i++){
      const x=159+mod(noise(i,31)*160+Math.sin(time*.5+i)*3+time*.75,160);
      const y=12+mod(noise(i,32)*48+time*(4+noise(i,33)*9),48);
      box(c,x,y,i%8===0?2:1,1,i%4===0?'#edf0ee':'#c2d0dc');
      if(i%8===0)box(c,x,y-1,1,3,'#dce5ed');
    }
    c.restore();
    const flicker=i=>Math.floor(noise(Math.floor(time*9),i)*6);
    oval(c,57,83,38,9,'#df85462b');
    oval(c,57,79,28,6,'#ef95523b');
    oval(c,56,68,18,5,'#b75b42');
    poly(c,[[42,69],[44,61],[48,59-flicker(3)],[50,63],[56,52-flicker(4)],
      [60,60],[66,57-flicker(5)],[70,66],[69,70]],'#e68b49');
    poly(c,[[47,69],[49,63],[52,65],[56,58-flicker(7)],[61,65],[64,61],[66,69]],'#ffd38a');
    box(c,43,70,25,2,'#8d4c3f');
    for(let i=0;i<2;i++){
      const rise=mod(time*(7+i)+i*3,18);
      box(c,49+i*4+Math.sin(rise*.4)*2,65-rise,1,1,i%2?'#ffa75f':'#ffd38a');
    }
  }
  const cafePanes=[[108,16,61,49],[173,16,62,49],[239,16,62,49],[305,16,62,49]];
  function cafePlant(c,x,y,height,variant){
    const pots=['#ad7460','#777d75','#b28a67'];
    const light=['#7c9a71','#729684','#91a779'];
    const leaves=variant%3;
    const sides=[-1,1,-1,1,1];
    line(c,x,y-7,x+1,y-height,'#507761');
    for(let i=0;i<sides.length;i++){
      const wy=y-height+3+i*(height-11)/5;
      const dx=sides[i]*(3+(i%3)*2);
      line(c,x,wy+3,x+dx,wy,'#58775e');
      oval(c,x+dx,wy,leaves===1?4:3,leaves===2?3:2,i%2?light[leaves]:'#547d66');
      box(c,x+dx-1,wy-1,2,1,'#9eb78a');
    }
    poly(c,[[x-6,y-7],[x+6,y-7],[x+4,y],[x-4,y]],pots[leaves]);
    box(c,x-7,y-8,14,2,'#c39c7d');
    box(c,x-3,y-5,1,3,'#ccb293');
  }
  function cafeRoom(c){
    box(c,0,-TOP,W,84+TOP,'#3d5356');
    box(c,0,-TOP,W,5,'#2e3b45');
    box(c,0,63,W,20,'#4c4e50');
    box(c,0,63,W,2,'#7c6959');
    for(let x=6;x<W;x+=34)box(c,x,68,1,13,'#3e444c');
    box(c,0,82,W,3,'#333541');
    planks(c,85,['#735956','#7f6058','#855f53'],'#55434a','#634b4b');
    // Lichtflecken am Boden: hinten gleich, vorne bis zur weiter vorne stehenden Reihe.
    const f2=Math.round(FRONT/2);
    oval(c,140,114+f2,132,36+f2,'#d7955614');
    oval(c,357,119+f2,118,32+f2,'#d7955614');

    box(c,104,11,267,59,'#293039');
    box(c,108,16,259,49,'#293851');
    box(c,108,34,259,17,'#35465e');
    for(let i=0;i<21;i++){
      const x=110+i*12, y=29+Math.floor(noise(i,91)*15);
      box(c,x,y,10,51-y,i%3?'#2b374e':'#313d54');
      if(i%4===1)box(c,x+4,y-3,2,4,'#3b4660');
      for(let row=y+3;row<48;row+=4){
        if(noise(i,row)>.67)box(c,x+2+(row%2)*3,row,2,1,'#9b8274');
      }
    }
    box(c,108,52,259,2,'#252b3d');
    box(c,108,54,259,1,'#586477');
    box(c,108,56,259,9,'#2b3648');
    for(let i=0;i<10;i++){
      const x=110+noise(i,39)*251, y=58+noise(i,45)*7;
      box(c,x,y,2+noise(i,40)*8,1,i%5?'#4b5d73':'#9a7d77');
    }
    for(const x of [169,235,301])box(c,x,15,4,51,'#493f47');
    box(c,103,65,270,4,'#98735f');
    box(c,104,69,268,2,'#423b42');

    box(c,12,40,77,43,'#4b3d45');
    box(c,15,42,70,36,'#866255');
    for(let x=21;x<81;x+=11)box(c,x,58,2,18,'#704f4c');
    box(c,11,53,79,5,'#b48668');
    box(c,13,57,74,2,'#62474a');
    box(c,21,36,33,17,'#3b3b48');box(c,23,38,29,6,'#ac9586');
    box(c,26,45,4,5,'#70616a');box(c,44,45,4,5,'#70616a');
    box(c,31,48,5,4,'#e8c5a1');box(c,39,48,4,4,'#cba280');
    for(const [x,y] of [[63,51],[71,51],[78,51]])box(c,x,y-5,5,6,'#bb9582');
    box(c,13,24,74,3,'#a98064');
    for(const [x,y,h,v] of [[19,24,18,1],[66,24,16,2],[7,86,25,2]]){
      cafePlant(c,x,y,h,v);
    }

    box(c,411,20,59,61,'#433e48');
    box(c,414,23,53,54,'#5d514e');
    for(const y of [37,57,78])box(c,408,y,64,4,'#9e785e');
    for(const [x,y,h,v] of [[419,37,19,2],[458,37,17,0],[425,57,15,1],
      [450,78,18,1],[474,88,28,1]]){
      cafePlant(c,x,y,h,v);
    }
    if(TOP>=22){
      // Höhere Wand: Kreidetafel mit Karte über der Theke, Uhr über dem Fenster.
      const by=Math.round((9-TOP)/2)-9;
      box(c,15,by,58,18,'#6e5148');box(c,15,by,58,1,'#93705c');box(c,17,by+2,54,14,'#283130');
      box(c,21,by+4,17,1,'#d6d0c2');
      sprite(c,46,by+3,['.s.s..','......','cccc..','c..cc.','cccc..','.cc...'],{s:'#8f9a93',c:'#d6d0c2'});
      for(let i=0;i<3;i++){box(c,21,by+8+i*3,12+(i*5)%9,1,'#9aa49c');box(c,59,by+8+i*3,7,1,'#c8b28d');}
      wallClock(c,304,Math.round((16-TOP)/2),'#262d33','#cbc2ae','#2a2b33');
    }
    for(const x of [99,235,373]){
      box(c,x,-TOP,1,8+TOP,'#403842');box(c,x-7,8,15,4,'#b58269');
      box(c,x-5,12,11,2,'#ffd395');box(c,x-3,14,7,1,'#ffe9bd');
    }
  }
  const trainTimes=[18,100,206,295];
  function eveningTrain(c,time){
    const cycle=mod(time,392);
    const trip=trainTimes.findIndex(start=>cycle>=start&&cycle<start+6.8);
    if(trip<0)return;
    const speed=[67,60,71,63][trip];
    const start=Math.round(107-128+(cycle-trainTimes[trip])*speed);
    c.save();
    if(trip%2){
      c.translate(475,0);
      c.scale(-1,1);
    }
    for(let car=0;car<4;car++){
      const x=start+car*32;
      box(c,x+1,49,29,7,'#685867');
      box(c,x+3,48,24,1,'#8b7277');
      if(car===3)box(c,x+28,51,3,4,'#907678');
      box(c,x+2,55,28,1,'#3a3949');
      for(let k=0;k<5;k++){
        box(c,x+3+k*5,50,3,2,k%2?'#ffcc88':'#ffe1a5');
        box(c,x+3+k*5,58+(k%2),3,1,'#c49a7c70');
      }
      if(car===3)box(c,x+30,53,2,1,'#ffe6aa');
    }
    c.restore();
  }
  function cafeEffects(c,time,ownWeather=false){
    c.save();
    clipPanes(c,cafePanes);
    eveningTrain(c,time);
    if(!ownWeather)for(let i=0;i<30;i++){
      const fall=mod(noise(i,51)*56+time*(31+noise(i,52)*25),56);
      const x=106+mod(noise(i,53)*265-fall*.38,265), y=12+fall;
      line(c,x,y,x-2,y+5,i%8?'#72869c75':'#9fafbcbd');
    }
    c.restore();
    cafePlant(c,137,72,16,1);
    cafePlant(c,340,73,15,1);
  }
  const scenes={office,library,cats:catRoom,cafe:cafeRoom,magic:c=>fantasyRoom(c,'magic','keep')};
  const roomEffects={cats:winterEffects,cafe:cafeEffects,magic:(c,t)=>fantasyAmbience(c,'magic','keep',t)};
  function background(theme){
    return surfaceFor(theme,c=>(scenes[theme]||office)(c));
  }
  const eveningRooms={
    office:{shade:'#22294172',lights:[[43,19,26],[188,15,26],[339,14,24],[412,25,27]]},
    library:{shade:'#39293872',lights:[[94,19,25],[239,15,27],[383,21,28]]},
    cats:{shade:'#29233d62',lights:[[56,77,45]]},
    cafe:{shade:'#30283b64',lights:[[99,14,25],[235,14,25],[373,14,25]]},
    magic:{shade:'#2e234739',lights:[[50,48,35],[245,30,43],[430,46,35]]}
  };
  // Tageszeit und Wetter (atmo.js): Fensterflächen, Grundzustand und Lichtquellen je Welt.
  // Ohne Auswahl bleibt alles exakt wie gezeichnet.
  const NIGHT={time:'abend',weather:'sonne'};
  let magicPaneRows=null;
  const magicPanes=()=>magicPaneRows||(magicPaneRows=Array.from({length:62},(_,j)=>{
    const y=13+j, cut=y<21?Math.round((21-y)*13/8):0;
    return [183+cut,y,114-cut*2,1];
  }));
  function windowBars(c,panes){
    for(const [x,y,w,h] of panes){
      for(let i=1;i<3;i++)box(c,x+Math.round(i*w/3)-1,y,3,h,'#3b344d');
      box(c,x,y+Math.floor(h*.30),w,2,'#43374f');
    }
  }
  const classicSkies={
    office:{beams:[[65,61,118],[204,61,120]],floor:[99,150],baked:NIGHT,panes:()=>[[65,17,118,44],[204,17,120,44]],top:17,bottom:61,sun:[292,27],scenery:'city',
      redraw(c){windowBars(c,this.panes());lamp(c,188,18,TOP);}},
    library:{beams:[[188,75,102]],floor:[99,152],baked:NIGHT,panes:()=>[[188,20,102,55]],top:20,bottom:75,sun:[262,32],scenery:'city',
      redraw(c){windowBars(c,this.panes());}},
    cats:{beams:[[166,60,152]],floor:[84,150],baked:{time:'abend',weather:'schnee'},panes:()=>catPanes,top:12,bottom:60,sun:[292,22],scenery:'hills'},
    cafe:{beams:[[108,65,259]],floor:[86,150],baked:{time:'abend',weather:'regen'},panes:()=>cafePanes,top:16,bottom:65,sun:[338,26],scenery:'street'},
    magic:{beams:[[183,75,114]],floor:[92,152],baked:NIGHT,panes:magicPanes,top:13,bottom:75,sun:[285,24],scenery:'castle',alwaysPaint:true,
      redraw(c,s,time){
        const p=fantasyPalettes.keep;
        for(let i=1;i<=2;i++)box(c,178+124*i/3,15,2,60,p.beam);
        box(c,182,72,116,2,p.wood);
        oval(c,240,38,28,27,p.beam);oval(c,240,38,25,24,p.trim);
        const inner=[];for(let dy=-21;dy<=21;dy++){const span=Math.floor(22*Math.sqrt(1-(dy/21)**2));inner.push([240-span,38+dy,span*2+1,1]);}
        // Das runde Fenster rahmt das Schloss in der Ferne.
        window.PixelAtmo.paintSky(c,inner,s,time,{top:this.top,bottom:this.bottom,sun:[-99,-99]});
        window.PixelAtmo.scenery(c,inner,'castle',s,time,[0,this.top,W,this.bottom-this.top]);
      }}
  };
  function classicWeather(theme){
    const sky=classicSkies[theme], atmo=window.PixelAtmo;
    if(!sky||!atmo)return null;
    const state=atmo.resolve(sky.baked), changed=!atmo.same(state,sky.baked);
    return changed||sky.alwaysPaint?{sky,state,atmo,changed}:null;
  }
  function paintClassicWindows(c,{sky,state,atmo},time){
    const panes=sky.panes(), area=[0,sky.top,W,sky.bottom-sky.top];
    atmo.paintSky(c,panes,state,time,sky);
    atmo.scenery(c,panes,sky.scenery,state,time,area);
    atmo.precip(c,panes,state,time,area);
    sky.redraw?.(c,state,time);
  }
  function eveningGlow(c,x,y,width,height){
    oval(c,x,y,width,height,'#e89a531d');
    oval(c,x,y,Math.round(width*.7),Math.round(height*.65),'#ffb96a23');
    oval(c,x,y,Math.round(width*.4),Math.round(height*.36),'#ffd28c24');
  }
  function eveningBackdrop(theme){
    return surfaceFor('dusk-'+theme,c=>{
    c.drawImage(background(theme),0,-TOP);
    const room=eveningRooms[theme]||eveningRooms.office;
    box(c,0,-TOP,W,H+TOP,room.shade);
    box(c,0,-TOP,W,5,'#191a2e50');
    box(c,0,H-9,W,9,'#251b3440');
    if(theme==='office'){
      // A small shelf of imaginary games and a radio, silhouetted against the night.
      box(c,351,62,52,3,'#483446');box(c,352,62,50,1,'#8b5d53');
      for(const [x,color] of [[355,'#9d665a'],[363,'#566b79'],[371,'#737350']]){
        box(c,x,53,7,9,'#302839');box(c,x+1,54,5,6,color);box(c,x+2,54,3,1,'#bc8f77');
      }
      box(c,383,54,17,8,'#322d3f');
      box(c,387,55,9,2,'#75626a');
      box(c,385,58,3,3,'#54495b');box(c,395,58,3,3,'#54495b');
      box(c,390,58,3,1,'#b78767');
    }else if(theme==='library'){
      for(const x of [1,91,181,297,381,478]){
        box(c,x,6-TOP,2,83+TOP,'#3b2d3a');
        box(c,x+2,8-TOP,1,76+TOP,'#9b6f5845');
      }
      box(c,0,6-TOP,W,2,'#554052');
      const f=FRONT, wide=Math.round(f/2);
      poly(c,[[91,117],[390,117],[407+f/2,153+f],[73-f/2,153+f]],'#5f2f4d37');
      line(c,99,120,382,120,'#c5926c55');
      line(c,82-wide,151+f,398+wide,151+f,'#c5926c55');
    }else if(theme==='cafe'){
      for(let y=16;y<55;y+=5){
        for(let x=375+(y%2)*4;x<410;x+=9)box(c,x,y,8,4,'#81524a34');
      }
      box(c,379,22,26,18,'#392d3a');
      box(c,380,23,24,16,'#94644b');box(c,382,25,20,12,'#372f35');
      sprite(c,388,28,['...s.s...','...s.....','.cccccc..','.c...c.c.','.cccccc..','cccccccc.'],
        {s:'#c6986f',c:'#deb383'});
    }else if(theme==='cats'){
      box(c,14,88,451,2,'#cf94673c');
      for(const [x,y] of [[113,101],[228,137],[337,100],[412,139]]){
        sprite(c,x,y>130?y+FRONT:y,['.a.','aaa','.a.'],{a:'#dfad9a43'});
      }
    }
    for(const [x,y,width] of room.lights)eveningGlow(c,x,y,width,theme==='cats'?19:13);
    });
  }
  function classicEveningBackdrop(theme){
    return surfaceFor('classic-evening-'+theme,c=>{
      c.drawImage(background(theme),0,-TOP);
      const room=eveningRooms[theme]||eveningRooms.office;
      // Keep the original room, furniture and figures; borrow only the
      // dusk palette and localized warm light from Abendlicht.
      box(c,0,-TOP,W,H+TOP,room.shade.slice(0,7)+'35');
      box(c,0,-TOP,W,5,'#191a2e30');
      for(const [x,y,width] of room.lights)eveningGlow(c,x,y,width,theme==='cats'?19:13);
    });
  }
  const fantasyPalettes={
    keep:{
      wall:'#39313e',brick:['#493c47','#443742','#51404a','#3e3440'],grout:'#2c2632',rim:'#66505a',
      floor:['#5e4848','#62494a','#59444a','#694f4b'],floorEdge:'#362b36',floorLight:'#8c6153',
      wood:'#523747',beam:'#362735',woodLight:'#986653',frame:'#6d4d4e',cloth:'#713e48',trim:'#c58a55',
      sky:'#282940',mid:'#435068',far:'#35374e',leaf:'#45524e',leafLight:'#6c7158',lamp:'#ffbc66',
      shelf:'#3c2d37',paper:'#d7a572',metal:'#a48678'
    },
    grove:{
      wall:'#7b7467',brick:['#898273','#817967','#91836e','#827c70'],grout:'#665d59',rim:'#ae9777',
      floor:['#796457','#806c5b','#886f5b','#756457'],floorEdge:'#514843',floorLight:'#aa8b6d',
      wood:'#665446',beam:'#494842',woodLight:'#ba9870',frame:'#8b7256',cloth:'#666d55',trim:'#d0aa69',
      sky:'#536e69',mid:'#768578',far:'#61786e',leaf:'#687f63',leafLight:'#a0a47a',lamp:'#ffcf8b',
      shelf:'#4c493f',paper:'#e1c9a0',metal:'#9c9482'
    }
  };
  const fantasyStyle=variant=>Object.hasOwn(fantasyPalettes,variant);
  function fantasyArch(c,x,y,w,h,p){
    const lip=Math.min(13,Math.round(w/6));
    const shape=(n,color)=>poly(c,[[x+n,y+h-n],[x+n,y+lip],[x+lip+n,y+n],
      [x+w-lip-n,y+n],[x+w-n,y+lip],[x+w-n,y+h-n]],color);
    shape(0,p.beam);shape(2,p.frame);shape(5,p.sky);
    const skyTop=y+8, skyBottom=y+h-5;
    box(c,x+6,skyBottom-12,w-12,11,p.far);
    for(let i=0;i<Math.floor(w/9);i++){
      const px=x+8+i*9, py=skyBottom-8-Math.floor(noise(i,x)*13);
      if(p===fantasyPalettes.grove){
        line(c,px+2,skyBottom,px+1,py,p.far,2);
        oval(c,px,py+3,3,6,i%2?p.mid:p.leaf);
        if(i%2)box(c,px,py+2,3,1,p.leafLight);
      }else{
        box(c,px,py,7,skyBottom-py,p.mid);
        if(i%3)box(c,px+2,py+4,2,2,'#c38e626e');
      }
      if(i%2&&skyTop+Math.floor(noise(i,y)*15)<py-1)box(c,px+2,skyTop+Math.floor(noise(i,y)*15),1,1,'#efd0a4a0');
    }
    for(let i=1;i<=2;i++)box(c,x+w*i/3,y+7,2,h-12,p.beam);
    box(c,x+4,y+h-8,w-8,2,p.wood);
    box(c,x-3,y+h-3,w+6,3,p.beam);box(c,x-2,y+h-4,w+4,1,p.woodLight);
  }
  function fantasyLantern(c,x,y,p,torch=false){
    eveningGlow(c,x,y+3,torch?29:24,torch?19:17);
    if(torch){
      box(c,x-2,y+4,4,14,p.beam);box(c,x-1,y+4,2,10,p.trim);
      sprite(c,x-4,y-8,['...r.....','...ra....','..raa....','..raar...','.raarar..','.raaaarr.','raaaarar.','raaaarar.','.raaaarr.','..rrrrr..'],
        {r:'#cb6745',a:p.lamp});
      box(c,x-2,y-1,4,5,'#ffe2a2');
    }else{
      box(c,x,y-14,1,8,p.beam);box(c,x-4,y-6,9,2,p.beam);
      box(c,x-5,y-4,11,11,p.beam);box(c,x-3,y-3,7,9,p.lamp);
      box(c,x-1,y-2,3,7,'#ffe5ad');box(c,x-4,y+6,9,2,p.wood);
    }
  }
  function fantasyShelf(c,x,y,w,h,p,items){
    box(c,x-2,y-2,w+4,h+4,p.beam);
    box(c,x,y,w,h,p.shelf);
    for(let row=0;row<2;row++){
      const bottom=y+(row+1)*h/2;
      if(items==='books')books(c,x+4,bottom-2,w-8,x+row);
      else{
        for(let a=x+9,i=0;a<x+w-5;a+=18,i++){
          const color=[p.trim,p.leafLight,p.paper,p.mid][(i+row)%4];
          const height=5+Math.floor(noise(a,y)*6);
          box(c,a-2,bottom-height-1,7,height,p.beam);
          box(c,a-1,bottom-height,5,height-1,color);
          box(c,a,bottom-height-3,3,3,p.metal);
          box(c,a,bottom-height+1,1,3,'#ebe0b06b');
        }
      }
      box(c,x-3,bottom,w+6,3,p.wood);
      box(c,x-2,bottom,w+4,1,p.woodLight);
    }
  }
  // Höhere Wand der Magierwerkstatt: Wimpel über den Regalen und ein eiserner Kerzenleuchter.
  function keepUpperWall(c,p){
    const bh=Math.min(30,TOP-6);
    for(const [cx,mark] of [[62,['..a..','.aaa.','aaaaa','.aaa.','..a..']],[418,['.aa..','aa...','aa...','aa...','.aa..']]]){
      box(c,cx-13,8-TOP,27,2,p.wood);box(c,cx-14,8-TOP,2,3,p.woodLight);box(c,cx+13,8-TOP,2,3,p.woodLight);
      const top=10-TOP, tip=top+bh;
      poly(c,[[cx-9,top],[cx+10,top],[cx+10,tip],[cx,tip-6],[cx-9,tip]],p.beam);
      poly(c,[[cx-8,top],[cx+9,top],[cx+9,tip-2],[cx,tip-7],[cx-8,tip-2]],p.cloth);
      box(c,cx-8,top+2,17,1,p.trim);
      sprite(c,cx-2,top+Math.round(bh/2)-5,mark,{a:p.trim});
    }
    const cx=240, cy=Math.round((14-TOP)/2)+4;
    for(let y=6-TOP;y<cy-7;y++)box(c,cx,y,1,1,(y&1)?p.metal:p.beam);
    line(c,cx,cy-7,cx-10,cy-1,p.beam);line(c,cx,cy-7,cx+10,cy-1,p.beam);
    eveningGlow(c,cx,cy-5,26,9);
    box(c,cx-13,cy,27,2,p.beam);box(c,cx-13,cy,27,1,p.metal);
    box(c,cx-2,cy-2,5,5,p.beam);box(c,cx-1,cy+3,3,2,p.beam);
    for(const dx of [-11,-5,5,11]){
      box(c,cx+dx-1,cy-1,3,1,p.metal);box(c,cx+dx-1,cy-5,3,4,p.paper);
      box(c,cx+dx,cy-7,1,2,p.lamp);box(c,cx+dx,cy-8,1,1,'#ffe5ad');
    }
  }
  function fantasyRoom(c,theme,variant){
    const p=fantasyPalettes[variant];
    const grove=variant==='grove';
    box(c,0,-TOP,W,H+TOP,p.wall);
    if(grove){
      for(let y=9-7*Math.ceil(TOP/7);y<86;y+=7){
        box(c,0,y,W,5,p.brick[Math.floor(noise(y,2)*4)]);
        box(c,0,y+4,W,1,'#cabb8c32');
      }
      for(const x of [0,116,238,362,472]){
        const bend=x<240?17:-16;
        poly(c,[[x-5,88],[x-4,27],[x+bend-7,0],[x+bend+4,0],[x+5,28],[x+7,88]],p.beam);
        line(c,x+3,86,x+1,28,p.woodLight,2);
        line(c,x+1,28,x+bend,1,p.wood,3);
        if(TOP){poly(c,[[x+bend-7,1],[x+bend-7,-TOP],[x+bend+4,-TOP],[x+bend+4,1]],p.beam);line(c,x+bend+1,0,x+bend+1,-TOP,p.wood,2);}
      }
    }else{
      // Mauerwerk läuft nach oben weiter, im gleichen Verband (Reihen alle 10 Pixel).
      const up=Math.ceil(TOP/10);
      for(let y=8-up*10,row=-up;y<87;y+=10,row++){
        for(let x=mod(row,2)?-22:0;x<W;x+=43){
          box(c,x,y,42,9,p.brick[Math.floor(noise(x,row)*4)]);
          box(c,x,y,42,1,mixColor(p.brick[0],p.rim,.3));box(c,x+41,y+1,1,8,p.grout);
        }
      }
      for(const x of [0,115,239,365,470]){
        box(c,x,-TOP,9,85+TOP,p.beam);box(c,x+2,5-TOP,3,75+TOP,p.rim);
        box(c,x-2,7-TOP,13,3,p.wood);box(c,x-2,81,13,4,p.wood);
      }
    }
    box(c,0,-TOP,W,6,p.beam);
    box(c,0,85,W,5,p.beam);box(c,0,85,W,1,p.woodLight);
    for(let y=90,row=0;y<H;y+=grove?7:10,row++){
      const width=grove?64:42, height=grove?7:10;
      for(let x=row%2?-Math.round(width/2):0;x<W;x+=width){
        box(c,x,y,width,height,p.floor[Math.floor(noise(x,row+33)*4)]);
        box(c,x,y+height-1,width,1,p.floorEdge);box(c,x+width-1,y,1,height,p.floorEdge);
        if(noise(x,row)>.72)box(c,x+2,y+1,grove?16:8,1,mixColor(p.floor[0],p.floorLight,.5));
      }
    }
    if(theme==='office'){
      fantasyArch(c,61,13,108,59,p);fantasyArch(c,190,13,104,59,p);
      fantasyShelf(c,376,14,69,53,p,'tools');
      fantasyShelf(c,10,24,36,46,p,'tools');
      fantasyLantern(c,176,39,p,!grove);fantasyLantern(c,338,37,p,!grove);
    }else if(theme==='library'){
      for(const [x,w] of [[8,71],[91,87],[301,84],[398,73]])fantasyShelf(c,x,12,w,61,p,'books');
      fantasyArch(c,193,12,94,66,p);
      fantasyLantern(c,182,39,p,!grove);fantasyLantern(c,293,39,p,!grove);
    }else if(theme==='cats'){
      fantasyArch(c,155,8,169,58,p);
      fireplace(c);
      fantasyShelf(c,371,22,81,43,p,'tools');
      for(const [x,y] of [[122,82],[345,81],[455,83]])plant(c,x,y);
      eveningGlow(c,56,84,56,15);
    }else if(theme==='cafe'){
      fantasyArch(c,103,10,269,62,p);
      fantasyShelf(c,13,13,74,47,p,'tools');
      fantasyShelf(c,396,15,72,57,p,'tools');
      box(c,7,61,84,6,p.wood);box(c,6,60,86,2,p.woodLight);
      fantasyLantern(c,94,22,p,false);fantasyLantern(c,380,22,p,false);
    }else{
      fantasyShelf(c,14,13,111,61,p,'tools');
      fantasyShelf(c,355,13,111,61,p,'books');
      fantasyArch(c,178,8,124,72,p);
      oval(c,240,38,28,27,p.beam);oval(c,240,38,25,24,p.trim);oval(c,240,38,22,21,p.sky);
      const constellation=[[222,44],[232,24],[247,32],[257,48],[241,55]];
      for(let i=0;i<constellation.length-1;i++)line(c,...constellation[i],...constellation[i+1],p.mid);
      for(const [x,y] of constellation)sprite(c,x-2,y-2,['..a..','..a..','aaaaa','..a..','..a..'],{a:p.lamp});
      fantasyLantern(c,153,44,p,!grove);fantasyLantern(c,327,44,p,!grove);
      if(TOP>=22)keepUpperWall(c,p);
    }
    if(theme==='library'||theme==='cats'||theme==='magic'){
      const margin=theme==='cats'?23:68;
      // Teppich: hintere Kante bleibt, die vordere rückt mit der vorderen Reihe um FRONT (Kanten gerade weiter).
      const f=FRONT, a=f*14/63, b=f*13/58;
      poly(c,[[margin+14,93],[W-margin-14,93],[W-margin+a,156+f],[margin-a,156+f]],p.beam);
      poly(c,[[margin+17,95],[W-margin-17,95],[W-margin-4+b,153+f],[margin+4-b,153+f]],p.cloth);
      for(const [y,wide] of [[98,0],[149+f,Math.round(b)]]){
        line(c,margin+19-wide,y,W-margin-19+wide,y,p.trim);
        for(let x=margin+28;x<W-margin-20;x+=36)box(c,x,y+2,4,1,p.trim);
      }
    }
    if(grove){
      for(const [start,side] of [[0,1],[W-1,-1]]){
        for(let i=0;i<20;i++){
          const x=start+side*(3+noise(i,34)*100),y=5+noise(i,60)*13;
          oval(c,x,y,3+i%4,2,i%3?p.leaf:p.leafLight);
        }
      }
      for(const x of [97,350,473])plant(c,x,88);
    }
  }
  function fantasyBackdrop(theme,variant){
    return surfaceFor(variant+'-'+theme,c=>fantasyRoom(c,theme,variant));
  }
  function fantasyAmbience(c,theme,variant,time){
    if(theme==='cats'||theme==='cafe')roomEffects[theme](c,time);
    const grove=variant==='grove';
    const sources={
      office:[[176,39],[338,37]],library:[[182,39],[293,39]],cats:[[55,63]],
      cafe:[[94,22],[380,22]],magic:[[153,44],[240,38],[327,44]]
    }[theme]||[];
    for(const [x,y] of sources){
      const lift=Math.floor(mod(time*(grove?3:6)+x,15));
      const drift=Math.round(Math.sin(lift*.6+x)*3);
      box(c,x+drift,y-3-lift,1,1,grove?'#e8d3979a':'#ffb86fa9');
    }
  }
  function shadow(c,x,y,w) {
    box(c,x+3,y-1,w-6,3,'#3c2c4429');box(c,x,y,w,1,'#44304229');
  }
  function ease(value){
    const t=Math.max(0,Math.min(1,value));
    return t*t*(3-2*t);
  }
  const between=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  // Forward runs away from the sitter; positive across is the edge nearest the viewer.
  const tablePoint=(x,y,forward,across,lift=0)=>[x+forward-across*.54,y+across*.40-lift];
  const bookDepth=16;
  const pageWidth=10;
  function pagePoint(point,angle,forward,across){
    const corner=1-forward/bookDepth;
    const bend=angle+Math.sin(angle)*(.18+corner*.48)*(across/pageWidth);
    return point(forward,across*Math.cos(bend),.8+across*Math.sin(bend)*.88);
  }
  function readingPose(x,y,index,time,working){
    const point=(forward,across,lift)=>tablePoint(x+14,y-16,forward,across,lift);
    const period=14+(index%5)*1.25;
    const clock=time+noise(index+3,61)*period;
    const phase=working?mod(clock,period):period;
    const grip=.38, land=1.42, settle=1.88;
    const angle=Math.PI*ease((phase-grip)/(land-grip));
    const arms=phase<grip||phase>=settle?'read':phase<land?'turn':'lower';
    const spread=Math.floor(clock/period)+(phase>=land?1:0);
    return {point,angle:phase>grip&&phase<land?angle:null,spread,arms};
  }
  function openBook(c,{point,angle,spread}){
    const quad=(a,b,front,back,lift)=>[point(front,a,lift),point(back,a,lift),point(back,b,lift),point(front,b,lift)];
    poly(c,quad(-11,11,-1,bookDepth+1,-1),'#603e45');
    poly(c,quad(-10,10,0,bookDepth,0),'#b58d79');
    poly(c,quad(-10,0,0,bookDepth,1),'#e0bc8d');
    poly(c,quad(0,10,0,bookDepth,1),'#f2d8a8');
    line(c,...point(0,0,1),...point(bookDepth,0,1),'#a98670');
    for(let row=0;row<4;row++){
      const d=3+row*3;
      line(c,...point(d,-7,1),...point(d,-2-(row+spread)%3,1),'#b0957d');
      line(c,...point(d,2,1),...point(d,7-(row+spread)%3,1),'#bc9e81');
    }
    if(angle===null)return;
    const shadowAcross=Math.cos(angle)*pageWidth*.7;
    poly(c,quad(Math.min(-2,shadowAcross),Math.max(2,shadowAcross),1,bookDepth-1,1),'#6d4e453c');
    const fold=(forward,across)=>pagePoint(point,angle,forward,across);
    const shading=angle<Math.PI/2?['#cfad87','#edd0a3','#fff0cd']:['#d6ae89','#f1d2a8','#f8dfb7'];
    for(let strip=0;strip<3;strip++){
      const a=strip*pageWidth/3, b=(strip+1)*pageWidth/3;
      poly(c,[fold(0,a),fold(8,a),fold(bookDepth,a),fold(bookDepth,b),fold(8,b),fold(0,b)],shading[strip]);
    }
    line(c,...fold(0,pageWidth),...fold(8,pageWidth),'#e8c7a0');
    line(c,...fold(8,pageWidth),...fold(bookDepth,pageWidth),'#e8c7a0');
    if(angle<Math.PI*.62){
      for(const d of [4,8,12])line(c,...fold(d,3),...fold(d,7),'#c5a586');
    }
  }
  function libraryDesk(c,x,y,book,on,p){
    shadow(c,x+4,y+1,42);
    box(c,x+9,y-12,3,13,edge);box(c,x+10,y-12,1,12,'#a67865');
    box(c,x+42,y-12,3,13,edge);box(c,x+43,y-12,1,12,'#a67865');
    poly(c,[[x+6,y-11],[x+10,y-22],[x+45,y-22],[x+50,y-11]],p?.wood||'#a67560');
    box(c,x+6,y-11,44,2,p?.beam||'#684950');box(c,x+7,y-12,42,1,p?.woodLight||'#c59776');
    if(!on)return; // freie Plätze bleiben leer
    box(c,x+40,y-17,7,2,'#8a626b');
    box(c,x+39,y-19,8,2,'#d0af8c');
    box(c,x+40,y-21,7,2,'#739183');
    if(book)openBook(c,book);
    else{
      box(c,x+13,y-15,12,2,'#76535b');
      box(c,x+14,y-17,11,2,'#9e8a7c');
      box(c,x+13,y-19,12,2,'#906b71');
      box(c,x+15,y-19,8,1,'#a98583');
    }
    if(p)fantasyDeskLamp(c,x+43,y-20,on,p);
    else seatLamp(c,x+43,y-20,on);
  }
  function workstation(c,x,y,i,on,screenOn,p) {
    shadow(c,x+4,y+1,42);
    const a=x+6,dy=y-14;
    box(c,a+2,dy+3,3,12,edge);box(c,a+3,dy+3,1,11,'#a67865');
    box(c,a+37,dy+3,3,12,edge);box(c,a+38,dy+3,1,11,'#a67865');
    box(c,a,dy,43,4,p?.beam||edge);box(c,a,dy-1,43,2,p?.woodLight||'#d39879');box(c,a+1,dy+1,41,1,p?.wood||wood);
    if(!on)return; // freie Plätze bleiben leer
    // A squat CRT in a two-tone housing, with individual screen contents.
    const sx=a+12,sy=dy-19;
    box(c,sx+8,dy-5,4,3,'#5c5366');box(c,sx+5,dy-2,11,1,'#494357');
    box(c,sx+1,sy,19,1,ink);box(c,sx,sy+1,21,13,ink);box(c,sx+1,sy+14,19,1,ink);
    box(c,sx+1,sy+1,18,11,'#756e83');box(c,sx+2,sy+2,16,9,screenOn?'#383d59':'#312c3f');
    if(screenOn){
      const fg=['#8bbeb4','#a8b5d5','#c4a1ca','#84b4c2'][i%4];
      box(c,sx+3,sy+3,14,1,'#545a75');box(c,sx+4,sy+5,5+i%4,1,fg);
      box(c,sx+4,sy+7,2,1,'#cca0c0');box(c,sx+7,sy+7,6-i%3,1,fg);box(c,sx+4,sy+9,4,1,'#7a859d');
    }else box(c,sx+3,sy+3,9,1,'#443c50');
    box(c,sx+2,sy+12,16,1,'#9a8995');box(c,sx+17,sy+12,1,1,screenOn?'#b5cba2':'#685a6c');
    box(c,a+1,dy-2,11,1,'#655768');box(c,a+2,dy-3,9,1,'#bea9a7');
    if(p)fantasyDeskLamp(c,x+43,y-16,on,p);
    else seatLamp(c,x+43,y-16,on);
  }
  function fantasyDeskLamp(c,x,y,on,p){
    box(c,x-5,y,11,1,p.beam);
    box(c,x-2,y-12,5,2,p.beam);box(c,x-4,y-10,9,2,p.wood);
    box(c,x-4,y-8,9,7,p.beam);box(c,x-3,y-7,7,6,on?p.lamp:p.wood);
    if(on)box(c,x-1,y-6,3,5,'#ffe9b6');
    box(c,x+2,y-8,1,7,p.frame);
  }
  function magicDesk(c,x,y,p,on,working,time,index){
    shadow(c,x+2,y+1,43);
    box(c,x+9,y-13,3,14,p.beam);box(c,x+43,y-13,3,14,p.beam);
    box(c,x+10,y-12,1,11,p.woodLight);box(c,x+44,y-12,1,11,p.woodLight);
    poly(c,[[x+5,y-12],[x+10,y-21],[x+46,y-21],[x+49,y-12]],p.wood);
    box(c,x+5,y-12,44,3,p.beam);box(c,x+6,y-13,42,1,p.woodLight);
    if(!on)return; // freie Pulte bleiben leer
    box(c,x+11,y-17,18,3,p.beam);
    box(c,x+12,y-18,16,2,p.paper);
    if(on){
      line(c,x+15,y-17,x+25,y-17,p.trim);
      box(c,x+18,y-18,2,1,p.woodLight);
    }
    for(const [dx,height,color] of [[32,7,'#8e9d81'],[38,10,'#b8848d']]){
      box(c,x+dx,y-15-height,6,height,p.beam);
      box(c,x+dx+1,y-13-height,4,height-2,on?color:p.frame);
      box(c,x+dx+2,y-16-height,2,2,p.paper);
      if(on)box(c,x+dx+1,y-12-height,1,2,'#e4cab2');
    }
    fantasyDeskLamp(c,x+45,y-18,on,p);
    if(!working)return;
    const phase=mod(time*6+index,15);
    for(let i=0;i<3;i++){
      const rise=mod(phase+i*4.4,15);
      const dx=22+i*4+Math.sin(rise*.56+i)*3;
      const color=i%2?'#f5cc8b':'#b5b9a8';
      box(c,x+dx,y-21-rise,1,1,color);
      if(rise<5&&i===0){
        box(c,x+dx-1,y-20-rise,3,1,color);
        box(c,x+dx,y-19-rise,1,1,color);
      }
    }
  }
  const hairlines={
    smart:['....aaaaa....','..aahhhhaa...','.aahhhhhhaa..','.ahhhaaaaaaa.','.aaa.......a.'],
    bob:['...aaaaaaaa...','..ahhhhhhhha..','.ahhhhhhhhhha.','.ahhaaaaaahha.','.aha......aha.','..a........a..'],
    fringe:['...aaaaaaaa...','..ahhhhhhhha..','.ahhhhhhhhhha.','.aahaaaaaahaa.','.aa.a.a.a.aaa.','..a........a..'],
    straight:['...aaaaaaaaa..','..ahhhhhhhha..','.ahhhhaahhha..','.ahhaaa.aahha.','.aaa.......aa.','.aa.........a.'],
    waves:['..aaa..aaaa...','.ahhaaaahhha..','.ahhhhhhhhhha.','ahhhhaaaaahhaa','.ahha......aaa','aaah........aa'],
    pixie:['.....aaaaaa...','...aahhhhhha..','..ahhhhahhhaa.','.ahhhaaaa..aa.','..aa.......a..'],
    sidecut:['...aaaaaa....','..ahhhhhhaa..','.ahhhhhhhhha.','.aahhhhhhaaa.','.aaa.........','..a..........'],
    quiff:['.....aaaaaa..','...aahhhhha..','..ahhhhhhha..','.ahhhhaaaaaa.','.aaaa......a.'],
    shag:['..aaa..aaaa..','.ahhaaaahhaa.','ahhhhhhhhhhha','.aahhhaaaaaa.','..aha..a.a.a.'],
    crop:['.....aaaaa...','...aahhhaaa..','..aahhaaaa...','..aa......a..'],
    buzz:['....aaaaa....','..aaaaaaaaa..','..aa......a..'],
    crown:['...aaaaaaa...','..aahaahaha..','.ahaahaahaha.','.aaaaaaaaaaa.','..a.......a..']
  };
  const curlShapes=new Set(['afro','curl','curlyBob','shortCurl','puff']);
  function ageOf(value) {
    return Number.isInteger(value) ? Math.min(3,Math.max(0,value)) : 0;
  }
  function hairBack(c,x,y,shape,hair,light,accent){
    if(shape==='straight'||shape==='waves'||shape==='braids'){
      oval(c,x+6,y+5,7,10,hair);
      box(c,x,y+3,4,12,hair);box(c,x+11,y+4,3,9,hair);
      if(shape==='braids'){
        for(const dx of [0,11]){
          for(let dy=7;dy<16;dy+=3)box(c,x+dx,y+dy,3,2,light);
          box(c,x+dx,y+15,3,1,accent);
        }
      }else{
        line(c,x+1,y+5,x+2,y+13,light);
        box(c,x+12,y+7,1,5,light);
      }
    }else if(shape==='pony'){
      oval(c,x+1,y+1,5,5,hair);
      poly(c,[[x-2,y],[x+3,y+2],[x+1,y+8],[x-3,y+11],[x-5,y+9],[x-3,y+5]],hair);
      line(c,x-3,y+8,x,y+3,light);
      box(c,x+1,y+1,3,2,accent);
    }else if(curlShapes.has(shape)){
      const broad=shape==='afro'||shape==='curlyBob';
      oval(c,x+6,y+1,broad?9:7,broad?7:5,hair);
      if(broad){
        oval(c,x-1,y+3,3,4,hair);oval(c,x+13,y+3,3,4,hair);
      }
      if(shape==='puff')oval(c,x+4,y-7,5,5,hair);
    }else if(shape==='bun'||shape==='knot'||shape==='doubleBun'){
      oval(c,x+(shape==='knot'?4:2),y-5,shape==='knot'?4:3,3,hair);
      box(c,x+1,y-7,3,1,light);
      if(shape==='doubleBun'){
        oval(c,x+11,y-5,3,3,hair);
        box(c,x+10,y-7,3,1,light);
      }
    }else if(shape==='scarf'){
      oval(c,x+6,y+3,7,9,hair);
      poly(c,[[x-1,y+3],[x+6,y+6],[x+12,y+8],[x+13,y+14],[x-1,y+12]],hair);
      line(c,x+1,y+6,x+8,y+13,light);box(c,x+7,y+12,4,1,accent);
    }
  }
  function hairTop(c,x,y,shape,hair,light,accent){
    if(shape==='beanie'||shape==='cap'){
      oval(c,x+6,y-1,7,4,hair);
      box(c,x+2,y-4,8,2,light);
      box(c,x,y+1,shape==='cap'?16:13,2,hair);
      if(shape==='beanie')box(c,x+1,y+2,11,1,accent);
      else box(c,x+10,y+3,6,1,light);
    }else if(curlShapes.has(shape)){
      const offsets=shape==='shortCurl'?[[1,-2],[4,-3],[7,-3],[10,-2]]
        : [[-1,-2],[1,-5],[4,-6],[7,-5],[10,-5],[12,-2]];
      for(const [dx,dy] of offsets){
        oval(c,x+dx,y+dy,2,2,hair);
        box(c,x+dx-1,y+dy-1,2,1,light);
      }
    }else if(shape==='scarf'){
      sprite(c,x,y-3,['...aaaaaaa...','..ahhhhhhaa..','.ahhaaaaaaha.','.aaa......aa.','.aa........a.','.aa........a.'],
        {a:hair,h:light});
      box(c,x,y+2,2,8,hair);
    }else if(shape==='shaved'){
      box(c,x+2,y+2,2,3,light);
      box(c,x+3,y+1,3,1,light);
    }else{
      const mask=hairlines[shape]||(shape==='braids'||shape==='doubleBun'?hairlines.crown:hairlines.smart);
      sprite(c,x,y-3,mask,{a:hair,h:light});
    }
  }
  function faceDetail(c,x,y,style,blink,age,profile){
    const {dark,hair,accessory}=style;
    if(profile){
      box(c,x+11,y+5,2,3,ink);
      box(c,x+11,y+5,2,2,style.skin);
      box(c,x+10,y+8,2,1,dark);
      box(c,x+8,y+4,blink?2:1,1,ink);
    }else{
      box(c,x+10,y+5,2,2,dark);
      box(c,x+9,y+8,2,1,dark);
      box(c,x+6,y+4,blink?2:1,1,ink);
      box(c,x+9,y+4,blink?2:1,1,ink);
    }
    if(age>=2)box(c,x+5,y+6,1,1,dark);
    switch(accessory){
      case 'glasses':
        sprite(c,x+4,y+3,profile?['....ggggg','ggggg...g','....ggggg']:['ggg.ggg','g.ggg.g','ggg.ggg'],{g:'#4a4056'});
        break;
      case 'roundGlasses':
        sprite(c,x+4,y+3,profile?['.....ggg.','ggggg...g','.....ggg.']:['.gg.ggg','g..g..g','.gg.ggg'],{g:'#6f555b'});
        break;
      case 'earrings':
      case 'piercing':
        box(c,x+3,y+8,1,2,'#eec884');
        if(accessory==='earrings'&&!profile)box(c,x+10,y+9,1,1,'#eec884');
        break;
      case 'freckles':
        box(c,x+5,y+6,1,1,dark);box(c,x+7,y+6,1,1,dark);
        box(c,x+9,y+6,1,1,dark);
        break;
      case 'beard':
        box(c,x+5,y+8,6,2,age===3?'#b9abb3':hair);
        box(c,x+5,y+7,2,1,hair);
        break;
      case 'moustache':
        box(c,x+7,y+7,4,1,age===3?'#b9abb3':hair);
        break;
      case 'headphones':
        line(c,x+2,y+4,x+4,y-1,'#779fb7',2);
        box(c,x+1,y+4,3,5,'#52607f');box(c,x+1,y+5,2,3,'#a7bfcb');
        break;
    }
  }
  function head(c,x,y,style,blink=false,age=0,profile=false){
    const {skin,dark,hair,strand,shape,face,shirt}=style;
    const light=age===3?'#ded0ce':age===2?'#c3aeb3':strand;
    hairBack(c,x,y,shape,hair,light,shirt);
    if(face==='round'){
      oval(c,x+7,y+5,6,6,ink);
      oval(c,x+7,y+5,5,5,skin);
    }else if(face==='angular'){
      poly(c,[[x+2,y+1],[x+10,y],[x+13,y+5],[x+11,y+10],[x+4,y+11],[x+2,y+8]],ink);
      poly(c,[[x+3,y+2],[x+10,y+1],[x+12,y+5],[x+10,y+9],[x+4,y+10],[x+3,y+8]],skin);
    }else{
      oval(c,x+7,y+5,5,7,ink);
      oval(c,x+7,y+5,4,6,skin);
    }
    box(c,x+3,y+5,2,3,dark);
    box(c,x+2,y+6,2,2,skin);
    hairTop(c,x,y,shape,hair,light,shirt);
    faceDetail(c,x,y,style,blink,age,profile);
  }
  function body(c,x,y,style){
    const {skin,dark,shirt,shade,garment}=style;
    box(c,x+4,y-1,5,3,dark);
    box(c,x+2,y+1,10,1,ink);box(c,x+1,y+2,12,9,ink);box(c,x,y+5,13,6,ink);
    box(c,x+2,y+2,9,8,shirt);box(c,x+1,y+7,3,3,shade);box(c,x+2,y+10,10,1,shade);
    box(c,x+5,y+1,3,2,skin);
    switch(garment){
      case 'cardigan':
      case 'jacket':
        box(c,x+5,y+3,3,7,garment==='jacket'?'#d9c7ad':'#eee0c3');
        line(c,x+3,y+2,x+5,y+6,shade);line(c,x+10,y+2,x+7,y+6,shade);
        box(c,x+9,y+7,1,2,'#dac49d');
        break;
      case 'blouse':
        box(c,x+4,y+3,2,2,'#eee1c8');box(c,x+7,y+3,2,2,'#eee1c8');
        box(c,x+6,y+5,1,4,shade);box(c,x+1,y+8,2,2,'#ead9bf');
        break;
      case 'dress':
        poly(c,[[x+3,y+7],[x+10,y+7],[x+12,y+11],[x+1,y+11]],shade);
        box(c,x+3,y+7,7,1,'#e3c7ac');box(c,x+3,y+9,8,1,shirt);
        break;
      case 'hoodie':
        box(c,x+3,y+2,7,2,shade);
        box(c,x+4,y+4,1,3,'#d8c9ba');box(c,x+8,y+4,1,3,'#d8c9ba');
        box(c,x+4,y+8,6,2,shade);
        break;
      case 'overalls':
        box(c,x+4,y+2,1,7,'#d9c4a2');box(c,x+9,y+2,1,7,'#d9c4a2');
        box(c,x+4,y+6,6,4,shade);box(c,x+6,y+7,2,2,shirt);
        break;
      case 'vest':
        line(c,x+4,y+2,x+6,y+5,'#e8d6bd');line(c,x+8,y+2,x+6,y+5,'#e8d6bd');
        box(c,x+2,y+8,10,2,shade);
        break;
      default:
        box(c,x+2,y+4,8,1,shade);box(c,x+2,y+7,8,1,shade);
    }
  }
  const portraitBackdrops={
    arcade:['#e1d89d','#bbd1b3','#e6c3af','#c8c3df'],
    story:['#f2dfcd','#dbe7e0','#f1dce1','#e5dfef']
  };
  function portraitBackdrop(c,index,variant){
    box(c,0,0,26,26,portraitBackdrops[variant][index%4]);
    if(variant==='arcade'){
      box(c,0,20,26,6,'#342b4822');
      box(c,2,2,3,1,'#fffaf087');
      box(c,23,22,1,2,'#fffaf087');
    }else{
      oval(c,13,12,10,10,'#fff7e9a0');
      box(c,4,21,18,5,'#fff7e955');
    }
  }
  function trialPersonStyle(style,variant,age){
    const arcade=variant==='arcade';
    return {...style,
      hair:age===3?(arcade?'#a69bae':'#a9a0b1'):style.hair,
      strand:age>=2?'#e0d2dc':style.strand,
      shirt:arcade?style.shirt:style.shade,
      shade:arcade?style.shade:style.shirt,
      outline:arcade?'#29243e':'#695060'};
  }
  function trialHair(c,x,y,style,arcade){
    const {hair,strand,shape,outline}=style;
    if(shape==='shaved'||shape==='buzz'){
      box(c,x+2,y-1,11,shape==='buzz'?3:2,hair);
      if(shape==='buzz')box(c,x+4,y-1,6,1,strand);
      return;
    }
    const curls=curlShapes.has(shape);
    const hat=shape==='cap'||shape==='beanie';
    const scarf=shape==='scarf';
    const bun=['bun','knot','puff','doubleBun'].includes(shape);
    const long=['bob','curlyBob','straight','waves','braids','scarf'].includes(shape);
    if(bun){
      oval(c,x+3,y-3,3,3,hair);
      box(c,x+2,y-5,3,1,strand);
      if(shape==='doubleBun')oval(c,x+12,y-3,3,3,hair);
    }
    if(curls){
      oval(c,x+3,y-1,5,4,hair);
      oval(c,x+10,y-2,5,4,hair);
      box(c,x+1,y-2,5,2,strand);
    }else{
      poly(c,[[x-1,y+3],[x-1,y],[x+3,y-3],[x+11,y-3],[x+15,y],[x+15,y+3],
        [x+11,y+2],[x+6,y+1],[x+3,y+4],[x,y+5]],hair);
      box(c,x+3,y-2,7,arcade?1:2,strand);
    }
    if(long||curls){
      box(c,x-1,y+1,3,long?9:4,hair);
      if(shape==='braids'){
        box(c,x+1,y+8,3,5,hair);
        box(c,x+1,y+10,2,1,strand);
      }
      if(long)box(c,x+13,y+1,2,shape==='straight'||scarf?9:5,hair);
    }
    if(shape==='pony'){
      box(c,x-3,y+2,3,7,hair);
      box(c,x-3,y+4,2,1,strand);
    }
    if(hat){
      box(c,x,y+1,shape==='cap'?17:15,2,outline);
      box(c,x+1,y+1,14,1,strand);
    }else if(scarf)box(c,x,y+10,14,2,hair);
    else if(shape==='fringe')box(c,x+4,y+1,8,3,hair);
    else if(shape==='sidecut')box(c,x+2,y+2,3,3,strand);
    else if(shape==='quiff')box(c,x+7,y-4,5,2,hair);
  }
  function trialHumanHead(c,x,y,style,blink,profile,variant){
    const arcade=variant==='arcade';
    const {outline,skin,dark,hair,accessory}=style;
    if(arcade){
      sprite(c,x-1,y-1,[
        '....oooooooo....','...osssssssso...','..osssssssssso..','.osssssssssssso.',
        '.osssssssssssso.','.osssssssssssso.','osssssssssssssso','osssssssssssssso',
        '.odssssssssssdo.','.odssssssssssdo.','..odssssssssdo..','...oddddddddo...','....oooooooo....'
      ],{o:outline,s:skin,d:dark});
    }else{
      oval(c,x+7,y+5,8,7,dark);
      oval(c,x+7,y+4,7,6,skin);
      box(c,x+3,y+8,9,2,skin);
      box(c,x+2,y+7,2,2,dark);
      box(c,x+11,y+7,2,2,dark);
    }
    trialHair(c,x,y,style,arcade);
    const eyes=profile?[10]:[5,10];
    for(const eye of eyes)box(c,x+eye,y+5,blink?2:1,blink?1:2,outline);
    if(profile)box(c,x+13,y+6,2,2,skin);
    if(!arcade){
      box(c,x+3,y+7,2,1,'#d1898866');
      box(c,x+11,y+7,2,1,'#d1898866');
    }
    box(c,x+(profile?10:7),y+9,2,1,dark);
    if(accessory==='glasses'||accessory==='roundGlasses'){
      const glasses=profile?['ggggggg','....g.g','....ggg']:['gggg.gggg','g..ggg..g','gggg.gggg'];
      sprite(c,x+(profile?5:3),y+4,glasses,{g:outline});
    }else if(accessory==='beard'){
      box(c,x+4,y+9,8,2,hair);
      box(c,x+6,y+11,5,1,hair);
    }else if(accessory==='moustache')box(c,x+6,y+8,5,1,hair);
    else if(accessory==='earrings'||accessory==='piercing')box(c,x+2,y+8,1,2,'#f0cc82');
    else if(accessory==='freckles'){
      box(c,x+5,y+7,1,1,dark);
      box(c,x+10,y+7,1,1,dark);
    }else if(accessory==='headphones'){
      box(c,x,y+3,2,6,outline);
      box(c,x,y+4,3,3,'#84b7bd');
    }
  }
  function trialHumanBody(c,x,y,style,variant){
    const {outline,shirt,shade,skin,garment}=style;
    sprite(c,x-1,y,['....nnnn.....','...ssssss....','..sssssssso..','.sssssssssso.','.sssssssssso.',
      '.sssssssssso.','.sssssssssso.','.sssssssssso.','..ooooooooo..'],
    {n:skin,s:shirt,o:variant==='arcade'?outline:shade});
    if(['cardigan','vest','jacket','overalls'].includes(garment)){
      box(c,x+4,y+3,2,5,shade);
      box(c,x+8,y+3,1,5,shade);
    }else{
      box(c,x+4,y+2,5,1,shade);
      box(c,x+3,y+6,6,1,shade);
    }
  }
  const eveningPeople=Array.from({length:4},(_,age)=>people.map(style=>{
    const hair=age===3?'#a39aa7':mixColor(style.hair,'#4a2930',.24);
    const dark=mixColor(style.dark,'#693943',.17);
    return {...style,hair,
      strand:age>=2?'#c1aeb4':mixColor(style.strand,'#956052',.3),
      hairShade:mixColor(hair,'#291d2b',.46),
      skin:mixColor(style.skin,'#f2aa79',.09),
      skinLight:mixColor(style.skin,'#ffdfaf',.23),
      dark,
      blush:mixColor(dark,'#c57770',.32),
      shirt:mixColor(style.shirt,'#3e3649',.14),
      shade:mixColor(style.shade,'#352539',.3)
    };
  }));
  const eveningInk='#2b202c';
  function eveningHair(c,style){
    const {hair,strand,hairShade,shape}=style;
    const headwear=['cap','beanie','scarf'].includes(shape);
    const short=['shaved','buzz','crop'].includes(shape);
    const long=['straight','waves','braids','bob','curlyBob','scarf'].includes(shape);
    const curls=curlShapes.has(shape);
    if(short){
      poly(c,[[2,4],[3,-1],[9,-7],[22,-8],[29,-4],[31,2],[26,0],[20,-2],[11,-1],[6,5]],hairShade);
      if(shape!=='shaved')poly(c,[[5,1],[9,-5],[22,-6],[28,-3],[28,0],[21,-2],[12,-1]],hair);
      return;
    }
    if(curls){
      const radius=shape==='afro'?6:4;
      for(const [x,y] of [[2,-1],[7,-6],[13,-8],[20,-8],[27,-6],[31,-2]]){
        oval(c,x,y,radius+1,radius,eveningInk);
        oval(c,x,y-1,radius,radius-1,hair);
        box(c,x-2,y-3,3,1,strand);
      }
    }
    if(['bun','knot','doubleBun','puff','pony'].includes(shape)){
      const height=shape==='pony'?1:-9;
      oval(c,4,height,6,6,eveningInk);oval(c,4,height-1,4,4,hair);
      if(shape==='doubleBun'){
        oval(c,27,-8,6,6,eveningInk);oval(c,27,-9,4,4,hair);
      }
      box(c,2,height-3,4,2,strand);
    }
    if(long){
      poly(c,[[-1,1],[5,-2],[8,8],[6,17],[9,24],[5,29],[0,26],[-3,19]],eveningInk);
      poly(c,[[0,4],[4,1],[5,10],[4,18],[7,24],[4,26],[0,23]],hair);
      line(c,1,10,2,21,strand);
      if(['waves','braids','straight','scarf'].includes(shape)){
        poly(c,[[25,1],[32,2],[34,14],[36,23],[32,26],[29,24],[28,17]],eveningInk);
        poly(c,[[28,3],[31,4],[32,14],[34,22],[32,24],[30,20]],hair);
        if(shape==='braids')box(c,31,21,3,2,'#b67c66');
      }
    }
    const fringe=shape==='fringe'||shape==='shag';
    poly(c,[[-1,8],[-1,1],[3,-5],[9,-9],[22,-9],[29,-6],[33,-1],[33,4],
      [29,7],[24,5],[fringe?19:23,fringe?7:1],[14,3],[9,7],[5,6],[3,12]],eveningInk);
    poly(c,[[1,7],[1,0],[5,-5],[11,-8],[21,-8],[27,-5],[30,-2],[31,3],
      [28,5],[24,3],[fringe?19:23,fringe?5:0],[14,2],[8,5],[5,4],[3,9]],hair);
    poly(c,[[3,-1],[7,-5],[16,-7],[20,-6],[14,-4],[8,0],[5,0],[4,3]],strand);
    poly(c,[[4,4],[9,1],[13,-3],[23,-4],[27,-3],[29,0],[26,0],[23,-1],[15,1],[8,5]],hairShade);
    box(c,11,-5,4,1,strand);box(c,23,-5,3,1,strand);
    if(headwear){
      const hem=shape==='cap'?35:32;
      box(c,0,1,hem,3,eveningInk);
      box(c,2,1,hem-4,1,strand);
      if(shape==='beanie')box(c,2,-1,28,2,hairShade);
      if(shape==='scarf')box(c,4,24,22,3,hairShade);
    }else if(shape==='sidecut')box(c,1,2,4,5,hairShade);
    else if(shape==='quiff')box(c,14,-10,11,2,hair);
  }
  function eveningHumanFace(c,style,profile,blink,yawn,age){
    const {skin,skinLight,dark,hair,accessory,blush}=style;
    poly(c,[[0,0],[4,-5],[12,-8],[23,-8],[30,-3],[33,3],[33,13],[30,19],[24,25],
      [11,25],[5,21],[1,15]],eveningInk);
    poly(c,[[2,2],[6,-4],[14,-6],[23,-6],[29,-2],[31,4],[31,13],[29,18],
      [23,23],[12,23],[6,19],[3,14]],dark);
    poly(c,[[6,5],[10,0],[17,-3],[24,-2],[29,3],[30,13],[26,18],[21,21],
      [12,21],[8,18],[6,13]],skin);
    poly(c,[[10,5],[17,1],[24,0],[27,3],[25,6],[17,6],[12,8]],skinLight);
    eveningHair(c,style);
    box(c,3,10,4,6,skin);box(c,4,12,2,2,dark);
    const eyes=profile?[24]:[11,23];
    for(const e of eyes){
      line(c,e-2,7,e+2,7,hair);
      box(c,e-1,9,5,blink?1:4,eveningInk);
      if(!blink){
        box(c,e-1,10,1,3,'#f5e6cf');
        box(c,e+1,10,1,1,'#bd947e');
      }
    }
    box(c,profile?29:19,13,3,2,dark);
    box(c,profile?30:19,13,2,1,skinLight);
    box(c,profile?25:8,15,3,1,blush);
    if(!profile)box(c,26,15,3,1,blush);
    if(accessory==='beard'){
      poly(c,[[10,17],[15,19],[22,19],[29,16],[27,21],[22,24],[13,24],[9,21]],hair);
    }else if(accessory==='moustache')box(c,15,16,10,2,hair);
    if(yawn){
      box(c,profile?24:17,16,5,4,eveningInk);
      box(c,profile?25:18,19,3,1,'#b66d6e');
    }else{
      box(c,profile?25:17,18,4,1,dark);
      box(c,profile?26:18,19,3,1,skinLight);
    }
    if(accessory==='glasses'||accessory==='roundGlasses'){
      for(const e of eyes){
        line(c,e-4,8,e+5,8,eveningInk);
        line(c,e-4,8,e-4,14,eveningInk);
        line(c,e+5,8,e+5,14,eveningInk);
        line(c,e-3,14,e+4,14,eveningInk);
      }
      if(!profile)box(c,16,10,4,1,eveningInk);
    }else if(accessory==='earrings'||accessory==='piercing')box(c,5,15,2,3,'#e7ba7a');
    else if(accessory==='freckles'){
      for(const x of (profile?[24,27]:[11,14,24,27]))box(c,x,15,1,1,dark);
    }else if(accessory==='headphones'){
      line(c,3,10,6,0,'#6e858d',2);
      box(c,1,11,5,7,eveningInk);box(c,2,12,4,5,'#89aeb0');
    }
    if(age>=2)box(c,11,14,3,1,dark);
  }
  function eveningHumanTorso(c,style){
    const {shirt,shade,skin,dark,garment}=style;
    poly(c,[[1,17],[1,8],[5,4],[10,3],[12,0],[19,0],[21,3],[26,6],[28,11],[28,20],[1,20]],eveningInk);
    poly(c,[[3,19],[3,9],[7,5],[11,4],[14,6],[19,5],[23,5],[26,9],[26,19]],shirt);
    poly(c,[[3,10],[7,7],[8,16],[16,18],[26,15],[26,19],[3,19]],shade);
    box(c,12,0,7,4,dark);box(c,13,1,5,3,skin);
    if(['jacket','cardigan','hoodie','overalls','vest'].includes(garment)){
      line(c,8,6,12,11,shade,2);line(c,21,6,18,11,shade,2);
      box(c,15,10,1,9,eveningInk);box(c,13,12,1,1,'#e6c184');box(c,13,16,1,1,'#e6c184');
    }else{
      line(c,11,5,14,8,'#e9c3a080');line(c,19,5,17,8,'#e9c3a080');
      box(c,7,10,4,1,'#f4d7bd55');
    }
  }
  const fantasyOutfits={
    keep:[
      ['#637165','#414f47','#bd8c55','cowl'],['#8d574d','#593e44','#c59253','cap'],
      ['#506c79','#354858','#d39f5d','hood'],['#74724e','#494c39','#b8824b','hair'],
      ['#815d74','#513d58','#cf995d','wrap'],['#a27d4f','#6a533e','#a95f4d','cap'],
      ['#63596d','#41394d','#bf965f','hood'],['#647176','#464b5b','#c98868','hair']
    ],
    grove:[
      ['#8a7763','#645a51','#bb775d','bonnet'],['#7d8c75','#566b62','#c49668','point'],
      ['#9b826e','#776153','#ad674e','cowl'],['#829291','#596c70','#d2af80','wrap'],
      ['#a98072','#775f5e','#ccaa7d','hood'],['#aa9472','#7c705d','#8a9683','bonnet'],
      ['#8f7988','#685c69','#be9778','point'],['#b38b6b','#81695a','#aa7065','hair']
    ]
  };
  const fantasyPeople=Object.fromEntries(Object.entries(fantasyOutfits).map(([variant,clothes])=>[
    variant, Array.from({length:4},(_,age)=>people.map((p,i)=>{
      const [shirt,shade,trim,hat]=clothes[i%clothes.length];
      return {...p,shirt,shade,trim,hat,
        hair:age===3?'#beb3a2':p.hair,
        boots:variant==='keep'?'#4b3636':'#63564e',
        outline:variant==='keep'?'#2b2327':'#534943'
      };
    }))
  ]));
  function keepHead(c,x,y,style,blink,profile,yawn){
    const {outline,skin,dark,hair,shirt,shade,trim,hat,accessory}=style;
    const colors={o:outline,s:skin,d:dark,h:hair,k:shade,t:trim,p:shirt};
    const hats={
      hood:['....ooooo......','...opppppo.....','..opppppppo....','.opppppppppo...','.opppkkkkpkko..'],
      cowl:['....ooooo......','..oopppppoo....','.opppppppppoo..','.opppkkkkppko..','.opppkkkpppko..'],
      cap:['....oooooo.....','..ooppppppo....','..oppppppppo...','.oppppppttpoo..','.ookkkkkkkkkoo.'],
      wrap:['...ooooooo.....','..opppppppo....','.oppttpppppo...','.opppppppppo...','.opppkkkkkpo...'],
      hair:['....ooooo......','...ohhhhho.....','..ohhhhhhho....','.ohhhhhhhhhoo..','.ohhhhhhhooho..']
    };
    sprite(c,x-1,y-3,hats[hat],colors);
    sprite(c,x-1,y+2,[
      '.okkkssssssdo..','.oksssssssddo..','.odsssssssssdo.','..odsssssssso..','..oodssssddo...',
      '....oddddoo....','.....oopo......'
    ],colors);
    const eyes=profile?[9]:[5,10];
    for(const eye of eyes)box(c,x+eye,y+4,2,blink?1:2,outline);
    if(accessory==='glasses'||accessory==='roundGlasses'){
      for(const eye of eyes)line(c,x+eye-1,y+3,x+eye+2,y+3,outline);
      if(!profile)box(c,x+7,y+4,3,1,outline);
    }
    if(accessory==='beard'||accessory==='moustache')box(c,x+5,y+7,6,accessory==='beard'?2:1,hair);
    if(yawn)box(c,x+7,y+6,3,2,outline);
    if(hat==='hair')box(c,x+2,y+2,3,3,hair);
    else box(c,x+1,y+8,2,2,trim);
  }
  function keepTorso(c,x,y,s){
    sprite(c,x-2,y,[
      '...oooooooo....','..opptttppoo...','.oppttttpppko..','.oppkppppppko..','.opppkpppppko..',
      '.oppppkppppko..','.okktttttkkko..','..ottpttttto...','..opppkkpppo...','...oooooooo....'
    ],{o:s.outline,p:s.shirt,k:s.shade,t:s.trim});
    box(c,x+4,y+7,3,2,'#d9b476');
    box(c,x+5,y+7,1,1,s.outline);
  }
  function groveHead(c,s,blink,profile,yawn){
    const {outline,skin,dark,hair,shirt,shade,trim,hat,accessory}=s;
    if(hat==='point'){
      poly(c,[[0,14],[3,5],[11,-3],[22,-10],[24,-2],[27,5],[34,12],[31,16]],outline);
      poly(c,[[2,13],[6,6],[13,0],[21,-6],[23,2],[27,7],[31,12]],shirt);
      line(c,7,8,19,-3,trim);
    }else{
      oval(c,16,9,15,14,outline);
      oval(c,16,8,13,12,hat==='hair'?hair:shirt);
      if(hat==='bonnet'){
        oval(c,6,0,5,5,outline);oval(c,6,0,4,4,shirt);
        oval(c,25,0,5,5,outline);oval(c,25,0,4,4,shirt);
      }else if(hat==='hood'){
        line(c,6,0,15,-5,trim,2);line(c,15,-5,24,-2,trim,2);
      }
    }
    oval(c,17,15,11,9,dark);
    oval(c,17,14,10,8,skin);
    if(hat==='hair')poly(c,[[7,11],[8,4],[15,2],[25,5],[29,10],[24,9],[21,7],[14,8],[10,12]],hair);
    else if(hat==='wrap')box(c,7,7,21,2,trim);
    if(profile)box(c,26,15,2,3,skin);
    for(const eye of (profile?[22]:[12,21])){
      box(c,eye,14,2,blink?1:2,outline);
      if(accessory==='glasses'||accessory==='roundGlasses'){
        line(c,eye-2,12,eye+4,12,shade);
        box(c,eye-2,13,1,3,shade);box(c,eye+4,13,1,3,shade);
      }
    }
    box(c,profile?20:16,18,yawn?4:2,yawn?3:1,outline);
    box(c,8,16,3,1,'#cc907466');box(c,24,16,3,1,'#cc907466');
    if(accessory==='beard')poly(c,[[10,18],[14,20],[23,20],[26,17],[24,22],[18,24],[12,22]],hair);
    line(c,9,23,23,22,trim,3);
    poly(c,[[22,21],[27,21],[28,29],[23,27],[20,28]],trim);
    box(c,24,26,4,1,shade);
  }
  function groveTorso(c,s,sway){
    const {outline,shirt,shade,trim}=s;
    poly(c,[[2+sway,21],[4,7],[9,2],[19,0],[26,3],[31,10],[31-sway,20],[22,24],[9,23]],outline);
    poly(c,[[4+sway,20],[5,9],[10,4],[19,2],[25,5],[29,10],[29-sway,19],[21,22],[9,21]],shirt);
    poly(c,[[4+sway,20],[8,9],[12,11],[11,19],[22,20],[29-sway,17],[29-sway,19],[21,22],[9,21]],shade);
    line(c,15,5,17,19,shade);
    for(const y of [9,13,17])box(c,17,y,2,1,trim);
    for(const [x,y] of [[8,19],[11,20],[23,19],[26,18]])box(c,x,y,2,1,trim);
  }
  function fantasyBoots(c,x,y,s){
    box(c,x-1,y-6,12,4,s.outline);box(c,x,y-6,10,3,s.shade);
    box(c,x+1,y-4,5,5,s.boots);box(c,x+7,y-4,5,5,s.boots);
    box(c,x,y,6,2,s.outline);box(c,x+7,y,6,2,s.outline);
    box(c,x+3,y-2,2,1,s.trim);box(c,x+10,y-2,2,1,s.trim);
  }
  function fantasyArm(c,x,y,s,pose,variant){
    const [ex,ey,hx,hy]=armPoses[pose];
    line(c,x,y,x+ex,y+ey,s.outline,3);
    line(c,x+1,y,x+ex,y+ey,s.shirt,2);
    line(c,x+ex,y+ey,x+hx,y+hy,s.shade,2);
    box(c,x+hx,y+hy,variant==='keep'?3:2,2,s.skin);
    box(c,x+hx,y+hy-1,2,1,variant==='keep'?s.trim:s.shade);
    return [x+hx,y+hy];
  }
  // Fixed shoulder-relative pixel poses. Each frame bends a short arm
  // at the elbow. Props are staged within reach of the figure.
  const armPoses={
    rest:[4,4,7,4],
    read:[4,3,8,2],
    turn:[4,2,7,-1],
    lower:[4,3,8,0],
    type:[4,3,8,2],
    tap:[4,3,8,1],
    cup:[4,4,7,3],
    lift:[4,3,7,0],
    sip:[4,2,4,-2],
    stretchRise:[4,-2,6,-5],
    stretch:[5,-3,5,-8],
    stretchFarRise:[-4,-2,-5,-5],
    stretchFar:[-5,-3,-5,-8],
    yawnReady:[4,3,7,0],
    yawn:[5,0,4,-4]
  };
  function drawArm(c,x,y,style,pose){
    const [ex,ey,hx,hy]=armPoses[pose];
    line(c,x,y,x+ex,y+ey,style.shade,3);
    line(c,x+ex,y+ey,x+hx,y+hy,style.dark,2);
    box(c,x+hx,y+hy,2,2,style.skin);
    return [x+hx,y+hy];
  }
  function officeBreak(index,beat){
    const phase=mod(beat,17.4+(index%5)*1.3);
    if(phase>=2&&phase<3.36){
      const extended=phase>=2.28&&phase<3.05;
      return extended
        ? {arms:'stretch',farArm:'stretchFar',bodyLift:1,eyesClosed:true}
        : {arms:'stretchRise',farArm:'stretchFarRise'};
    }
    if(phase>=8.7&&phase<9.98){
      const yawn=phase>=8.94&&phase<9.72;
      return yawn
        ? {arms:'yawn',eyesClosed:true,yawn:true}
        : {arms:'yawnReady'};
    }
    return null;
  }
  function musicBreak(beat){
    const phase=mod(beat,6.4);
    const nod=(phase>.42&&phase<.64)||(phase>.96&&phase<1.18);
    return {music:true,headOffset:nod?1:0,note:phase>.25&&phase<1.48?phase-.25:null};
  }
  function drawMusic(c,x,y,note){
    sprite(c,x,y-3,['...dddd..','..dllll..','.dl.....d','dl.......','dl.......',
      'ddl......','dpl......','dpl......','ddl......'],{d:'#4d3d64',l:'#8378a0',p:'#e3b5df'});
    if(note!==null){
      const drift=Math.floor(note*4);
      sprite(c,x+15+Math.floor(drift/2),y-5-drift,['..n..','..nn.','..n.n','..n..','nnn..','nn...'],
        {n:drift<3?'#f0ccdf':'#cdb2d5'});
    }
  }
  function person(c,x,y,index,status,t,age,pose,theme,variant){
    const classic=variant==='classic';
    const dusk=variant==='dusk';
    const fantasy=fantasyStyle(variant);
    const style=fantasy?fantasyPeople[variant][age][index]
      :dusk?eveningPeople[age][index]:classic?people[index]:trialPersonStyle(people[index],variant,age);
    const moveArm=fantasy?fantasyArm:drawArm;
    const {leg,legLight}=style;
    const phase=noise(index+3,61)*15, beat=t+phase;
    const variation=index%10;
    const resting=status==='rest';
    const breakPose=resting
      ? theme==='library'?musicBreak(beat):theme==='office'||theme==='magic'?officeBreak(index,beat):null
      : null;
    const breath=mod(beat,5.1+variation*.11);
    const gesture=fantasy&&status==='work'&&mod(beat,5.2)<.36?-1:0;
    const bob=breakPose?.headOffset??(resting&&breath>3.4&&breath<4.6?-1:gesture);
    const blink=breakPose?.eyesClosed||mod(beat,resting?8.8+variation*.28:5.6+variation*.20)<.16;
    shadow(c,x-6,y,24);
    const lean=age>=2?age-1:0;
    const hy=y-28+lean;
    const torsoY=hy-(breakPose?.bodyLift??0);
    if(fantasy)fantasyBoots(c,x,y,style);
    else{
      box(c,x-2,y-9,11,4,leg);box(c,x+4,y-8,5,7,legLight);box(c,x+10,y-8,3,7,leg);
      box(c,x+4,y-2,7,2,ink);box(c,x+10,y-2,6,2,ink);box(c,x+5,y,6,1,'#b3978d');
    }
    if(breakPose?.farArm)moveArm(c,x-2,torsoY+12,style,breakPose.farArm,variant);
    if(variant==='keep')keepTorso(c,x-4,torsoY+10,style);
    else if(variant==='grove'){
      const sway=Math.round(Math.sin(beat*2.2));
      finePixels(c,x-5,torsoY+8,()=>groveTorso(c,style,sway));
    }else if(dusk)finePixels(c,x-4,torsoY+9,()=>eveningHumanTorso(c,style));
    else if(classic)body(c,x-4,torsoY+9,style);
    else trialHumanBody(c,x-4,torsoY+10,style,variant);
    const headX=x-5+lean;
    const headY=torsoY+bob-(age===1?1:0);
    if(variant==='keep')keepHead(c,headX,headY,style,blink,Boolean(pose),breakPose?.yawn);
    else if(variant==='grove')finePixels(c,headX-1,headY-4,()=>groveHead(c,style,blink,Boolean(pose),breakPose?.yawn));
    else if(dusk)finePixels(c,headX-1,headY-1,()=>eveningHumanFace(c,style,Boolean(pose),blink,breakPose?.yawn,age));
    else if(classic)head(c,headX,headY,style,blink,age,Boolean(pose));
    else trialHumanHead(c,headX,headY,style,blink,Boolean(pose),variant);
    if(breakPose?.music)drawMusic(c,headX,headY,breakPose.note);
    if(breakPose?.yawn&&!dusk&&!fantasy){
      box(c,headX+8,headY+7,3,2,'#482d43');
      box(c,headX+9,headY+9,2,1,'#482d43');
      box(c,headX+9,headY+8,1,1,'#d48b8b');
    }
    const rhythm=mod(beat,7.2+(index%4));
    const typing=status==='work'&&rhythm<1.44;
    const tapRate=variant==='grove'?5:8;
    const arms=pose?.arms??breakPose?.arms??(resting||status==='input'?'rest':typing&&Math.floor(rhythm*tapRate)%2?'tap':'type');
    const armX=x+(breakPose?.farArm?6:2);
    const hand=moveArm(c,armX,torsoY+12,style,arms,variant);
    if(pose?.cup)coffeeCup(c,hand[0]+1,hand[1]-4,t);
    return {x:x+2+lean,y:hy+3};
  }

  const catOutline='#573f49';
  const catCoats=[
    ['#e6a261','#bd784c','#ffe4bf'],['#77728a','#555264','#f3e9da'],
    ['#e5c6a0','#bd9b7a','#fff0d9'],['#ad8589','#795d75','#e9bec0'],
    ['#c5a088','#987567','#f7dfc9'],['#626479','#464959','#ded5ce'],
    ['#d8a778','#a67358','#f7d8b7'],['#b4aaa2','#897a80','#eee0cb'],
    ['#d08972','#986263','#ffdac0'],['#8a7785','#624f65','#eac8c4']
  ];
  const catPalettes={
    classic:{outline:catOutline,coats:catCoats},
    keep:{outline:'#2b2327',coats:[
      ['#bc874f','#885d43','#efc48b'],['#655e69','#47414a','#c9b497'],
      ['#ceac77','#9b785b','#efdab2'],['#976f79','#70505b','#e6b7a4'],
      ['#a38668','#765941','#dac69c'],['#534d58','#38313c','#c9b295'],
      ['#b49a67','#8a714d','#ead4aa'],['#a19b89','#767068','#eddbb2'],
      ['#b97956','#845943','#f2cc9f'],['#846e83','#654b69','#dbb5a4']
    ]},
    grove:{outline:'#544c46',coats:[
      ['#bd9674','#917159','#eddbb6'],['#888783','#605e60','#e3d6bc'],
      ['#d6c6a7','#ae9a7b','#f4e8cc'],['#b39899','#8f747b','#ecd6c7'],
      ['#ad927b','#826f5e','#e7d2a9'],['#6d6c70','#55535b','#dbd3b9'],
      ['#baa780','#9c8663','#e9dfbc'],['#b8b7a8','#8e958a','#eee4c7'],
      ['#b88774','#936c61','#ead0b2'],['#a294a2','#7b7184','#e3d4bd']
    ]},
    dusk:{outline:eveningInk,coats:[
      ['#c98353','#92513f','#f4d1a0'],['#555265','#393546','#e5c6a8'],
      ['#d6ae7e','#9c735b','#f2dfb5'],['#aa7b86','#765262','#e8bcc1'],
      ['#b1826c','#7f534f','#ebc5aa'],['#4e4858','#353044','#c3b6a7'],
      ['#b6926b','#806049','#f1d4a8'],['#94828b','#6b596a','#eac7b7'],
      ['#be735b','#8b4e4c','#f4c6a3'],['#8c7485','#5e4d63','#e4c4ad']
    ]},
    arcade:{outline:'#28263d',coats:[
      ['#f2a33e','#a95035','#ffedb1'],['#676482','#454260','#fcf1de'],
      ['#eab850','#975947','#fff2c2'],['#b984aa','#774666','#f9d8e4'],
      ['#d78d6e','#8d494f','#ffe2ad'],['#495a77','#36344d','#bcd9dc'],
      ['#d7af67','#94664b','#fff1cf'],['#9eacc5','#5c6083','#f4ebe2'],
      ['#e7806e','#9d4d54','#ffe1c3'],['#a98db0','#685677','#f8e4c8']
    ]},
    story:{outline:'#715666',coats:[
      ['#edb47a','#c48666','#fff1d0'],['#9e9ab0','#79718e','#f5ebe3'],
      ['#e7c9a1','#bc9a82','#fff3df'],['#cfa7b4','#a5708f','#f9e4eb'],
      ['#daa990','#b17b72','#fff0d5'],['#837e99','#625b77','#eee4f2'],
      ['#e5bd8d','#bd9972','#fff5dd'],['#bfc1cd','#9290a3','#ffefe8'],
      ['#dfa694','#b67a7e','#ffe7d6'],['#b1a0ba','#8a7598','#faf0e1']
    ]}
  };
  function fantasyCatFace(c,x,y,i,age,closed,tilt,variant){
    const {outline,coats}=catPalettes[variant];
    const [fur,shade,baseCream]=coats[i];
    const cream=age>=2?mixColor(baseCream,'#f9e8c6',.38):baseCream;
    const grove=variant==='grove';
    const sin=Math.sin(tilt),cos=Math.cos(tilt);
    const form=(points,color)=>poly(c,points.map(([px,py])=>[x+px*cos-py*sin,y+px*sin+py*cos]),color);
    const mark=(px,py,w,h,color)=>form([[px,py],[px+w,py],[px+w,py+h],[px,py+h]],color);
    if(grove){
      form([[-16,3],[-15,-8],[-13,-17],[-7,-13],[-4,-8],[4,-8],[11,-14],[14,-16],[16,-3],[18,3],
        [14,9],[6,13],[-8,12],[-14,7]],outline);
      form([[-14,3],[-13,-7],[-12,-14],[-5,-8],[-3,-6],[5,-6],[12,-13],[14,-4],[15,4],
        [12,8],[5,11],[-7,10],[-12,7]],fur);
      form([[-10,4],[-6,1],[-2,4],[2,3],[7,2],[12,4],[8,9],[0,10],[-8,8]],cream);
      form([[-11,-13],[-9,-9],[-11,-6]],'#bc8d82');
      form([[11,-11],[12,-13],[13,-6]],'#bc8d82');
      if(i%3===0){mark(-2,-6,3,3,shade);mark(-9,-4,4,1,shade);mark(7,-4,4,1,shade);}
      else if(i%3===1)form([[3,-6],[8,-9],[12,-5],[10,1],[6,1]],shade);
      for(const eye of [-7,6])mark(eye,-1,closed?4:2,closed?1:3,outline);
      mark(-1,4,3,2,'#9d756c');mark(0,6,1,2,outline);
    }else{
      form([[-8,3],[-8,-8],[-5,-8],[-3,-5],[3,-5],[5,-8],[8,-8],[8,3],[5,6],[-5,6]],outline);
      form([[-7,2],[-7,-6],[-5,-6],[-3,-4],[4,-4],[6,-6],[7,-6],[7,2],[4,5],[-4,5]],fur);
      mark(-6,-6,2,2,'#b57668');mark(5,-6,2,2,'#b57668');
      mark(-4,2,9,3,cream);
      if(i%3===0){mark(-1,-4,2,2,shade);mark(-5,-3,2,1,shade);}
      else if(i%3===1)mark(4,-3,3,2,shade);
      for(const eye of [-4,3]){
        mark(eye,-1,2,closed?1:2,outline);
        if(!closed)mark(eye,-1,1,1,'#e1b778');
      }
      mark(0,2,2,1,'#955a5e');
    }
  }
  function eveningCatFace(c,i,age,closed,tilt,portrait=false){
    const [fur,shade,baseCream]=catPalettes.dusk.coats[i];
    const cream=age>=2?mixColor(baseCream,'#fff0ce',.38):baseCream;
    const glint=portrait?mixColor(fur,'#ffe5ac',.3):mixColor(fur,'#ffddae',.21);
    const angle=portrait?-.10:tilt;
    const sin=Math.sin(angle),cos=Math.cos(angle);
    const shape=(points,color)=>poly(c,points.map(([x,y])=>[x*cos-y*sin,x*sin+y*cos]),color);
    const mark=(x,y,w,h,color)=>shape([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],color);
    shape([[-16,3],[-17,-11],[-15,-18],[-12,-19],[-9,-14],[-4,-11],[5,-11],[10,-16],
      [15,-20],[17,-16],[17,-5],[19,2],[16,8],[11,12],[0,14],[-11,11],[-16,7]],eveningInk);
    shape([[-14,2],[-15,-11],[-13,-16],[-9,-12],[-4,-9],[6,-9],[11,-15],
      [15,-17],[15,-5],[17,2],[14,7],[9,11],[-1,12],[-11,9],[-14,5]],fur);
    shape([[-14,-12],[-13,-16],[-8,-11],[-7,-8],[-13,-6]],'#bf777c');
    shape([[10,-10],[14,-16],[15,-13],[14,-7],[11,-5]],'#bf777c');
    shape([[-11,-6],[-4,-9],[6,-8],[9,-6],[2,-5],[-4,-4],[-9,-1]],glint);
    shape([[-13,2],[-8,5],[-2,6],[8,5],[13,1],[16,0],[15,6],[9,10],[-1,12],[-10,9]],shade);
    if(i%3===0){
      shape([[-3,-9],[1,-9],[2,-6],[1,-3],[-1,-4]],shade);
      mark(-11,-5,4,2,shade);mark(7,-5,4,2,shade);
      mark(-13,0,3,1,shade);mark(12,-1,3,1,shade);
    }else if(i%3===1){
      shape([[3,-8],[11,-9],[15,-4],[14,2],[8,4],[5,-1]],shade);
    }else{
      shape([[-2,-8],[1,-8],[3,-5],[2,1],[-1,5],[-4,1]],cream);
    }
    shape([[-10,6],[-6,3],[-2,4],[2,3],[5,4],[10,3],[13,6],[9,10],
      [2,11],[-4,10],[-10,8]],cream);
    const iris=i===1||i===5?'#d2a357':'#d6b880';
    for(const x of [-9,6]){
      if(closed){
        mark(x,-1,5,1,eveningInk);mark(x+4,-2,1,1,eveningInk);
      }else{
        mark(x,-3,5,5,eveningInk);
        mark(x+1,-2,2,3,iris);
        mark(x+1,-2,1,1,'#fff1c7');
      }
    }
    mark(-1,4,4,2,'#ac6672');mark(0,6,2,1,eveningInk);
    mark(-2,7,2,1,shade);mark(2,7,2,1,shade);
    mark(-14,5,5,1,cream);mark(10,4,6,1,cream);
  }
  function trialCatFace(c,x,y,i,age,closed,tilt,variant,scale=1){
    const {outline,coats}=catPalettes[variant];
    const [fur,shade,cream]=coats[i];
    const arcade=variant==='arcade';
    const sine=Math.sin(tilt)*scale,cos=Math.cos(tilt)*scale;
    const at=(dx,dy)=>[x+dx*cos-dy*sine,y+dx*sine+dy*cos];
    const shape=(points,color)=>poly(c,points.map(([dx,dy])=>at(dx,dy)),color);
    const rect=(dx,dy,w,h,color)=>shape([[dx,dy],[dx+w,dy],[dx+w,dy+h],[dx,dy+h]],color);
    if(arcade){
      shape([[-8,3],[-8,-9],[-5,-9],[-2,-5],[2,-5],[5,-9],[8,-9],[8,3],[5,6],[-5,6]],outline);
      shape([[-7,2],[-7,-7],[-5,-7],[-2,-4],[3,-4],[6,-7],[7,-7],[7,2],[4,5],[-5,5]],fur);
    }else{
      shape([[-9,2],[-8,-3],[-7,-10],[-2,-5],[2,-5],[7,-10],[8,-3],[9,2],
        [7,5],[3,7],[-4,7],[-8,5]],outline);
      shape([[-8,1],[-7,-3],[-6,-8],[-2,-4],[2,-4],[6,-8],[7,-3],[8,1],
        [6,5],[3,6],[-4,6],[-7,4]],fur);
    }
    const ear=arcade?'#e68191':'#e3a1ab';
    shape([[-7,-7],[-3,-4],[-6,-3]],ear);
    shape([[7,-7],[3,-4],[6,-3]],ear);
    const muzzle=age>=2?'#fff1e3':cream;
    if(arcade)rect(-5,2,10,3,muzzle);
    else shape([[-7,2],[-4,0],[4,0],[7,2],[6,4],[3,6],[-3,6],[-6,4]],muzzle);
    if(i%3===0){
      rect(-1,-4,2,2,shade);
      rect(-5,-3,2,1,shade);
      rect(3,-3,2,1,shade);
    }else if(i%3===1)shape([[0,-4],[6,-4],[7,-1],[4,1],[1,-1]],shade);
    else rect(-1,-4,2,4,muzzle);
    for(const eye of [-4,3]){
      rect(eye-(closed?1:0),-1,2,closed?1:2,outline);
      if(!closed&&!arcade)rect(eye,-1,1,1,'#fff5de');
    }
    rect(-1,2,2,1,'#ae677f');
    rect(0,3,1,1,outline);
    if(!arcade){
      rect(-6,2,2,1,ear);
      rect(4,2,2,1,ear);
    }
  }
  function catFace(c,x,y,i,age,eyesClosed) {
    const [fur,shade,cream]=catCoats[i];
    poly(c,[[x-10,y-1],[x-11,y-10],[x-9,y-11],[x-3,y-5]],catOutline);
    poly(c,[[x+3,y-5],[x+9,y-11],[x+11,y-10],[x+10,y-1]],catOutline);
    poly(c,[[x-9,y-4],[x-9,y-9],[x-5,y-5]],'#d79099');
    poly(c,[[x+5,y-5],[x+9,y-9],[x+9,y-4]],'#d79099');
    oval(c,x,y,10,7,catOutline);
    oval(c,x,y-1,9,6,fur);
    oval(c,x,y+3,6,3,age>=2?'#fff0df':cream);
    if(i%3===0){
      box(c,x-1,y-6,2,3,shade);box(c,x-5,y-5,1,2,shade);box(c,x+4,y-5,1,2,shade);
    }else if(i%3===1){
      box(c,x+3,y-5,4,4,shade);box(c,x+6,y-3,2,2,shade);
    }else{
      box(c,x-2,y-5,4,2,cream);box(c,x-1,y-3,2,3,cream);
    }
    if(eyesClosed){
      box(c,x-6,y,3,1,catOutline);box(c,x+3,y,3,1,catOutline);
    }else{
      box(c,x-5,y-1,2,3,catOutline);box(c,x+4,y-1,2,3,catOutline);
      box(c,x-5,y-1,1,1,'#fff3d9');box(c,x+4,y-1,1,1,'#fff3d9');
    }
    box(c,x,y+2,2,1,'#ba6f83');
    box(c,x-10,y+2,4,1,cream);box(c,x+7,y+2,4,1,cream);
    box(c,x-9,y+4,3,1,shade);box(c,x+7,y+4,3,1,shade);
  }
  function smallCatFace(c,x,y,i,age,closed,tilt){
    const [fur,shade,cream]=catCoats[i];
    const sine=Math.sin(tilt), cos=Math.cos(tilt);
    const at=(dx,dy)=>[x+dx*cos-dy*sine,y+dx*sine+dy*cos];
    const shape=(points,color)=>poly(c,points.map(point=>at(...point)),color);
    shape([[-7,1],[-8,-8],[-7,-9],[-2,-4],[2,-4],[7,-9],[8,-8],[7,1]],catOutline);
    shape([[-6,-2],[-6,-7],[-3,-4]],'#d79099');
    shape([[6,-2],[6,-7],[3,-4]],'#d79099');
    shape([[-7,-3],[-4,-6],[5,-6],[7,-3],[7,2],[4,5],[-4,5],[-7,2]],catOutline);
    shape([[-6,-3],[-4,-5],[4,-5],[6,-3],[6,2],[3,4],[-3,4],[-6,2]],fur);
    shape([[-4,1],[4,1],[5,2],[3,4],[-3,4],[-5,2]],age>=2?'#fff0df':cream);
    if(i%3===0){
      line(c,...at(0,-5),...at(0,-3),shade);
      box(c,...at(-3,-4),1,1,shade);
      box(c,...at(3,-4),1,1,shade);
    }else if(i%3===1){
      shape([[1,-5],[5,-5],[6,-3],[3,-2]],shade);
    }else{
      line(c,...at(-1,-5),...at(-1,-2),cream);
    }
    for(const dx of [-3,3]){
      if(closed)line(c,...at(dx-1,-1),...at(dx,-1),catOutline);
      else line(c,...at(dx,-2),...at(dx,-1),catOutline);
    }
    box(c,...at(0,1),1,1,'#ba6f83');
    line(c,...at(-7,1),...at(-5,1),cream);
    line(c,...at(5,1),...at(7,1),cream);
  }
  function catTail(c,x,y,shade,roll,amplitude,phase,outline){
    const points=[[x,y]];
    for(let i=1;i<=5;i++){
      const curve=i/5;
      const wave=amplitude*Math.sin(phase*5.1-curve*1.1);
      points.push([x-i*2.05+wave*curve*curve,y-(1-roll)*(i+.18*i*i)+wave*curve]);
    }
    for(let i=1;i<points.length;i++)line(c,...points[i-1],...points[i],outline,2);
    for(let i=1;i<points.length;i++)line(c,...points[i-1],...points[i],shade);
  }
  function catToy(c,x,y,i,phase,energy){
    const sway=Math.sin(phase*5)*2.6*energy;
    if(i%3===0){
      const px=x+17+sway, py=y-2;
      oval(c,px,py,4,4,'#97586f');
      oval(c,px,py-1,3,3,'#e4979e');
      line(c,px-2,py-2,px+2,py+1,'#b77087');
      line(c,px+2,py+2,px+5,py+3,'#b77087');
      box(c,px+5,py+3,3,1,'#b77087');
    }else if(i%3===1){
      const px=x+18+sway, py=y-2;
      box(c,px-7,py+2,4,1,'#a06c7d');
      oval(c,px,py,4,2,'#877c91');
      oval(c,px+1,py-2,2,1,'#b48193');
      box(c,px+3,py-1,1,1,catOutline);
      box(c,px+4,py,1,1,'#e89ea5');
    }else{
      const px=x+17+sway, py=y-4+(Math.cos(phase*5)*3-8)*energy;
      const wings=energy>.15&&Math.sin(phase*17)>.1
        ? ['oo...oo','oyo.oyo','.oybyo.','..obo..','...b...']
        : ['.o...o.','..obo..','...b...'];
      sprite(c,px-3,py-2,wings,{o:'#b076a8',y:'#f6c3ac',b:'#805c88'});
    }
  }
  function sceneCatFace(c,x,y,i,age,closed,tilt,variant){
    if(variant==='classic')smallCatFace(c,x,y,i,age,closed,tilt);
    else if(variant==='dusk')finePixels(c,x,y,()=>eveningCatFace(c,i,age,closed,tilt));
    else if(variant==='keep')fantasyCatFace(c,x,y,i,age,closed,tilt,variant);
    else if(variant==='grove')finePixels(c,x,y,()=>fantasyCatFace(c,0,0,i,age,closed,tilt,variant));
    else trialCatFace(c,x,y,i,age,closed,tilt,variant);
  }
  function sleepingCat(c,x,y,i,age,phase,variant){
    const {outline,coats}=catPalettes[variant];
    const [fur,shade,cream]=coats[i];
    const breath=(1-Math.cos(phase*(variant==='grove'?1.05:1.35)))*.5;
    oval(c,x-3,y-6,10,4+Math.round(breath),outline);
    oval(c,x-3,y-7,9,3+Math.round(breath),fur);
    if(variant==='dusk'||fantasyStyle(variant))line(c,x-8,y-9,x-2,y-10,'#ecb48775',2);
    line(c,x-10,y-5,x-7,y-3,shade,2);
    line(c,x-7,y-3,x+4,y-2,shade,2);
    box(c,x+5,y-3,3,1,cream);
    sceneCatFace(c,x+5,y-5,i,age,true,.10,variant);
    const doze=mod(phase,8.1+i*.2);
    if(doze<1.8){
      const drift=Math.floor(doze*4);
      sprite(c,x+13+Math.floor(drift/2),y-15-drift,['zzz','..z','.z.','zzz'],{z:drift<5?'#927a9c':'#b39db3'});
    }
    return {x:x+1,y:y-7};
  }
  // Süsse Katzen für das klassische Design: von Hand gesetzte Pixel (linke Hälfte, gespiegelt).
  // o Umriss, f Fell, l Glanz, s Schatten, c Creme, p Rosa, e Auge, w Lichtpunkt, i Iris, b Wange, m Mund
  const CAT_SIT_HALF=[
    '..o......',
    '.olo.....',
    '.opfo....',
    '.oppfo...',
    'offffoooo',
    'oflllllll',
    'offffffff',
    'offweffff',
    'offeeffff',
    'offeiffcp',
    'obbfffcmc',
    'offfffccm',
    '.offffccc',
    '..osfffcc',
    '..osfffcc',
    '.osffffcc',
    '.osffffcc',
    '.osfoccco',
    '..ooociio'.replace(/i/g,'c'),
    '.....ooo.'
  ];
  const mirrorHalf=rows=>rows.map(r=>r+[...r].reverse().join(''));
  const CAT_SIT=mirrorHalf(CAT_SIT_HALF).map((row,j)=>{
    // Lichtpunkt und Iris bei beiden Augen auf derselben Seite
    if(j===7)return row.slice(0,13)+'we'+row.slice(15);
    if(j===9)return row.slice(0,13)+'ie'+row.slice(15);
    return row;
  });
  const CAT_EYES=['#7bb35a','#d9a441','#6f9fd8'];
  function catColors(i,age){
    const [fur,shade,cream]=catCoats[i];
    return {o:catOutline,f:fur,l:mixColor(fur,'#ffffff',.3),s:shade,c:age>=2?'#fff3e6':cream,p:'#f2a7b5',
      e:'#2d2433',w:'#ffffff',i:CAT_EYES[i%3],b:mixColor(fur,'#ff8fa0',.5),m:catOutline};
  }
  function catSprite(c,x,y,i,age,eyes){
    const pal=catColors(i,age);
    let rows=CAT_SIT;
    if(eyes!=='open'){
      rows=rows.map((row,j)=>j>=7&&j<=9?row.replace(/[wei]/g,'f'):row);
    }
    if(eyes==='wide')rows=rows.map((row,j)=>j===6?row.slice(0,3)+'we'+row.slice(5,13)+'we'+row.slice(15):row);
    sprite(c,x,y,rows,pal);
    if(eyes==='closed'){
      for(const ex of [2,12]){box(c,x+ex,y+8,1,1,catOutline);box(c,x+ex+1,y+9,2,1,catOutline);box(c,x+ex+3,y+8,1,1,catOutline);}
    }
    if(i%3===0){box(c,x+8,y+5,2,2,pal.s);box(c,x+6,y+5,1,1,pal.s);box(c,x+11,y+5,1,1,pal.s);box(c,x+2,y+15,2,1,pal.s);box(c,x+14,y+15,2,1,pal.s);}
    else if(i%3===1){box(c,x+11,y+5,4,3,pal.s);box(c,x+13,y+3,2,2,pal.s);}
    else{box(c,x+8,y+5,2,3,pal.c);}
    if(age===3){box(c,x+3,y+6,2,1,'#fff6ea');box(c,x+13,y+6,2,1,'#fff6ea');}
  }
  function catTailCurl(c,x,y,i,sway){
    const [fur,,cream]=catCoats[i];
    const pts=[[0,0],[2,-1],[4,-3],[5,-6],[5+sway,-9],[4+sway,-11],[2+sway,-12]];
    for(const [dx,dy] of pts)oval(c,x+dx,y+dy,2,2,catOutline);
    pts.forEach(([dx,dy],k)=>oval(c,x+dx,y+dy,1,1,k>=5?cream:fur));
  }
  function cuteCat(c,x,y,i,status,time,age){
    const clock=time+i*2.17;
    if(status==='rest')return cuteSleepingCat(c,x,y,i,age,clock);
    const playing=status==='work', asking=status==='input';
    const period=3.4+(i%3)*.5, ph=mod(clock,period)/period;
    const hop=playing&&ph>.62&&ph<.82?Math.round(Math.sin((ph-.62)/.2*Math.PI)*3):0;
    const bat=playing&&ph<.55?Math.max(0,Math.sin(clock*8)):0;
    oval(c,x,y+1,11,2,'#876b84');
    const sx=x-9, sy=y-20-hop;
    catTailCurl(c,sx+15,sy+17,i,playing?Math.round(Math.sin(clock*4)*1.5):asking?1:Math.round(Math.sin(clock*1.3)*.6));
    const blink=mod(clock,5.3+i*.1)<.18;
    catSprite(c,sx,sy,i,age,blink?'closed':asking?'wide':'open');
    if(bat>.15){
      const lift=Math.round(bat*5), pal=catColors(i,age);
      box(c,sx+11,sy+17,4,2,pal.c);
      sprite(c,sx+13+Math.round(bat*2),sy+13-lift,['.oo.','occo','ocpo','.oo.'],{o:catOutline,c:pal.c,p:'#f2a7b5'});
    }
    if(playing)catToy(c,x+1,y,i,clock,.6+bat*.4);
    return {x:x+1,y:sy+3};
  }
  function cuteSleepingCat(c,x,y,i,age,clock){
    const pal=catColors(i,age);
    const breath=Math.round((1-Math.cos(clock*1.35))*.5);
    oval(c,x,y+1,14,2,'#876b84');
    // Körper als weicher Laib, Schwanz vorne herum
    oval(c,x-4,y-5,11,5+breath,catOutline);oval(c,x-4,y-5,10,4+breath,pal.f);
    box(c,x-11,y-9-breath,8,1,pal.l);box(c,x-13,y-3,16,1,pal.s);
    if(i%3===0)for(const dx of [-10,-6,-2])box(c,dx+x,y-9-breath,1,3,pal.s);
    box(c,x-15,y-2,22,3,catOutline);box(c,x-16,y-1,1,1,catOutline);
    box(c,x-14,y-1,15,1,pal.f);box(c,x+1,y-1,5,1,pal.c);
    // Kopf mit geschlossenen Augen, auf die Pfoten gelegt
    const hx=x-3, hy=y-19;
    sprite(c,hx,hy,CAT_SIT.slice(0,13).map((row,j)=>j>=7&&j<=9?row.replace(/[wei]/g,'f'):row),pal);
    for(const ex of [2,12]){box(c,hx+ex,hy+8,1,1,catOutline);box(c,hx+ex+1,hy+9,2,1,catOutline);box(c,hx+ex+3,hy+8,1,1,catOutline);}
    if(i%3===0){box(c,hx+8,hy+5,2,2,pal.s);}else if(i%3===1){box(c,hx+11,hy+5,4,3,pal.s);}else box(c,hx+8,hy+5,2,3,pal.c);
    sprite(c,hx+3,hy+12,['.oo..oo.','occo.cco'.replace('.','o'),'.oo..oo.'],{o:catOutline,c:pal.c});
    const doze=mod(clock,8.1+i*.2);
    if(doze<2.4){
      const drift=Math.floor(doze*3);
      sprite(c,hx+19+Math.floor(drift/2),hy-2-drift,['zzz','..z','.z.','zzz'],{z:drift<5?'#927a9c':'#b39db3'});
    }
    return {x:x+1,y:hy+3};
  }
  function catAgent(c,x,y,i,status,time,age,variant){
    if(variant==='classic')return cuteCat(c,x,y,i,status,time,age);
    const clock=time+i*2.17;
    if(status==='rest')return sleepingCat(c,x,y,i,age,clock,variant);
    const period=11.6+(i%4)*1.45;
    const phase=mod(clock,period);
    const playing=status==='work';
    const action=playing?(Math.floor(clock/period)+i)%3:-1;
    const play=action===0?ease(phase/.35)*(1-ease((phase-1.45)/.55)):0;
    const wag=action===1?ease(phase/.48)*(1-ease((phase-2.15)/.62)):play*.45;
    const roll=action===2?ease((phase-.20)/.72)*(1-ease((phase-1.93)/.76)):0;
    const rocking=roll*Math.sin(phase*5)*.13;
    const reach=play*(.5-.5*Math.cos(phase*(variant==='grove'?7.5:10)));
    const cx=x-3+rocking*5, cy=y-6+roll;
    oval(c,x,y+1,12+Math.round(roll*2),2,'#876b84');
    const {outline,coats}=catPalettes[variant];
    const [fur,shade,cream]=coats[i];
    catTail(c,cx-7,cy-1,shade,roll,wag*4+roll*.6,phase,outline);
    const paws=[
      [x-7,y-1,x-9,y-11],[x+5,y-1,x+4,y-10],
      [x-5,y,x-5,y-12],[x+7+Math.round(reach*2),y-Math.round(reach*2),x+7,y-11]
    ];
    const paw=(index,far)=>{
      const [ax,ay,bx,by]=paws[index];
      const foot=between([ax,ay],[bx,by],roll);
      const hip=[index%2===0?cx-3:cx+5,cy+2-roll*4];
      line(c,...hip,...foot,outline,3);
      line(c,...hip,...foot,far?shade:fur,2);
      box(c,foot[0],foot[1],2,1,far?shade:cream);
    };
    paw(0,true);paw(1,true);
    const belly=Math.round(roll*2);
    if(variant==='keep'){
      poly(c,[[cx-10,cy+2],[cx-9,cy-3],[cx-4,cy-5],[cx+7+belly,cy-5],[cx+10,cy-1],[cx+8,cy+4],[cx-7,cy+5]],outline);
      poly(c,[[cx-8,cy+2],[cx-7,cy-2],[cx-3,cy-4],[cx+6+belly,cy-4],[cx+8,cy-1],[cx+7,cy+3],[cx-6,cy+4]],fur);
    }else{
      oval(c,cx,cy,9+belly,5,outline);
      oval(c,cx,cy-1,8+belly,4,fur);
    }
    if(variant==='dusk'){
      line(c,cx-7,cy-3,cx+2,cy-4,'#f1b37f68');
      line(c,cx-5,cy+1,cx+3,cy+2,shade,2);
    }
    if(belly)oval(c,cx+1,cy+1,5+belly,belly,cream);
    paw(2,false);paw(3,false);
    if(playing)catToy(c,x,y,i,phase,play);
    const head=between([x+5+reach*1.5,y-10-reach],[x+8,y-4],roll);
    const blink=mod(clock,6.1+i*.11)<.2;
    sceneCatFace(c,...head,i,age,blink,roll*(2.58+rocking),variant);
    return {x:x+1,y:head[1]-1};
  }

  function coffeeCup(c,x,y,time){
    box(c,x-1,y,8,1,'#705157');
    box(c,x,y+1,6,5,'#e9bfb1');
    box(c,x+1,y+1,4,1,'#805d53');
    box(c,x+1,y+5,4,1,'#cb8d83');
    box(c,x+6,y+2,2,3,'#edc3b4');
    box(c,x+6,y+3,1,1,'#9c716f');
    const drift=mod(time*8,9);
    box(c,x+2+Math.sin(drift*.6),y-2-drift,1,2,'#ead3bd99');
    box(c,x+4+Math.cos(drift*.6),y-3-mod(drift+4,9),1,1,'#ead3bd80');
  }
  function cafePose(x,y,i,status,time){
    const beat=time+noise(i+3,61)*13;
    if(status==='rest'){
      const phase=mod(beat,10.8+(i%5)*.8);
      let arms='cup';
      if(phase<1.35)arms=phase>=.28&&phase<1.1?'sip':'lift';
      return {cup:true,arms};
    }
    const point=(forward,across,lift)=>tablePoint(x+12,y-15,forward,across,lift);
    return {point,arms:status==='input'?'rest':undefined};
  }
  function laptop(c,point,time,i){
    const deck=(height)=>[point(0,10,height),point(0,-10,height),point(15,-10,height),point(15,10,height)];
    poly(c,deck(-1),'#664c50');
    poly(c,deck(0),'#a7979b');
    line(c,...point(0,10,0),...point(15,10,0),'#d0b6a7');
    poly(c,[point(3,8,0),point(3,-8,0),point(11,-8,0),point(11,8,0)],'#615b6a');
    for(const d of [4,6,9]){
      for(const across of [-6,-2,2,6])box(c,...point(d,across,0),1,1,'#aaa4a3');
    }
    line(c,...point(1,3,0),...point(1,-3,0),'#cdb7ab');
    // The hinge is at the edge farthest from the sitter. The screen shines
    // toward the keys; this view shows the case and a slim lit inner edge.
    line(c,...point(12,-7,0),...point(12,7,0),'#8fb3b9');
    if(mod(time+i*.2,1.7)<.8)box(c,...point(9,-4,0),1,1,'#b6cbca');
    const lid=(across,height)=>point(15+height*.22,across,height);
    const outside=(across,height)=>point(17+height*.22,across,height);
    poly(c,[lid(-10,0),lid(-10,13),lid(10,13),lid(10,0)],'#403c50');
    line(c,...lid(10,2),...lid(10,11),'#76aabc');
    poly(c,[outside(-10,0),outside(-10,13),outside(10,13),outside(10,0)],'#4a4657');
    poly(c,[outside(-8,2),outside(-8,11),outside(8,11),outside(8,2)],'#666271');
    line(c,...outside(-10,13),...outside(10,13),'#837886');
    line(c,...outside(10,0),...outside(10,13),'#363344');
    line(c,...outside(-2,7),...outside(2,7),'#9a8796');
  }
  function cafeSeat(c,x,y,i,on,pose,time,p){
    box(c,x-9,y-21,12,13,'#533f4f');
    box(c,x-8,y-20,10,11,i%2?'#a47480':'#668681');
    box(c,x-7,y-16,8,1,i%2?'#ba8e93':'#82a09a');
    box(c,x-9,y-8,17,3,'#563e4d');
    box(c,x-7,y-5,2,6,'#6e5052');box(c,x+4,y-5,2,6,'#6e5052');
    shadow(c,x+7,y+1,42);
    box(c,x+25,y-13,4,11,'#5c4650');
    box(c,x+18,y-2,18,2,'#5c4650');
    oval(c,x+27,y-13,21,5,p?.beam||'#684d51');
    oval(c,x+27,y-15,21,4,p?.wood||'#b4876d');
    box(c,x+15,y-16,19,1,p?.woodLight||'#c99978');
    if(pose?.point)laptop(c,pose.point,time,i);
    if(pose?.cup){
      oval(c,x+14,y-12,6,2,'#deb69e');
      oval(c,x+14,y-12,3,1,'#bd9488');
    }
    if(!on)return; // freie Tische bleiben leer
    if(p)fantasyDeskLamp(c,x+42,y-15,on,p);
    else seatLamp(c,x+42,y-15,on);
  }

  function deskChair(c,x,y,seat){
    const trim=['#77678e','#617e83','#9a6a71','#6a7493'][seat%4];
    box(c,x-8,y-20,4,15,ink);box(c,x-7,y-19,4,13,trim);
    box(c,x-7,y-8,15,3,ink);box(c,x-7,y-9,14,2,trim);
    box(c,x-1,y-6,2,5,'#514555');box(c,x-6,y-2,13,2,'#504453');
    box(c,x-7,y,3,2,ink);box(c,x+5,y,3,2,ink);
  }
  function catSeat(c,x,y,on,p){
    oval(c,x,y,17,5,p?.beam||'#74566d');
    oval(c,x,y-2,15,4,p?(on?p.woodLight:p.frame):on?'#e5a89d':'#a28092');
    box(c,x-11,y+1,22,1,p?.trim||(on?'#f4c3b3':'#baa0a8'));
    if(p)for(let dx=-9;dx<=9;dx+=6)box(c,x+dx,y,2,1,p.paper);
  }
  function bubble(c,x,y){
    box(c,x-4,y-6,9,1,ink);box(c,x-5,y-5,11,9,ink);box(c,x-4,y+4,8,1,ink);
    box(c,x-3,y+5,3,1,ink);box(c,x-3,y+6,1,1,ink);
    box(c,x-4,y-5,9,8,'#f3cd82');box(c,x-3,y-5,7,1,'#ffe4ae');box(c,x-3,y+3,7,1,'#c5a071');
    box(c,x-2,y+4,2,1,'#f3cd82');box(c,x,y-3,1,3,'#6c4a54');box(c,x,y+1,1,1,'#6c4a54');
  }
  // Unteragenten: kleine Helfer-Bots, die links neben dem Kopf ihres Hauptagenten schweben.
  const helperLooks={
    work:{body:'#cfe8b0',shine:'#f4ffe0',light:['#efffa6','#86bf58']},
    input:{body:'#f3cd82',shine:'#ffeec4',light:['#ffad42','#ffe0a0']},
    rest:{body:'#b8b1c3',shine:'#dcd5e5',light:['#8e8897','#8e8897']}
  };
  function helperBots(c,x,y,helpers,time){
    helpers.slice(0,3).forEach((helper,i)=>{
      const look=helperLooks[helper.status]||helperLooks.rest;
      const busy=helper.status==='work';
      const bob=busy?Math.round(Math.sin(time*5+i*1.9)*1.4)
        :helper.status==='input'?Math.round(Math.sin(time*9+i)*.8):1;
      const hx=Math.round(x-i*8), hy=Math.round(y+bob+(i%2)*3);
      const blink=mod(time*(busy?3:1)+i*.37,1)<.5;
      sprite(c,hx,hy,['...a...','..ooo..','.osbbo.','.oebeo.','.obbbo.','..o.o..'],
        {a:blink?look.light[0]:look.light[1],o:ink,s:look.shine,b:look.body,e:busy?'#2d4a35':ink});
      if(busy&&mod(time*6+i,1)<.5)box(c,hx+3,hy+7,1,1,look.light[0]);
    });
    if(helpers.length>3){
      box(c,x-20,y+3,3,1,ink);box(c,x-19,y+2,1,3,ink);
    }
  }
  function resize(canvas,w,h){if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;}
  // The room layout is the same even when every seat is vacant.
  // Platznummern wie bei Kiesel/Abenteuer: 0–2 hinten Mitte/links/rechts, 3–4 vorne Mitte,
  // 5–6 hinten außen, 7–9 vorne links/rechts/ganz rechts. Der dritte Wert hält die Deko des Platzes fest.
  const roomSeats=[[214,110,0],[139,112,1],[298,110,2],[151,149,4],[228,147,3],
                   [49,110,6],[391,112,7],[62,147,8],[307,147,5],[407,149,9]];
  const sharedSeats={
    gpt:[[123,110],[52,112],[187,110],[85,147],[155,149]],
    claude:[[335,110],[264,112],[399,110],[297,147],[367,149]]
  };
  function seatLayout(positions,agents){
    const layout=positions.map(([x,y,deco],index)=>({x,y,index:deco??index,agent:null}));
    const unassigned=[];
    for(const agent of agents){
      const seat=layout[agent.seat];
      if(seat&&!seat.agent)seat.agent=agent;
      else unassigned.push(agent);
    }
    for(const seat of layout){
      if(!seat.agent)seat.agent=unassigned.shift();
    }
    return layout;
  }

  function drawSeat(c,theme,{x,y,index,agent},time,variant){
    const occupied=Boolean(agent)&&agent.status!=='open';
    const look=mod(agent?.index,theme==='cats'?catCoats.length:people.length);
    const status=agent?.status;
    const age=ageOf(agent?.ageStage);
    const p=fantasyPalettes[variant];
    const motion=variant==='keep'?Math.floor(time*7)/7:variant==='grove'?time*.84:time;
    if(theme==='cats'){
      catSeat(c,x,y,occupied,p);
      if(occupied)return dimFigure(c,agent,x,y,c=>catAgent(c,x,y,look,status,motion,age,variant));
      return;
    }
    let pose;
    if(theme==='cafe'){
      pose=occupied?cafePose(x,y,look,status,motion):null;
      cafeSeat(c,x,y,index,occupied,pose,motion,p);
    }else{
      deskChair(c,x,y,index);
      if(theme==='library'){
        if(occupied&&status!=='rest')pose=readingPose(x,y,look,motion,status==='work');
        libraryDesk(c,x,y,pose,occupied,p);
      }else if(theme==='magic'){
        magicDesk(c,x,y,p||fantasyPalettes.keep,occupied,status==='work',motion,index);
        if(status==='work'){
          const beat=mod(motion*.8+look*.37,4.2);
          pose={arms:beat<.22?'turn':beat<.48?'lower':'read'};
        }
      }else workstation(c,x,y,look,occupied,occupied&&status!=='rest',p);
    }
    if(occupied)return dimFigure(c,agent,x,y,c=>person(c,x,y,look,status,motion,age,pose,theme,variant));
  }

  function draw(canvas,theme,agents,time=0,selectedId,shared=false,variant='classic'){
    // Höhe der Welt (stretch.js): alles in den alten Koordinaten, um TOP nach unten verschoben.
    const st=window.PixelStretch, L=st?.layout?st.layout(st.get()):null;
    H=L?L.h:165;TOP=L?L.top:0;FRONT=L?L.front:0;
    const H2=TOP+H;
    const dusk=variant==='dusk';
    const fantasy=fantasyStyle(variant);
    const pixels=dusk||variant==='grove'?2:1;
    resize(canvas,W*pixels,H2*pixels);
    const c=canvas.getContext('2d');
    c.imageSmoothingEnabled=false;
    c.save();
    if(pixels>1)c.scale(pixels,pixels);
    const backdrop=fantasy?fantasyBackdrop(theme,variant):dusk?eveningBackdrop(theme):classicEveningBackdrop(theme);
    c.drawImage(backdrop,0,0);
    c.translate(0,TOP);
    const weather=variant==='classic'?classicWeather(theme):null;
    if(weather)paintClassicWindows(c,weather,time);
    if(fantasy)fantasyAmbience(c,theme,variant,time);
    else roomEffects[theme]?.(c,time,Boolean(weather?.changed));
    c.translate(0,-TOP);window.PixelMood?.scenery(c,W,H2);c.translate(0,TOP); // ganze Fläche
    // Vordere Reihe (y > 130) rückt um FRONT nach vorne, die hintere bleibt.
    const seats=list=>list.map(([x,y,deco])=>[x,y>130?y+FRONT:y,deco]);
    const layout=shared?Object.entries(sharedSeats).flatMap(([provider,list])=>
      seatLayout(seats(list),agents.filter(agent=>agent.provider===provider))):seatLayout(seats(roomSeats),agents);
    layout.sort((a,b)=>a.y-b.y);
    if(theme!=='cats'){
      for(const {x,y,agent} of layout){
        if(agent&&agent.status!=='open')eveningGlow(c,x+24,y+2,35,11);
      }
    }
    const out=[], helpers=[];
    for(const seat of layout){
      const p=drawSeat(c,theme,seat,time,variant);
      if(!p)continue;
      const a=seat.agent;
      if(a.status==='input')bubble(c,p.x+8,p.y-12);
      else if(selectedId===a.id)sprite(c,p.x-1,p.y-10,['ooo','.o.'],{o:'#caedc1'});
      if(a.helpers?.length)helpers.push([p,a.helpers]);
      out.push({id:a.id,x:p.x/W,y:(p.y+TOP)/H2});
    }
    if(weather?.changed){
      const {atmo,state,sky}=weather;
      atmo.grade(c,state,sky.baked);
      atmo.windowLight(c,sky.beams,state,[sky.floor[0],sky.floor[1]+FRONT],time,sky.sun[0]);
      const lights=(eveningRooms[theme]||eveningRooms.office).lights.map(([x,y,w])=>[x,y,w,theme==='cats'?19:13]);
      atmo.glows(c,lights,state,sky.baked);
      atmo.flash(c,state,time);
    }
    // Zuletzt zeichnen, damit Möbel weiter vorne die Helfer nicht verdecken.
    for(const [p,list] of helpers){
      if(theme==='cats')helperBots(c,p.x-4,p.y-15,list,time); // über dem Rücken, nicht auf dem Schwanz
      else helperBots(c,p.x-17,p.y-7,list,time);
    }
    c.restore();
    return out;
  }
  function eveningPortrait(c,index,age,theme){
    const palettes=[
      ['#aa7959','#d6a674','#f2cc8e'],
      ['#716471','#a58a8f','#d4ad9e'],
      ['#596b70','#8d9c91','#d3b99a'],
      ['#80616d','#b08b8d','#e2b0a0']
    ];
    const [shadowColor,base,light]=palettes[index%palettes.length];
    box(c,0,0,52,52,shadowColor);
    box(c,2,2,48,48,base);
    oval(c,25,23,24,22,'#f6cb932e');
    oval(c,25,23,21,19,'#f6d6a332');
    box(c,2,43,48,7,'#5540562f');
    for(let i=0;i<35;i++){
      const x=3+noise(i,20)*45,y=3+noise(i,3)*45;
      box(c,x,y,1+(i%5===0?1:0),1,i%2?light+'62':shadowColor+'55');
    }
    if(theme==='cats'){
      const [fur,shade,cream]=catPalettes.dusk.coats[index];
      oval(c,23,43,19,5,shadowColor);
      oval(c,19,34,15,11,eveningInk);
      oval(c,19,33,13,9,fur);
      line(c,8,33,11,28,mixColor(fur,light,.3),2);
      line(c,8,35,6,40,shade,3);line(c,6,40,12,44,shade,3);
      line(c,12,44,22,44,shade,3);
      oval(c,28,40,7,4,eveningInk);oval(c,29,39,5,3,cream);
      oval(c,38,41,5,3,eveningInk);oval(c,38,40,4,2,cream);
      c.save();
      c.translate(30,29);
      eveningCatFace(c,index,age,false,0,true);
      c.restore();
      return;
    }
    const style=eveningPeople[age][index];
    oval(c,26,49,20,6,shadowColor);
    c.save();
    c.translate(12,34);
    eveningHumanTorso(c,style);
    c.translate(-3,-18);
    eveningHumanFace(c,style,false,false,false,age);
    c.restore();
  }
  function fantasyPortrait(c,index,age,theme,variant,size){
    const p=fantasyPalettes[variant];
    const grove=variant==='grove';
    const center=size/2;
    box(c,0,0,size,size,p.beam);
    box(c,2,2,size-4,size-4,grove?'#d6c5a5':'#bc9167');
    oval(c,center,center+2,center-4,center-5,grove?'#e0d2b5':'#cd9f70');
    for(let i=0;i<16;i++){
      const x=3+noise(i,index+5)*(size-6), y=3+noise(i,22)*(size-6);
      box(c,x,y,1,1,grove?'#a892734d':'#805e4c55');
    }
    if(theme==='cats'){
      const {outline,coats}=catPalettes[variant];
      const [fur,shade,cream]=coats[index];
      const bodyY=size-(grove?12:8);
      oval(c,center-3,bodyY,center-6,grove?8:5,outline);
      oval(c,center-3,bodyY-1,center-8,grove?6:3,fur);
      line(c,center-5,bodyY+2,center+3,bodyY+3,shade,2);
      box(c,center+4,bodyY+2,grove?7:4,2,cream);
      fantasyCatFace(c,center+(grove?5:3),center, index,age,false,grove?-.12:0,variant);
      return;
    }
    const style=fantasyPeople[variant][age][index];
    if(grove){
      oval(c,26,47,13,3,'#8e7b6359');
      box(c,17,43,7,5,style.boots);box(c,28,43,7,5,style.boots);
      c.save();
      c.translate(10,23);groveTorso(c,style,0);
      c.translate(-1,-12);groveHead(c,style,false,false,false);
      c.restore();
    }else{
      oval(c,16,27,11,2,'#79574470');
      fantasyBoots(c,10,25,style);
      keepTorso(c,10,14,style);
      keepHead(c,10,7,style,false,false,false);
    }
  }
  function avatar(canvas,index,ageStage,theme,variant='classic'){
    const size=variant==='dusk'||variant==='grove'?52:variant==='keep'?32:26;
    resize(canvas,size,size);
    const c=canvas.getContext('2d');
    c.imageSmoothingEnabled=false;
    c.clearRect(0,0,size,size);
    const age=ageOf(ageStage);
    if(variant==='dusk'){
      eveningPortrait(c,mod(index,theme==='cats'?catCoats.length:people.length),age,theme);
      return;
    }
    if(fantasyStyle(variant)){
      fantasyPortrait(c,mod(index,theme==='cats'?catCoats.length:people.length),age,theme,variant,size);
      return;
    }
    if(variant!=='classic'){
      portraitBackdrop(c,mod(index,4),variant);
      if(theme==='cats'){
        trialCatFace(c,13,15,mod(index,catCoats.length),age,false,0,variant,1.23);
      }else{
        const style=trialPersonStyle(people[mod(index,people.length)],variant,age);
        trialHumanBody(c,7,17,style,variant);
        trialHumanHead(c,5,8,style,false,false,variant);
      }
      return;
    }
    if(theme==='cats'){catSprite(c,4,4,mod(index,catCoats.length),ageOf(ageStage),'open');return;}
    const style=people[mod(index,people.length)];
    const lean=age>=2?age-1:0;
    body(c,5,20+lean,style);head(c,5+lean,12+lean-(age===1?1:0),style,false,age);
  }
  function thumbnail(canvas,theme,variant='classic'){
    const sample=document.createElement('canvas');draw(sample,theme,[{id:'a',index:0,status:'work'},{id:'b',index:2,status:'rest'},{id:'c',index:1,status:'work'},{id:'d',index:4,status:'work'}],0,null,false,variant);
    const th=Math.round(120*sample.height/sample.width); // Welten können höher sein (stretch.js)
    resize(canvas,120,th);const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(sample,0,0,120,th);
  }
  // Namen der Katzen für die Auswahl im Detailfenster (gleiche Reihenfolge wie catCoats).
  const catAppearances=[
    ['Honig','rotbraune Katze'],['Schiefer','schiefergraue Katze'],['Sahne','cremefarbene Katze'],['Rosine','altrosa Katze'],
    ['Hasel','hellbraune Katze'],['Kohle','dunkelgraue Katze'],['Karamell','karamellfarbene Katze'],['Nebel','hellgraue Katze'],
    ['Ziegel','rötliche Katze'],['Pflaume','pflaumengraue Katze']
  ].slice(0,catCoats.length).map(([name,description])=>({name,description}));
  window.PixelArt={draw,avatar,thumbnail,appearances,catAppearances,figureStyles};
})();
