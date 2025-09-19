const { Utils } = require('./Utils');

  // 先检测是否有倒计时广告，如果有则处理完再继续
  if (handleCountdownAd()) {
    console.log("倒计时广告处理完成，等待3秒后继续处理其他广告");
    sleep(3000);
  } else {
    console.log("未检测到倒计时广告，继续处理其他类型广告");
  }

/* 1. 策略队列（你继续 push） */
const strategies = [
    async () => Utils.clickTextOCR('放弃福利'),
    async () => Utils.clickTextOCR('继续观看|留下看看'),
    async () => Utils.clickRatio(0.92, 0.05), // 右上角 X
    async () => {
        const txt = Utils.captureScreenText();
        if (!/观看满.*30.*秒.*奖励/.test(txt) || !txt.includes('抓住奖励机会')) return false;
        return Utils.clickTextOCR('抓住奖励机会');
    },
    async () => {
        Utils.log('[AdHandler] 全部策略失效，执行原 Advertising_scene 兜底');
        // 这里直接 require 旧文件，避免变量污染
        const old = require('./AdvertisingLegacy');   // 把你原函数封到这边
        Advertising_scene();
    },
];

exports.AdHandler = {
    async process() {
        for (const fn of strategies) {
            if (await fn()) {
                Utils.log(`[AdHandler] 策略命中 -> ${fn.name || 'anonymous'}`);
                return true;
            }
        }
        // 全部失效
        Utils.log('[AdHandler] 无任何策略生效');
        return false;
    },
};


// 广告类型分类处理函数
function Advertising_scene() {
    let img = images.captureScreen();
    if (!img) {
        console.log("截图失败，无法进行OCR识别。");
        return false;
    }
    let ocrResult = ocr.detect(img);
    if (!ocrResult || ocrResult.length === 0) {
        console.log("OCR识别无结果。");
        return false;
    }

    let screenText = ocrResult.map(e => e.text).join('');
    console.log("当前屏幕文本: " + screenText);


    // 优先通过OCR识别关键文本来判断广告类型

    if (screenText.includes("放弃福利")) {
        console.log("OCR检测到'放弃福利'，尝试处理放弃福利弹窗。");
        if (handleGiveUpPopup()) return true;
    }
    if (screenText.includes("继续观看")) {
        console.log("OCR检测到'继续观看'，尝试处理继续观看弹窗。");
        if (handleContinueWatching()) return true;
    }
    if (screenText.includes("观看满30秒即可获得奖励 确认要离开吗？") || screenText.includes("抓住奖励机会")) {
        console.log("OCR检测到'观看满30秒即可获得奖励 确认要离开吗？'，尝试点击抓住奖励机会。");
        if (handleLeaveRewardPopup()) return true;
    }
    if (screenText.includes("立即获取") || screenText.includes("免费获取")) {
        console.log("OCR检测到'立即获取'或'免费获取'，尝试处理立即获取广告。");
        if (handleGetNowPopup()) return true;
    }
    if (screenText.includes("恭喜获得奖励") && ocrResult.some(e => /[!！]/.test(e.text))) {
        console.log("OCR检测到'恭喜获得奖励!'，尝试处理带感叹号的奖励。");
        if (handleRewardWithExclamation()) return true;
    }
    if (screenText.includes("打开App体验15秒，即可获得奖励") || screenText.includes("点击打开或下载第三方应用")) {
        console.log("OCR检测到'打开App体验15秒，即可获得奖励'，尝试处理App体验广告。");
        if (handleOpenAppAdAndClick()) return true;
    }
    if (screenText.includes("点击广告，即可获得奖励")) {
        console.log("OCR检测到'点击广告，即可获得奖励'，尝试处理跳转广告。");
        if (handleNewAdTypeAd()) return true;
    }
    if (screenText.includes("玩15秒小游戏") || screenText.includes("进入微信小游戏立即玩")) {
        console.log("OCR检测到'玩15秒小游戏'，尝试处理小游戏广告。");
        if (handlePlayMiniGameAd()) return true;
    }
    if (screenText.includes("完成APP安装，即可获得奖励")) {
        console.log("OCR检测到'完成APP安装，即可获得奖励'，尝试处理App安装广告。");
        if (handleInstallAppAd()) return true;
    }
    if (screenText.includes("去微信看短剧")) {
        console.log("OCR检测到'去微信看短剧'，尝试处理微信短剧广告。");
        if (handleWeChatShortDramaPopup()) return true;
    }
    if (screenText.includes("恭喜获得奖励")) {
        console.log("OCR检测到'恭喜获得奖励'，尝试处理常规广告。");
        if (handleAd()) return true;
    }
    if (screenText.includes("X")) {
        console.log("OCR检测到'X'，尝试处理关闭广告。");
        if (closure()) return true;
    }

    // 如果OCR没有直接匹配到，则保留原有的顺序检测作为备用
    console.log("OCR未直接匹配到广告类型，尝试顺序检测。");

    if (handleGiveUpPopup()) return true; // 处理放弃福利弹窗
    if (handleLeaveRewardPopup()) return true; // 处理"观看满30秒即可获得奖励 确认要离开吗？"弹窗
    if (handleContinueWatching()) return true; // 处理继续观看弹窗
    if (handleRewardWithExclamation()) return true; // 处理带感叹号的奖励广告
    if (handleGetNowPopup()) return true; // 处理立即获取广告
    if (handleWeChatShortDramaPopup()) return true; // 处理微信短剧广告
    if (handleOpenAppAdAndClick()) return true; // 处理App体验广告
    if (handleNewAdTypeAd()) return true; // 处理跳转广告类型
    if (handleInstallAppAd()) return true; // 处理App安装广告 
    if (handlePlayMiniGameAd()) return true; // 处理小游戏广告
    if (handleAd()) return true; // 常规广告处理函数
    if (closure()) return true; // 处理单独关闭按钮

    return false; // No ad detected or handled
}

// 处理倒计时
function handleCountdownAd() {
    console.log("[Countdown] 开始检测倒计时");

    /* 1. 全局控件查找：任何类名、任何区域 */
    let sec = 0;
    const elem = textMatches(/^\d+[秒s]$|^\d+秒后发放$/)
        .findOne(2000);          // 纯数字+秒/s
    if (elem) {
        sec = extractCountdownTime(elem.text());
    }

    /* 2. 全局 OCR：全屏找“数字+秒/s” */
    if (sec === 0) {
        const img = captureScreen();
        if (img) {
            const ocrRes = ocr.detect(img);
            const hit = ocrRes.find(e =>
                e.text && /(\d+)[秒s]/i.test(e.text) && parseInt(RegExp.$1) > 0
            );
            if (hit) sec = parseInt(RegExp.$1);
        }
    }

    /* 3. 兜底：没数字也等 3 秒（防止漏倒计时） */
    if (sec === 0) {
        console.log("[Countdown] 未提取到数字，兜底等待 3 秒");
        sleep(3000);
        return true;
    }

    /* 4. 统一封顶 60 秒 */
    const wait = Math.min(sec, 60) * 1000 + 3000;
    console.log(`[Countdown] 等待 ${Math.min(sec, 60)} 秒`);
    sleep(wait);
    console.log("[Countdown] 倒计时完成");
    return true;
}

/* 提取数字（兼容多种格式） */
function extractCountdownTime(txt) {
    const m = txt.match(/(\d+)\s*(?:s|秒后发放|秒可|秒领)/i);
    return m ? parseInt(m[1]) : 0;
}

// 辅助函数：点击元素
function clickElement(element) {
    if (element) {
        let bounds = element.bounds();
        click(bounds.centerX(), bounds.centerY());
        return true;
    }
}

// 处理"放弃福利"弹窗
function handleGiveUpPopup() {
    console.log("检查'放弃福利'弹窗");
    let giveUpBtn = text("放弃福利").findOne(1000); // 快速检查
    if (giveUpBtn) {
        console.log("检测到'放弃福利'弹窗，点击按钮");
        let bounds = giveUpBtn.bounds();
        click(bounds.centerX(), bounds.centerY()); // 使用坐标点击
        sleep(10000); // 增加等待时间，确保弹窗关闭
        handleAdvertisements(); // 放弃福利后执行handleAdvertisements()
        return true; // 成功处理，返回true
    } else {
        console.log("未找到'放弃福利'按钮，尝试使用控件查找兜底。");
        let fallbackBtn = className("android.widget.TextView").text("放弃福利").findOne(2000);
        if (fallbackBtn) {
            console.log("控件查找兜底：检测到'放弃福利'按钮，点击按钮。");
            let bounds = fallbackBtn.bounds();
            click(bounds.centerX(), bounds.centerY());
            sleep(10000);
            handleAdvertisements();
            return true;
        } else {
            console.log("控件查找兜底失败，未找到'放弃福利'按钮。");
            return false;
        }
    }
}

// 处理"抓住奖励机会"弹窗
function handleLeaveRewardPopup() {
    console.log("[抓住奖励机会] 检查观看满30秒获奖弹窗");

    /* 1. OCR 双关键词：确认弹窗存在 */
    const img = captureScreen();
    if (!img) return false;
    const ocrRes = ocr.detect(img);
    const has30s = ocrRes.some(e => /观看满.*30.*秒.*奖励/.test(e.text));
    const hasCatch = ocrRes.some(e => e.text.includes("抓住奖励机会"));
    if (!has30s || !hasCatch) return false; // 不是本类型

    /* 2. 控件：只认文字 = “抓住奖励机会”，不限区域 */
    let target = className("android.widget.TextView")
        .text("抓住奖励机会")
        .findOne(2000); // 先不限 clickable，有字就点

    if (target && target.clickable()) {
        target.click();
        console.log("[抓住奖励机会] 控件点击成功（可点击）");
        sleep(2000);
        handleAdvertisements();
        return true;
    }

    /* 3. 控件不可点击 → 用 OCR 文字中心直接点 */
    const catchOcr = ocrRes.find(e => e.text === "抓住奖励机会");
    if (catchOcr) {
        click(catchOcr.bounds.centerX(), catchOcr.bounds.centerY());
        console.log(`[抓住奖励机会] OCR文字中心点击 (${catchOcr.bounds.centerX()}, ${catchOcr.bounds.centerY()})`);
        sleep(2000);
        handleAdvertisements();
        return true;

    }

    console.log("[抓住奖励机会] 未找到任何可点目标，返回 false");
    return false;
}

// 检查并处理“继续观看”弹窗
function handleContinueWatching() {
    let continueWatchingBtn = textMatches("继续观看|留下看看").className("android.widget.TextView").findOne(2000);
    if (continueWatchingBtn) {
        console.log("检测到'继续观看'或'留下看看'弹窗，尝试点击...");
        clickElement(continueWatchingBtn);
        sleep(2000); // 等待弹窗消失
        console.log("已点击'继续观看'或'留下看看'弹窗。");
        handleAdvertisements();
        return true;
    }
    console.log("未检测到'继续观看'或'留下看看'弹窗");
    return false;
}

// 常规广告处理函数
function handleAd() {
    console.log("[常规广告] 开始处理广告");

    /* 0. 奖励检测 */
    const reward = text("恭喜获得奖励").exists() ||
        ocr.detect(captureScreen()).some(e => /恭喜获得奖励/.test(e.text));
    if (reward) console.log("[常规广告] 检测到恭喜获得奖励字样");

    /* 1. 右上角区域（百分比） */
    const pctX = p => Math.round(p * device.width / 100);
    const pctY = p => Math.round(p * device.height / 100);
    const region = [pctX(75), 0, pctX(25), pctY(20)];

    /* 2. UI控件查找 */
    function findCross() {
        // 1. 尝试通过UI控件查找
        console.log("[常规广告] 尝试通过UI控件查找关闭按钮...");
        let closeBtn = className("android.widget.FrameLayout") // 常见的X按钮是FrameLayout
            .filter(function (node) {
                // 检查控件是否在右上角区域
                let bounds = node.bounds();
                return bounds.centerX() > device.width * 0.7 && bounds.centerY() < device.height * 0.3;
            })
            .findOne(2000); // 等待2秒

        if (closeBtn) {
            console.log("[常规广告] 通过UI控件找到关闭按钮。");
            let bounds = closeBtn.bounds();
            return { x: bounds.centerX(), y: bounds.centerY(), type: "UI控件" };
        }
        console.log("[常规广告] 未通过UI控件找到关闭按钮。");
        return null;
    }

    /* 3. 第一页 点击 */
    let pos1 = findCross();
    if (pos1) {
        click(pos1.x, pos1.y);
        console.log(`[常规广告] 第一页点击成功 (${pos1.type})`);
    } else {
        sleep(3000); // 等第二页
    }
    function findCross1() {
        // 1. 尝试通过UI控件查找
        console.log("[常规广告] 尝试通过UI控件查找关闭按钮...");
        let closeBtn1 = className("android.widget.FrameLayout") // 常见的X按钮是FrameLayout
            .filter(function (node) {
                // 检查控件是否在右上角区域
                let bounds = node.bounds();
                return bounds.centerX() > device.width * 0.7 && bounds.centerY() < device.height * 0.3;
            })
            .findOne(2000); // 等待2秒

        if (closeBtn1) {
            console.log("[常规广告] 通过UI控件找到关闭按钮。");
            let bounds = closeBtn1.bounds();
            return { x: bounds.centerX(), y: bounds.centerY(), type: "UI控件" };
        }
        console.log("[常规广告] 未通过UI控件找到关闭按钮。");
        return null;
    }

    let pos2 = findCross1();
    if (pos2) {
        click(pos2.x, pos2.y);
        console.log(`[常规广告] 第二页点击成功 (${pos2.type})`);
        return true;
    }
}

// 处理带感叹号的“恭喜获得奖励！”类型的广告
function handleRewardWithExclamation() {
    console.log("检查带感叹号的'恭喜获得奖励！'页面");
    let rewardTextWithExclamation = ocr.detect(images.captureScreen()).find(e => e.text.includes("恭喜获得奖励") && /[!！]/.test(e.text));
    if (rewardTextWithExclamation) {
        console.log("OCR识别到'恭喜获得奖励！'，尝试点击旁边的X关闭。");

        let clBtn = className("android.widget.ImageView")
            .filter(function (node) {
                // 检查控件是否在右上角区域
                let bod = node.bounds();
                return bod.centerX() > device.width * 0.7 && bod.centerY() < device.height * 0.3;
            })
            .findOnce() || className("android.widget.FrameLayout")
                .filter(function (node) {
                    // 检查控件是否在右上角区域
                    let bod = node.bounds();
                    return bod.centerX() > device.width * 0.7 && bod.centerY() < device.height * 0.3;
                })
                .findOnce();

        if (clBtn) {
            console.log("[X] 通过UI控件找到关闭按钮，尝试点击。");
            let bod = clBtn.bounds();
            click(bod.centerX(), bod.centerY());
            console.log(`[X] 点击成功 (UI控件)`);
            sleep(2000);
            return true;
        }
        console.log("[X] 未通过UI控件找到关闭按钮。");
        return false;
    }

    console.log("未检测到带感叹号的“恭喜获得奖励！”页面");
    return false;
}

// 处理“立即获取”广告类型
function handleGetNowPopup() {
    console.log("检查'立即获取|免费获取'广告");
    try {
        let getNowBtn = className("android.widget.TextView").textContains("免费获得").or().textContains("立即获取").findOne(2000);
        if (!getNowBtn) {
            getNowBtn = textContains("立即获取|免费获取").findOne(2000);
        }
        if (!getNowBtn) {
            let img = images.captureScreen();
            if (img) {
                let ocrResult = ocr.detect(img);
                if (ocrResult && ocrResult.length > 0) {
                    getNowBtn = ocrResult.find(e => e.text && e.text.includes("立即获取|免费获取"));
                }
            }
        }

        if (getNowBtn) {
            console.log("检测到'立即获取|免费获取'，开始处理。");

            // 等待“跳过”按钮消失
            let skipButtonFound = true;
            let maxWaitTime = 20000; // 最长等待20秒
            let startTime = Date.now();

            while (skipButtonFound && (Date.now() - startTime < maxWaitTime)) {
                let skipBtn = text("跳过").className("android.widget.TextView").findOne(1000);
                if (skipBtn) {
                    console.log("检测到'跳过'按钮，等待其消失...");
                    sleep(1000);
                } else {
                    skipButtonFound = false;
                    console.log("'跳过'按钮已消失或未出现。");
                }
            }

            // 尝试点击旁边的X关闭。
            let xBtnForGetImmediately = className("android.view.ViewGroup")
                .filter(function (node) {
                    // 检查控件是否在右上角区域
                    let bounds = node.bounds();
                    return bounds.centerX() > device.width * 0.7 && bounds.centerY() < device.height * 0.3;
                })

            if (xBtnForGetImmediately) {
                console.log("[X] 通过UI控件找到关闭按钮，尝试点击。");
                let bounds = xBtnForGetImmediately.bounds();
                click(bounds.centerX(), bounds.centerY());
                console.log("已点击'立即获取'旁边的X按钮 (通过控件定位)。");
                return true; // 广告已处理
            } else {
                console.log("未找到'立即获取'旁边的X按钮 (通过控件定位)，不进行点击。");
            }
        }
    } catch (e) {
        console.log("处理'立即获取'弹窗出错");
    }
    return false;
}

// 处理“去微信看短剧”类型的广告
function handleWeChatShortDramaPopup() {
    console.log("检查'去微信看短剧'类型的广告");

    wechatButton = ocr.detect(images.captureScreen()).find(e => e.text.includes("去微信看短剧"));
    if (wechatButton) {
        console.log("检测到'去微信看短剧'按钮，尝试点击。");
        clickElement(wechatButton);
        sleep(2000); // 等待跳转

        // 等待22秒，确保广告播放完毕
        console.log("已点击'去微信看短剧'，等待22秒广告播放。");
        sleep(22000);

        // 返回原App
        console.log("尝试返回原App。");
        back();
        sleep(2000); // 等待返回

        // 检查是否成功返回并处理广告
        if (currentPackage() === "com.yxrj.tianwoshiguang") {
            console.log("通过back()成功返回'躺赚短剧'应用。再次检查奖励字样。");
            return handleAd();
        } else {
            console.log("返回后未检测到奖励字样，可能广告已自动关闭或需要其他操作。");
        }
    }
    return false;
}

// 处理“打开App体验15秒，即可获得奖励”类型的广告
function handleOpenAppAdAndClick() {
    console.log("尝试处理'打开App体验15秒，即可获得奖励'类型的广告。");
    // 检查是否存在“打开App体验15秒，即可获得奖励”的TextView
    let adTextView = text("打开App体验15秒，即可获得奖励").findOne(3000);
    if (!adTextView) {
        console.log("未检测到'打开App体验15秒，即可获得奖励'文本，跳过处理。");
        return false;
    }
    console.log("检测到'打开App体验15秒，即可获得奖励'文本。");

    let openAppBtns = textMatches("点击打开APP拿奖励|点击打开或下载第三方应用").className("android.widget.TextView").find();
    if (openAppBtns && openAppBtns.length > 0) {
        console.log("通过控件查找找到目标按钮，数量: " + openAppBtns.length);
        for (let i = 0; i < openAppBtns.length; i++) {
            let btn = openAppBtns[i];
            console.log("准备点击第" + (i + 1) + "个按钮，文本: " + btn.text());
            clickElement(btn);
            sleep(1000); // 短暂等待，防止点击过快
        }
    }

    console.log("已点击所有'打开第三方应用'类按钮，等待20秒，模拟App体验时间...");

    // 2.2 再 OCR
    if (!openAppBtns || openAppBtns.length === 0) {
        console.log("未通过控件找到按钮，尝试OCR识别...");
        let img = images.captureScreen();
        if (img) {
            let ocrResult = ocr.detect(img);
            if (ocrResult && ocrResult.length > 0) {
                let ocrBtns = ocrResult.filter(e => e.text && (e.text.includes("点击打开APP拿奖励") || e.text.includes("点击打开或下载第三方应用")));
                if (ocrBtns && ocrBtns.length > 0) {
                    console.log("通过OCR识别找到按钮，数量: " + ocrBtns.length);
                    for (let i = 0; i < ocrBtns.length; i++) {
                        let btn = ocrBtns[i];
                        console.log("准备点击第" + (i + 1) + "个OCR按钮，文本: " + btn.text);
                        clickElement(btn);
                        sleep(1000); // 短暂等待，防止点击过快
                    }
                    console.log("已点击所有OCR识别到的'打开第三方应用'类按钮。");
                }
            }
        }
        // 检查是否出现"打开第三方应用|查看广告详情"弹窗
        let abandonRewardDialog = className("android.widget.TextView").textContains("打开第三方应用|查看广告详情").findOne(3000);
        if (abandonRewardDialog) {
            console.log("检测到'打开第三方应用|查看广告详情'弹窗，尝试点击弹窗。");
            let openThirdPartyAppBtnInDialog = className("android.widget.TextView").textContains("打开第三方应用|查看广告详情").findOne(3000);
            if (openThirdPartyAppBtnInDialog) {
                clickElement(openThirdPartyAppBtnInDialog);
                console.log("已点击弹窗按钮。");
                sleep(2000); // 等待弹窗响应
            } else {
                console.log("未找到弹窗按钮。");
                return false;
            }
        }

        sleep(20000); // 等待20秒，模拟App体验时间

        back(); // 返回原App
        console.log("返回操作完成，等待2秒...");
        sleep(2000);
        if (currentPackage() !== "com.yxrj.tianwoshiguang") {
            console.log("未返回到目标App，尝试启动com.yxrj.tianwoshiguang");
            app.launch("com.yxrj.tianwoshiguang");
            sleep(5000); // 等待App启动
            closure();
        }
        return true;
    } else {
        console.log("未找到目标按钮，无法处理'打开App体验'广告。");
        return false; // 未找到按钮，处理失败
    }
}

// 处理“完成APP安装，即可获得奖励”类型的广告
function handleInstallAppAd() {
    console.log("检查'完成APP安装，即可获得奖励'广告");
    try {
        let installAppText = textContains("完成APP安装，即可获得奖励").findOne(2000);
        if (!installAppText) {
            let img = images.captureScreen();
            if (img) {
                let ocrResult = ocr.detect(img);
                if (ocrResult && ocrResult.length > 0) {
                    installAppText = ocrResult.find(e => e.text && e.text.includes("完成APP安装，即可获得奖励"));
                }
            }
        }

        if (installAppText) {
            console.log("检测到'完成APP安装，即可获得奖励'广告。");
            let clickToInstallButton = textContains("去安装拿奖励").findOne(2000) || textContains("立即安装").findOne(2000);

            if (!clickToInstallButton) {
                let img = images.captureScreen();
                if (img) {
                    let ocrResult = ocr.detect(img);
                    if (ocrResult && ocrResult.length > 0) {
                        let ocrClickToInstallButton = ocrResult.find(e =>
                            e.text && (e.text.includes("去安装拿奖励") || e.text.includes("立即安装"))
                        );
                        if (ocrClickToInstallButton) {
                            console.log("OCR识别到'去安装拿奖励'或'立即安装'并点击。");
                            click(ocrClickToInstallButton.bounds.centerX, ocrClickToInstallButton.bounds.centerY);
                            sleep(2000);
                            clickToInstallButton = ocrClickToInstallButton;
                        }
                    }
                }
            }

            if (clickToInstallButton) {
                let buttonText = clickToInstallButton.text || "未知文本";
                let bounds = clickToInstallButton.bounds || { centerX: 0, centerY: 0 };
                console.log("检测到按钮，点击。按钮文本: " + buttonText);

                if (clickToInstallButton.click) {
                    clickToInstallButton.click();
                } else {
                    click(bounds.centerX, bounds.centerY);
                }
                sleep(2000); // 等待点击后的响应
                console.log("点击后当前包名: " + currentPackage());

                // 检查是否有下载/安装弹窗，并尝试点击确认
                let installConfirmButton = textContains("安装").findOne(2000) || textContains("打开").findOne(2000);
                if (installConfirmButton) {
                    console.log("检测到安装/确定弹窗，点击确认。");
                    installConfirmButton.click();
                    sleep(2000);
                }

                // 等待20秒，模拟App安装和体验时间
                console.log("等待20秒，模拟App安装和体验时间。");
                sleep(20000);

                // 返回原App
                console.log("尝试返回原App。");
                back();
                sleep(2000); // 等待返回

                // 检查是否成功返回并处理广告
                if (currentPackage() === "com.yxrj.tianwoshiguang") {
                    console.log("通过back()成功返回'躺赚短剧'应用。再次检查奖励字样。");
                    return handleAd(); // 返回主App后，再次尝试处理常规广告，以防有奖励弹窗
                } else {
                    console.log("返回后未检测到奖励字样，可能广告已自动关闭或需要其他操作。");
                }
            }
            closure();
            return true; // 广告已处理
        }
    } catch (e) {
        console.log("处理'完成APP安装，即可获得奖励'广告出错: " + e.message);
    }
    return false; // 未检测到此类型广告
}

// 处理“玩15秒小游戏”类型的广告
function handlePlayMiniGameAd() {
    console.log("检查'玩15秒小游戏|试看15秒短剧'广告");
    try {
        /* 1. 关键字拆分检测（textContains 不支持 | ）*/
        let key1 = textContains("玩15秒小游戏").findOne(1500);
        let key2 = textContains("试看15秒短剧").findOne(1500);
        let playMiniGameText = key1 || key2;
        if (!playMiniGameText) {
            console.log("未检测到关键字，放弃");
            return false;
        }
        console.log("检测到广告文案");

        /* 2. 点击按钮（同样拆关键字）*/
        let btn1 = textContains("进入微信小游戏立即玩").findOne(2000);
        let btn2 = textContains("去微信看短剧").findOne(2000);
        let clickToPlayButton = btn1 || btn2;
        if (!clickToPlayButton) {
            console.log("未找到入口按钮，放弃");
            return false;
        }
        clickElement(clickToPlayButton);
        console.log("已点击入口，等待 20 秒体验");
        sleep(20000);

        /* 3. 返回 + 关弹窗 */
        back(); sleep(1500);
        back(); sleep(1500);

        let clBtn = className("android.widget.ImageView")
            .filter(n => {
                let b = n.bounds;          // ✅ 注意是属性
                return b.centerX() > device.width * 0.7 &&
                    b.centerY() < device.height * 0.3;
            })
            .findOnce() ||
            className("android.widget.FrameLayout")
                .filter(n => {
                    let b = n.bounds;
                    return b.centerX() > device.width * 0.7 &&
                        b.centerY() < device.height * 0.3;
                })
                .findOnce();

        if (clBtn) {
            let b = clBtn.bounds;          // ✅ 同样是属性
            click(b.centerX, b.centerY);
            console.log("[X] 关闭按钮点击成功");
            sleep(1000);
        }
        return true;
    } catch (e) {
        console.error("handlePlayMiniGameAd 出错: " + e);
        return false;
    }
}

// 处理跳转广告类型：左上方出现“点击广告，即可获得奖励”
function handleNewAdTypeAd() {
    console.log("尝试处理新的广告类型：'点击广告，即可获得奖励'");

    // 1. 识别左上方出现“点击广告，即可获得奖励”
    let adTitle = text("点击广告，即可获得奖励").findOne(3000);
    if (!adTitle) {
        console.log("未检测到'点击广告，即可获得奖励'广告标题。");
        return false;
    }
    console.log("检测到'点击广告，即可获得奖励'广告标题。");

    // 2. 点击屏幕下方“点击广告拿奖励”
    let clickToGetRewardBtn = text("点击广告拿奖励").findOne(2000);
    if (clickToGetRewardBtn) {
        console.log("检测到并点击'点击广告拿奖励'按钮。");
        clickToGetRewardBtn.click();
        sleep(2000);
    }

    // 4. 如果出现弹窗android.widget.TextView(text=查看广告详情)点击此按钮
    let viewAdDetailsBtn = text("查看广告详情").className("android.widget.TextView").findOne(3000);
    if (viewAdDetailsBtn) {
        console.log("检测到并点击'查看广告详情'按钮。");
        clickElement(viewAdDetailsBtn);
        sleep(2000);
    }

    let clBtn2 = className("android.widget.ImageView")
        .filter(function (node) {
            // 检查控件是否在右上角区域
            let bod2 = node.bounds();
            return bod2.centerX() > device.width * 0.7 && bod2.centerY() < device.height * 0.3;
        })
        .findOnce() || className("android.widget.FrameLayout")
            .filter(function (node) {
                // 检查控件是否在右上角区域
                let bod2 = node.bounds();
                return bod2.centerX() > device.width * 0.7 && bod2.centerY() < device.height * 0.3;
            })
            .findOnce();

    if (clBtn2) {
        console.log("[X] 通过UI控件找到关闭按钮，尝试点击。");
        let bod2 = clBtn2.bounds();
        click(bod2.centerX(), bod2.centerY());
        console.log(`[X] 点击成功 (UI控件)`);
        sleep(2000);
        return true;
    }

    console.log("未检测到'点击广告拿奖励'按钮。");
    return false;
}

// 检测到'X'，尝试处理关闭广告
function closure() {
    // 1. 尝试通过UI控件查找
    console.log("[X] 尝试通过UI控件查找关闭按钮...");
    let closureBtn = className("android.widget.ImageView")
        .filter(function (node) {
            // 检查控件是否在右上角区域
            let bounds = node.bounds();
            return bounds.centerX() > device.width * 0.7 && bounds.centerY() < device.height * 0.3;
        })
        .findOnce() || className("android.widget.FrameLayout")
            .filter(function (node) {
                // 检查控件是否在右上角区域
                let bounds = node.bounds();
                return bounds.centerX() > device.width * 0.7 && bounds.centerY() < device.height * 0.3;
            })
            .findOnce();

    if (closureBtn) {
        console.log("[X] 通过UI控件找到关闭按钮，尝试点击。");
        let bounds = closureBtn.bounds();
        click(bounds.centerX(), bounds.centerY());
        console.log(`[X] 点击成功 (UI控件)`);
        return true;
    }

    console.log("[X] 未通过UI控件找到关闭按钮。");
    return false;
}
