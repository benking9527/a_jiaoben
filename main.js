/* 多模块入口：只负责初始化和启动主循环 */
const {InitModule} = require('./modules/InitModule');
const {MainFlow} = require('./modules/MainFlow');

async function main() {
    await InitModule.init();   // 权限 + 控制台
    await MainFlow.start();    // 状态机循环
}
main();
