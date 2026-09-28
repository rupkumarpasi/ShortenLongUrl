
import {createServer} from "node:http";
import {join} from "node:path";
import crypto from "crypto"
import { readFile, writeFile } from "node:fs/promises";


const filepath = join("data","links.json");
const loadLinks= async ()=>{
try{
  let data = await readFile(filepath,"utf-8");
  return JSON.parse(data);
}
catch(err)
{
   if(err.code === "ENOENT")
   {
    writeFile(filepath,JSON.stringify({}));
    return {};
   }
   throw err;
}
};

async function saveLinksData(links){
await writeFile(filepath,JSON.stringify(links));
}

async function readFileOnServer(res,filepath,ContentType)
{
 try{
res.writeHead(200,{"Content-Type" : ContentType});
                 const data = await readFile(filepath);
                 res.end(data);
 }
                  catch(err)
               {
                console.log(err)
                res.writeHead(404,{"content-type": "text/plain"});
res.end("NO data found");
               }
}

const server = createServer(async(req,res)=>{
    if(req.method === "GET")
    {
         if(req.url === "/")
            {
                readFileOnServer(res,join("public","index.html"),"text/html")
             }
             else if(req.url === "/style.css")
             {
                readFileOnServer(res,join("public","style.css"),"text/css")
             }
             else if(req.url === "/links")
             {
                const data = await loadLinks();
              return res.end(JSON.stringify(data));

             }
           else{
                    
            const data = await loadLinks();

            const shortCode = req.url.slice(1);
            if(data[shortCode])
            {
                res.writeHead(302,{location : data[shortCode]})
              return  res.end();
            }
                res.writeHead(404,{"content-type": "text/plain"});
               return res.end("NO data found");
            }
         } 

         if(req.method === "POST" && req.url === "/shorten")
         {
            const links = await loadLinks();
            let body = "";
            req.on("data",(chunk)=>{
                body += chunk;
            })

            req.on("end",async()=>{
                const {url , shortCode} = JSON.parse(body);

                if(!url)
                {
                    res.writeHead(400,{"Content-Type":"text/plain"})
                   return res.end("please fill the url field");
                }

                const finalShortCode = shortCode || crypto.randomBytes(4).toString("hex");

                if(links[finalShortCode])
                {
                              res.writeHead(400,{"Content-Type":"text/plain"})
                   return res.end("shortcode already exists. choose another one");
                }
                links[finalShortCode] = url;

                 await saveLinksData(links);

                 res.writeHead(200,{"Content-Type": "application/json"});
                 res.end(JSON.stringify({success: true, shortCode: finalShortCode}))
            })
         }
            
  
    })

const port = 3001;
server.listen(port,()=>{
    console.log(`server is running on ${port}`)
})