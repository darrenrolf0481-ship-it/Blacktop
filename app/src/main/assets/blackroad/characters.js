// Locally generated character meshes. All dimensions are metres, with +Z forward.
// A part batches its surfaces into one indexed, vertex-coloured draw per joint.
const Characters = (() => {
  const T = THREE, {sin, cos, abs, sqrt, PI} = Math;
  const sides = [-1, 1], tau = 2 * PI;
  const cloth = new T.MeshStandardMaterial({vertexColors:true, roughness:.84});
  const hide = new T.MeshPhysicalMaterial({vertexColors:true, roughness:.46,
    clearcoat:.32, clearcoatRoughness:.24});
  const complexion = new T.MeshStandardMaterial({vertexColors:true,roughness:.58});
  const cornea = new T.MeshPhysicalMaterial({vertexColors:true,roughness:.31,
    clearcoat:.65,clearcoatRoughness:.12});
  function wind(time) {
    return -3+1.7*sin(time*.79)+.6*sin(time*2.1);
  }
  const brass = new T.MeshStandardMaterial({vertexColors:true, metalness:.64, roughness:.34});
  const light = new T.MeshBasicMaterial({vertexColors:true});
  const gold = '#e1aa58', thread = '#c48851', ink = '#21171c';
  const suede = '#773c27', leather = '#9b4c28', trim = '#4b241c', jeans = '#293953';
  const skin = '#c88767', hair = '#361b17', chestnut = '#57291c';

  function joint(parent, x, y, z, bone=false) {
    const j = bone ? new T.Bone() : new T.Group();
    parent.add(j);
    j.position.set(x,y,z);
    return j;
  }

  class Part {
    positions = [];
    colors = [];
    indices = [];
    // Each row wraps around the circumference. Weld the seam for smooth lighting.
    surface(color, rows, count, point, loop=true) {
      const start = this.positions.length / 3, tint = new T.Color(color);
      for (let r=0; r<rows; r++) for (let i=0; i<count; i++) {
        const [x,y,z,shade=1] = point(i/(loop ? count : count-1), r, r/(rows-1));
        this.positions.push(x,y,z);
        this.colors.push(tint.r*shade, tint.g*shade, tint.b*shade);
        if (!r || (!loop && i===count-1)) continue;
        const a=start+(r-1)*count+i, b=a+(i===count-1 ? 1-count : 1);
        this.indices.push(a,b,a+count, b,b+count,a+count);
      }
    }

    // Horizontal sections from bottom to top: height, half-width, depth, z, x, tint.
    loft(color, sections, count=16, power=1, sculpt=null) {
      const shape = v => power===1 ? v : Math.sign(v)*abs(v)**power;
      this.surface(color, sections.length, count, (u,r,t) => {
        const [y,w,d,z=0,x=0,shade=1] = sections[r], a=u*tau;
        const p=[x+w*shape(sin(a)), y, z+d*shape(cos(a)), shade];
        if (sculpt) sculpt(p,a,t);
        return p;
      });
    }

    oval(color,x,y,z,w,h,d,n=12,rows=7) {
      this.surface(color,rows+1,n,(u,r,t)=>{
        const a=(t-.5)*PI;
        return [x+w*cos(a)*sin(u*tau), y+h*sin(a), z+d*cos(a)*cos(u*tau)];
      });
    }

    // Parallel transport along a curve avoids twisting the cross section at bends.
    cord(color,path,radius,n=6,steps=path.length*2) {
      const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
      const frames=curve.computeFrenetFrames(steps,false), points=curve.getPoints(steps);
      this.surface(color,steps+1,n,(u,i,t)=>{
        const size=typeof radius==='function' ? radius(t) : radius;
        const p=points[i].clone().addScaledVector(frames.normals[i],size*cos(u*tau))
          .addScaledVector(frames.binormals[i],size*sin(u*tau));
        return [p.x,p.y,p.z];
      });
    }

    mesh(parent, material=cloth, bones=null) {
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
      g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
      g.setIndex(this.indices);
      g.computeVertexNormals();
      if (!bones) {
        const mesh=new T.Mesh(g,material);
        parent.add(mesh);
        return mesh;
      }
      // Blend the cloth through the bend, keeping cuffs and hems rigid.
      const indices=[], weights=[], [upper,lower]=bones;
      for (let i=1;i<this.positions.length;i+=3) {
        const w=T.MathUtils.smoothstep(lower.position.y-this.positions[i],-.085,.085);
        const waist=bones.length===3 ? T.MathUtils.smoothstep(this.positions[i],-.156,.008) : 0;
        indices.push(0,1,waist?2:0,0);
        weights.push(1-w-waist,w,waist,0);
      }
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
      g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
      const mesh=new T.SkinnedMesh(g,material);
      mesh.position.copy(upper.position);
      parent.add(mesh);
      parent.updateWorldMatrix(true,true);
      mesh.bind(new T.Skeleton(bones));
      mesh.frustumCulled=false;
      return mesh;
    }
  }

  function makeFace(head) {
    const face=new Part(), detail=new Part(), eyes=joint(head,0,0,0);
    // The face is a single surface. The eye line is the local origin.
    const skull=[
      [-.123,.004,.008,.061],[-.119,.026,.029,.051],[-.108,.043,.054,.031],
      [-.091,.060,.072,.014],[-.069,.073,.087,.002],[-.039,.084,.098,-.005],
      [-.02,.089,.104,-.009],[0,.087,.107,-.009],[.025,.088,.108,-.009],
      [.055,.089,.106,-.011],[.087,.081,.097,-.014],[.109,.063,.076,-.016],
      [.126,.035,.044,-.016],[.132,0,0,-.016]
    ];
    function section(y) {
      let i=1;
      while(i<skull.length-1 && skull[i][0]<y)i++;
      const a=skull[i-1],b=skull[i],t=(y-a[0])/(b[0]-a[0]);
      return a.map((v,j)=>v+(b[j]-v)*t);
    }
    const bump=(x,y,w,h)=>Math.exp(-x*x/(w*w)-y*y/(h*h));
    function relief(x,y) {
      x=abs(x);
      return .012*bump(x,y+.008,.011,.034)+.021*bump(x,y+.033,.014,.014)
        +.009*bump(x-.012,y+.038,.007,.008)-.004*bump(x,y+.046,.016,.004)
        -.011*bump(x-.035,y,.021,.014)+.005*bump(x-.035,y-.019,.029,.009)
        +.006*bump(x-.045,y+.024,.026,.018)+.005*bump(x,y+.065,.033,.016)
        +.004*bump(x,y+.101,.025,.011);
    }
    function front(x,y) {
      const [,w,d,z]=section(y);
      return z+d*sqrt(Math.max(0,1-(x/w)**2))+relief(x,y);
    }
    const rings=Array.from({length:57},(_,i)=>section(-.123+.255*i/56));
    face.loft(skin,rings,76,1,p=>{
      if(p[2]<0)return;
      const x=abs(p[0]),y=p[1];
      p[2]+=relief(x,y);
      p[3]=1-.38*bump(x-.034,y-.002,.023,.016)-.28*bump(x,y+.043,.019,.006)
        -.2*bump(x,y+.078,.024,.006)-.19*bump(x,y-.067,.065,.02);
    });
    for (const s of sides) {
      face.oval(skin,s*.087,-.014,-.003,.014,.028,.016);
      face.oval('#9a5044',s*.096,-.013,.005,.006,.017,.009);
      face.oval(gold,s*.092,-.036,.002,.005,.006,.005);
      face.oval('#582e29',s*.009,-.0415,front(.009,-.0415),.004,.0017,.0018);
      // Curved eyelids, small catchlights and an arched brow on the orbital ridge.
      const lid=(u,top)=>{
        const x=.016+u*.037, y=(u-.5)*.004+(top ? .008:-.005)*sin(PI*u);
        return [s*x,y,front(x,y)+.002];
      };
      detail.surface('#f6e1cf',7,17,(v,i,t)=>{
        const u=s>0?v:1-v, [x,b]=lid(u,false), y=b+t*(lid(u,true)[1]-b);
        return [x,y,front(x,y)+.0015+.004*sin(u*PI)*sin(t*PI)];
      },false);
      const irisZ=front(.034,0)+.005;
      detail.oval('#24191a',s*.034,.0006,irisZ,.0071,.0071,.003,16);
      detail.oval('#695337',s*.034,.0002,irisZ+.001,.006,.006,.003,16);
      detail.oval('#120f15',s*.034,.0005,irisZ+.002,.0039,.004,.0028);
      detail.oval('#fffbef',s*.034+.002,.003,irisZ+.0045,.0014,.0014,.001);
      const samples=fn=>Array.from({length:9},(_,i)=>fn(i/8));
      detail.cord('#281318',samples(u=>lid(u,true)),t=>.0008+.0014*sin(t*2.6),6);
      detail.cord('#8f4c3c',samples(u=>lid(u,false)),.00085,5);
      face.cord(hair,samples(u=>{
        const x=.013+.048*u,y=.019+.007*sin(u*PI)-.002*u;
        return [s*x,y,front(x,y)+.001];
      }),t=>.0004+.0037*(1-t**2),7);
      face.cord('#bd6d52',samples(u=>{
        const [x,y]=lid(u,true);
        return [x,y+.005,front(x,y+.005)+.0004];
      }),.0008,5);
    }
    const mouth=x=>-.064-.0007*cos(x*160)+.001*(x/.027)**2;
    for (const s of sides) face.surface(s>0?'#87383a':'#b95850',5,23,(u,i,t)=>{
      const x=(u-.5)*.054, f=s>0?t:1-t;
      const y=mouth(x)+s*f*sin(u*PI)*(s>0 ? .004+.003*sin(2*PI*u)**2:.007);
      return [x,y,front(x,y)+.0006+(.003+.002*sin(f*PI)-.003*f)*sin(u*PI)];
    },false);
    face.cord('#50202a',Array.from({length:11},(_,i)=>{
      const x=(i-5)*.0054,y=mouth(x);
      return [x,y,front(x,y)+.001+.003*cos(x/.054*PI)];
    }),.0007,5);
    face.mesh(head,complexion);
    detail.mesh(eyes,cornea);
    return eyes;
  }

  function makeHair(head) {
    const cap=new Part(), tail=joint(head,0,.05,-.126);
    cap.surface(hair,17,56,(u,i,t)=>{
      const a=tau*u, edge=-.005+.079*cos(a)-.012*sin(3*a+.7);
      const b=(1-t)*Math.asin(edge/.147)+t*PI/2;
      const sweep=1+.019*sin(25*a+3*t)+.011*sin(41*a-t*5)-.095*Math.exp(-t*30);
      return [.103*sin(a)*cos(b)*sweep,.147*sin(b),-.017+.128*cos(a)*cos(b)*sweep,
        .95+.19*cos(a*33+t*2)];
    });
    // Side part with loose temple strands and strands swept up from the nape.
    for (let i=0;i<7;i++) {
      const k=i/6;
      cap.cord(i%2?chestnut:'#48221a',[
        [.05,.067,.07],[.005,.071+.027*k,.098-.014*k],
        [-.061,.059+.046*k,.077-.039*k],[-.091,.024+.046*k,.018-.039*k],
        [-.086,.02+.04*k,-.066],[-.025,.046,-.13]
      ],t=>.0004+.009*sin(t*PI)**.75,6,19);
    }
    for (const s of sides) {
      for (let i=0;i<7;i++) {
        const k=i/6;
        cap.cord(i%2?chestnut:'#48221a',[
          [s*(.055+.024*k),.064-.094*k,.056-.075*k],
          [s*(.077+.015*k),.089-.119*k,-.018-.021*k],
          [s*(.068+.005*k),.078-.086*k,-.091],
          [s*.041,.066-.037*k,-.123],[0,.053,-.136]
        ],t=>.0003+.007*sin(t*PI),6,11);
      }
      cap.cord(chestnut,[[s*.073,.057,.053],[s*.086,.016,.044],[s*.083,-.032,.045],[s*.08,-.069,.032]],
        t=>.01*(1-t)+.0003);
      cap.cord(hair,[[s*.084,.035,-.042],[s*.094,-.016,-.03],[s*.078,-.08,-.032],[s*.067,-.112,-.015]],
        t=>.015*(1-t)+.0003);
    }
    cap.oval(hair,0,-.028,-.067,.083,.079,.069);
    cap.oval(hair,0,.054,-.118,.053,.053,.046);
    cap.mesh(head);
    const locks=new Part();
    locks.oval(gold,0,0,-.029,.047,.044,.02);
    for (let i=0;i<11;i++) {
      const a=i*tau/11,x=sin(a),z=cos(a);
      locks.cord([hair,chestnut,'#43201c','#6c3422'][i%4],[
        [x*.016,.003,-.033],[x*.039,.01,-.088+z*.029],
        [x*.044+.009,-.058,-.134+z*.037],[x*.036-.005,-.176,-.152+z*.028],
        [x*.02-.016,-.26,-.155+z*.016],[x*.038+.005,-.321+.034*z,-.184+z*.026]
      ],t=>.0005+.024*(1-t**3),6,14);
    }
    locks.mesh(tail);
    return tail;
  }

  function makeJacket(body) {
    const coat=new Part(), fittings=new Part(), wrap=new Part();
    coat.loft(leather,[
      [-.035,.163,.113,0,0,.55],[0,.181,.127],[.029,.188,.131],
      [.056,.178,.12,0,0,.78],[.075,.18,.122],[.13,.164,.114],
      [.21,.173,.127,.009],[.29,.19,.143,.018],[.34,.199,.143,.014],
      [.395,.216,.125],[.431,.199,.103,-.009],[.462,.14,.094,-.011],[.482,.061,.063]
    ],32,.86,(p,a,t)=>{
      p[2]+=.0035*cos(a*9+t*7);
      p[3]*=1-.33*abs(sin(a))**6;
    });
    coat.loft(trim,[[-.039,.165,.114],[-.03,.184,.127],[.004,.185,.13],[.01,.181,.127]],32,.85);
    coat.loft(skin,[[.432,.081,.075],[.489,.064,.067],[.56,.055,.059],[.61,.064,.068,.012]]);
    const zip=[[0,-.014,.134],[0,.048,.13],[0,.134,.116],[0,.205,.137],[0,.31,.164],[0,.392,.129],[0,.427,.105]];
    coat.cord(trim,zip,.013);
    fittings.cord(thread,zip.map(([x,y,z])=>[x,y,z+.011]),.003);
    fittings.oval(gold,0,.364,.169,.008,.021,.005);
    for (const s of sides) {
      coat.cord(suede,[[s*.058,.48,.043],[s*.098,.438,.093],[s*.061,.362,.155],[s*.012,.266,.162]],
        t=>.003+.032*sin(t*PI),10);
      coat.cord(trim,[[s*.081,.06,.112],[s*.107,.084,.105],[s*.145,.154,.071]],.009);
      fittings.cord(gold,[[s*.081,.06,.121],[s*.107,.084,.112],[s*.145,.154,.078]],.0026);
      const strap=[[s*.161,.104,-.157],[s*.181,.065,-.02],[s*.145,.153,.085],
        [s*.132,.31,.142],[s*.139,.431,.084],[s*.144,.464,-.007],[s*.132,.423,-.136]];
      coat.cord('#322326',strap,.023,10);
      coat.cord('#725044',strap.map(([x,y,z])=>[x,y,z+.021]),.004);
      fittings.oval(gold,s*.133,.263,.163,.019,.011,.006);
      coat.cord('#5a3025',[[s*.107,.224,.126],[s*.097,.296,.156],[s*.091,.351,.149]],.0025);
    }
    // Folded red scarf with an offset knot and two trailing ends.
    wrap.loft('#a72524',[[.37,.088,.091,.048],[.4,.12,.127,.026],[.422,.122,.129,.018,0,.62],
      [.45,.125,.112,.016],[.468,.109,.107,.017,0,.7],[.485,.112,.108,.01],[.52,.089,.091],[.51,.059,.068]],
      32,1,(p,a,t)=>{ p[1]+=.013*sin(a+t*6)-.018*cos(a); });
    wrap.oval('#891d22',.106,.455,-.077,.056,.051,.05);
    const scarf=joint(body,.113,.447,-.075), ends=new Part();
    for (const s of sides) ends.loft(s<0?'#a52624':'#71161c',[
      [-.287,.029,.008,-.115,.075, .74],[-.263,.036,.011,-.112,.078],
      [-.172,.042,.012,-.097,.066],[-.062,.041,.015,-.057,.057],[.012,.027,.013,0,0]
    ],12,.65,(p,a,t)=>{p[1]+=s*.042*(1-t)+.012*sin(a);p[2]+=s*.014+.009*cos(a*3+t*6);});
    ends.mesh(scarf);
    wrap.mesh(body);
    coat.mesh(body,hide);
    fittings.mesh(body,brass);
    return scarf;
  }

  function makePack(body) {
    const pack=new Part(), hardware=new Part(), badge=new Part();
    const canvas='#393137', edge='#6d4230', panel='#514044';
    pack.loft(canvas,[
      [-.022,0,0,-.192],[-.016,.153,.075,-.191],[.012,.178,.087,-.193],
      [.089,.184,.09,-.19],[.273,.175,.088,-.19],[.353,.154,.076,-.185],
      [.381,.12,.052,-.178],[.382,0,0,-.178]
    ],24,.53);
    pack.loft(edge,[[-.022,.151,.073,-.192],[-.008,.176,.091,-.193],[.036,.184,.094,-.193]],24,.56);
    pack.loft(panel,[[.04,.115,.019,-.281],[.054,.134,.034,-.281],[.149,.137,.036,-.28],
      [.18,.125,.029,-.28],[.186,.101,.01,-.28]],24,.53);
    pack.loft(edge,[[.191,.11,.013,-.28],[.224,.157,.027,-.271],[.319,.174,.068,-.23],
      [.37,.161,.088,-.198],[.39,.119,.068,-.195],[.393,0,0,-.195]],24,.65);
    pack.cord(thread,[[-.144,.228,-.291],[0,.201,-.296],[.144,.228,-.291]],.002);
    pack.cord('#291f20',[[-.055,.364,-.202],[-.049,.422,-.204],[.049,.422,-.204],[.055,.364,-.202]],.01);
    for (const s of sides) {
      const x=s*.096;
      pack.cord('#261b1d',[[x,.132,-.316],[x,.215,-.299],[x,.313,-.293],[x,.378,-.254],[x,.382,-.169]],.014,8);
      pack.cord(thread,[[x,.151,-.33],[x,.222,-.313],[x,.312,-.307],[x,.37,-.278]],.002);
      hardware.cord(gold,[[x-.019,.174,-.327],[x+.019,.174,-.327],[x+.019,.204,-.317],[x-.019,.204,-.317],[x-.019,.174,-.327]],.004);
      hardware.oval(gold,x,.14,-.332,.005,.005,.003);
      pack.loft('#4a3731',[[.039,.03,.046,-.184,s*.179],[.058,.041,.067,-.184,s*.179],
        [.162,.038,.062,-.184,s*.179],[.174,.041,.066,-.184,s*.179]],12,.75);
    }
    // Enamel mountain patch and a small radio with a luminous tuning dial.
    hardware.oval(gold,0,.284,-.302,.045,.045,.008,24);
    pack.oval('#18222b',0,.284,-.307,.04,.04,.008,24);
    badge.cord('#ecbc72',[[-.031,.275,-.315],[-.008,.299,-.317],[.01,.277,-.317],[.018,.288,-.316],[.031,.275,-.315]],.003);
    badge.oval('#ffb24d',.014,.301,-.316,.006,.006,.003);
    pack.cord(ink,[[-.172,.121,-.21],[-.18,.26,-.218]],.029,10);
    pack.cord(ink,[[-.182,.25,-.216],[-.21,.409,-.221]],.005);
    badge.oval('#75fffa',-.181,.227,-.247,.016,.012,.006);
    pack.cord(thread,[[-.111,.139,-.313],[0,.14,-.32],[.111,.139,-.313]],.0025);
    hardware.oval(gold,-.089,.126,-.321,.006,.017,.004);
    pack.mesh(body);
    hardware.mesh(body,brass);
    badge.mesh(body,light);
  }

  function makeBoot(foot,s) {
    const boot=new Part(), sole='#19151e', upper='#3a2422';
    boot.loft(sole,[[-.104,.054,.133,.071],[-.102,.063,.145,.071],[-.083,.065,.147,.071],
      [-.076,.064,.148,.071,0,1.8],[-.071,.062,.146,.071]],22,.72);
    boot.loft(upper,[[-.073,.061,.144,.071],[-.05,.063,.139,.068],[-.031,.059,.125,.055],
      [-.013,.055,.093,.022],[.009,.055,.073,.003],[.036,.06,.067],
      [.076,.056,.066],[.104,.062,.068],[.111,.052,.062]],22,.8);
    boot.loft(ink,[[.079,.059,.068],[.084,.064,.073],[.107,.064,.073],[.119,.056,.065]]);
    boot.cord('#724737',[[-.054,-.047,.129],[0,-.025,.145],[.054,-.047,.129]],.002);
    for(let i=0;i<5;i++) {
      const y=-.013+.019*i, z=[.118,.084,.071,.068,.067][i];
      boot.cord('#8a674e',[[-.034,y,z-.01],[0,y+.004,z+.002],[.034,y+.009,z-.011]],.003,5);
      boot.oval(thread,s*.036,y+.006,z-.013,.005,.005,.005,7,4);
    }
    boot.mesh(foot,hide);
  }

  function hand(part,s,color,offset=0,raised=false) {
    const start=part.positions.length;
    part.oval(color,0,-.633,.005,.033,.062,.047);
    for (let i=0;i<4;i++) {
      const z=.033-i*.019, y=-.732+[.006,0,.009,.022][i];
      part.cord(color,[[0,-.65,z],[-s*.006,y+.023,z],[-s*.025,y,z+.003],[-s*.032,y+.009,z+.006]],
        t=>.0105-.003*t,6,6);
    }
    if (raised) part.cord(color,[[.012,-.611,.039],[.021,-.616,.078],[.016,-.631,.112]],t=>.017-.008*t);
    else part.cord(color,[[-s*.012,-.607,.023],[-s*.023,-.633,.055],[-s*.029,-.675,.055]],
      t=>.016-.006*t,7);
    for (let i=start+2; i<part.positions.length; i+=3) part.positions[i]+=offset;
  }

  function limb(parent,s,arm) {
    const top=joint(parent,s*(arm ? .21:.1),arm ? .39:.935,0,true);
    const bend=joint(top,0,arm?-.315:-.443,0,true);
    const shape=new Part();
    if (arm) {
      shape.loft(leather,[
        [-.57,.046,.047],[-.546,.053,.054],[-.517,.055,.055],[-.502,.051,.052,0,0,.65],
        [-.456,.059,.063],[-.39,.069,.072],[-.36,.064,.069,0,0,.7],
        [-.346,.069,.071],[-.315,.066,.066],[-.29,.067,.07],[-.27,.072,.073],
        [-.253,.066,.071,0,0,.67],[-.212,.072,.076],[-.152,.077,.082],
        [-.07,.081,.088],[-.002,.085,.093],[.04,.073,.079],[.064,.05,.057],[.073,0,0]
      ],20,1,(p,a,t)=>{p[1]+=.007*sin(a+t*21);p[3]*=.9+.12*sin(a*5+t*4);});
      shape.loft(ink,[[-.606,.032,.044],[-.601,.046,.051],[-.555,.05,.055],[-.545,.047,.053]]);
      shape.loft(suede,[[-.155,.078,.083],[-.148,.08,.085],[-.133,.08,.085],[-.129,.079,.083]]);
      shape.cord(thread,[[s*.083,.004,0],[s*.078,-.131,0],[s*.07,-.26,.003],[s*.067,-.321,.008],[s*.063,-.414,.013],[s*.053,-.551,.015]],.0023,5);
      shape.oval(trim,s*.078,-.072,.001,.009,.043,.042);
      shape.oval('#233543',s*.085,-.072,.001,.006,.036,.035);
      shape.cord(gold,[[s*.091,-.079,-.027],[s*.092,-.057,0],[s*.091,-.079,.027]],.003);
      shape.oval(gold,s*.049,-.571,.004,.004,.009,.009);
      hand(shape,s,'#302125');
    } else {
      shape.loft(jeans,[
        [-.77,.048,.055],[-.726,.056,.064],[-.688,.064,.068,-.009],
        [-.615,.072,.084,-.016],[-.548,.075,.085,-.012],[-.49,.068,.075,-.002],
        [-.468,.073,.079,.002],[-.443,.074,.084,.007],[-.409,.075,.083,.006],
        [-.39,.078,.087],[-.372,.076,.086,0,0,.64],[-.334,.082,.092],
        [-.243,.091,.103],[-.149,.101,.116],[-.059,.107,.124,-.006],
        [.016,.104,.126,-.007],[.073,.092,.109],[.094,.057,.078],[.096,0,0]
      ],20,1,(p,a,t)=>{
        // Flatten the inseam as the two legs meet the waistband.
        const rise=T.MathUtils.smoothstep(p[1],-.155,.005);
        const side=s*sin(a);
        if (side<0) {
          p[0]-=s*.011*rise;
          p[2]+=.085*rise*side*side*Math.tanh(8*cos(a));
        }
        p[3]*=.94+.16*cos(2*a)*(1-rise)+.055*sin(t*30+a*3);
      });
      shape.cord('#485168',[[s*.096,0,-.045],[s*.094,-.16,-.025],[s*.081,-.32,-.017],[s*.072,-.44,-.008],[s*.074,-.59,-.018],[s*.055,-.73,-.009]],.0026,5);
    }
    const bones=[top,bend];
    if (!arm) bones.push(joint(parent,0,0,0,true));
    shape.mesh(parent,arm?hide:cloth,bones);
    const foot=arm?null:joint(bend,0,-.388,0);
    if(foot) makeBoot(foot,s);
    return {top,bend,foot};
  }

  function player(root) {
    const body=joint(root,0,1.063,0), head=joint(body,0,.65,.011);
    const hips=new Part();
    hips.loft(jeans,[[.888,.038,.053],[.94,.07,.105],[.985,.084,.12]],18);
    hips.loft(ink,[[.984,.198,.137],[.994,.201,.139],[1.03,.189,.133]],24,.82);
    hips.oval(gold,0,1.005,.138,.041,.022,.006);
    hips.mesh(root);
    const eyes=makeFace(head), ponytail=makeHair(head), scarf=makeJacket(body);
    makePack(body);
    const arms=sides.map(s=>limb(body,s,true)), legs=sides.map(s=>limb(root,s,false));

    function pose(time,phase,speed,strike,dodge,turn) {
      const move=Math.min(1,speed/5.8), run=Math.max(0,Math.min(1,(speed-5.8)/4.2));
      const stride=sin(phase)*move, breath=sin(time*1.8);
      const reach=T.MathUtils.smoothstep(strike,.04,.22);
      const lean=move*(.09+.16*run)+.16*dodge+.07*reach;
      body.rotation.set(lean+.009*breath,-.14*stride-.34*reach,.035*stride+turn*.13+.36*dodge);
      body.position.y=1.063+.004*breath;
      head.rotation.set(-lean*.82+.022*cos(time*1.3),.1*stride+.09*sin(time*.89)+.26*reach,-body.rotation.z*.55);
      const blink=1-Math.max(0,1-abs(time%4.1-3.23)/.106);
      eyes.scale.y=Math.max(.055,blink);
      // Project the crosswind into the character's local frame. Hair lags the scarf.
      const gust=wind(time)*cos(root.rotation.y);
      const trailing=wind(time-.13)*cos(root.rotation.y);
      ponytail.rotation.set(.18+.045*breath+move*(.18*cos(phase*2-.3)+.2)+run*.26,
        .095*sin(time*1.6),-.18-.17*stride+.038*trailing);
      scarf.rotation.set(.09+.06*breath+move*(.17+.12*cos(phase*2))+.24*run,0,.06*cos(time*2)+.14*stride+.058*gust);
      let lowest=1;
      for (let i=0;i<2;i++) {
        const s=sides[i], ph=phase+i*PI, swing=sin(ph), lift=Math.max(0,-cos(ph-.43));
        const arm=arms[i], leg=legs[i], hit=i===1?reach:0;
        const bend=.102+move*(.13+lift*(.89+run*.62));
        const hip=-.051+move*(swing*(.45+.2*run)-.112-.41*lift);
        const toe=move*(.48*lift+.14*swing);
        leg.top.rotation.set(hip,0,s*.024*(1-move));
        leg.bend.rotation.x=bend;
        leg.foot.rotation.set(toe-hip-bend,s*.082*(1-.6*move),0);
        // Keep the supporting boot on the road across the gait cycle.
        const ankle=.935-.443*cos(hip)-.388*cos(hip+bend);
        lowest=Math.min(lowest,ankle-.104*cos(toe)-(toe>0 ? .208:-.066)*sin(toe));
        const sweep=.13+move*(.22-swing*(.47+.28*run))+.026*s*breath;
        arm.top.rotation.set(sweep*(1-hit)-1.52*hit,0,s*(.124+.04*move+.042*reach));
        arm.bend.rotation.x=-(.28+move*(.45+run*.49-.18*swing))*(1-hit)-.115*hit;
      }
      return -lowest+.006;
    }
    return {pose};
  }

  // Reuse geometry when encounters despawn and return. Animated transforms and
  // opacity stay on the individual encounter, never on the cached template.
  const templates=new Map();
  function instance(key,build) {
    if (!templates.has(key)) templates.set(key,build());
    return templates.get(key).clone();
  }

  function longCoat(part,color,hem,width) {
    part.loft(color,[
      [hem,width,width*.8,-.046,0,.47],[hem+.048,width*.98,width*.79,-.042,0,.75],
      [.62,width*.8,width*.64,-.035],[.87,.23,.173,-.018],[1.02,.195,.146],
      [1.095,.175,.13],[1.29,.209,.146,.013],[1.408,.232,.14],
      [1.47,.205,.118],[1.518,.095,.084],[1.52,0,0]
    ],32,1,(p,a,t)=>{
      const fold=(1-t)**2;
      p[0]*=1+.075*fold*cos(9*a);
      p[2]+=.043*fold*sin(9*a);
      p[1]+=.03*fold*sin(5*a);
      p[3]*=.87+.14*sin(9*a)*fold;
    });
  }

  function hat(part,color,brim,y=0) {
    part.loft(color,[[.047,.093,.115],[.052,brim,brim*1.05],[.065,brim,brim*1.05],
      [.071,.122,.14],[.081,.119,.136,0,0,.43],[.104,.118,.135,0,0,.43],
      [.11,.119,.136],[.163,.105,.115],[.173,.086,.09],[.161,0,0]],20,1,p=>{p[1]+=y;});
  }

  function traveler(profile,seated) {
    const {prop,coatColor:coat,hairColor:hair}=profile;
    const dress=prop==='veil'||prop==='key', hood=prop==='lantern';
    const pale=prop==='hat'?'#100d18':'#b3b8c1';
    const root=new T.Group(), body=new Part(), face=new Part(), eyes=new Part();
    const head=joint(root,0,1.653,0);
    head.name='head';
    const material=new T.MeshStandardMaterial({
      vertexColors:true, roughness:.78, emissive:profile.color,
      emissiveIntensity:.08, transparent:true, opacity:.82
    });
    if (seated) {
      body.loft(coat,[[.892,.202,.148],[1.085,.179,.138],[1.31,.21,.15,.015],
        [1.421,.234,.14],[1.47,.21,.114],[1.519,.101,.092],[1.53,0,0]]);
    } else {
      longCoat(body,coat,dress ? .078:.485,dress ? .42:.285);
      for (const s of sides) {
        body.loft(hair,[[.079,.061,.082,0,s*.122],[.153,.06,.073,0,s*.122],
          [.283,.076,.089,-.012,s*.12],
          [.46,.075,.082,.012,s*.11],[.82,.103,.102,0,s*.107]],12);
        body.loft(ink,[[.003,.07,.14,.058,s*.122],[.027,.073,.147,.058,s*.122],
          [.06,.069,.14,.058,s*.122],[.106,.065,.091,.012,s*.122],
          [.17,.067,.081,0,s*.122],[.181,.06,.074,0,s*.122]],14,.75);
      }
    }
    body.loft(pale,[[1.473,.082,.078],[1.53,.063,.069],[1.61,.059,.067,.009]],12);
    const trim=dress?'#d1d8da':hood?'#56422b':'#272029';
    body.loft(trim,[[1.037,.2,.153],[1.046,.201,.153],[1.094,.181,.138],[1.1,.177,.134]],20);
    for (const s of sides) {
      body.cord(trim,[[s*.07,1.513,.06],[s*.119,1.435,.123],[0,1.248,.161]],
        t=>.006+.022*sin(PI*t));
      if (!dress) body.cord(trim,[[s*.025,1.293,.16],[s*.025,1.062,.152],[s*.025,.82,.155]],.005);
      const arm=joint(root,s*.22,1.401,0), sleeve=new Part();
      if (s===1) arm.name='hitchArm';
      sleeve.loft(coat,[[-.567,.053,.055,.066],[-.548,.061,.063,.064],[-.42,.069,.072,.025],
        [-.315,.072,.076],[-.27,.067,.071,0,0,.61],[-.13,.082,.09],
        [0,.082,.091],[.056,.062,.073],[.074,0,0]],12);
      sleeve.loft(trim,[[-.586,.048,.055,.07],[-.578,.061,.064,.07],[-.535,.062,.067,.062]],12);
      hand(sleeve,s,pale,.071,s>0 && !seated);
      sleeve.mesh(arm,material);
      arm.rotation.set(seated?-.51:s>0?-.95:-.14,0,s*(seated ? .068:s>0 ? .52:.16));
      if (s<0) arm.name='propArm';
      face.oval(pale,s*.091,-.018,-.01,.016,.034,.018,8,5);
      face.cord(hair,[[s*.016,.026,.11],[s*.044,.03,.097],[s*.069,.021,.073]],.005);
      eyes.oval(prop==='hat'?'#ff2538':'#daffff',s*.041,.003,.102,.02,.008,.009);
    }
    for (let i=0;i<4&&!dress;i++) body.oval('#91724b',0,1.214-i*.085,.155,.01,.01,.007,8,4);
    if (prop==='sparks') body.loft('#dfad58',[[1.308,.212,.154,.012],[1.353,.223,.154,.009]],20);
    if (prop==='veil') for(let i=0;i<5;i++) body.oval('#ffdee1',.1+.027*cos(i*1.26),1.42+.026*sin(i*1.26),.142,.021,.021,.015,8,4);
    body.mesh(root,material);
    face.loft(pale,[[-.131,0,0,.042],[-.124,.041,.052,.041],[-.093,.07,.083,.018],
      [-.04,.093,.108],[.002,.096,.11],[.062,.098,.116,-.006],[.103,.076,.09],
      [.134,.04,.06],[.138,0,0]],20,1,(p,a)=>{
      if (cos(a)>.4) p[3]*=1-.74*Math.exp(-((abs(p[0])-.04)**2)/.0005-p[1]**2/.00055);
    });
    if (prop!=='hat') {
      face.loft(pale,[[-.053,.008,.005,.109],[-.044,.019,.021,.114],[.017,.009,.012,.1]],10);
      face.cord('#584554',[[-.026,-.071,.099],[0,-.073,.107],[.026,-.071,.099]],.0035);
    }
    face.oval(hair,0,.054,-.032,.108,.106,.111);
    if (dress) {
      for (const s of sides) face.cord(hair,[[s*.047,.104,.029],[s*.09,.051,.006],
        [s*.101,-.084,-.036],[s*.115,-.212,-.073],[s*.151,-.296,-.071]],t=>.008+.049*(1-t*t),9);
      face.oval(hair,0,-.048,-.091,.116,.18,.069);
      if (prop==='veil') face.loft('#bddcdb',[[-.405,.194,.094,-.136],[-.18,.145,.123,-.094],
        [.068,.129,.117,-.063],[.143,.074,.077,-.036],[.164,0,0]],20);
    } else if (hood) {
      face.oval(coat,0,.026,-.069,.15,.189,.154);
      face.cord(coat,[[-.098,-.157,0],[-.128,.035,.055],[0,.162,.075],[.128,.035,.055],[.098,-.157,0]],.038,10,19);
    } else hat(face,hair,prop==='hat' ? .214:.135);
    face.mesh(head,material);
    eyes.mesh(head,light);
    if (!seated && (hood || prop==='key')) {
      const charm=new Part(), bulb=new Part();
      const arm=root.getObjectByName('propArm');
      charm.cord(gold,[[-.055,-.753,.101],[0,-.644,.1],[.055,-.753,.101]],.007);
      if (hood) {
        bulb.oval('#7dfcff',0,-.83,.104,.06,.084,.06);
        for(const y of [-.93,-.758]) charm.loft(trim,[[y,.082,.082,.104],[y+.021,.082,.082,.104],[y+.043,.038,.038,.104]],12);
        for(const s of sides) charm.cord(trim,[[s*.068,-.913,.104],[s*.068,-.747,.104]],.008);
        bulb.mesh(arm,light);
      } else {
        charm.cord(gold,[[-.055,-.753,.101],[0,-.77,.101],[.055,-.753,.101]],.007);
        charm.cord(gold,[[0,-.77,.101],[0,-.877,.101],[.031,-.877,.101]],.01);
      }
      charm.mesh(arm,brass);
    }
    return root;
  }

  function hitchhiker(profile,seated=false) {
    const root=instance(profile.id+(seated?'-cabin':''),()=>traveler(profile,seated));
    const material=root.children.find(o=>o.isMesh).material.clone();
    root.traverse(o=>{if(o.isMesh && o.material.transparent)o.material=material;});
    return {root,headGrp:root.getObjectByName('head'),hitchArm:root.getObjectByName('hitchArm'),
      propArm:root.getObjectByName('propArm'),material};
  }

  // A dark, long-coated figure for street corners, the mirror and headlights.
  function shadow(parent,material,point=false,eyes=null,aura=null) {
    const figure=instance(eyes?'headlight':point?'point':'shadow',()=>{
      const root=new T.Group(), shape=new Part();
      longCoat(shape,'#ebebeb',.42,.312);
      shape.loft('#cccccc',[[1.43,.087,.09],[1.565,.073,.078],[1.584,.063,.08,.018],
        [1.62,.084,.096,.016],[1.687,.099,.116],[1.753,.098,.112],[1.8,0,0]]);
      for (const s of sides) {
        const x=s*.113;
        shape.cord('#d2d2d2',[[x,.068,0],[x,.39,.017],[x,.67,0]],.079,9,5);
        shape.oval('#b9b9b9',x,.069,.047,.077,.068,.146,10,5);
        const raised=point&&s>0;
        const hand=raised?[.53,1.428,.548]:[s*.274,.791,.081];
        shape.cord('#ffffff',[[s*.12,1.419,0],[s*.222,1.391,.01],
          raised?[.36,1.365,.259]:[s*.284,1.107,-.017],hand],t=>.094-.042*t,10,10);
        shape.oval('#e4e4e4',...hand,.045,.083,.062,9,6);
        if(raised) shape.cord('#eeeeee',[hand,[.603,1.477,.674]],.016);
        shape.cord('#888888',[[s*.052,1.51,.088],[s*.119,1.433,.124],[0,1.23,.16]],.019);
      }
      hat(shape,'#c6c6c6',.184,1.68);
      shape.mesh(root);
      if (eyes) {
        const gaze=new Part();
        for(const s of sides) gaze.oval('#ffffff',s*.04,1.68,.107,.021,.011,.009);
        gaze.mesh(root,light);
      }
      return root;
    });
    const mesh=figure.children[0];
    mesh.material=material;
    if (eyes) figure.children[1].material=eyes;
    if (aura) {
      const halo=mesh.clone();
      halo.material=aura;
      halo.scale.set(1.13,1.03,1.09);
      halo.position.z=-.062;
      figure.add(halo);
    }
    parent.add(figure);
  }

  function hound(fur,embers,fire) {
    const coal='#271620', dark='#160f18', mane='#492026';
    // Deep rib cage, tucked flank and a lowered neck leading into the muzzle.
    fur.loft(coal,[[.39,0,0,.29],[.45,.18,.31,.26],[.54,.251,.522,.124],
      [.668,.265,.734,0],[.814,.272,.724,.007],[.932,.201,.601,.03],
      [1.005,.131,.388,.198],[1.04,0,0,.39]],22);
    fur.cord(mane,[[0,.723,.314],[0,.925,.535],[0,.905,.799]],t=>.234+.06*sin(t*PI),16);
    fur.oval(coal,0,.852,.903,.242,.246,.236,16,10);
    fur.loft(dark,[[.57,.089,.119,1.118],[.609,.13,.191,1.105],[.676,.14,.194,1.105],
      [.702,.118,.164,1.135],[.768,.149,.225,1.1],[.841,.141,.178,1.064],[.929,.118,.123,.989]],16,.8);
    fur.oval('#0c0810',0,.781,1.297,.094,.054,.053);
    fur.cord(coal,[[0,.781,-.568],[.12,.688,-.957],[.359,.754,-1.24],[.52,1.018,-1.385],[.647,1.159,-1.55]],
      t=>.004+.128*(1-t*t),10,14);
    for(const s of sides) {
      for(const front of [false,true]) {
        const x=s*(front ? .216:.19), z=(front ? .421:-.432)+s*.076;
        const knee=front?z-.02:z+.144, heel=front?z-.006:z-.15;
        fur.loft(coal,[[.073,.06,.059,heel,x],[.153,.066,.065,heel,x],[.283,.063,.074,heel,x],
          [.43,.091,.11,knee,x],[.604,.126,.158,z,x],[.764,.134,.169,z,x],[.925,.064,.089,z,x],[.949,0,0,z,x]],12);
        fur.oval(dark,x,.092,heel+.043,.105,.079,.145,10,6);
        for (let k=-1;k<=1;k++) fur.oval('#714239',x+k*.052,.057,heel+.158,.026,.029,.068,7,4);
        embers.cord(fire,[[x,.131,heel+.039],[x+s*.053,.239,heel+.02],[x+s*.06,.28,heel+.012]],.009,5);
      }
      fur.loft(mane,[[.949,.101,.113,.813,s*.157],[1.106,.093,.082,.766,s*.203],
        [1.31,.029,.034,.707,s*.242],[1.392,0,0,.696,s*.265]],11);
      embers.cord(fire,[[s*.16,1.02,.914],[s*.205,1.144,.836],[s*.254,1.324,.724]],t=>.034*(1-t),7);
      for(let i=0;i<5;i++) fur.cord(i%2?coal:mane,
        [[s*.144,.969,.807-i*.078],[s*.281,.868,.748-i*.093],[s*.346,.762,.601-i*.099]],t=>.096*(1-t),7,5);
      fur.cord(mane,[[s*.05,.913,1.104],[s*.143,.955,1.073],[s*.234,1.04,.967]],t=>.046-.019*t,8);
      embers.cord('#ffda81',[[s*.063,.861,1.126],[s*.121,.889,1.112],[s*.188,.917,1.045]],t=>.005+.022*sin(t*PI),8);
      embers.cord(fire,[[s*.09,.676,1.29],[s*.142,.693,1.189],[s*.148,.721,1.108]],.009);
      for(let i=0;i<3;i++) fur.loft('#e6b992',[[.59+i*.021,0,0,1.219-i*.049,s*.122],
        [.694+i*.009,.021,.024,1.219-i*.049,s*.135]],7);
      embers.cord(fire,[[s*.213,.974,.89],[s*.266,.891,.76],[s*.246,.816,.737],[s*.274,.727,.638]],.012);
    }
    for(let i=0;i<8;i++) {
      const z=.658-i*.148, h=1.137-.023*i;
      embers.cord(i%2?fire:'#ffb33c',[[0,h-.192,z],[0,h,z-.09],[0,h+.156-i*.012,z-.215]],
        t=>.069*(1-t),7,6);
    }
  }

  function wraith(robe,runes,kind,color) {
    const cloak=kind===3?'#401728':'#222139', inner='#100f20', edge=kind===2?'#a57c47':'#635574';
    robe.loft(cloak,[
      [.097,.544,.425,-.163],[.286,.497,.386,-.15],[.557,.409,.325,-.086],[.933,.303,.247],
      [1.155,.251,.189],[1.306,.296,.206],[1.553,.432,.248],[1.656,.325,.221],[1.715,.171,.184]
    ],44,1,(p,a,t)=>{
      const fold=1-t;
      p[0]+=.066*fold*sin(a*11);
      p[2]+=.056*fold*cos(a*11);
      p[1]+=fold**6*(.106*cos(a*7)+.118*sin(3*a));
      p[3]=.76+.25*sin(11*a);
    });
    robe.oval(inner,0,1.857,-.038,.263,.329,.246,20,12);
    robe.oval('#080612',0,1.852,.155,.178,.236,.105,18,12);
    for(const s of sides) {
      robe.cord(cloak,[[0,2.138,.062],[s*.181,2.039,.116],[s*.218,1.784,.119],[s*.362,1.564,.056]],.071,10,13);
      robe.cord(edge,[[0,2.114,.154],[s*.171,2.021,.193],[s*.182,1.793,.193],[s*.332,1.575,.193],[0,1.36,.245]],.018);
      robe.cord(cloak,[[s*.294,1.54,.015],[s*.477,1.471,0],[s*.53,1.152,.066],[s*.621,1.031,.286]],
        t=>.127+.036*cos(t*tau),12);
      robe.oval(inner,s*.615,1.04,.273,.148,.154,.101);
      robe.cord(edge,[[s*.592,1.06,.25],[s*.612,1.04,.279]],.163,12,2);
      robe.cord(inner,[[s*.57,1.079,.218],[s*.644,.995,.379],[s*.67,.987,.459]],.074,9);
      for(let i=0;i<4;i++) {
        const x=s*(.606+i*.042);
        robe.cord('#ada1a3',[[x,.999,.438],[x,.984,.544],[x-s*.013,.895+.014*i,.591]],t=>.025-.021*t,6,6);
      }
      for(let j=0;j<4;j++) {
        const x=s*(.117+j*.096);
        robe.cord(inner,[[x*.59,1.282,.061],[x,.579,.081],[x*1.42,.04+.116*sin(j*6+s),-.301]],
          t=>.094*(1-t**3),7);
      }
      runes.cord(color,[[s*.038,1.85,.267],[s*.087,1.876,.258],[s*.129,1.89,.247]],t=>.005+.017*sin(PI*t));
      runes.cord(color,[[0,1.317,.23],[s*.152,1.116,.18],[s*.216,.756,.222],[s*.296,.274,.234]],.009);
    }
    if(kind===1) {
      robe.loft('#d6c5ec',[[1.631,.012,.021,.228],[1.741,.113,.064,.191],[1.8,.146,.078,.185],
        [1.861,.154,.057,.174],[1.943,.154,.069,.183],[2.028,.096,.053,.181],[2.068,0,0,.163]],20);
      runes.cord(color,[[.029,2.05,.224],[-.018,1.92,.261],[.02,1.804,.273],[-.024,1.76,.269],[0,1.642,.252]],.007);
      for(const s of sides) for(let i=0;i<3;i++) {
        const x=s*(.814+.126*i), y=1.34+.411*i;
        runes.loft(color,[[y-.273,0,0,0,x-s*.128],[y,.083,.065,0,x],[y+.262,0,0,0,x+s*.114]],5);
      }
    } else if(kind===2) {
      // Tarnished bell crown and suspended clapper.
      robe.loft(edge,[[2.002,.334,.309],[2.036,.336,.311],[2.098,.245,.234],[2.251,.201,.195],
        [2.32,.134,.141],[2.352,.058,.063],[2.407,0,0]],24);
      runes.loft(color,[[2.04,.331,.311],[2.056,.31,.29]],24);
      robe.cord(edge,[[0,1.64,.205],[0,1.503,.268]],.019);
      runes.oval(color,0,1.479,.273,.058,.066,.055);
    } else {
      for(let j=-3;j<=3;j++){
        const x=j*.085;
        robe.cord(edge,[[x,1.979,.129],[x*1.15,2.18,.093],[x*1.54,2.704-abs(j)*.099,0]],t=>.041*(1-t),7);
        runes.oval(color,x*1.54,2.704-abs(j)*.099,0,.027,.035,.027,8,5);
      }
    }
  }

  function spirit(parent,kind,color) {
    const model=instance('spirit'+kind,()=>{
      const root=new T.Group(), body=new Part(), accents=new Part();
      if (kind===0) hound(body,accents,color);
      else wraith(body,accents,kind,color);
      const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.47,
        emissive:color,emissiveIntensity:.043});
      body.mesh(root,material);
      accents.mesh(root,light);
      return root;
    });
    parent.add(model);
  }

  return {wind, player, hitchhiker, shadow, spirit};
})();
