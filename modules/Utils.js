
const CFG = require('../config');
// const ocr = $ocr.create();
exports.Utils = {
  log(msg){ console.log('[' + new Date().toLocaleTimeString() + '] ' + msg); },
  getOCRText(){ 
    if (typeof $ocr === 'undefined') return '';
    const img=captureScreen(); 
    const txt=ocr.detect(img).map(e=>e.text).join(''); 
    img.recycle(); 
    return txt; 
  },
  clickText(txt){ const w=text(txt).findOne(1000); w&&click(w.bounds().centerX(),w.bounds().centerY()); },
  clickTextOCR(txt){ 
    if (typeof $ocr === 'undefined') return;
    const img=captureScreen(); 
    const r=ocr.detect(img).find(e=>e.text.includes(txt)); 
    img.recycle(); 
    r&&click(r.bounds.centerX,r.bounds.centerY); 
  },
  clickRatio(x,y){ click(device.width*x,device.height*y); },
  async waitState(target,timeout,getter){ for(let i=0;i<timeout/500;i++){ if(getter()===target)return true; sleep(500); } return false; },
};
