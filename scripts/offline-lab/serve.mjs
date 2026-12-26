// Optional manual check, no dependencies. Only the self-contained page is served.
import {createServer} from "node:http";
import {readFileSync} from "node:fs";
const page=readFileSync(new URL("START.html",import.meta.url));
export const server=createServer((req,res)=>{
  if(req.headers.host!=="127.0.0.1:8917" || req.url!=="/" || req.method!=="GET") {
    res.writeHead(404).end();return;
  }
  res.writeHead(200,{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-frame-options":"DENY"});
  res.end(page);
}).listen(8917,"127.0.0.1",()=>console.log("Open http://127.0.0.1:8917/ in Brave. Stop with Ctrl+C."));
