import sharp from 'sharp';
export async function normalize(data){
  if(!data)return '';
  if(typeof data==='string'&&data.length<750000&&/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(data)){
    try{
      const img=sharp(Buffer.from(data.split(',')[1],'base64'),{limitInputPixels:4000000});
      if((await img.metadata()).format==='webp'){
        const result=await img.rotate().resize({width:1200,height:1200,fit:'inside',withoutEnlargement:true}).webp({quality:80}).toBuffer();
        if(result.length<550000)return 'data:image/webp;base64,'+result.toString('base64');
      }
    }catch{}
  }
  throw new globalThis.PadaasihRules.Invalid('Foto tidak terbaca atau terlalu besar.');
}
