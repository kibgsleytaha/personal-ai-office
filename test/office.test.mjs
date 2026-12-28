import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,copyFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {Server} from 'node:http'
import {Readable} from 'node:stream'

test('isolated office in simulation',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'office-'))
 t.after(()=>rmSync(dir,{force:true,recursive:true}))
 for(const file of ['server.mjs','gmail-service.mjs']) copyFileSync(new URL('../'+file,import.meta.url),join(dir,file))
 Object.assign(process.env,{CODEX_BIN:join(dir,'missing'),OFFICE_AUTOPILOT:'0',OFFICE_GMAIL_ADDRESS:'',OFFICE_PHONE_ACCESS:'0'})
 let handle
 t.mock.method(Server.prototype,'listen',function(){handle=this.listeners('request')[0];return this})
 await import(pathToFileURL(join(dir,'server.mjs')))
 function request(url,body,origin='http://localhost:4173'){
  const req=Object.assign(Readable.from(body?[JSON.stringify(body)]:[]),{method:body?'POST':'GET',url,headers:{host:'localhost:4173',origin},socket:{remoteAddress:'127.0.0.1'}})
  return new Promise(resolve=>handle(req,{writeHead(status){this.status=status},end(data){resolve({status:this.status,...JSON.parse(data)})}}))
 }
 const state=await request('/api/state')
 assert.equal(state.mode,'simulation')
 assert.equal(state.team.length,7)
 assert.equal(state.autopilot.enabled,false)
 assert.equal(state.gmail.connected,false)
 assert.equal((await request('/data/office-state.json')).status,404)
 assert.equal((await request('/api/tasks',{},'https://example.org')).status,403)
 assert.equal((await request('/api/tasks',{description:' '})).status,400)
 const result=await request('/api/tasks',{description:'Draft a sample homepage'})
 assert.equal(result.status,202)
 for(let i=0;i<50;i++){
  await new Promise(r=>setTimeout(r,200))
  const task=(await request('/api/state')).tasks.find(x=>x.id===result.task.id)
  if(task.stage==='simulated-approved') return assert.equal(task.progress,100)
 }
 assert.fail('simulation did not complete')
})
