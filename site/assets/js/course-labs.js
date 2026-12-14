/* Offline teaching models only. All angles, gains and signals here are illustrative. */
(() => {
  'use strict';
  const host = document.querySelector('[data-interactive]');
  if (!host) return;
  const zh = document.documentElement.lang.startsWith('zh');
  const t = (en, cn) => zh ? cn : en;
  const mint = '#73efdd', gold = '#ffc07d', lavender = '#baacff', gray = '#91a9bf', white = '#e9effa';
  const rad = a => a * Math.PI / 180;
  const point = (x,y,r,deg) => [x+r*Math.cos(rad(deg)), y+r*Math.sin(rad(deg))];
  const line = (x,y,a,b,color=gray,width=2,dash='') => `<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash || 'none'}"/>`;
  const dot = (x,y,r,color,fill=color,width=2) => `<circle cx="${x}" cy="${y}" r="${r}" stroke="${color}" fill="${fill}" stroke-width="${width}"/>`;
  const label = (x,y,text,color=white,align='middle') => `<text x="${x}" y="${y}" fill="${color}" text-anchor="${align}">${text}</text>`;
  const path = (pts,color,width=3) => `<polyline fill="none" stroke="${color}" stroke-width="${width}" points="${pts.map(p => p.join(',')).join(' ')}"/>`;
  const bar = (x,y,width,height,color) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="4" fill="${color}"/>`;
  const axis = () => line(55,200,470,200)+line(55,25,55,200)+[60,95,130,165].map(y => line(55,y,470,y,'#284053',1,'4 6')).join('');
  const dial = (x,y,r,a,color,name) => {
    const end = point(x,y,r*.77,a-90);
    return dot(x,y,r,color,'#102737')+line(x,y-r+5,x,y+r-5,gray,1,'3 5')+
      line(x-r+5,y,x+r-5,y,gray,1,'3 5')+line(x,y,...end,color,4)+dot(...end,5,color)+label(x,y+r+30,name,color);
  };

  // A slider is [label, min, max, initial value, step, unit, decimal places].
  function model(note, sliders, choices, calculate) {
    host.innerHTML = `<p class="lab-note">${note}</p>
      <svg viewBox="0 0 500 246" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"></svg>
      ${sliders.length ? '<div class="knobs">'+sliders.map(([name,min,max,value,step],i) =>
        `<div><label for="knob-${i}"><output aria-hidden="true" for="knob-${i}"></output>${name}</label><input id="knob-${i}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></div>`).join('')+'</div>' : ''}
      ${choices.length ? '<div class="lab-buttons">'+choices.map(title => `<button type="button">${title}</button>`).join('')+'</div>' : ''}
      <p class="result" aria-live="polite"></p>`;
    const controls = Array.from(host.querySelectorAll('input'));
    const buttons = Array.from(host.querySelectorAll('button'));
    const outputs = host.querySelectorAll('output');
    let choice = 0;
    function draw() {
      const v = controls.map((control,i) => {
        const n = control.valueAsNumber;
        outputs[i].textContent = n.toFixed(sliders[i][6] || 0) + sliders[i][5];
        return n;
      });
      buttons.forEach((button,i) => button.setAttribute('aria-pressed',String(i === choice)));
      const [svg, narrative] = calculate(v, choice);
      host.querySelector('svg').innerHTML = svg;
      host.querySelector('.result').textContent = narrative;
    }
    controls.forEach(control => control.addEventListener('input', draw));
    buttons.forEach((button,i) => button.addEventListener('click', () => {choice=i; draw();}));
    draw();
    host.closest('.model-lab').hidden = false;
  }

  const labs = {
    system() {
      model(t('View both marks along the rotation axis. Turn the ball and palm together, then hold the palm still. Clockwise is positive.', '沿转轴观察两个标记。先让球与手掌同步旋转，再固定手掌只转球。以顺时针为正。'),
        [[t('Ball','球面'),0,180,40,5,'°'], [t('Palm','手掌'),0,180,40,5,'°']], [], ([ball,palm]) => {
          const angle = ball-palm;
          const svg = dial(84,111,58,ball,mint,t('Ball','球面'))+label(167,118,'−')+
            dial(247,111,58,palm,lavender,t('Palm','手掌'))+label(327,118,'=')+
            dial(410,111,58,angle,gold,t('In hand','相对转角'));
          return [svg,t(`In-hand rotation: ${ball}° − ${palm}° = ${angle}°. ${angle === 90 ? 'Quarter turn reached.' : 'Try to reach +90°.'}`,
            `相对手掌的转角：${ball}° − ${palm}° = ${angle}°。${angle === 90 ? '达到目标转角。' : '试着让相对转角达到 +90°。'}`)];
        });
    },
    grasp() {
      model(t('Two vertical pads hold a centered 200 g object. Compare the maximum upward friction with the weight.','两个竖直指垫夹住重心居中的 200 g 物体。比较向上摩擦力的上限与重力。'),
        [[t('Friction μ','摩擦系数 μ'),.1,.8,.4,.05,'',2],[t('Per jaw','每侧夹持力'),1,8,3,.1,' N',1]],[],([mu,n]) => {
          const weight = .2*9.81, capacity = 2*mu*n;
          const scale = 266 / Math.max(4,capacity);
          const row = (y,title,f,c) => label(24,y+18,title,c,'start')+bar(116,y,266,22,'#1a3445')+bar(116,y,scale*f,22,c)+label(478,y+18,f.toFixed(2)+' N',c,'end');
          const svg = label(250,38,t('Available vs. required','上限与需求'))+row(77,'2μN',capacity,mint)+row(145,'mg',weight,gold)+line(116+scale*weight,60,116+scale*weight,188,white,1.6,'3 5')+label(250,219,`N ≥ ${(weight/(2*mu)).toFixed(2)} N`,gray);
          const ok = capacity>=weight;
          return [svg, t(`Vertical margin: ${(capacity-weight).toFixed(2)} N. ${ok ? 'Enough in this model. Check torque separately.' : 'Insufficient: the object slides.'}`,
            `竖直余量：${(capacity-weight).toFixed(2)} N。${ok ? '在此模型中能承重，仍须单独检查力矩。' : '支撑不足，物体会下滑。'}`)];
        });
    },
    drive() {
      model(t('At 0.12 N·m of winch torque and 60° of rotation, look for at least 12 N tension and 8 mm travel.','绞盘力矩 0.12 N·m，转角 60°。寻找张力至少 12 N、收绳量至少 8 mm 的半径。'),
        [[t('Winch radius','绞盘半径'),4,12,8,.1,' mm',1]],[],([r]) => {
          const f = 120/r, s = r*Math.PI/3;
          const R = 7*r, end = point(111,120,R,-30);
          const svg = dot(111,120,R,mint,'#173445')+line(111,120,...end,gold,3)+line(111,120,111,120-R,gray,2,'4 3')+
            dot(111,120,4,white)+line(111,120-R,212,120-R,white,3)+label(111,231,`r = ${r} mm`)+
            label(245,78,`F = ${f.toFixed(2)} N`,mint,'start')+bar(245,91,206*f/30,12,mint)+line(327,87,327,107,white)+
            label(245,155,`s = ${s.toFixed(2)} mm`,gold,'start')+bar(245,168,206*s/13,12,gold)+line(372,164,372,184,white);
          const pass = f>=12 && s>=8;
          return [svg,t(`Tension ${f.toFixed(2)} N · Take-up ${s.toFixed(2)} mm. ${pass?'Both requirements met.': f<12?'Too little tension.':'Too little travel.'}`,
            `张力 ${f.toFixed(2)} N · 收绳 ${s.toFixed(2)} mm。${pass?'两项均达标。': f<12?'张力不足。':'行程不足。'}`)];
        });
    },
    sensing() {
      model(t('A synthetic noise band spans ±0.05 N. Compare five samples on fingertip 0 of each finger. A frozen zero is not a new measurement.', '示例空载噪声带为 ±0.05 N。比较两个 0 号指尖模块的五次读数。停在旧的零值不等于测到了零。'),[],
        [t('Contact','接触'),t('No contact','无接触'),t('Feedback failure','反馈失效')],(_,m) => {
          const data = [[.01,.32,.69,.65,.66],[.01,.27,.51,.58,.55],[.01,.02,.01,.03,.02]];
          const svg = [0,1].map(i=>{
            const x=32+i*248, missing = m===2 && i===1, color=missing?gold:i?lavender:mint;
            const samples = data[m===1 ? 2 : i];
            return label(x,38,i?t('Index · 0','食指 · 0'):t('Thumb · 0','拇指 · 0'),white,'start')+
              bar(x,162,181,16,'#324359')+line(x,54,x,180,gray,1)+
              (missing ? line(x,170,x+180,170,gold,2,'5 6') : path(samples.map((v,j)=>[x+j*45,170-v*150]),color))+
              label(x,211,missing?t('0 N · stale','0 N · 已过期'):`${samples[4].toFixed(2)} N · ${t('live','更新中')}`,color,'start');
          }).join('');
          return [svg,[t('Both tips: sustained contact evidence. The ball may still slip.', '两指都有持续接触的证据。球仍可能打滑。'), t('Neither tip reports a signal outside the noise band.', '两指都在更新，均未检出超出噪声带的接触。'),t('Thumb: contact supported. Index: unknown, not safe to infer a smaller grip force.', '拇指有接触证据。食指状态未知，不能据此推断夹持力减小。')][m]];
        });
    },
    control() {
      model(t('Simulated 20° → 22° step. Adjust one gain at a time. These are dimensionless classroom settings, not hardware gains.', '仿真目标由 20° 变为 22°。一次只改一个参数。这是归一化教学模型，不是真机增益。'),
        [['P',2,32,18,1,''],['I',0,5,0,.5,'',1],['D',0,10,2,.5,'',1]],[],([kp,ki,kd]) => {
          // A unit-inertia joint with viscous damping and a linear return spring.
          let q=0,v=0,integral=0,peak=0;
          const step=.005, samples=[];
          for(let n=0;n<=1200;n++) {
            if(n%6===0) samples.push(q);
            peak=Math.max(peak,q);
            const e=2-q;
            integral+=e*step;
            v+=(kp*e+ki*integral-kd*v-2*v-q)*step;
            q+=v*step;
          }
          const y=v=>200-42*v;
          const svg=axis()+line(55,y(2),470,y(2),gold,2,'6 5')+label(46,206,'20°',gray,'end')+
            label(46,y(2)+5,'22°',gold,'end')+label(46,y(4)+5,'24°',gray,'end')+
            path(samples.map((val,i)=>[55+415*i/200,y(val)]),mint)+label(55,228,'0 s',gray)+label(456,228,'6 s',gray);
          const over=Math.max(0,(peak-2)/2)*100;
          return [svg,t(`Peak ${(20+peak).toFixed(2)}° · Overshoot ${over.toFixed(1)}% · At 6 s: ${(20+samples.at(-1)).toFixed(2)}°.`,
            `峰值 ${(20+peak).toFixed(2)}° · 超调 ${over.toFixed(1)}% · 6 秒时 ${(20+samples.at(-1)).toFixed(2)}°。`)];
        });
    },
    teleop() {
      model(t('Cost = tip error + λ × joint change. The two poses are schematic. Move the slider to change the penalty for motion.', '代价 = 指尖距离误差 + λ × 角度变化。下图为两种候选姿态示意。拖动滑块，改变对动作突变的惩罚。'),
        [['λ',0,.4,.2,.01,' mm/°',2]],[],([lambda])=>{
          const scores=[1+20*lambda,3+5*lambda];
          const svg=scores.map((score,i)=>{
            const x=i?268:21, col=i?lavender:mint;
            const target=[x+169,62];
            const elbow=[x+60,i?92:73], tip=[x+169,62+(i?24:8)];
            const pts=[[x+16,171],elbow,tip];
            return label(x+18,37,i?'B':'A',col)+path(pts,col,9)+pts.map(p=>dot(...p,7,white,'#1a3042')).join('')+
              dot(...target,4,gold)+line(...tip,...target,gold,2,'3 4')+label(x+124,42,i?'3 mm':'1 mm',gold)+
              label(x+128,143,i?'Δq = 5°':'Δq = 20°',gray)+label(x+102,218,`J = ${score.toFixed(2)} mm`,col);
          }).join('');
          const best = Math.abs(scores[0]-scores[1])<1e-6 ? 'A = B' : scores[0] < scores[1] ? 'A' : 'B';
          return [svg,t(`Lower cost: ${best}. The preference changes near λ = 0.133 mm/°.`, `代价更低的候选：${best}。两者的分界约为 λ = 0.133 mm/°。`)];
        });
    },
    learning() {
      model(t('The three circles are training samples. Move from the initial line to the first update, then the exact fit. SGD learning rate: 0.1.', '三个圆点代表训练样本。比较初始直线、更新一步与精确拟合。SGD 学习率为 0.1。'), [],
        [t('Initial','初始'),t('One step','更新一步'),t('Exact fit','精确拟合')],(_,i)=>{
          const w=[0,7/15,.5][i];
          const loss=14/3*(w-.5)**2;
          const svg=axis()+[1,2,3].map(x=>{
            const u=55+125*x,y=200-x*52;
            return line(u,y,u,200-x*w*104,lavender,3,'5 4')+label(u,227,x,gray)+dot(u,y,6,gold)+label(u-15,y-8,(x/2).toFixed(1),gold,'end');
          }).join('')+line(55,200,454,200-399/125*w*104,mint,3)+label(479,221,'x',gray)+label(32,34,'y',gray)+label(145,40,'ŷ = wx',mint);
          return [svg,`w = ${w.toFixed(4)} · MSE = ${loss.toFixed(5)} · ${t('Gradient','梯度')} = ${(28/3*(w-.5)).toFixed(4)}`];
        });
    },
    policy() {
      model(t('The shaded band spans 80° to 100°. Judge the final angle and whether the ball stayed in the hand. These traces are synthetic.', '目标带为 80° 至 100°。判断终止角度是否达标、球有没有掉落。三条曲线均为教学示意。'),[],
        [t('Trial A','轨迹 A'),t('Trial B','轨迹 B'),t('Trial C','轨迹 C')],(_,i)=>{
          const trace=[[0,11,28,56,74,83,89,92],[0,28,58,90,110,114,84,73],[0,24,43,67,82,91]][i];
          const lost=i===2, angle=trace.at(-1),error=Math.abs(90-angle);
          const pts=trace.map((a,j)=>[55+j*55,200-a*1.42]);
          const svg=axis()+bar(55,58,415,28.4,'#183f42')+line(55,72.2,470,72.2,gray,1.5,'6 4')+
            label(45,78,'90°',mint,'end')+label(45,206,'0°',gray,'end')+path(pts,mint,3)+dot(...pts.at(-1),6,lost?gold:white)+
            label(261,228,t('Time →','时间 →'),gray)+label(pts.at(-1)[0],pts.at(-1)[1]-18,lost?t('Drop','掉落'):`${angle}°`,gold);
          const verdict=lost ? t('Dropped: fail','掉落，失败') : error<=10 ? t('Retained: pass','未掉落，成功') : t('Retained, but outside band: fail','未掉落，但超出目标带，失败');
          return [svg,t(`Final ${angle}° · Error ${error}° · ${verdict}`,`末角 ${angle}° · 误差 ${error}° · ${verdict}`)];
        });
    }
  };
  labs[document.body.dataset.lesson]();
})();
