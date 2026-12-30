// Run with node tests/music.js. No browser, audio device or installed packages required.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const page=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8')
const script=page.match(/<script>([\s\S]*?)<\/script>/)[1]
new vm.Script(script)
const core=script.slice(0,script.indexOf('const $=id=>'))
const presets=script.slice(script.indexOf('const layers='),script.indexOf('const presets='))
const api='Muar,BANK,unpack,buildInstruments,genres,moods,influences,evolution,newPreset,toggleSelection,createMesh,createMotion'
const {Muar,BANK,unpack,buildInstruments,genres,moods,influences,evolution,newPreset,toggleSelection,createMesh,createMotion}=vm.runInThisContext(
  '(function(){'+core+presets+';return {'+api+'}})()'
)
const bank=buildInstruments(unpack(BANK))
function config(mood,genre,influence=0,speed=2){
  return {...newPreset(mood,[].concat(genre)),influence:[].concat(influence),evolution:speed,seed:42}
}
function checkStep(p){
  p.voices.length=0
  p.step()
  for(const v of p.voices){
    assert.ok(v.ratio>0&&Number.isFinite(v.ratio)&&v.buf.L.length>0)
    assert.ok(Number.isFinite(v.l+v.r+v.release+v.age+v.k))
  }
}
// Keep the previous notes alive so slurs can find their actual predecessors.
function* performedSteps(p,count){
  const left=new Float32Array(p.fs),right=left.slice()
  for(let i=0;i<count;i++){
    const prior=p.voices.length
    p.step()
    yield p.voices.slice(prior)
    const frames=Math.ceil(p.phase)
    p.render(left.subarray(0,frames),right.subarray(0,frames))
  }
}
function checkCombinations(){
  const grooves=new Set()
  for(let m=0;m<moods.length;m++)for(let g=0;g<genres.length;g++)for(let f=0;f<influences.length;f++){
    const s=config(m,g,f),p=new Muar(48000,bank,s)
    assert.ok(s.bpm>=60&&s.bpm<=180)
    assert.equal(s.levels[0]===0,!!genres[g].quiet)
    const parts=new Set(),bassSteps=[]
    let featured=false
    const render=new Float32Array(4096)
    const right=new Float32Array(render.length)
    p.render(render,right)
    for(const channel of [render,right])assert.ok(channel.every(Number.isFinite)&&channel.some(v=>Math.abs(v)>.0001))
    for(let i=1;i<=128;i++){
      for(const v of p.voices){
        parts.add(v.kind)
        if(i<=16&&v.kind===1)bassSteps.push(i-1)
        if(f&&v.kind===3&&v.id===influences[f].voice)featured=true
      }
      checkStep(p)
    }
    for(const kind of [0,1,2,3])assert.ok(parts.has(kind))
    if(f)assert.ok(featured,influences[f].name+' missing from '+genres[g].name)
    assert.deepEqual(bassSteps,genres[g].low)
    grooves.add(bassSteps.join(','))
  }
  assert.equal(moods.length*genres.length*influences.length,550)
  assert.equal(grooves.size,genres.length)
  console.log('All 550 combinations produce stereo audio and valid events.')
}
function checkPhrasing(){
  for(let m=0;m<moods.length;m++)for(let g=0;g<genres.length;g++)for(let seed=1;seed<=30;seed++){
    const p=new Muar(48000,bank,{...config(m,g,0,0),seed:seed*1591})
    const phrases=[[],[]]
    for(let i=0;i<256;i++){
      checkStep(p)
      const lead=p.voices.find(v=>v.kind===3)
      if(!lead)continue
      const pitch=Math.round(lead.buf.root+12*Math.log2(lead.ratio*p.fs/lead.buf.rate))
      const phrase=phrases[Math.floor(i/128)]
      const previous=phrase.at(-1)??phrases[0].at(-1)
      if(previous)assert.ok(Math.abs(previous.pitch-pitch)<=6,genres[g].name+' octave jump')
      phrase.push({step:i%128,pitch,hold:lead.release})
    }
    assert.ok(phrases[0].some(n=>n.hold>4*p.fs*15/p.bpm),genres[g].name+' has no sustained notes')
    assert.ok(phrases[0].every(n=>n.pitch>=52&&n.pitch<=76))
    assert.deepEqual(phrases[0],phrases[1],'Evolution Off changed the melody')
  }
  console.log('Melodic intervals, sustained notes and repeated phrases verified across 1,500 arrangements.')
}
function checkInterpretation(){
  for(const [m,g,f] of [[0,6,0],[2,5,0],[0,3,0],[1,8,0],[2,7,0],[0,9,0],[1,[5,6,9],[4,9]]]){
    const state={...config(m,g,f,0),seed:2026}
    const p=new Muar(48000,bank,state),copy=new Muar(48000,bank,state)
    let changes=0,returns=0
    const bars=[]
    for(let i=0;i<128*6;i++){
      checkStep(p)
      checkStep(copy)
      if(i%16===0)bars.push([])
      const solo=q=>q.voices.filter(v=>v.kind===3&&v.id===q.score.soloist).at(-1)
      const v=solo(p)
      if(!v)continue
      const other=solo(copy)
      assert.equal(v.age,other.age)
      assert.equal(v.l,other.l)
      assert.ok(v.age<=0)
      bars.at(-1).push({note:v.note,time:v.age/p.fs,gain:v.l})
    }
    for(let bar=8;bar<bars.length;bar++){
      const now=bars[bar],last=bars[bar-8]
      assert.deepEqual(now.map(v=>v.note),last.map(v=>v.note))
      if(now.length<2)continue
      const strongest=line=>line.reduce((k,v,j)=>v.gain>line[k].gain?j:k,0)
      returns++
      if(strongest(now)!==strongest(last))changes++
      assert.ok(now.every((v,j)=>Math.abs(v.time-last[j].time)<.05))
      assert.ok(now.some((v,j)=>Math.abs(v.gain-last[j].gain)>.001))
    }
    assert.ok(returns&&changes,'The solo never moved its accent')
    assert.ok(Object.values(p.score.readings).every(memory=>memory.length<=12))
  }
  console.log('Returning soloists vary their emphasis and placement while keeping the written line.')
}
function checkTwoNoteAnswers(){
  const p=new Muar(44100,bank,config(2,5,0,0))
  let retained=0,moved=0,last
  for(let i=0;i<32*128;i++){
    checkStep(p)
    if(i%128!==112)continue
    const line=p.score.phrasing
    assert.equal(p.score.steps.length,2)
    assert.ok(Math.abs(line.motion)<=1)
    if(last&&line.peak===last.peak){
      assert.ok(Math.abs(line.motion-last.motion)>.61,'The accent and touch both repeated')
      retained++
    }else if(last)moved++
    last=line
  }
  assert.ok(retained&&moved,'Two-note endings always repeat or strictly alternate accents')
  console.log('Short answers can keep an accent and change the touch instead.')
}
function checkSoloSlurs(){
  for(const [m,g,seed] of [[0,6,2026],[2,5,727],[0,3,7123]]){
    const state={...config(m,g,0,0),seed}
    const p=new Muar(24000,bank,state),other=new Muar(24000,bank,state)
    other.score.variation=()=>.27
    const first=[],changed=new Set()
    let earliest=0,latest=0
    for(const notes of performedSteps(p,128*4)){
      checkStep(other)
      assert.equal(p.score.seed,other.score.seed,'Dividing a slur changed the composition')
      const step=(p.tick-1)%128
      const lead=notes.find(v=>v.kind===3)
      if(!lead)continue
      if(lead.pressure){
        earliest=Math.min(earliest,lead.pressure.skew)
        latest=Math.max(latest,lead.pressure.skew)
      }
      if(!lead.joined){
        assert.equal(lead.pos,0)
        assert.equal(lead.slide,0)
      }
      if(p.tick<=128)first[step]={note:lead.note,joined:lead.joined}
      assert.equal(lead.note,first[step].note)
      if(lead.joined!==first[step].joined)changed.add(step)
    }
    assert.ok(earliest<0&&latest>0,'Missing early or late swell')
    assert.ok(changed.size>=2,'The soloist always divides the line in the same place')
  }
  console.log('Returning string and wind phrases change slurs and pressure without rewriting the music.')
}
function checkDevelopment(){
  const all=genres.map((_,i)=>i)
  for(const [m,g,c] of [[0,6,0],[2,5,0],[1,[5,6,9],[1,2]],[2,[4,5,6,7],[3,4,7,9]],[4,all,all.map(i=>i+1)]]){
    const p=new Muar(44100,bank,{...config(m,g,c,1),seed:2026})
    const lines=new Set(),rhythms=new Set()
    let replies=0,held=0,entry=0,last
    for(let phrase=0;phrase<16;phrase++){
      const pitches=[],onsets=[]
      for(let i=0;i<128;i++){
        const call=p.score.played
        checkStep(p)
        const {steps,quotation,lastNote,scale,root}=p.score
        if(i%16===0){
          if(entry){
            assert.ok(!steps.length||steps[0]>=entry,'The answer cut a held note short')
            entry=0
          }
          assert.ok(steps.length<=6)
          assert.ok(steps.every((v,j)=>v>=0&&v<16&&(!j||v-steps[j-1]>=2)))
          if(quotation){
            const matches=call.some((start,k)=>[1,-1].some(sign=>quotation.every((n,j)=>
              n===sign*(call[k+j]?.n-start.n))))
            assert.ok(matches,'Reply did not quote the preceding line')
            replies++
          }
        }
        if(!lastNote||lastNote===last)continue
        if(p.score.overhang){
          const next=p.score.chords[(i>>4)+1]
          assert.ok([0,2,4].includes((lastNote.n-next+28)%7))
          const solo=p.voices.find(v=>v.kind===3&&v.id===p.score.soloist&&v.note===lastNote.midi)
          assert.ok(solo.release>p.score.q*p.fs*(16-i%16))
          entry=p.score.overhang
          held++
        }
        if(last)assert.ok(Math.abs(lastNote.midi-last.midi)<=6)
        assert.ok(scale.includes((lastNote.midi-root)%12))
        pitches.push(lastNote.midi)
        onsets.push(i)
        last=lastNote
      }
      lines.add(pitches.join())
      rhythms.add(onsets.join())
    }
    assert.ok(lines.size>=10&&rhythms.size>=9&&replies>=16&&held,'Solo stopped developing')
  }
  console.log('Long solos quote earlier phrases and vary their timing without leaving the shared scale.')
}
function checkReharmonization(){
  for(let f=0;f<influences.length;f++){
    const p=new Muar(44100,bank,config(f%5,[4,5,6,9],f,1))
    const song=p.score,variants=new Set()
    for(let phrase=0;phrase<12;phrase++){
      checkStep(p)
      const base=song.bridge?song.contrast:song.theme
      assert.equal(song.chords[0],base[0])
      assert.equal(song.chords[7],base[7])
      if(phrase%4===3)assert.deepEqual(song.chords,song.theme)
      variants.add(song.chords.join())
      for(const [i,n] of song.chords.entries()){
        if(n===base[i])continue
        const shared=[0,2,4].filter(d=>[0,2,4].includes((n+d-base[i]+7)%7))
        assert.equal(shared.length,2)
        assert.equal(song.pitch(n+4,0)-song.pitch(n,0),7)
      }
      for(let i=1;i<128;i++)checkStep(p)
    }
    assert.ok(variants.size>2)
  }
  console.log('Chord variations share two tones and return to the original progression.')
}
function checkMixedLoops(){
  const all=genres.map((_,i)=>i),colors=all.map(i=>i+1)
  for(const style of [[0,3,4,5,6,7,9],[0,2,4,5,7,8,9],[6,8],all]){
    const p=new Muar(44100,bank,config(0,style,colors,0))
    const parts=[[],[]],heard=new Set()
    let last
    for(let i=0;i<256;i++){
      checkStep(p)
      const {lastNote}=p.score
      if(lastNote&&last)assert.ok(Math.abs(lastNote.midi-last.midi)<=6)
      last=lastNote
      for(const v of p.voices){
        if(v.kind<1||v.kind>3)continue
        parts[i>>7].push([i%128,v.id,v.note])
        heard.add(v.id)
      }
    }
    assert.ok(parts[0].length===parts[1].length&&parts[0].every((v,i)=>v.join()===parts[1][i].join()))
    for(const id of colors)assert.ok(heard.has(influences[id].voice),influences[id].name+' missing in Off')
  }
  console.log('Large ensembles repeat their parts and feature every influence with evolution off.')
}
function combinations(values,offset=0){
  const ids=values.map((_,i)=>i).slice(offset)
  return Array.from({length:1<<ids.length},(_,mask)=>ids.filter((id,j)=>mask&(1<<j)))
}
function checkHarmony(full){
  const styles=combinations(genres).slice(1),colors=combinations(influences,1)
  colors[0]=[0]
  const p=new Muar(44100,bank,config(0,0))
  let count=0
  for(let m=0;m<moods.length;m++){
    const mixes=styles.map(ids=>config(m,ids))
    for(let i=0;i<colors.length;i++){
      const influence=colors[i],selections=full?mixes:[mixes[i%mixes.length]]
      for(const mix of selections){
        p.voices.length=0
        p.update({...mix,influence,seed:++count*7919,paused:true})
        const {scale,progressions,kit,low}=p.score
        assert.ok(influence[0]?influence.some(id=>influences[id].scale===scale):influences[0].modes.includes(scale))
        assert.ok(progressions.length>4)
        const heard=new Set()
        let last,notes=0
        for(let step=0;step<128;step++){
          checkStep(p)
          const song=p.score
          if(step%16===0){
            assert.equal(song.kit,kit)
            assert.equal(song.low,low)
            for(const g of [kit,low,song.backing,song.lead])heard.add(g)
            const degree=song.chords[step/16],root=song.pitch(degree,0)
            assert.ok([3,4].includes(song.pitch(degree+2,0)-root))
            assert.equal(song.pitch(degree+4,0)-root,7)
            assert.ok(song.voicing.every((n,j,a)=>!j||n-a[j-1]>=2))
          }
          if(song.lastNote===last)continue
          if(last)assert.ok(Math.abs(song.lastNote.midi-last.midi)<=6)
          last=song.lastNote
          notes++
        }
        assert.ok(notes>=8)
        assert.ok(mix.genre.every(id=>heard.has(genres[id])))
      }
    }
    if(full)console.log(moods[m].name+' complete.')
  }
  console.log('Common scales, chords, melodic motion and band assignments verified for '+count+' selections.')
}
// The balafon's wooden bars have inharmonic overtones. Measure the fundamental directly.
function powerAt(samples,rate,midi){
  const step=2*Math.PI*440*2**((midi-69)/12)/rate
  let real=0,imaginary=0
  for(let i=Math.round(rate*.06);i<rate*.32;i++){
    real+=samples[i]*Math.cos(i*step)
    imaginary+=samples[i]*Math.sin(i*step)
  }
  return real*real+imaginary*imaginary
}
function checkInstruments(){
  const ramp=new Uint8Array(65)
  ramp[0]=96
  ramp[1]=1
  ramp[33]=254
  const fixture=unpack({ramp:[24000,1,'delta',btoa(String.fromCharCode(...ramp))]})
  assert.equal(fixture.ramp.L.length,64)
  assert.equal(fixture.ramp.L[31],32/1024)
  assert.equal(fixture.ramp.L[63],0)
  const takes=new Set()
  for(const [m,g,bpm] of [[0,6,84],[3,6,180],[0,5,72],[2,5,180]]){
    const p=new Muar(48000,bank,{...config(m,g),bpm})
    for(let i=0;i<512;i++){
      checkStep(p)
      for(const v of p.voices){
        if(!['violin','sax','grand'].includes(v.id))continue
        const family=Object.keys(bank).find(id=>Array.isArray(bank[id])&&bank[id].includes(v.buf))
        assert.ok(family.startsWith(v.id))
        assert.ok(v.pos<v.buf.L.length)
        if(family.endsWith('Short'))assert.ok(v.release<.26*p.fs)
        takes.add(family)
      }
    }
  }
  for(const id of ['grand','grandDry','grandAccent','violin','violinSoft','violinShort','sax','saxShort','saxVibrato']){
    assert.ok(takes.has(id),id+' was never played')
  }
  for(const [g,id] of [[0,'reed'],[2,'grand']]){
    const p=new Muar(44100,bank,config(2,g))
    let attacks=0
    for(let i=0;i<128;i++){
      checkStep(p)
      const lead=p.voices.find(v=>v.kind===3&&v.id===p.score.voice)
      if(!lead)continue
      assert.ok(p.voices.some(v=>v.kind===3&&v.id===id&&v.note===lead.note&&v.age>lead.age))
      attacks++
    }
    assert.ok(attacks>=8)
  }
  for(const id of ['keys','tines','haze','pulse','silk']){
    const {L,R,rate}=bank[id]
    let mid=0,side=0
    for(let i=0;i<rate;i++){
      mid+=(L[i]+R[i])**2
      side+=(L[i]-R[i])**2
    }
    assert.ok(mid>side&&side>0,id+' must have stereo width and retain its center in mono')
  }
  const p=new Muar(48000,bank,config(0,6))
  for(const [id,notes] of Object.entries(bank)){
    if(!Array.isArray(notes))continue
    for(const {L,rate,root} of notes){
      if(id==='balafon'){
        const center=powerAt(L,rate,root)
        assert.ok(center>powerAt(L,rate,root-.1)&&center>powerAt(L,rate,root+.1))
        continue
      }
      const period=rate/(440*2**((root-69)/12))
      const shift=Math.floor(period),fraction=period-shift
      let energy=0,error=0
      // Staccato recordings have already decayed at the sustained-note measurement window.
      const short=id.endsWith('Short')
      const begin=short?rate*.06:rate/4,end=short?rate*.137:rate/2
      for(let i=begin;i<end;i++){
        energy+=L[i]**2
        const previous=L[i-shift]*(1-fraction)+L[i-shift-1]*fraction
        error+=(L[i]-previous)**2
      }
      assert.ok(energy>0&&error<energy*.08,id+' recording is out of tune')
    }
    for(let midi=28;midi<80;midi++){
      p.hit(id,3,midi,.2)
      const {buf,ratio}=p.voices.pop()
      assert.equal(Math.abs(midi-buf.root),Math.min(...notes.map(n=>Math.abs(midi-n.root))))
      const pitch=buf.root+12*Math.log2(ratio*p.fs/buf.rate)
      assert.ok(Math.abs(pitch-midi)<1e-6,id+' transposition')
    }
  }
  console.log('Stereo instruments, mono compatibility, sample selection and tuning verified.')
}
function checkBowStrokes(){
  const p=new Muar(44100,bank,config(0,6))
  const score=p.score
  const bow=(touch,length,joined=false)=>score.articulation('violin',3,67,touch,length,joined)
  assert.equal(bow(.28,.64),'violinSoft')
  assert.equal(bow(.54,.28,true),'violinSoft')
  assert.equal(bow(.54,.64),'violin')
  assert.equal(bow(.25,.39,true),'violin')
  const moderate=p.s.density<.75? .44:.38
  const firstBow=bow(moderate,.7),returnBow=bow(moderate,.7)
  assert.notEqual(firstBow,returnBow)
  assert.equal(bow(moderate,.35,true),returnBow)
  assert.equal(bow(.24,.7),'violinSoft')
  assert.equal(bow(.24,.7),'violinSoft')
  const first=bow(.42,.17),second=bow(.42,.17)
  assert.notEqual(first,second)
  assert.equal(bow(.42,.17),first)
  assert.ok(!score.articulation('violin',3,67,.42,.17,false,true).endsWith('Short'))
  assert.notDeepEqual(p.recording(first,67).L,p.recording(second,67).L)
  const takes=new Set()
  for(let i=0;i<512;i++){
    checkStep(p)
    for(const v of p.voices)if(v.id==='cello')takes.add(bank.celloVib.includes(v.buf)?'vibrato':'straight')
  }
  assert.deepEqual(takes,new Set(['vibrato','straight']))
  for(const name of ['violin','violinSoft','violinShort','violinAltShort','strings','celloVib']){
    const notes=bank[name]
    for(let i=1;i<notes.length;i++)assert.ok(notes[i].root-notes[i-1].root<5.2)
  }
  console.log('Bowed phrases keep their pressure through slurs and alternate short strokes.')
}
function checkWindTakes(){
  const p=new Muar(48000,bank,config(2,5))
  const select=(id,midi,hold,slur=false)=>p.score.articulation(id,3,midi,.36,hold,slur)
  for(const [id,midi] of [['sax',61],['flute',70],['reed',65]]){
    const first=select(id,midi,.16)
    const second=select(id,midi,.16)
    assert.ok(first.endsWith('Short')&&second.endsWith('Short'))
    assert.notDeepEqual(p.recording(first,midi).L,p.recording(second,midi).L)
    assert.ok(!select(id,midi,.16,true).endsWith('Short'))
    assert.ok(!p.score.articulation(id,3,midi,.36,.16,false,true).endsWith('Short'))
  }
  assert.equal(select('flute',62,.28),'flutePlain')
  assert.equal(select('flute',62,.81),'flute')
  for(const id of ['sax','flute']){
    const carried=p.score.articulation(id,3,65,.4,.64,true,true)
    const ending=p.score.articulation(id,3,65,.4,.64,true,false)
    assert.equal(carried,id==='sax'?'sax':'flutePlain')
    assert.equal(ending,id==='sax'?'saxVibrato':'flute')
  }
  assert.equal(select('horn',60,.18),'hornShort')
  assert.equal(select('horn',67,.18),'horn')
  for(let midi=53;midi<=76;midi++){
    assert.ok(Math.abs(p.recording('horn',midi).root-midi)<2.6)
    assert.ok(Math.abs(p.recording('reed',midi).root-midi)<2.6)
    if(midi>=56)assert.ok(Math.abs(p.recording('sax',midi).root-midi)<1.02)
  }
  console.log('Wind attacks, slurs and sample coverage verified.')
}
function checkReturningTakes(){
  const p=new Muar(48000,bank,config(2,5))
  for(const id of ['sax','reed','flute','horn','piano','harp','steel','folk','electric','drive','nylon']){
    const alt=id+'Alt'
    for(const note of bank[alt]){
      const pitch=Math.round(note.root)
      const play=(hold=.42,offset=0)=>p.score.returningTake(id,pitch,.42,hold,.12,offset)
      assert.equal(play(),id)
      let heard=false,last=id
      for(let j=0;j<12;j++){
        const take=play()
        if(take===alt){
          assert.equal(last,id)
          heard=true
          const regular=p.recording(id,pitch)
          assert.notDeepEqual(regular.L.subarray(0,2400),note.L.subarray(0,2400))
        }
        last=take
      }
      assert.ok(heard,'No alternate attack for '+id+' '+pitch)
      assert.equal(play(3),id)
      if(id!=='flute')assert.equal(play(.5,.2),id)
    }
  }
  const lowFlute=offset=>p.score.returningTake('flute',57,.61,1.76,.21,offset)
  assert.equal(lowFlute(.435),'flute')
  assert.equal(lowFlute(.435),'flute','A transposed slur would cut off the release')
  assert.equal(lowFlute(.18),'fluteAlt')
  console.log('Returning notes can use distinct recorded attacks when the full note fits.')
}
function checkGuitarReturns(){
  for(const [m,g,seed,id] of [[1,4,345,'nylon'],[2,7,199,'electric']]){
    const p=new Muar(44100,bank,{...config(m,g,0,0),seed})
    const first=[]
    let strokes=0,slurs=0,bends=0
    for(let i=0;i<128*4;i++){
      checkStep(p)
      const v=p.voices.find(v=>v.kind===3&&v.id===id)
      if(!v)continue
      const t=i%128
      if(i<128)first[t]=v
      const last=first[t]
      assert.equal(last.note,v.note)
      assert.equal(last.release,v.release)
      if(!!v.pos!==!!last.pos)slurs++
      if(!v.pos&&!last.pos&&v.buf!==last.buf&&v.attack!==last.attack&&v.tail!==last.tail)strokes++
      if(!v.vibrato)continue
      assert.ok(v.vibrato.start>p.fs*.15&&v.vibrato.start<v.release)
      assert.ok(v.vibrato.depth>0&&v.vibrato.depth<.007)
      if(v.vibrato.start!==last.vibrato.start&&v.vibrato.rate!==last.vibrato.rate)bends++
    }
    assert.ok(strokes&&slurs,'Missing alternate picks or fingered notes on '+id)
    if(id==='electric')assert.ok(bends,'Electric guitar vibrato repeats on a fixed clock')
  }
  console.log('Guitar phrases change picking, damping, fingering and vibrato on a return.')
}
function checkSustains(){
  const players=new Set(['violin','horn','sax','reed','flute','cello','strings','accordion'])
  const heard=new Set()
  for(const [m,g,f,section] of [[0,6],[1,9],[1,[5,6,9],[1,2,9]],[0,8],[2,3],[2,5],[2,5,0,2],[2,9,0,2],[1,6,4]]){
    const p=new Muar(48000,bank,{...config(m,g,f),bpm:60})
    p.score.section=section||0
    for(const notes of performedSteps(p,8*16)){
      for(const v of notes){
        if(!players.has(v.id))continue
        const available=(v.buf.L.length-v.pos-1)/v.ratio
        assert.ok(available>=v.release,v.id+' '+v.note+' ran out before release')
        if(v.release>p.fs)heard.add(v.id)
      }
    }
  }
  assert.deepEqual(heard,players)
  console.log('Strings, winds and accordion can sustain their notes at 60 BPM.')
}
function checkPressure(){
  const rate=48000
  for(const id of ['sax','reed','flute','horn','violin','cello','strings','accordion']){
    const play=carry=>{
      const state={...config(0,6),space:0,levels:[0,0,0,80,0,0]}
      const p=new Muar(rate,bank,state)
      p.phase=rate
      p.hit(id,3,id==='cello'?41:65,.3,.75,.1,.004,0,6000,0,0,0,0,0,id,{carry})
      const samples=new Float32Array(rate*.75)
      p.render(samples,samples.slice())
      const power=samples.slice(-2400).reduce((a,v)=>a+v*v,0)
      return {power,position:p.voices[0].pos}
    }
    const ending=play(false),continuing=play(true)
    assert.ok(ending.power>0&&ending.power<continuing.power*.9,id+' failed to release pressure')
    if(['sax','reed','flute','horn'].includes(id)){
      assert.ok(ending.position<continuing.position&&ending.position>continuing.position*.999)
    }else assert.equal(ending.position,continuing.position)
  }
  console.log('Bows and winds maintain their tone inside a phrase and ease off at the end.')
}
function checkTempoGestures(){
  const rate=48000
  for(const [from,to] of [[70,160],[160,70]]){
    const state={...config(0,6),bpm:from}
    const p=new Muar(rate,bank,state)
    const left=new Float32Array(rate*.3)
    p.phase=left.length
    p.hit('violin',3,65,.4,1.2,.1)
    p.hit('flute',3,69,.3,.2,.3)
    const [bow,wind]=p.voices
    const original=bow.ratio
    p.render(left,left.slice())
    const elapsed=bow.pressure.progress
    const beats=(bow.release-bow.age)*p.bpm/rate/60
    p.update({...state,bpm:to})
    p.step()
    assert.equal(bow.ratio,original)
    assert.equal(bow.pressure.progress,elapsed)
    const frames=bow.release-bow.age
    assert.ok(Math.abs(beats-frames*p.bpm/rate/60)<1e-8)
    assert.ok(Math.abs(1-elapsed-frames*bow.pressure.rate)<1e-8)
    assert.equal(wind.release,.2*rate,'Tempo change revived a fading wind note')
  }
  console.log('Tempo changes preserve pitch, pressure and beats left in a held note.')
}
function checkSlurs(){
  for(const fs of [44100,48000,96000])for(const id of ['sax','reed','violin','flute','cello','horn']){
    const p=new Muar(fs,bank,config(2,6))
    const kind=id==='cello'?1:3,note=kind===1?41:64
    const attack=.04,delay=.023
    p.hit(id,kind,note,.32,.5,.1)
    p.hit(id,2,note,.12,.5,.1)
    const [old,other]=p.voices
    old.age=other.age=.51*fs
    const progress=(old.age-old.release)/old.tail
    p.hit(id,kind,note+2,.28,.7,.12,attack,0,5000,0,0,delay,0,.26,id,{slur:true})
    const next=p.voices.at(-1)
    assert.ok(next.joined)
    assert.equal(old.release,old.age-next.age)
    assert.equal(old.tail,next.attack)
    assert.equal(old.link,1-progress*progress*(3-2*progress))
    assert.equal(other.link,0)
    p.hit(id,kind,note,.23,.7,.12,attack,0,5000,0,0,delay,0,.21,id,{slur:true})
    assert.ok(!p.voices.at(-1).joined,'A scheduled note was linked twice')
    assert.equal(p.voices.at(-1).pos,0,'A fresh stroke lost its attack')
  }
  console.log('Slurs crossfade on the scheduled onset and leave the other parts alone.')
}
function checkBlends(){
  assert.deepEqual(toggleSelection('genre',[5],5),[5])
  assert.deepEqual(toggleSelection('genre',[5],1),[1,5])
  assert.deepEqual(toggleSelection('genre',[1,5],1),[5])
  assert.deepEqual(toggleSelection('influence',[0],3),[3])
  assert.deepEqual(toggleSelection('influence',[3],3),[0])
  assert.deepEqual(toggleSelection('influence',[2,3],0),[0])
  const allStyles=genres.map((_,i)=>i),allColors=influences.map((_,i)=>i).slice(1)
  for(const [styles,colors] of [[[3,5,7],[1,2,5]],[[6,8],[6,9]],[allStyles,allColors]]){
    const s=config(2,styles,colors),p=new Muar(44100,bank,s)
    assert.equal(s.levels[0]===0,styles.every(i=>genres[i].quiet))
    const usedStyles=new Set(),usedColors=new Set(),heard=new Set()
    const theme=p.score.chords
    for(let i=0;i<128*4;i++){
      checkStep(p)
      if(i===256)assert.notDeepEqual(p.score.chords,theme)
      if(i===384)assert.deepEqual(p.score.chords,theme)
      const {kit,low,backing,lead,melodyColor,chordColor,drumColor}=p.score
      for(const style of [kit,low,backing,lead])usedStyles.add(genres.indexOf(style))
      for(const color of [melodyColor,chordColor,drumColor])usedColors.add(influences.indexOf(color))
      for(const v of p.voices)if(v.kind===3)heard.add(v.id)
    }
    assert.deepEqual(usedStyles,new Set(styles))
    assert.deepEqual(usedColors,new Set(colors))
    for(const i of colors)assert.ok(heard.has(influences[i].voice),influences[i].name)
    const mix=new Muar(44100,bank,s)
    const l=new Float32Array(4096),r=l.slice()
    for(let i=0;i<200;i++){
      mix.render(l,r)
      assert.ok(l.every(v=>Math.abs(v)<=1)&&r.every(v=>Math.abs(v)<=1))
    }
  }
  console.log('Multi-select rules, combined instrument roles and stereo levels verified.')
}
function checkDuets(){
  for(const [styles,colors] of [[[5,9],[4,8]],[[5,6],[1,2]],[[3,5,7],[1,2,5,8,10]]]){
    const p=new Muar(44100,bank,config(2,styles,colors))
    const song=p.score
    let replies=0
    for(let i=0;i<128;i++){
      checkStep(p)
      const bar=Math.floor(i/16),solo=bar===4||bar===5
      const lead=p.voices.filter(v=>v.kind===3)
      if(!lead.length)continue
      const id=solo?song.melodyColor.voice:song.voice
      assert.ok(lead.some(v=>v.id===id&&v.note===song.lastNote.midi),'Lost the soloist in bar '+(bar+1))
      const reply=lead.find(v=>v.id===song.melodyColor.voice)
      if(solo||!reply)continue
      replies++
      assert.equal(bar%2,1)
      assert.ok(reply.age<lead.find(v=>v.id===id).age)
      assert.ok(song.voicing.some(m=>(reply.note-m)%12===0))
      assert.ok([3,4,5,7,8,9].includes(Math.abs(song.lastNote.midi-reply.note)))
    }
    assert.equal(replies,3)
  }
  for(const g of [3,5,6]){
    const p=new Muar(48000,bank,config(0,g))
    let smooth=0,attacks=0
    for(const notes of performedSteps(p,128)){
      const solo=notes.find(v=>v.kind===3)
      if(!solo)continue
      if(!solo.pos){
        attacks++
        continue
      }
      assert.ok(solo.pos<solo.buf.L.length)
      assert.ok(solo.joined)
      assert.ok(solo.attack>p.fs*.02)
      assert.ok(Math.abs(solo.slide)<.01)
      smooth++
    }
    assert.ok(smooth&&attacks)
  }
  console.log('The lead carries each phrase and the answering instrument stays in harmony.')
}
function checkTrading(){
  const players=new Set()
  let pairs=0,returns=0,pivots=0,common=0,breaks=0
  for(const [styles,colors] of [[5,0],[[5,6,9],[1,2]],[[4,5,6,7],[3,4,7,9]]]){
    const p=new Muar(44100,bank,{...config(2,styles,colors,3),bpm:60})
    for(let i=0;i<64*128;i++){
      const last=p.score.lastNote
      checkStep(p)
      const {response,steps,voicing,guest,partner,partnerKind,soloist,voice,lastNote}=p.score
      if(p.score.earlyBreak){
        assert.equal(response,null)
        breaks++
      }
      if(!response)continue
      const {at,first,next,second}=response
      const step=i%16
      if(step!==at&&step!==next)continue
      assert.equal(lastNote,last)
      assert.notEqual(soloist,partner)
      assert.ok(at>steps.at(-1)&&next-at>=2&&next<=16)
      const pitch=step===at?first:second
      assert.ok(voicing.some(n=>(n-pitch)%12===0))
      assert.ok(p.voices.some(v=>v.kind===partnerKind&&v.note===pitch&&v.id===partner))
      players.add(partnerKind)
      if(step===next)pairs++
      if(guest&&partner===voice)returns++
    }
  }
  assert.deepEqual(players,new Set([2,3]))
  assert.ok(pairs>0&&returns>0&&breaks>0)
  const p=new Muar(48000,bank,config(1,[5,6,9],1))
  const colors=[[1,6],[3,7],[2,5],[4,9],[5,8,10]]
  for(let bar=0;bar<80;bar++){
    const last=p.score.lastNote
    for(let i=0;i<16;i++){
      if(i===12)p.update(config(1,[5,6,9],colors[bar%colors.length]))
      const started=p.score.lastNote!==last
      checkStep(p)
      const {previousScale,lastNote,root}=p.score
      if(!previousScale||started||lastNote===last)continue
      pivots++
      if(previousScale.includes((lastNote.midi-root)%12))common++
    }
  }
  assert.ok(pivots>=50&&common>=pivots*.8)
  console.log('Partners answer in the gaps and shared notes connect changes of scale.')
}
function checkGuestPhrasing(){
  for(let f=1;f<influences.length;f++){
    const {voice,ornament,color}=influences[f]
    const p=new Muar(48000,bank,{...config(1,[6,9,5],f,0),seed:2026,bpm:60})
    const readings=[]
    let written
    for(let i=0;i<8*128;i++){
      checkStep(p)
      if(i%128<64||i%128>=80||i%16!==p.score.steps[0])continue
      const line=p.voices.filter(v=>v.kind===3&&v.id===voice)
      const notes=line.map(v=>[v.note,v.release])
      if(written)assert.deepEqual(notes,written)
      written=notes
      if(ornament==='bend'){
        assert.ok(line[0].slide>0&&line[0].slide<=.016)
        readings.push(line[0].slide)
        continue
      }
      if(ornament==='answer')line.push(p.voices.find(v=>v.kind===3&&v.id===color))
      assert.equal(line.length,ornament==='turn'||ornament==='tremolo'?3:2)
      const spacing=(line[0].age-line[1].age)/p.fs
      assert.ok(spacing>.026&&spacing<.31)
      readings.push(spacing)
    }
    assert.equal(readings.length,8)
    assert.ok(new Set(readings).size>=5,'Identical ornament on '+voice)
  }
  console.log('All ten guest parts can vary ornaments without changing the written notes.')
}
function checkSoloRotation(){
  for(let size=1;size<influences.length;size++){
    const colors=Array.from({length:size},(_,i)=>i+1)
    const p=new Muar(44100,bank,config(2,[4,5,6,9],colors,1))
    const soloists=new Set()
    for(let phrase=0;phrase<size;phrase++){
      let guest,heard=false
      for(let i=0;i<128;i++){
        checkStep(p)
        if(i===64)guest=p.score.melodyColor
        if(i<64||i>=96)continue
        assert.equal(p.score.melodyColor,guest)
        if(p.voices.some(v=>v.kind===3&&v.id===guest.voice))heard=true
      }
      assert.ok(heard)
      soloists.add(guest)
    }
    assert.equal(soloists.size,size)
  }
  const live=new Muar(48000,bank,config(1,[5,6,9],[1,2]))
  const {kit,low}=live.score
  while(live.tick<20)checkStep(live)
  live.update(config(1,[4,5,6,9],[1,2,8]))
  while(live.tick<67)checkStep(live)
  assert.equal(live.score.kit,kit)
  assert.equal(live.score.low,low)
  assert.equal(live.score.melodyColor,influences[8])
  live.update(config(1,[4,5,6,9],[1,2,7,8]))
  while(live.tick<81)checkStep(live)
  assert.equal(live.score.melodyColor,influences[8])
  while(live.tick<193)checkStep(live)
  assert.equal(live.score.melodyColor,influences[7])
  console.log('Every guest takes a solo and live additions respect the current duet and rhythm section.')
}
function checkHandoffs(){
  const p=new Muar(48000,bank,config(0,6))
  const song=p.score
  for(let i=0;i<20;i++)checkStep(p)
  p.update(config(0,[6,8]))
  while(p.tick<=32)checkStep(p)
  assert.equal(song.voice,'violin')
  assert.equal(song.keys,'strings')
  p.update(config(0,[5,6,8]))
  while(p.tick<=36)checkStep(p)
  assert.equal(p.target[0],0,'The new kit came in with the old groove')
  while(p.tick<=48)checkStep(p)
  assert.ok(p.target[0]>0)
  const kick=p.voices.find(v=>v.id===song.kit.kick)
  assert.ok(kick)
  while(p.tick<=64)checkStep(p)
  assert.ok(p.voices.find(v=>v.id===song.kit.kick).l>kick.l*2)
  const duo=new Muar(48000,bank,config(2,[5,9]))
  assert.equal(duo.score.voice,'sax')
  assert.equal(duo.score.keys,'strings')
  const first=duo.score.kit
  for(let i=0;i<=512;i++)checkStep(duo)
  assert.notEqual(duo.score.kit,first)
  assert.equal(duo.score.outgoing,first)
  for(let i=0;i<16;i++)checkStep(duo)
  assert.equal(duo.score.outgoing,null)
  console.log('The lead survives live additions and the new kit enters on a downbeat.')
}
function checkRhythm(){
  const p=new Muar(48000,bank,config(0,7)),second=new Muar(48000,bank,config(0,7))
  for(const id of ['liveKick','snare','brush','stick','closedHat','looseHat','ride','kickLight','snareSoft','snareDry','rackTom','floorTom','hatStick','hatWash','rideTip','rideBell']){
    const {takes}=bank[id]
    assert.ok(takes.length>=2)
    const levels=[]
    for(let i=0;i<takes.length;i++){
      p.hit(id,0,0,.4)
      const {buf}=p.voices.pop()
      assert.equal(buf,takes[i])
      assert.notDeepEqual(buf.L,takes[(i+1)%takes.length].L)
      let sum=0
      for(let j=0;j<buf.rate*.15;j++)sum+=buf.L[j]**2
      levels.push(sum)
      if(!i)assert.equal(second.recording(id,0),buf,'Drum rotation leaked between players')
    }
    assert.ok(Math.max(...levels)<Math.min(...levels)*2,id+' takes vary by more than 3 dB')
    assert.equal(p.recording(id,0),takes[0])
  }
  for(let g=0;g<genres.length;g++)for(const bpm of [60,107,180]){
    const player=new Muar(44100,bank,{...config(0,g),bpm})
    const pulse=player.fs*15/bpm
    let maxOffset=0
    for(let i=0;i<256;i++){
      checkStep(player)
      const offset=Math.abs(player.phase-pulse*(i+1))
      if(i%16===15)assert.ok(offset<1e-5,'Tempo drift at the bar line')
      maxOffset=Math.max(maxOffset,offset)
    }
    assert.ok(maxOffset<pulse*.23)
    assert.equal(maxOffset<.01,!!genres[g].dance)
  }
  console.log('Drum takes, shared phrasing and downbeats verified from 60 to 180 BPM.')
}
function checkDrumArticulation(){
  const p=new Muar(48000,bank,config(2,7))
  const play=frames=>p.render(new Float32Array(frames),new Float32Array(frames))
  p.phase=p.fs
  p.hit('closedHat',0,0,.15,.45,.06,.001,0,12000,0,0,0,0,0,'hatWash')
  const open=p.voices[0]
  play(3600)
  p.hit('ride',0,0,.13)
  assert.equal(open.release,.45*p.fs)
  p.hit('looseHat',0,-1,.1,.11,.06,.001,0,11000,0,0,.025)
  assert.equal(open.release,4800)
  assert.ok(open.tail<=.03*p.fs)
  play(1201)
  assert.ok(p.voices.includes(open))
  play(1500)
  assert.ok(!p.voices.includes(open))
  const jazz=new Muar(48000,bank,config(2,5))
  let delayed=false
  for(let i=0;i<512;i++){
    checkStep(jazz)
    const kick=jazz.voices.find(v=>v.dip&&v.age<-.05*jazz.fs)
    if(!kick)continue
    const silence=new Float32Array(-kick.age)
    jazz.render(silence,silence.slice())
    assert.equal(jazz.dip,0,'Bass ducked before the swung kick')
    jazz.render(new Float32Array(1),new Float32Array(1))
    assert.equal(jazz.dip,kick.dip)
    delayed=true
    break
  }
  assert.ok(delayed)
  const layers=['kickLight','snareSoft','snareDry','rackTom','floorTom','hatStick','hatWash','rideTip','rideBell']
  const heard=new Set()
  for(const g of [5,7,9]){
    const player=new Muar(44100,bank,config(2,g,0,3))
    for(let i=0;i<128*24;i++){
      checkStep(player)
      for(const v of player.voices){
        const layer=layers.find(id=>bank[id].takes.includes(v.buf))
        if(!layer)continue
        heard.add(layer)
        if(layer==='rideBell')assert.equal(player.score.support(i%16),1)
        if(layer==='kickLight')assert.ok(i%16&&player.score.support(i%16)<=0)
      }
    }
  }
  assert.deepEqual(heard,new Set(layers))
  console.log('Acoustic drum dynamics, hi-hat closure and bass ducking at the actual kick onset verified.')
}
function checkRhythmReturns(){
  for(const g of [3,4,5,7,[5,7]]){
    const state=config(2,g,0,0)
    const p=new Muar(44100,bank,state),other=new Muar(44100,bank,state)
    other.score.rhythmVariation=()=>.5
    const last=[]
    let accents=0,supported=0,held=0,placed=0
    for(let i=0;i<128*8;i++){
      checkStep(p)
      checkStep(other)
      assert.equal(p.score.seed,other.score.seed)
      assert.equal(p.score.performanceSeed,other.score.performanceSeed)
      const t=i%128
      const focus=i%16===p.score.rhythm.focus
      const bass=p.voices.find(v=>v.kind===1)
      const kit=p.voices.filter(v=>v.kind===0)
      const prev=last[t]
      if(prev){
        assert.deepEqual(kit.map(v=>v.id),prev.kit.map(v=>v.id))
        assert.equal(bass?.note,prev.bass?.note)
        if(bass&&bass.release!==prev.bass.release)held++
        if(kit.some((v,j)=>v.age!==prev.kit[j].age))placed++
        if(focus&&!prev.focus&&bass){
          accents++
          if(bass.l>prev.bass.l)supported++
        }
      }
      last[t]={focus,bass,kit}
    }
    assert.ok(held&&placed,'The rhythm section repeated an identical performance')
    assert.ok(accents&&supported>accents*.64,'The bass missed the soloist’s new accents')
  }
  console.log('Bass and drums respond to returning solo accents and preserve the groove with evolution off.')
}
function checkEnsemble(){
  const band=new Muar(44100,bank,config(2,[5,6,9],[1,2]))
  const dynamics=[]
  for(let i=0;i<512;i++){
    checkStep(band)
    if(i%128===0)dynamics.push(band.score.expression)
  }
  assert.ok(dynamics[2]<dynamics[1]&&dynamics[3]>dynamics[1])
  const edited=new Muar(44100,bank,band.s)
  const steady=new Muar(44100,bank,band.s)
  for(let i=0;i<=16;i++){
    if(i===12)edited.update(config(2,[4,5,6,9],[1,2,7]))
    checkStep(edited)
    checkStep(steady)
    if(i===15)assert.ok(edited.score.expression<steady.score.expression)
    if(i===16)assert.equal(edited.score.expression,steady.score.expression)
  }
  for(const [styles,colors] of [[5,0],[[5,6,9],[1,2]],[[4,5,6,7],[3,4,7,9]],[[1,2],[5,7]]]){
    const p=new Muar(44100,bank,config(2,styles,colors,1))
    let cues=0,replies=0
    for(let i=0;i<16*128;i++){
      checkStep(p)
      const {bassSteps,low,cue,kit,holdBack,response,steps}=p.score
      const tick=i%16
      if(!tick){
        assert.equal(bassSteps[0],low.low[0])
        if(kit.dance||low.dance)assert.deepEqual(bassSteps,low.low)
      }
      if(tick===cue){
        assert.ok(bassSteps.every((n,j)=>!j||n-bassSteps[j-1]>=2))
        assert.ok(steps.includes(tick)&&tick%4)
        assert.ok(p.voices.some(v=>v.kind===0&&v.id===kit.kick))
        assert.ok(p.voices.some(v=>v.kind===1))
        assert.ok(p.voices.some(v=>v.kind===3))
        cues++
      }
      if(holdBack&&response&&tick>=10){
        assert.ok(!p.voices.some(v=>v.kind===1))
        replies++
      }
    }
    if(p.score.kit.dance)assert.equal(cues+replies,0)
    else assert.ok(cues&&replies)
  }
  console.log('Bass and drums follow syncopated lead accents and leave room for answers.')
}
function checkRhythmAnswers(){
  const heard=new Set()
  for(const [g,f] of [[5,0],[4,0],[7,0],[9,0],[[7,5],[6,9]],[[4,5,6,9],[1,2,7]],[[1,2],[5,7]]]){
    const state=config(2,g,f,1)
    const p=new Muar(44100,bank,state),other=new Muar(44100,bank,state)
    other.score.rhythmAnswer=()=>null
    let previous
    for(let i=0;i<128*18;i++){
      checkStep(p)
      checkStep(other)
      const {steps,exchange,partner,earlyBreak,kit,low,developing,bassSteps}=p.score
      assert.equal(p.score.seed,other.score.seed)
      assert.equal(p.score.performanceSeed,other.score.performanceSeed)
      assert.deepEqual(p.score.lastNote,other.score.lastNote)
      if(!exchange)continue
      const {from,to,bass,extra}=exchange
      if(i%16===0){
        assert.ok(developing&&!earlyBreak&&!partner&&!kit.dance&&!low.dance&&!kit.quiet)
        const span=steps.at(-1)-steps.at(-2)
        assert.ok(from>=steps.at(-1)+2&&to<16)
        assert.ok(to-from===span||Math.abs(2*(to-from)-span)<=1)
        assert.notDeepEqual({from,to,bass},previous)
        previous={from,to,bass}
        if(extra){
          assert.ok(bass&&bassSteps.at(-1)===to)
          heard.add('pickup')
        }
      }
      if(!p.score.answering(i%16))continue
      assert.ok(!p.voices.some(v=>v.kind===3),'The answer interrupted the solo')
      if(bass){
        assert.ok(p.voices.some(v=>v.kind===1))
        heard.add('bass')
      }else{
        const toms=kit.name==='Rock'||kit.name==='Cinematic'
        const instruments=toms?['rackTom','floorTom']:['brush','snareSoft','stick']
        assert.ok(p.voices.some(v=>v.kind===4&&instruments.includes(v.id)))
        heard.add(toms?'toms':'snare')
      }
    }
  }
  assert.deepEqual(heard,new Set(['bass','pickup','snare','toms']))
  console.log('Bass and drum replies follow the last two attacks and leave the solo intact.')
}
function checkAccompaniment(){
  const piano=new Muar(48000,bank,config(0,6))
  const phrases=Array.from({length:16},()=>[])
  for(let i=0;i<256;i++){
    checkStep(piano)
    for(const v of piano.voices){
      if(v.kind!==2||v.id!=='grand')continue
      assert.ok(piano.score.voicing.some(m=>(v.note-m)%12===0))
      phrases[i>>4].push([i%16,v.note])
    }
  }
  assert.ok(phrases[5].length>phrases[7].length)
  assert.notDeepEqual(phrases[5],phrases[13],'Pianist repeated the same answer')
  piano.voices.length=0
  piano.hit('grand',2,56,.3,2,.21)
  piano.hit('grand',2,60,.3,2,.21)
  const [held,repeated]=piano.voices
  repeated.age=held.age=12000
  piano.hit('grand',2,60.01,.3,1,.12,.004,0,8000,0,0,.01)
  assert.equal(held.release,piano.fs*2)
  assert.equal(repeated.release,repeated.age+480)
  assert.ok(repeated.tail<piano.fs*.1)
  const rock=new Muar(44100,bank,config(2,7))
  let muted=0,ringing=0,slurs=0,sustained=0
  for(let i=0;i<128;i++){
    checkStep(rock)
    const lead=rock.voices.find(v=>v.kind===3&&v.id==='electric')
    if(lead?.pos){
      assert.ok(i%4&&lead.pos<lead.buf.L.length)
      slurs++
    }
    if(lead?.vibrato){
      assert.ok(lead.release>rock.fs*.4)
      sustained++
    }
    const chord=rock.voices.filter(v=>v.kind===2&&v.id==='drive')
    if(!chord.length)continue
    const up=i%4!==0
    assert.equal(chord.length,up?2:3)
    assert.equal(chord[0].note>chord[1].note,up)
    if(chord[0].release<rock.fs*rock.score.q)muted++
    if(chord[0].release>rock.fs*rock.score.q*6)ringing++
  }
  assert.ok(muted&&ringing&&slurs&&sustained)
  const strum=(focus,drive)=>{
    const player=new Muar(44100,bank,config(2,7))
    checkStep(player)
    player.voices.length=0
    const score=player.score
    score.rhythm.focus=focus
    score.rhythm.drive=drive
    score.guitar(0,0,0)
    return player.voices
  }
  const clear=strum(6,0),together=strum(0,0),firm=strum(6,.8),relaxed=strum(6,-.8)
  assert.deepEqual(together.map(v=>v.note),clear.map(v=>v.note))
  assert.ok(together.every((v,i)=>v.l<clear[i].l))
  assert.ok(firm.at(-1).age>relaxed.at(-1).age)
  assert.ok(firm[0].release<relaxed[0].release)
  console.log('Piano responses, repeated keys and guitar strokes verified.')
}
function checkBackingTakes(){
  const heard=new Set()
  const melody=voices=>voices.filter(v=>v.kind===3).map(v=>v.buf)
  for(const g of [5,7]){
    const state=config(2,g,0,0)
    const p=new Muar(44100,bank,state),other=new Muar(44100,bank,state)
    const select=other.score.returningTake.bind(other.score)
    other.score.returningTake=(...args)=>args.at(-1)?args[0]:select(...args)
    for(let i=0;i<128*6;i++){
      checkStep(p)
      checkStep(other)
      assert.equal(p.score.performanceSeed,other.score.performanceSeed)
      assert.equal(p.score.seed,other.score.seed)
      const lead=melody(p.voices),control=melody(other.voices)
      assert.equal(lead.length,control.length)
      for(let j=0;j<lead.length;j++)assert.equal(lead[j],control[j])
      for(const v of p.voices){
        if(v.kind!==2||!bank[v.id+'Alt']?.includes(v.buf))continue
        heard.add(v.id)
        assert.ok(v.pos+(v.release+v.tail)*v.ratio<v.buf.L.length-1)
      }
    }
  }
  const bowed=new Muar(24000,bank,config(2,6,0,0))
  let bow
  for(const notes of performedSteps(bowed,256)){
    const v=notes.find(v=>v.kind===1&&v.id==='cello')
    if(!v)continue
    const warm=bank.celloVib.includes(v.buf)
    if(v.joined&&warm){
      assert.ok(bow,'A slur changed to a new vibrato stroke')
      heard.add('slur')
    }
    if(warm)assert.ok(v.pos+(v.release+v.tail)*v.ratio<v.buf.L.length-1)
    bow=warm
  }
  assert.deepEqual(heard,new Set(['piano','drive','slur']))
  console.log('Chord attacks and bowed bass takes fit their releases and preserve solo recordings.')
}
function checkPlucks(){
  const layers=['uprightFirm','electricFinger','electricPick','electricPickAlt']
  const heard=new Set()
  for(const g of [4,5,7]){
    const p=new Muar(44100,bank,config(2,g,0,0))
    const previous=[]
    let repeats=0,changed=0,muted=0,pick
    for(let i=0;i<128*12;i++){
      checkStep(p)
      const {rhythm}=p.score
      if(i%128===0)pick=rhythm.pick
      assert.equal(rhythm.pick,pick)
      const v=p.voices.find(v=>v.kind===1)
      if(!v)continue
      const layer=layers.find(id=>bank[id].includes(v.buf))
      if(layer){
        heard.add(layer)
        assert.ok(v.release+v.tail<(v.buf.L.length-1)/v.ratio)
        assert.ok(Math.abs(v.note-v.buf.root)<3.8)
        if(layer.startsWith('electricPick'))assert.ok(g===7&&pick)
        if(layer==='uprightFirm')assert.ok(p.score.support(i%16)>0)
      }
      if(previous[v.note]){
        repeats++
        if(previous[v.note]!==v.buf)changed++
      }
      previous[v.note]=v.buf
      if(g===7&&i%4===2&&v.release<1.12*p.score.q*p.fs){
        assert.ok(p.score.support(i%16)<=0)
        muted++
      }
    }
    assert.ok(changed>repeats*.5,'Repeated bass pitches relied on the same pluck')
    if(g===7)assert.ok(muted>0)
  }
  assert.deepEqual(heard,new Set(layers))
  console.log('Double bass accents, pick and finger attacks and damped upbeats verified.')
}
function checkBass(){
  const articulations=new Set()
  for(let g=0;g<genres.length;g++){
    const p=new Muar(44100,bank,config(2,g))
    let walking=0,steps=0
    for(let f=0;f<influences.length;f++){
      p.update({...config(f%5,g,f),seed:171*f+g,paused:true})
      let prev
      for(let i=0;i<512;i++){
        checkStep(p)
        const bass=p.voices.find(v=>v.kind===1)
        if(!bass)continue
        if(bass.id==='upright')articulations.add(bank.uprightAlt.includes(bass.buf)?'alternate':'first')
        if(bass.id==='cello')articulations.add('bow')
        if(bass.id==='celloPizz')articulations.add('pluck')
        const n=bass.note
        assert.ok(p.score.scale.includes((n-p.score.root+12)%12))
        if(prev!==undefined){
          const d=Math.abs(n-prev)
          assert.ok(d<=7,genres[g].name+' bass jumped '+d+' semitones')
          if(d>0&&d<=3)walking++
          steps++
        }
        prev=n
      }
    }
    if(genres[g].name==='Jazz')assert.ok(walking>steps*.5)
  }
  const bowed=new Muar(44100,bank,config(2,6))
  for(const notes of performedSteps(bowed,64)){
    if(notes.some(v=>v.kind===1&&v.id==='cello'&&v.joined&&v.pos))articulations.add('legato')
  }
  assert.deepEqual(articulations,new Set(['first','alternate','bow','legato','pluck']))
  const live=new Muar(44100,bank,config(2,[1,5],1))
  const groups=[[1,6],[1,2],[5,7],[5,8],[6,9],[3,4]]
  let previous
  for(let i=0;i<128*16;i++){
    const bar=i>>4
    if(i%32===12)live.update(config(2,groups[(bar>>1)%groups.length],1+bar%10))
    checkStep(live)
    const bass=live.voices.find(v=>v.kind===1)
    if(!bass)continue
    if(previous)assert.ok(Math.abs(bass.note-previous)<=7,'The incoming bass changed octaves')
    previous=bass.note
  }
  console.log('Bass lines vary their articulation, move within a fifth and walk into the next chord.')
}
function checkBassReturns(){
  const seeds=[12,25,2,7,3,1,1,1,13,4]
  for(let g=0;g<genres.length;g++){
    const p=new Muar(44100,bank,{...config(2,g,0,0),seed:seeds[g]})
    const written=[]
    let previous
    for(let i=0;i<128*4;i++){
      checkStep(p)
      const bass=p.voices.find(v=>v.kind===1)
      if(!bass)continue
      if(previous!=null)assert.ok(Math.abs(previous-bass.note)<=7,genres[g].name+' jumped across a loop')
      if(i<128)written[i]=bass.note
      else assert.equal(bass.note,written[i%128])
      previous=bass.note
    }
  }
  const live=new Muar(44100,bank,{...config(0,[0,1],[10,2],0),seed:70774,bpm:148})
  let previous
  for(let i=0;i<128*5;i++){
    if(i===240)live.update({...live.s,genre:[0,8,2],influence:[3,7]})
    checkStep(live)
    const bass=live.voices.find(v=>v.kind===1)
    if(!bass)continue
    if(previous!=null)assert.ok(Math.abs(previous-bass.note)<=7)
    assert.ok(live.score.scale.includes((bass.note-live.score.root+12)%12))
    previous=bass.note
  }
  console.log('Bass approaches the first note of the loop within a fifth, including after live edits.')
}
function checkBassMotion(){
  const state=config(2,7,0,1)
  const p=new Muar(44100,bank,state),steady=new Muar(44100,bank,state)
  steady.score.bassDirection=()=>0
  let runs=0,unvaried=0
  for(let i=0;i<128*32;i++){
    checkStep(p)
    checkStep(steady)
    assert.deepEqual(p.score.lastNote,steady.score.lastNote)
    const bass=p.voices.find(v=>v.kind===1)
    if(!bass)continue
    if(p.score.bassRun===6)runs++
    if(steady.score.bassRun===6)unvaried++
  }
  assert.ok(unvaried>0&&runs<unvaried*.75,'Long repeated bass notes did not open into the chord')
  const s=p.score
  s.played=[{i:2,n:3},{i:5,n:4}]
  assert.equal(s.bassDirection(14,true),-1)
  s.played[1].n=2
  assert.equal(s.bassDirection(14,true),1)
  console.log('Bass motion reacts to solo direction and breaks up long runs of repeated notes.')
}
function checkEvolution(){
  for(let g=0;g<genres.length;g++)for(let speed=0;speed<evolution.length;speed++){
    const p=new Muar(44100,bank,config(g%5,g,g%influences.length,speed))
    const song=p.score,duration=evolution[speed].seconds
    const history=[]
    let last=-1,previousBeat=-1
    const end=duration?6*duration+90:660
    for(let step=0;step<end*p.bpm/15;step++){
      const section=song.section
      checkStep(p)
      if(!step||section!==song.section){
        assert.equal(step%128,0)
        if(step){
          assert.ok(duration>0)
          assert.ok(Math.abs((step-last)*15/p.bpm-duration)<=960/p.bpm+.01)
          assert.notEqual(song.beat,previousBeat)
        }
        assert.ok(!history.includes(song.contour.join(',')))
        history.unshift(song.contour.join(','))
        history.length=Math.min(4,history.length)
        previousBeat=song.beat
        last=step
      }
    }
    if(!duration)assert.equal(song.section+song.part+song.version,0)
    else assert.ok(song.section>=5&&song.form>0)
  }
  console.log('Phrase boundaries, evolution timing, motif memory and Off verified in all genres.')
}
function checkUpdates(){
  const p=new Muar(48000,bank,config(0,1))
  checkStep(p)
  const score=p.score
  p.update({...p.s,bpm:140,evolution:1})
  assert.equal(p.score,score)
  p.update(config(1,2))
  p.update(config(2,3,4))
  while(p.tick%4)checkStep(p)
  assert.equal(p.s.mood,0)
  checkStep(p)
  assert.equal(p.s.mood,2)
  assert.equal(p.score.kit,genres[3])
  assert.equal(p.score.melodyColor,influences[4])
  p.update(config(2,[3,7],[1,4]))
  while(p.tick%4)checkStep(p)
  checkStep(p)
  assert.deepEqual(p.score.styles,[genres[3],genres[7]])
  assert.deepEqual(p.score.colors,[influences[1],influences[4]])
  p.update({...config(4,6),paused:true})
  assert.equal(p.tick,0)
  assert.equal(p.target[0]+p.target[4],0)
  assert.equal(p.bpm,p.s.bpm)
}
function checkLiveEdits(){
  const p=new Muar(48000,bank,config(0,6))
  const score=p.score,root=score.root,theme=score.contour
  for(let i=0;i<38;i++)checkStep(p)
  const original=score.chords,scale=score.scale,progress=score.progress
  p.update(config(0,[5,6],3))
  p.update(config(0,[4,5,6],[3,7]))
  while(p.tick%4)checkStep(p)
  assert.deepEqual(p.s.genre,[6])
  p.hit('cello',1,root+12,.3)
  const bass=p.voices.at(-1)
  p.step()
  assert.equal(p.tick,41,'Editing the band restarted the piece')
  assert.equal(p.score,score)
  assert.ok(p.voices.includes(bass)&&!bass.fading)
  assert.equal(score.scale,scale)
  assert.equal(score.chords,original)
  assert.deepEqual(p.s.genre,[4,5,6])
  while(p.tick<49)checkStep(p)
  assert.equal(score.root,root)
  assert.equal(score.contour,theme)
  assert.ok(score.progress>progress)
  assert.deepEqual(score.scale,influences[3].scale)
  assert.equal(score.kit,genres[4])
  assert.equal(score.melodyColor,influences[3])
  p.update(config(0,6))
  while(p.tick<65)checkStep(p)
  assert.equal(score.scale,scale)
  assert.deepEqual(score.chords,original)
  assert.equal(score.kit,genres[6])
  assert.equal(score.contour,theme)
  let note=score.lastNote
  for(let i=0;i<512;i++){
    if(i%11===0)p.update(config(0,i%2?[4,6,9]:[1,5],1+i%10,0))
    checkStep(p)
    if(!p.voices.some(v=>v.kind===3))continue
    assert.ok(Math.abs(score.lastNote.midi-note.midi)<=6)
    note=score.lastNote
  }
  assert.equal(p.tick,577)
  const trio=new Muar(44100,bank,config(2,[4,5],[1,2]))
  while(trio.tick<19)checkStep(trio)
  const subject=trio.score.subject.slice()
  trio.update(config(2,[4,5],[1,2,9]))
  while(trio.tick<=32)checkStep(trio)
  assert.equal(trio.score.melodyColor,influences[9])
  assert.deepEqual(trio.score.subject,subject)
  console.log('Live edits keep the transport, tonal center, theme and compatible notes.')
}
function checkTracks(){
  const settings=config(0,6)
  const p=new Muar(48000,bank,settings)
  const keys=new Set(),phrases=new Set()
  function melody(seed){
    p.update({...settings,seed,paused:true})
    keys.add(p.score.root)
    const notes=[]
    for(let i=0;i<128;i++){
      checkStep(p)
      if(p.voices.some(v=>v.kind===3))notes.push([i,p.score.lastNote.midi])
    }
    return JSON.stringify(notes)
  }
  for(let i=1;i<=64;i++)phrases.add(melody(i*1591))
  assert.equal(phrases.size,64)
  assert.equal(keys.size,5)
  assert.equal(melody(1591),phrases.values().next().value)
  const source=script.slice(script.indexOf('function newTrack()'),script.indexOf("$('newTrack').onclick="))
  const action=vm.compileFunction(presets+source+';newTrack()',['state','syncAudio','playing','isOpen'])
  const next={...settings}
  let sent
  action(next,()=>{sent=next.seed},true,()=>false)
  assert.ok(Number.isInteger(sent)&&sent!==settings.seed)
  assert.deepEqual(next,{...settings,seed:sent})
  p.update(next)
  checkStep(p)
  assert.equal(p.s.seed,sent)
  assert.equal(p.tick,1)
  console.log('New tracks, repeatable melodies, key variety and preserved mixer settings verified.')
}
function checkSampler(){
  const rate=48000,wave=t=>Math.sin(t*Math.PI/3)
  const data=Float32Array.from({length:2400},(_,i)=>wave(i))
  const cfg={...config(0,6),levels:[0,0,100,0,0,0]}
  const p=new Muar(rate,{sample:{rate:24000,L:data,R:data,root:60}},cfg)
  let cubic=0,linear=0
  for(let i=1;i<data.length-2;i++){
    const target=wave(i+.5)
    cubic+=(target-p.interpolate(data,i,.5))**2
    linear+=(target-(data[i]+data[i+1])*.5)**2
  }
  assert.ok(cubic<linear*.05)
  p.phase=rate
  p.hit('sample',2,60,3,.1,.02,.0001,.6)
  const left=new Float32Array(5000),right=left.slice()
  p.render(left,right)
  assert.ok(right.some(v=>Math.abs(v)>.9))
  for(let i=0;i<right.length;i++){
    assert.ok(Math.abs(right[i])<=.941)
    assert.ok(Math.abs(right[i]-2*left[i])<1e-6,'Limiting shifted the stereo image')
  }
  console.log('Cubic resampling and linked stereo peak control verified.')
}
function checkRoom(){
  for(const [rate,pan] of [[44100,-.8],[48000,.8],[96000,0]]){
    const data=new Float32Array(96)
    data[12]=.24
    const response=send=>{
      const state={...config(0,6),levels:[0,0,100,0,0,0]}
      const p=new Muar(rate,{impulse:{rate,L:data,R:data,root:60}},state)
      const l=new Float32Array(rate*3),r=l.slice()
      p.phase=rate*4
      p.hit('impulse',2,60,1,.05,.01,.00001,pan,22000,send)
      p.render(l,r)
      return [l,r]
    }
    const [l,r]=response(1),[dryL,dryR]=response(0)
    let first=0,earlyL=0,earlyR=0,tail=0,end=0
    for(let i=0;i<l.length;i++){
      const a=l[i]-dryL[i],b=r[i]-dryR[i]
      const energy=a*a+b*b
      if(!first&&energy>1e-12)first=(i-12)/rate
      if(i<rate*.04){
        earlyL+=a*a
        earlyR+=b*b
      }
      if(i>=rate*.05&&i<rate*.6)tail+=energy
      if(i>=rate*2)end+=energy
    }
    assert.ok(first>.006&&first<.009)
    assert.ok(earlyL>0&&earlyR>0&&tail>1e-5)
    if(pan)assert.ok((earlyR-earlyL)*pan>0)
    assert.ok(end<tail*1e-5,'Room tail failed to decay')
  }
  console.log('Early reflections, stereo direction and room decay verified at three sample rates.')
}
function checkTails(){
  const rate=48000,p=new Muar(rate,bank,config(1,8))
  const handoff=new Muar(rate,bank,config(0,[6,9]))
  for(const n of [55,60,64])handoff.hit('strings',2,n,.18,.8,.4)
  const [common,foreign,ending]=handoff.voices
  for(const v of handoff.voices)v.age=rate*.9
  ending.pos=ending.buf.L.length-100
  const progress=(common.age-common.release)/common.tail
  handoff.sustainStrings([55,59,64],.55)
  assert.ok(common.tail>foreign.tail)
  assert.ok(Math.abs((common.age-common.release)/common.tail-progress)<1e-8)
  assert.equal(ending.tail,rate*.4)
  assert.equal(foreign.tail,rate*.4)
  const left=new Float32Array(128),right=new Float32Array(128)
  let mid=0,side=0
  for(let block=0;block<500;block++){
    p.render(left,right)
    for(let i=0;i<left.length;i++){
      mid+=(left[i]+right[i])**2
      side+=(left[i]-right[i])**2
    }
  }
  assert.ok(side>mid*.01&&side<mid,'The ensemble should retain a center and stereo width')
  const old=p.voices.filter(v=>v.kind!==5)
  assert.ok(old.length)
  p.hit('piano',3,65,.4,.7,.1,.005,0,6000,0,0,2)
  const scheduled=p.voices.at(-1)
  p.update(config(3,2))
  for(let block=0;p.pending&&block<400;block++)p.render(left,right)
  assert.equal(p.pending,null)
  assert.ok(!p.voices.includes(scheduled))
  assert.ok(p.voices.some(v=>old.includes(v)&&v.fading>0))
  for(let block=0;block<70;block++)p.render(left,right)
  assert.ok(!p.voices.some(v=>old.includes(v)))
  assert.equal(p.voices.filter(v=>v.kind===5).length,1)
  console.log('Stereo ensemble, overlapping releases and cancellation of pending notes verified.')
}
function checkSettings(){
  const data=new Map()
  const storage={
    getItem:key=>data.get(key)??null,
    setItem:(key,value)=>data.set(key,value),
    removeItem:key=>data.delete(key)
  }
  const source=script.slice(script.indexOf('const layers='),script.indexOf('let playing='))
  const start=vm.compileFunction(source+';return {state,preset,setStep,saveMix,saveSelection,isDefaultMix}',
    ['localStorage','moods','genres','influences','evolution'])
  const load=(store=storage)=>start(store,moods,genres,influences,evolution)
  const welcome=load()
  assert.deepEqual(welcome.state.genre,[6])
  assert.equal(welcome.state.bpm,84)
  assert.equal(welcome.state.levels[0],0)
  assert.equal(data.size,0)
  data.set('muar.v1.selection',JSON.stringify({mood:'Focus',genre:['House']}))
  const first=load()
  assert.equal(first.state.bpm,118)
  first.state.bpm=120
  first.setStep(first.state,1,0)
  first.saveMix()
  data.set('muar.v1.selection',JSON.stringify({mood:'Night',genre:['Jazz','House','Jazz'],influence:['Greek','Italian'],evolution:'Off'}))
  const night=load()
  assert.equal(night.state.mood,4)
  assert.deepEqual(night.state.genre,[1,5])
  assert.deepEqual(night.state.influence,[1,2])
  assert.equal(night.state.evolution,0)
  night.state.bpm=60
  night.setStep(night.state,0,0)
  night.setStep(night.state,2,1)
  night.setStep(night.state,3,5)
  night.saveSelection()
  night.saveMix()
  const restored=load()
  assert.equal(restored.state.bpm,60)
  assert.deepEqual(restored.state.levels,night.state.levels)
  assert.equal(restored.state.levels[4],0)
  assert.deepEqual(restored.state.influence,[1,2])
  assert.equal(restored.state.evolution,0)
  assert.equal(restored.preset(0,[1]).bpm,120)
  assert.equal(restored.preset(0,[1]).levels[1],0)
  Object.assign(restored.state,newPreset(4,[1,5]))
  restored.saveMix()
  assert.ok(load().isDefaultMix())
  assert.equal(load().preset(0,[1]).bpm,120)
  data.set('muar.v1.selection','{')
  data.set('muar.v1.mix.Focus|House',JSON.stringify({bpm:999,steps:{Bass:-1,Melody:2.5,Drums:'0'}}))
  assert.ok(load().isDefaultMix())
  assert.deepEqual(load().preset(0,[1]).levels,newPreset(0,[1]).levels)
  assert.equal(load().preset(0,[1]).bpm,118)
  data.set('muar.v1.selection',JSON.stringify({mood:9,genre:[],influence:['Neutral','Greek','Unknown'],evolution:false}))
  assert.deepEqual(load().state.influence,[2])
  assert.deepEqual(load().state.genre,[6])
  const blocked=()=>{throw new Error('Storage unavailable')}
  const session=load({getItem:blocked,setItem:blocked,removeItem:blocked})
  session.saveSelection()
  session.saveMix()
  session.state.bpm=180
  session.saveMix()
  assert.equal(session.preset(0,[6]).bpm,180)
  console.log('Settings, independent mixes, reset, invalid data and blocked storage verified.')
}
function meshRenderer(mood){
  let frame
  const canvas={width:64,height:64,getContext:()=>({
    createImageData:()=>({data:new Uint8ClampedArray(64*64*4)}),
    putImageData:im=>frame=Buffer.from(im.data)
  })}
  const draw=createMesh(canvas,mood)
  return (phase,accent,progress)=>{
    draw(phase,accent,mood,1,progress)
    return frame
  }
}
function chroma(frame,k){
  const r=frame[k],g=frame[k+1],b=frame[k+2]
  return Math.max(r,g,b)-Math.min(r,g,b)
}
function checkMeshIntro(){
  for(let i=0;i<moods.length;i++){
    const render=meshRenderer(i)
    assert.ok(render(0,0,0).every(value=>value===255))
    const partial=render(0,0,.45),full=render(0,0)
    assert.ok(!partial.equals(render(.08,0,.45)),moods[i].name)
    // At a fixed phase a uniform fade would expose each pixel in the same proportion.
    const coverage=[]
    let midChroma=0,fullChroma=0
    for(let k=0;k<full.length;k+=4){
      const start=765-partial[k]-partial[k+1]-partial[k+2]
      const end=765-full[k]-full[k+1]-full[k+2]
      if(end>0)coverage.push(start/end)
      midChroma+=chroma(partial,k)
      fullChroma+=chroma(full,k)
    }
    assert.ok(Math.max(...coverage)-Math.min(...coverage)>.4,moods[i].name)
    // The highlights carry most of the color before the background turns dark.
    assert.ok(midChroma>fullChroma*.75,moods[i].name)
    assert.ok(render(0,0,.999).every((value,k)=>Math.abs(value-full[k])<=1))
    assert.ok(render(0,0,1).equals(full))
  }
  console.log('White start, moving highlights, color depth and final gradient verified in all moods.')
}
function checkWorklet(){
  const source=script.slice(script.indexOf('const definitions='),script.indexOf('const path=URL.createObjectURL'))
  const code=vm.runInThisContext('(function(){'+core+source+';return src})()')
  let Source
  class Processor{constructor(){this.port={postMessage:()=>{}}}}
  vm.runInNewContext(code,{AudioWorkletProcessor:Processor,sampleRate:48000,currentTime:0,registerProcessor:(name,C)=>{Source=C}})
  const worklet=new Source({processorOptions:{bank,state:config(1,5,4)}})
  const left=new Float32Array(128),right=new Float32Array(128)
  const meter=createMotion()
  worklet.port.postMessage=data=>meter.push(data)
  for(let i=0;i<800;i++){
    if(i===200)worklet.port.onmessage({data:config(3,7,5)})
    assert.equal(worklet.process([],[[left,right]]),true)
    assert.ok(left.every(Number.isFinite)&&right.every(Number.isFinite))
  }
  assert.deepEqual(worklet.player.s.genre,[7])
  const player=worklet.player,score=player.score
  for(const [styles,colors] of [[[5,7],[5,9]],[[5,6,7],[4,5,9]],[[6,8],[4,9]],[[6],[0]]]){
    const target=config(3,styles,colors)
    worklet.port.onmessage({data:target})
    let energy=0
    const end=player.tick+24
    for(let block=0;block<2400&&player.tick<end;block++){
      assert.equal(worklet.process([],[[left,right]]),true)
      for(let j=0;j<left.length;j++)energy+=left[j]**2+right[j]**2
    }
    assert.ok(Number.isFinite(energy)&&energy>0)
    assert.equal(player.score,score)
    assert.equal(player.tick,end)
    assert.deepEqual(player.s.genre,styles)
    assert.deepEqual(player.s.influence,colors)
    assert.ok(styles.includes(genres.findIndex(g=>g.name===score.kit.name)))
  }
  const {phase,accent}=meter.update(.033,3,true,120)
  assert.ok(accent>0&&phase>0)
  const render=meshRenderer(0)
  assert.ok(!render(phase,accent).equals(render(phase+.3,accent)))
  console.log('State updates, worklet processor, audio meter and mesh verified.')
}
checkCombinations()
checkPhrasing()
checkInterpretation()
checkTwoNoteAnswers()
checkSoloSlurs()
checkDevelopment()
checkReharmonization()
checkMixedLoops()
checkHarmony(process.argv.includes('--sweep'))
checkInstruments()
checkBowStrokes()
checkWindTakes()
checkReturningTakes()
checkGuitarReturns()
checkSustains()
checkPressure()
checkTempoGestures()
checkSlurs()
checkBlends()
checkDuets()
checkTrading()
checkGuestPhrasing()
checkSoloRotation()
checkHandoffs()
checkRhythm()
checkDrumArticulation()
checkRhythmReturns()
checkEnsemble()
checkRhythmAnswers()
checkAccompaniment()
checkBackingTakes()
checkPlucks()
checkBass()
checkBassReturns()
checkBassMotion()
checkEvolution()
checkUpdates()
checkLiveEdits()
checkTracks()
checkSampler()
checkRoom()
checkTails()
checkSettings()
checkMeshIntro()
checkWorklet()
