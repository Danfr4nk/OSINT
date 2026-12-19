import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const slug=s=>typeof s==='string' && /^[a-z0-9][a-z0-9-]{0,62}$/.test(s);
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',stdio:'pipe'}).trimEnd();
const branch=t=>'agent/'+t.owner+'/'+t.id;
const record=id=>'tasks/'+id+'.json';
const base='refs/remotes/origin/main';
function need(ok,msg){if(!ok)throw Error(msg)}
export function validate(t){
  need([t.id,t.owner,t.reviewer].every(slug),'Use lowercase task and agent slugs');
  need(t.owner!==t.reviewer,'An independent reviewer is required');
  need(Array.isArray(t.needs)&&t.needs.every(id=>slug(id)&&id!==t.id),'Invalid dependencies');
  need(Array.isArray(t.files)&&t.files.length,'List the files to edit');
  for(const f of t.files)need(typeof f==='string'&&/^[\w.\/-]+$/.test(f)&&!f.split('/').some(s=>['','.','..','.git','tasks'].includes(s)),'Invalid file '+f);
  return t;
}
export function check(task,active,merged,changed=[]){
  validate(task);
  need(!merged.has(task.id),'Already merged '+task.id);
  for(const id of task.needs)need(merged.has(id),'Waiting for '+id);
  for(const other of active){
    need(task.id!==other.id,'Duplicate task '+task.id);
    const conflict=task.files.find(f=>other.files.includes(f));
    need(!conflict,conflict+' claimed by '+branch(other));
  }
  for(const name of changed)need(name===record(task.id)||task.files.includes(name),'Unclaimed file '+name);
}
function registry(){
  if(!process.env.GITHUB_ACTIONS)git('fetch','--prune','origin','+refs/heads/*:refs/remotes/origin/*');
  const merged=new Set(git('ls-tree','-r','--name-only',base,'--','tasks/').split('\n')
    .filter(f=>/^tasks\/[a-z0-9-]+\.json$/.test(f)).map(f=>f.slice(6,-5)));
  const active=[];
  for(const ref of git('for-each-ref','--format=%(refname:strip=3)','refs/remotes/origin/agent/').split('\n').filter(Boolean)){
    const id=ref.split('/').at(-1);
    if(merged.has(id))continue;
    need(slug(id),'Bad task ID on '+ref);
    const task=validate(JSON.parse(git('show','refs/remotes/origin/'+ref+':'+record(id))));
    need(branch(task)===ref,'Mismatched branch '+ref);
    active.push(task);
  }
  return {active,merged};
}
function run([cmd='list',...args]){
  const {merged,active}=registry();
  if(cmd==='list')return console.log(JSON.stringify({active,merged:[...merged]},null,2));
  if(cmd==='start'){
    const [id,owner,reviewer,deps,...files]=args;
    const t={id,owner,reviewer,needs:deps==='-'?[]:deps?.split(','),files};
    check(t,active,merged);
    const dir=resolve(git('rev-parse','--show-toplevel'),'.worktrees',id);
    git('worktree','add','--no-track','-b',branch(t),dir,base);
    mkdirSync(dir+'/tasks',{recursive:true});
    writeFileSync(dir+'/'+record(id),JSON.stringify(t,null,2)+'\n',{flag:'wx'});
    git('-C',dir,'add','--',record(id));
    git('-C',dir,'commit','-m','Claim '+id+' for '+owner);
    git('-C',dir,'push','-u','origin',branch(t));
    const latest=registry();
    check(t,latest.active.filter(x=>branch(x)!==branch(t)),latest.merged);
    return console.log(dir);
  }
  if(cmd==='check'){
    const ref=process.env.GITHUB_HEAD_REF||git('branch','--show-current');
    const id=ref.split('/').at(-1);
    need(ref.startsWith('agent/')&&slug(id),'Expected agent/<owner>/<task>');
    const t=validate(JSON.parse(git('show','HEAD:'+record(id))));
    need(branch(t)===ref,'Mismatched owner or task');
    const changed=git('diff','--no-renames','--name-only','-z',base+'...HEAD').split('\0').filter(Boolean);
    check(t,active.filter(x=>branch(x)!==ref),merged,changed);
    return console.log('Verified scope of '+ref+' for review by '+t.reviewer);
  }
  throw Error('Use list, start <task> <owner> <reviewer> <dependencies or -> <file...>, or check');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{run(process.argv.slice(2))}catch(e){console.error(e.stderr||e.message);process.exitCode=1}
}
