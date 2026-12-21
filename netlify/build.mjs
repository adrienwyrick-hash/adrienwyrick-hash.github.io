import {cpSync,mkdirSync,readdirSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
for(const name of readdirSync('.')){
 if(['fonts','.well-known','.nojekyll'].includes(name)||/\.(html|png|js|mjs|mp4|txt|xml|webp|css|svg|ico)$/.test(name))cpSync(name,'dist/'+name,{recursive:true})
}
