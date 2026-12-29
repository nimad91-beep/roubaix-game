// Download original Poly Haven JPEG maps into an input directory first.
// This is an optional release preparation step. The game reads only WebP.
import {mkdirSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const root=process.argv[2],out='race/desktop';
mkdirSync(out,{recursive:true});
for(const [id,norm,name] of [
 ['tarmac','tarN','asphalt_02'], ['italystone','italystoneN','rustic_stone_wall'],
 ['italycrag','italycragN','rock_wall_03'], ['cliff','cliffN','cliff_side'],
 ['grassRock','grassRockN','aerial_grass_rock'], ['wall','brickN','brick_wall_005'],
 ['roof','tileN','clay_roof_tiles'], ['setts','settsN','cobblestone_floor_08'],
 ['pale','paleN','cobblestone_color'],['moss','mossN','mossy_cobblestone'],
 ['leafy_grass','leafy_grassN','leafy_grass']
]){
 for(const [key,suffix,q] of [[id,'diff_4k',88],[norm,'nor_gl_2k',83]]){
  const path=out+'/'+key+'.webp';
  if(!existsSync(path)){
   execFileSync('convert',[root+'/'+name+'_'+suffix+'.jpg','-strip','-quality',String(q),'-define','webp:method=5',path]);
   console.log(path);
  }
 }
}
