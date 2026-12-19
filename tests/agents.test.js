import test from 'node:test';
import assert from 'node:assert/strict';
import { check } from '../scripts/agent.mjs';
const t={id:'clip',owner:'one',reviewer:'two',files:['src/intake.js'],needs:[]};
const other={id:'layout',owner:'two',reviewer:'one',files:['src/intake.css'],needs:[]};
test('independent files can proceed together',()=>check(t,[other],new Set(),['tasks/clip.json',...t.files]));
test('overlap',()=>assert.throws(()=>check(t,[{...other,files:t.files}],new Set()),/claimed by/));
test('self review',()=>assert.throws(()=>check({...t,reviewer:'one'},[],new Set()),/independent/));
test('undeclared edits',()=>assert.throws(()=>check(t,[],new Set(),['.github/workflows/pages.yml']),/Unclaimed/));
test('prerequisite pending and merged',()=>{
  const task={...t,needs:['layout']};
  assert.throws(()=>check(task,[],new Set()),/Waiting/);
  check(task,[],new Set(['layout']));
});
test('no path traversal',()=>assert.throws(()=>check({...t,files:['../test']},[],new Set()),/Invalid file/));
