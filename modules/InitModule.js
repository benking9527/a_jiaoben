const { Utils } = require('./Utils');

exports.InitModule = {
  async init() {
    /* 1. 系统权限 */
    auto.waitFor();
    requestScreenCapture();
    device.keepScreenOn(24 * 60 * 60 * 1000);

    /* 2. 控制台 */
    console.show();
    console.setPosition(0, device.height * 0.05);

    /* 3. 悬浮球 */
    let w = floaty.rawWindow(
      <card cardCornerRadius="22dp"
        cardElevation="0dp"
        cardBackgroundColor="#80000000"
        w="44dp" h="44dp">
        <text id="stopBtn"
          text="停止"
          textSize="14sp"
          textColor="#FFFFFF"
          gravity="center"
          w="44dp"
          h="44dp" />
      </card>
    );

    const BTN = 44 * (device.density || 2); // 按钮像素宽度
    const HALF = BTN / 2;

    /*2. 初始位置（右侧中间） */
    ui.post(() => {
      w.setPosition(device.width - BTN - 20, device.height / 2 - HALF);
    });

    //拖动 + 边缘吸附 */
    let downX, downY, winX, winY;

    w.stopBtn.setOnTouchListener((event) => {
      switch (event.getAction()) {
        case event.ACTION_DOWN:
          downX = event.getRawX();
          downY = event.getRawY();
          winX = w.getX();
          winY = w.getY();
          return true;

        case event.ACTION_MOVE:
          w.setPosition(winX + (event.getRawX() - downX),
            winY + (event.getRawY() - downY));
          return true;

        case event.ACTION_UP:
          // 如果位移很小，视为点击 → 停止脚本
          if (Math.abs(event.getRawX() - downX) < 5 &&
            Math.abs(event.getRawY() - downY) < 5) {
            engines.stopAll();
            java.lang.System.exit(0);
            return true;
          }

          /* 4️⃣ 边缘吸附 */
          let finalX = winX + (event.getRawX() - downX);
          let finalY = winY + (event.getRawY() - downY);

          // 左右吸附
          let mid = finalX + HALF;
          finalX = mid < device.width / 2 ? 0 : device.width - BTN;

          // 上下边界限制
          finalY = Math.max(0, Math.min(finalY, device.height - BTN));

          w.setPosition(finalX, finalY);
          return true;
      }
    });
    Utils.log('InitModule 完成');
  }
};

