const CFG = require('../config');
const {Utils} = require('./Utils');

exports.AppController = {
    /* 应用启动 */
    launch() {
        const pkg = getPackageName(CFG.APP_NAME) || CFG.PKG;
        if (currentPackage() === pkg) {
            Utils.log('已在目标App');
            return;
        }
        Utils.log('正在启动：' + CFG.APP_NAME);
        app.launchPackage(pkg);
        sleep(CFG.WAIT_PAGE);
    },

    /* 状态识别（你原样搬） */
    getState() {
        if (currentPackage() !== CFG.PKG) return 'THIRD';
        const txt = Utils.getOCRText();
        if (CFG.HOME_KEYS.every(k => txt.includes(k))) return 'HOME';
        if (CFG.MONEY_KEYS.some(k => txt.includes(k))) return 'MONEY';
        if (CFG.AD_KEYS.some(k => txt.includes(k))) return 'AD';
        if (CFG.REWARD_KEYS.some(k => txt.includes(k))) return 'REWARD';
        return 'UNKNOWN';
    },

    /* 状态恢复（你原样搬 recoverAnyWhere） */
    async recover() {
        Utils.log('→ recover');
    }
};

closeInitialPopups();

function closeInitialPopups() {
  let closeButton = text("确定").findOne(8000); // 查找2秒内出现的包含"关闭"文本的控件
  if (closeButton) {
    closeButton.click(); // 如果找到则点击
    console.log("关闭初始弹窗，已点击确定按钮。");
    sleep(2000);
  } else {
    console.log("未找到'确定'按钮，尝试使用控件查找兜底。");
    let fallbackButton = className("android.widget.TextView").text("确定").findOne(2000);
    if (fallbackButton) {
      fallbackButton.click();
      console.log("控件查找兜底：已点击确定按钮。");
      sleep(2000);
    } else {
      console.log("控件查找兜底失败，尝试使用OCR识别。");
      let ocrResult = ocr.detect(images.captureScreen());
      let confirmText = ocrResult.find(e => e.text === "确定");
      if (confirmText) {
        click(confirmText.bounds.centerX(), confirmText.bounds.centerY());
        console.log("OCR识别到'确定'并点击。");
        sleep(2000);
      } else {
        console.log("OCR未识别到'确定'文本。");
      }
    }
  }
  console.log("closeInitialPopups 函数执行完毕。");
}



