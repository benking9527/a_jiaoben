const { AppController } = require('./AppController');
const { AdHandler } = require('./AdHandler');
const { Utils } = require('./Utils');

exports.MainFlow = {
  async start() {
    AppController.launch();               // 1. 启动+关弹窗
    await this.enterAdTaskPage();    // 2. 一次性进入任务页
    /* 3. 正式轮询 */
    let loop = 0, err = 0;
    const MAX = 2000, ERR_MAX = 10;
    while (loop++ < MAX) {
      Utils.log(`[MainFlow] 第${loop}轮 状态=${st}`);
      try {
        switch (st) {
          case 'HOME': await this.toMoney(); break;
          case 'MONEY': await this.toAd(); break;
          case 'AD': await this.doAd(); break;
          case 'REWARD': await this.doReward(); break;
          default: await AppController.recover();

            if (++err >= ERR_MAX) throw new Error('连续异常超限');
            continue;
        }
        err = 0;          // 成功后清零
      } catch (e) {
        Utils.log(`[MainFlow] 异常：${e.message}`);
        Utils.saveScreen(`error_${Date.now()}`);
        if (++err >= ERR_MAX) break;
      }
      await Utils.sleep(300 + Math.random() * 700);
    }
    Utils.log('[MainFlow] 正常结束');
  },
  /* 下面 4 个函数你原样搬 */
  async toMoney() {
    Utils.log('toMoney: 首页 → 赚钱页点击“去完成”');
    enterAdTaskPage();
  },

  async toAd() { /* 你原来的「赚钱页→广告」逻辑 */ },

  async doAd() {
    Utils.log('doAd:开始广告处理');
    handleAdvertisements();
  },

  async doReward() {  
    Utils.log('doReward:处理广告后的操作');
    handlePostAdActions();
  },

};

/*****************************************************************
//  逛任务中心
*****************************************************************/
function enterAdTaskPage() {
  /* ---------- 内部工具函数（仅在本函数内使用）---------- */
  const log = Utils.log;
  const wait = Utils.sleep;
  const scrW = Utils.device.width, scrH = Utils.device.height;

  // 通用点击：先控件 -> 再OCR -> 最后坐标
  function safeClick(targetText, xRatio, yRatio, timeOut) {
    let node = text(targetText).findOne(timeOut);
    if (node) {
      let b = node.bounds();
      if (b) { click(b.centerX(), b.centerY()); log(`已点击‘${targetText}’（控件）`); return true; }
    }
    let ocrItem = ocr.detect(images.captureScreen()).find(e => e.text === targetText);
    if (ocrItem) {
      let b = ocrItem.bounds;
      if (b) { click(b.centerX(), b.centerY()); log(`OCR识别到‘${targetText}’并点击`); return true; }
    }
    click(scrW * xRatio, scrH * yRatio);
    log(`尝试坐标点击‘${targetText}’`);
    return true;
  }

  // 权重过低检测 + 等待 + 刷新短剧/赚钱
  function dealLowWeight() {
    let ocrItem = ocr.detect(images.captureScreen())
      .find(e => e.text.includes("权重过低") && e.text.includes("分钟再试"));
    if (!ocrItem) return false;
    log("检测到‘权重过低’提示");
    let min = ocrItem.text.match(/(\d+\.?\d*)\s*分钟/);
    if (min && min[1]) {
      let ms = parseFloat(min[1]) * 60 * 1000;
      log(`需要等待 ${min[1]} 分钟`);
      wait(ms);
      refreshShortDramaMoney();          // 刷新页面
      return true;
    }
    log("未能提取等待时间，忽略弹窗");
    return false;
  }

  // 刷新短剧->赚钱
  function refreshShortDramaMoney() {
    log("刷新页面：短剧->赚钱");
    click(scrW * 0.1, scrH * 0.97); wait(2000);
    click(scrW * 0.7, scrH * 0.97); wait(2000);
  }

  // 统一处理“去完成”点击后的后续
  function afterClickComplete() {
    wait(3000);
    if (dealLowWeight()) return;          // 需要刷新重试
    wait(10000);
    handleAdvertisements();
  }
  /* ------------------------------------------------------- */

  try {
    log("进入 enterAdTaskPage 函数");

    /* 1. 我的 */
    wait(2000);
    safeClick("我的", 0.9, 0.97, 8000);
    wait(2000);

    /* 2. 短剧 */
    wait(2000);
    safeClick("短剧", 0.1, 0.97, 8000);
    wait(2000);

    /* 3. 滑5集 */
    for (let i = 0; i < 5; i++) {
      swipe(scrW / 2, scrH * 0.7, scrW / 2, scrH * 0.3, 500);
      wait(5000);
    }

    /* 4. 赚钱 */
    click(scrW * 0.7, scrH * 0.97);
    wait(2000);

    /* 5. 看广告签到 */
    let sign = text("看广告签到").findOne(3000);
    if (sign) {
      sign.click(); log("已点击‘看广告签到’"); wait(10000);
      handleAdvertisements(); return;
    }
    let ocrSign = ocr.detect(images.captureScreen()).find(e => e.text.includes("看广告签到"));
    if (ocrSign) {
      click(ocrSign.bounds.centerX(), ocrSign.bounds.centerY());
      log("OCR识别‘看广告签到’并点击"); wait(10000);
      handleAdvertisements(); return;
    }

    /* 6. 去完成 主循环 */
    for (let round = 0; round < 2; round++) {
      let btn = text("去完成").findOne(3000);
      if (btn) { btn.click(); log("已点击‘去完成’"); afterClickComplete(); return; }

      let ocrC = ocr.detect(images.captureScreen()).find(e => e.text.includes("去完成"));
      if (ocrC) { click(ocrC.bounds.centerX(), ocrC.bounds.centerY()); log("OCR点击‘去完成’"); afterClickComplete(); return; }

      log("未找到‘去完成’，刷新再试");
      refreshShortDramaMoney();
    }

    log("多次尝试仍未找到‘去完成’，退出脚本");
    exit();
  } catch (e) {
    console.error("enterAdTaskPage 函数执行出错: " + e);
    toast("enterAdTaskPage 函数执行出错: " + e);
  }
}

/*****************************************************************
// 广告处理主函数
*****************************************************************/
function handleAdvertisements() {
  let maxAttempts = 10; // 最大尝试次数
  let attempt = 0;

  while (attempt < maxAttempts) {
    attempt++;
    console.log("尝试处理广告，第" + attempt + "次");

    if (AdHandler.handleAdvertisements()) {
      console.log("广告已处理。");
      // 广告处理成功后，处理奖励页面
      if (handlePostAdActions()) {
        break; // 广告处理成功，退出循环
      } else {
        console.log("广告后处理失败，重新检测广告类型。");
        // 不执行break，让循环继续，重新调用AdHandler()
      }
    } else {
      console.log("未检测到广告，等待2秒后重试。");
      sleep(2000); // 等待2秒后重试
    }
  }
}

/***************************************************************** 
// 5.处理广告后的操作
*****************************************************************/
//  领取按钮处理函数
function handlePostAdActions() {
    console.log("广告观看后的处理...");

    // 尝试点击领取按钮。如果成功，则认为广告后处理成功。
    if (handleReceiveButton()) {
        console.log("奖励页面已处理。");
        lastAdCompletionTime = new Date().getTime(); // 记录广告完成时间
        handleSignInSuccessPopup(); // 处理签到成功弹窗
        killOtherApps(); // 清理后台
        return true; // 成功处理广告后操作
    } else {
        console.log("未领取，重新执行广告流程");
        checkAndJumpBack();
        handleAdvertisements(); // 回到主广告处理
        back(); // 返回键
        sleep(2000);
        return false; // 未能成功处理广告后操作
    }
}

// 检查当前包名，如果不在目标应用，则跳回
function checkAndJumpBack() {
    const TARGET_PKG = "com.yxrj.tianwoshiguang";
    let pkgNow = currentPackage();          // ✅ 不再覆盖全局函数
    if (pkgNow !== TARGET_PKG) {
        console.warn(`当前不在目标应用[${TARGET_PKG}]，当前包名: ${pkgNow}，尝试跳回。`);
        app.launchPackage(TARGET_PKG);
        sleep(5000);
        pkgNow = currentPackage();
        if (pkgNow !== TARGET_PKG) {
            console.error("跳回失败，当前包名仍为: " + pkgNow);
            return;
        }
        console.log("已成功跳回目标应用: " + TARGET_PKG);
    }
}

let adHandled = false;
let loopCount = 0;
const maxLoops = 5; // 避免无限循环

/**
 * 领取奖励按钮处理
 * @return {boolean} true=已点击  false=未出现有效弹窗，需重试
 */
function handleReceiveButton() {
    let receiveBtn = id("yes_btn").className("android.widget.Button").findOne(3000);
    if (receiveBtn) {
        clickElement(receiveBtn);
        sleep(2000);
        console.log("✅ 控件点击“领”");
        console.log("[handleReceiveButton] 控件查找成功，流程完毕");
        return true;
    }
    console.log("⚠️ 未检测到领取成功弹窗中的“领”按钮");
    return false;
}

// 辅助函数：点击元素
function clickElement(element) {
    if (element) {
        let bounds = element.bounds();
        click(bounds.centerX(), bounds.centerY());
        return true;
    }
}

// 处理签到成功弹窗
function handleSignInSuccessPopup() {
    console.log("检查签到成功弹窗...");
    // 尝试通过文本和类名定位弹窗内的“确定”按钮
    // 优先查找屏幕中间区域的“确定”按钮，避免误触控制台的“确定”
    let confirmButton = text("确定").className("android.widget.Button").findOne(3000);

    if (confirmButton) {
        let bounds = confirmButton.bounds();
        let screenWidth = device.width;
        let screenHeight = device.height;

        // 假设签到成功弹窗的“确定”按钮大致在屏幕高度的 40% 到 70% 之间
        // 并且水平方向上相对居中，允许一定的误差
        const centerY_min = screenHeight * 0.4;
        const centerY_max = screenHeight * 0.7;
        const centerX_min = screenWidth * 0.3;
        const centerX_max = screenWidth * 0.7;

        if (bounds.centerY() > centerY_min && bounds.centerY() < centerY_max &&
            bounds.centerX() > centerX_min && bounds.centerX() < centerX_max) {
            console.log("找到签到成功弹窗的确定按钮，并且点击。");
            click(bounds.centerX(), bounds.centerY());
            sleep(2000);
        } else {
            console.log("找到确定按钮，但不在签到成功弹窗的预期区域内。");
        }
    } else {
        console.log("未找到签到成功弹窗的确定按钮。");
    }
}

//流程结束准备循环
while (true) {
    try {
        let currentTime = new Date().getTime();
        let timeSinceLastAd = currentTime - lastAdCompletionTime;
        const twoMinutes = 2 * 60 * 1000; // 2分钟的毫秒数

        if (lastAdCompletionTime !== 0 && timeSinceLastAd < twoMinutes) {
            let timeToWait = twoMinutes - timeSinceLastAd;
            console.log("距离上次广告观看不足2分钟，等待 " + (timeToWait / 1000).toFixed(0) + " 秒。");
            sleep(timeToWait);
        }
        enterAdTaskPage();
        // 点击底部菜单栏的第一个depth（短剧）
        var width = device.width;
        var height = device.height;
        click(width * 0.1, height * 0.97); // 假设第一个按钮在左侧10%位置
        sleep(2000); // 等待页面切换
        console.log("已点击底部菜单栏的短剧位置。");
    } catch (e) {
        console.error("脚本主循环发生致命错误: " + e);
        handleFatalError(e);
    }
}

/**************************************************
 * 一键清理后台（保留 com.auto.tianwo9527 和 com.yxrj.tianwoshiguang）
 **************************************************/
function killOtherApps() {
    const WHITE_LIST = [
        "com.auto.tianwo9527",      // 脚本自身
        "com.yxrj.tianwoshiguang"   // 被控制的短剧 App
    ];

    const am = context.getSystemService(context.ACTIVITY_SERVICE);
    const list = am.getRunningAppProcesses();
    if (!list) {
        console.log("无法获取进程列表，跳过清理");
        return;
    }

    let killed = 0;
    for (let i = 0; i < list.size(); i++) {
        const pkg = list.get(i).processName;
        if (WHITE_LIST.some(whitePkg => pkg.startsWith(whitePkg))) continue;        // 白名单跳过
        if (pkg.startsWith("android") || pkg.startsWith("com.android") || pkg === "system") continue;

        try {
            am.killBackgroundProcesses(pkg);
            console.log("已结束：" + pkg);
            killed++;
        } catch (e) {
            console.error("结束失败：" + pkg + "  " + e);
        }
    }
    console.log("本轮共清理 " + killed + " 个后台进程");
}
