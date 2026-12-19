import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

const root = process.env.SMOKE_URL || 'http://localhost:8080/OSINT/';
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome'});
const page = await browser.newPage({viewport:{width:390,height:844}});
const problems = [];
page.on('pageerror',error=>problems.push(error.message));
page.on('request',r=>{
  if (/^https?:/.test(r.url()) && (!r.url().startsWith(root) || !['GET','HEAD'].includes(r.method()))) problems.push(r.method()+' '+r.url());
});
page.on('response',r=>{if(r.status()>=400)problems.push(r.status()+' '+r.url())});
page.setDefaultTimeout(50000);
async function pick(file){
  const chooser=page.waitForEvent('filechooser');
  await page.click('#open');
  await (await chooser).setFiles(file);
}
const wait=(s,re)=>page.waitForFunction(([s,re])=>new RegExp(re).test(document.querySelector(s)?.textContent),[s,re]);
try{
  await page.goto(root);
  await page.waitForSelector('#choose-recording');
  assert.equal(await page.locator('[data-tool]').count(),4);
  const b=await page.locator('#open').boundingBox();
  assert.ok(b.x>=0 && b.x+b.width<=390);
  const tone=Buffer.alloc(32044);
  tone.write('RIFF'); tone.writeUInt32LE(32036,4); tone.write('WAVEfmt ',8);tone.writeUInt32LE(16,16);
  tone.writeUInt16LE(1,20);tone.writeUInt16LE(1,22);tone.writeUInt32LE(16000,24);tone.writeUInt32LE(32000,28);
  tone.writeUInt16LE(2,32);tone.writeUInt16LE(16,34);tone.write('data',36);tone.writeUInt32LE(32000,40);
  for(let i=0;i<16000;i++)tone.writeInt16LE(Math.round(8000*Math.sin(i*2*Math.PI*220/16000)),44+i*2);
  await pick({name:'tone.wav',mimeType:'audio/wav',buffer:tone});
  await wait('#session-label','AUDIO READY');
  assert.equal(await page.textContent('#audio-state'),'Audio · Ready');
  const download=page.waitForEvent('download');
  await page.click('#export');
  const data=JSON.parse(readFileSync(await (await download).path()));
  assert.equal(data.source,'tone.wav');
  assert.ok(data.audioSignals.samples.length);
  console.log('PASS narrow viewport, audio analysis and report export');
  await pick({name:'broken.mp4',mimeType:'video/mp4',buffer:Buffer.from('bad data')});
  await page.waitForSelector('#opening-retry');
  assert.match(await page.textContent('#file-meta'),/tone.wav/);
  await page.click('#opening-stop');
  console.log('PASS broken file preserves prior recording');
  await page.setViewportSize({width:1360,height:900});
  await page.evaluate(async()=>{
    const c=document.createElement('canvas');c.width=640;c.height=300;
    const g=c.getContext('2d');const stream=c.captureStream(10);
    const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'});
    const buffers=[];recorder.ondataavailable=e=>buffers.push(e.data);
    const end=new Promise(done=>recorder.onstop=done);
    recorder.start();
    for(let i=0;i<13;i++){
      g.fillStyle='#fff';g.fillRect(0,0,640,300);g.fillStyle='#111';g.font='bold 64px sans-serif';
      g.fillText('MEET AT SIX',90,170);g.fillRect(i,0,1,1);await new Promise(done=>setTimeout(done,100));
    }
    recorder.stop();await end;stream.getTracks().forEach(t=>t.stop());
    const dataTransfer=new DataTransfer();
    dataTransfer.items.add(new File(buffers,'local.webm',{type:'video/webm'}));
    for(const type of ['dragover','drop'])document.dispatchEvent(new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer}));
  });
  await wait('#session-label','VIDEO READY');
  assert.match(await page.textContent('#file-meta'),/local.webm/);
  assert.equal(await page.textContent('#face-state'),'Face · No track');
  await page.click('[data-tool=body]');
  await wait('#pose-status','Shoulders|No clear shoulder');
  await page.click('[data-tool=writing]');
  await page.click('#ink-read');
  await page.waitForSelector('#ink-text');
  assert.match(await page.inputValue('#ink-text'),/MEET\s+AT\s+SIX/i);
  console.log('PASS video drop, face scan, pose and OCR');
  await page.click('#scan-panel summary');
  await page.click('#make-copy');
  await wait('#media-state','Local copy');
  await wait('#session-label','VIDEO READY');
  console.log('PASS local conversion');
  assert.deepEqual(problems,[]);
  console.log('PASS no unexpected HTTP requests or script errors');
} catch(e){
  console.log(problems,await page.locator('#session-label,#audio-state,#face-state,#ink-status,#opening-text,#scan-detail,#pose-status,#notice').allTextContents());
  throw e;
} finally {await browser.close()}
