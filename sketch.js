let creature = null;

function setup() {
  // full-window canvas
  const cnv = createCanvas(windowWidth, windowHeight);
  cnv.style('display', 'block');
  // wire UI: canvas click generates creatures
  cnv.mousePressed(() => generateCreature());
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function draw() {
  background(30, 32, 40);
  if (creature) {
    push();
    translate(width/2, height/2 + creature.offsetY);
    scale(creature.scale);
    drawCreature(creature);
    pop();
  }
}

// Generator / factory
function generateCreature(seed = null) {
  if (seed === null) seed = floor(random(0, 1000000));

  // deterministic per seed
  randomSeed(seed);
  noiseSeed(seed + 12345);

  creature = creatureFactory(seed);

  print('Generated creature', creature.name, 'seed', seed);
}

function creatureFactory(seed) {
  // Parameter object with many variation
  const bodyTypes = ['blob', 'segmented', 'shell', 'geometric', 'ring', 'column'];
  const limbTypes = ['tentacles', 'legs', 'fins', 'wheels', 'none', 'multi-jointed'];
  const eyeTypes = ['many', 'two', 'cluster', 'cyclops', 'compound'];
  const mouthTypes = ['beak', 'jaws', 'smile', 'siphon', 'none'];
  const ornament = ['spines', 'fur', 'scales', 'armor', 'glow', 'plumes', 'plates'];

  const btype = random(bodyTypes);
  const ltype = random(limbTypes);
  const etype = random(eyeTypes);
  const mtype = random(mouthTypes);
  const adorn = random(ornament);

  // number choices
  const eyes = etype === 'many' ? int(random(5, 12)) : etype === 'cluster' ? int(random(3,6)) : etype === 'compound' ? int(random(10,40)) : etype === 'two' ? 2 : 1;
  const limbs = ltype === 'none' ? 0 : ltype === 'tentacles' ? int(random(4,10)) : int(random(2,8));

  // palette
  const baseHue = random(0, 360);
  const palette = [];
  for (let i=0;i<3;i++) palette.push(color((baseHue + i*30) % 360, 70, 70));

  // name and summary
  const name = makeName();
  const summary = `${btype} body, ${limbs} ${ltype}, ${eyes} ${etype} eyes, ${mtype} mouth, ${adorn}`;

  // build object then compute eye positions deterministically
  const obj = {
    seed,
    name,
    summary,
    bodyType: btype,
    limbType: ltype,
    eyeType: etype,
    // how eyes are distributed across the body
    eyePlacement: random(['head','cluster','scattered','spine','stalks','peripheral']),
    mouthType: mtype,
    ornament: adorn,
    eyes,
    limbs,
    palette,
    scale: random(0.6, 1.3),
    offsetY: random(-40, 40),
    symmetry: random() < 0.6 ? 'bilateral' : 'radial',
    wobble: random(0.1, 1.0),
  };

  // compute eye positions relative to creature center
  const headY = obj.bodyType === 'segmented' ? -20 : obj.bodyType === 'column' ? -90 : -40;
  obj.eyePositions = [];
  for (let i = 0; i < obj.eyes; i++) {
    let px = 0, py = 0, size = 20, stalk = 0;
    const n = random();
    switch (obj.eyePlacement) {
      case 'head': {
        const spread = obj.eyeType === 'many' ? PI : PI/6;
        const a = map(i, 0, max(1, obj.eyes - 1), -spread / 2, spread / 2);
        px = cos(a) * random(10, 60);
        py = headY + sin(a) * random(-10, 30);
        size = obj.eyeType === 'cyclops' ? random(30, 48) : random(14, 24);
        break;
      }
      case 'cluster': {
        const cx = random(-20, 30);
        const cy = headY + random(-10, 10);
        px = cx + random(-18, 18);
        py = cy + random(-14, 14);
        size = obj.eyeType === 'compound' ? random(8, 14) : random(12, 22);
        break;
      }
      case 'scattered': {
        px = random(-120, 120);
        py = random(-80, 80);
        size = obj.eyeType === 'many' || obj.eyeType === 'compound' ? random(6, 14) : random(12, 26);
        break;
      }
      case 'spine': {
        px = map(i, 0, max(1, obj.eyes - 1), -110, 110);
        py = sin(px * 0.02 + random(0, 1)) * 18 - 10;
        size = random(12, 20);
        break;
      }
      case 'stalks': {
        const angle = map(i, 0, max(1, obj.eyes - 1), -PI, PI);
        const radius = random(80, 140);
        const baseX = cos(angle) * radius * (0.8 + random() * 0.4);
        const baseY = sin(angle) * radius * (0.6 + random() * 0.6);
        stalk = random(20, 80);
        // eye sits at tip of stalk
        px = baseX + cos(angle) * stalk * 0.2;
        py = baseY + sin(angle) * stalk * 0.2;
        size = random(10, 20);
        break;
      }
      case 'peripheral': {
        const angle = random(-PI, PI);
        const r = random(70, 150);
        px = cos(angle) * r * (0.7 + random() * 0.6);
        py = sin(angle) * r * (0.5 + random() * 0.7);
        size = random(10, 22);
        break;
      }
    }
    // tweak for eye types
    if (obj.eyeType === 'compound' || obj.eyeType === 'many') size = constrain(size * 0.6, 6, 20);
    if (obj.eyeType === 'cyclops') size = max(size, 34);

    obj.eyePositions.push({ x: px, y: py, size: size, stalk: stalk });
  }

  return obj;
}

function makeName() {
  const a = ['Glo','Kra','Miri','Zel','Tor','Pip','Vor','Ska','Lun','Ora','Fex','Bri'];
  const b = ['gon','thar','nix','mite','bex','loo','dax','ru','sha','lin','bor'];
  return random(a) + random(b);
}

// Drawing
function drawCreature(c) {
  colorMode(HSL);
  noStroke();

  // base body
  drawBody(c);

  // limbs / appendages
  drawLimbs(c);

  // head/eyes
  drawHeadAndEyes(c);

  // ornamentation
  drawOrnament(c);

  colorMode(RGB);
}

function drawBody(c) {
  push();
  translate(0, 0);
  fill(c.palette[0]);
  switch(c.bodyType) {
    case 'blob':
      // organic irregular blob using noise
      beginShape();
      const r = 120;
      for (let a=0;a<TWO_PI;a+=TWO_PI/80){
        const nx = cos(a)* (r * (0.6 + noise(a*2 + frameCount*0.005)*0.9));
        const ny = sin(a)* (r * (0.6 + noise(a*2 + 100 + frameCount*0.005)*0.9));
        vertex(nx, ny);
      }
      endShape(CLOSE);
      break;
    case 'segmented':
      for (let i=-2;i<=2;i++){
        fill(lerpColor(c.palette[0], c.palette[1], (i+2)/4));
        ellipse(i*60, 0, 110 - abs(i)*12, 110 - abs(i)*12);
      }
      break;
    case 'shell':
      for (let i=6;i>0;i--){
        fill(lerpColor(c.palette[0], c.palette[2], i/8));
        ellipse(0, 0, i*70, i*50);
      }
      break;
    case 'geometric':
      fill(c.palette[1]);
      rotate(sin(frameCount*0.01)*0.05);
      polygon(0,0,130, int(random(3,8)));
      break;
    case 'ring':
      fill(c.palette[1]);
      ellipse(0,0,220,220);
      fill(c.palette[0]);
      ellipse(0,0,120,120);
      break;
    case 'column':
      for (let y=-120;y<120;y+=40){
        fill(lerpColor(c.palette[0], c.palette[2], map(y,-120,120,0,1)));
        rectMode(CENTER);
        rect(0,y,160,30,20);
      }
      break;
  }
  pop();
}

function drawLimbs(c) {
  push();
  strokeWeight(4);
  for (let i=0;i<c.limbs;i++){
    const a = map(i,0,max(1,c.limbs-1), -PI*0.8, PI*0.8);
    switch(c.limbType) {
      case 'tentacles':
        noFill(); stroke(lerpColor(c.palette[1], c.palette[2], i/c.limbs));
        beginShape();
        for (let t=0;t<100;t+=10){
          const px = cos(a) * (20 + t) + sin(frameCount*0.02 + i)*8;
          const py = sin(a) * (20 + t) + cos(frameCount*0.015 + i)*6 + 80;
          curveVertex(px, py);
        }
        endShape();
        break;
      case 'legs':
        stroke(c.palette[2]);
        const lx = cos(a)*100; const ly = sin(a)*60 + 80;
        line(cos(a)*30, 40, lx, ly);
        ellipse(lx, ly, 14, 14);
        break;
      case 'fins':
        noStroke(); fill(c.palette[1]);
        push(); translate(cos(a)*60, sin(a)*40 + 30);
        rotate(a+sin(frameCount*0.02+i)*0.2);
        triangle(0,0, -40,40, 40,40);
        pop();
        break;
      case 'wheels':
        fill(c.palette[2]); noStroke(); ellipse(cos(a)*100, 80+sin(a)*10, 36,36);
        break;
      case 'multi-jointed':
        stroke(c.palette[2]);
        let prevX = cos(a)*30, prevY = 40;
        for (let j=0;j<5;j++){
          const nx = prevX + cos(a + j*0.2 + sin(frameCount*0.01)*0.1) * 30;
          const ny = prevY + 30;
          line(prevX, prevY, nx, ny);
          prevX = nx; prevY = ny;
        }
        ellipse(prevX, prevY, 10,10);
        break;
    }
  }
  pop();
}

function drawHeadAndEyes(c) {
  push();
  // head repositioning depends on body type
  let hx = 0, hy = -40;
  if (c.bodyType === 'segmented') hy = -20;
  if (c.bodyType === 'column') hy = -90;

  // mouth
  noStroke(); fill(c.palette[2]);
  if (c.mouthType === 'beak') {
    triangle(hx-12, hy+40, hx+12, hy+40, hx, hy+18);
  } else if (c.mouthType === 'jaws') {
    fill(lerpColor(c.palette[1], c.palette[2], 0.5));
    arc(hx, hy+40, 60, 30, 0, PI);
    arc(hx, hy+50, 50, 20, PI, TWO_PI);
  } else if (c.mouthType === 'siphon'){
    fill(c.palette[2]); ellipse(hx, hy+40, 18, 28);
  }

  // eyes
  // eyes: use precomputed positions (allows eyes all over the body)
  if (!c.eyePositions) {
    // fallback: simple head eyes
    c.eyePositions = [{ x: 40, y: hy, size: 20, stalk: 0 }];
  }

  for (let i = 0; i < c.eyePositions.length; i++) {
    const p = c.eyePositions[i];
    const ex = p.x;
    const ey = p.y + 0; // positions are relative to creature center
    const sz = p.size;

    // stalk drawing (if present)
    if (p.stalk && p.stalk > 0) {
      stroke(lerpColor(c.palette[1], c.palette[2], i / max(1, c.eyePositions.length - 1)));
      strokeWeight(map(p.stalk, 0, 80, 1, 6));
      const ax = ex * 0.5; const ay = ey * 0.5; // anchor point closer to body
      line(ax, ay, ex, ey);
    }

    // draw eye (compound/many get small facets)
    if (c.eyeType === 'compound' || c.eyeType === 'many') {
      // draw a cluster of small facets to imply compound eye
      noStroke();
      for (let j = 0; j < 6; j++) {
        const fx = ex + random(-sz * 0.4, sz * 0.4);
        const fy = ey + random(-sz * 0.4, sz * 0.4);
        fill(lerpColor(c.palette[0], c.palette[1], (i + j) / (c.eyePositions.length + 6)));
        ellipse(fx, fy, max(4, sz * 0.28), max(4, sz * 0.28));
      }
      // small central pupil-ish dot
      fill(20, 10, 10);
      ellipse(ex, ey, max(4, sz * 0.2), max(4, sz * 0.2));
    } else {
      // normal eye
      stroke(0, 20); strokeWeight(1);
      fill(255);
      ellipse(ex, ey, sz * 1.1, sz * 0.9);
      fill(0);
      noStroke();
      ellipse(ex + sz * 0.08, ey + sz * 0.05, sz * 0.28, sz * 0.28);
    }
  }

  pop();
}

function drawOrnament(c) {
  push();
  if (c.ornament === 'spines'){
    stroke(c.palette[2]); strokeWeight(3);
    for (let a=-PI; a<PI; a+=PI/12){
      const x = cos(a)*120, y = sin(a)*120;
      line(x*0.7, y*0.7, x, y);
    }
  } else if (c.ornament === 'plumes'){
    noStroke(); fill(c.palette[2]);
    for (let i=0;i<8;i++){
      ellipse(-120 + i*35, -100 - i*6, 40, 20);
    }
  } else if (c.ornament === 'fur'){
    noStroke(); fill(lerpColor(c.palette[0], c.palette[1], 0.3));
    for (let i=-100;i<100;i+=8){
      rect(i, 30, 6, 20, 3);
    }
  } else if (c.ornament === 'glow'){
    drawingContext.shadowBlur = 30;
    drawingContext.shadowColor = 'rgba(200,200,255,0.8)';
    fill(c.palette[2]); ellipse(0,0, 300, 300);
    drawingContext.shadowBlur = 0;
  }
  pop();
}

// small helper: polygon
function polygon(x, y, radius, npoints) {
  const angle = TWO_PI / npoints;
  beginShape();
  for (let a = 0; a < TWO_PI; a += angle) {
    const sx = x + cos(a) * radius;
    const sy = y + sin(a) * radius;
    vertex(sx, sy);
  }
  endShape(CLOSE);
}

