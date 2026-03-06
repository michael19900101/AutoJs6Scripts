testMain()

/**
 * 需要保持支付宝在未打开状态，且打开后无弹窗，蚂蚁森林在首页应用中展示
 */
function main() {
    console.log("等待获取无障碍权限");
    auto.waitFor();
    console.log("申请截屏权限");
    requestScreenCapturePermision();

    console.log("打开支付宝");
    launchApp("支付宝");
    var searchErrorCount = 0;
    var target;
    while (
        !(target = findViewByClassAndText("TextView", "蚂蚁森林")) &&
        searchErrorCount < 30
    ) {
        console.log("查找控件中");
        searchErrorCount += 1;
    }
    if (searchErrorCount >= 30) {
        toast("长时间未能查寻到【蚂蚁森林】按钮，脚本终止");
        console.log("长时间未能查寻到【蚂蚁森林】按钮，脚本终止");
        backOut();
        return;
    }
    console.log("找到蚂蚁森林按钮");
    randomDelayClick(1, 2, target);
    console.log("点击蚂蚁森林按钮");
    delay(random(1, 2));
    console.log("能量收割机");
    energyHarvester();
}

/**
 * 申请截屏权限 个别系统需要每次都申请截图权限 子线程自动允许
 */
function requestScreenCapturePermision() {
    threads.start(function () {
        for (let i = 0; i < 100; i++) {
            if (textExists("立即开始")) {
                click("立即开始");
                threads.currentThread().interrupt();
            }
        }
    });
    if (!requestScreenCapture()) {
        toast("请允许截图权限后重试");
        exit();
    }
    captureScreen();
}

function testMain() {
    // click(948,1575)
    console.log("等待获取无障碍权限");
    auto.waitFor();
    console.log("申请截屏权限");
    requestScreenCapturePermision();

    let allRegions = findTargetRegions("找能量", "一键收");
    if (allRegions.length < 2) {
        console.log(`未找到"找能量"和"一键收"区域，退出循环`);
    }
    let energyRegion = allRegions[0];
    let oneClickCollectRegion = allRegions[1];
    // console.log("energyRegion:",energyRegion);
    // console.log("oneClickCollectRegion:",oneClickCollectRegion);

    while (true) {
        let allRegions = findTargetRegions("找能量", "一键收");
        if (allRegions.length < 2) {
            console.log(`未找到"找能量"和"一键收"区域，退出循环`);
            break
        }
        let energyRegion = allRegions[0];
        let oneClickCollectRegion = allRegions[1];

        if (oneClickCollectRegion) {
            // 点击目标区域的中心点
            click(oneClickCollectRegion.centerX, oneClickCollectRegion.centerY);
            console.log(
                `已点击"一键收"，中心点坐标：(${oneClickCollectRegion.centerX}, ${oneClickCollectRegion.centerY})`,
            );
        } else {
            console.log('未找到"找能量"区域');
        }

        delay(1.5);

        click(energyRegion.centerX, energyRegion.centerY);
        console.log(
            `已点击"找能量"，中心点坐标：(${energyRegion.centerX}, ${energyRegion.centerY})`,
        );

        delay(2.5);
    }
}

function findTargetRegion(targetText) {
    // 初始化返回结果
    let targetRegion = null;

    try {
        /* 1. 截屏并获取图像对象 */
        let img = captureScreen();
        if (!img) {
            console.log("截图失败！");
            return null;
        }

        /* 2. OCR 识别（获取包含坐标的完整结果，而非仅字符串） */
        // 注意：ocr(img) 仅返回文字数组，ocr.detect(img) 才返回带坐标的完整结果
        let ocrResults = ocr.detect(img);
        // console.log("OCR识别原始结果：", JSON.stringify(ocrResults));

        /* 3. 遍历识别结果，筛选包含目标文字的区域 */
        let matchedResults = ocrResults.filter((item) => {
            // 增加空值判断，避免item.label为undefined时报错
            return item.label && item.label.includes(targetText);
        });

        if (matchedResults.length > 0) {
            const result = matchedResults[0]; // 取数组第一个元素（单个对象）
            targetRegion = {
                left: result.bounds.left,
                top: result.bounds.top,
                right: result.bounds.right,
                bottom: result.bounds.bottom,
                width: result.bounds.right - result.bounds.left,
                height: result.bounds.bottom - result.bounds.top,
                centerX:
                    result.bounds.left + (result.bounds.right - result.bounds.left) / 2,
                centerY:
                    result.bounds.top + (result.bounds.bottom - result.bounds.top) / 2,
                confidence: result.confidence,
                label: result.label,
            };
            console.log("找到目标区域：", targetRegion); // 用对象打印，而非字符串拼接
        } else {
            console.log(`未找到包含"${targetText}"的区域`);
        }
        /* 4. 必须释放图片资源，避免内存泄漏 */
        img.recycle();
    } catch (e) {
        // 捕获异常，避免函数崩溃
        console.log("识别过程出错：", e.message);
    }

    // 5. 返回目标区域（找到则返回坐标对象，未找到返回null）
    return targetRegion;
}

function findTargetRegions(...targetTexts) {
    // 初始化返回结果（数组）
    let targetRegions = [];

    try {
        let img = captureScreen();
        if (!img) {
            console.log("截图失败！");
            return [];
        }

        let ocrResults = ocr.detect(img);

        // 遍历所有传入的目标文字
        for (let targetText of targetTexts) {
            let matchedResults = [];

            let trs = ocrResults.filter((item) => {
                // 增加空值判断，避免item.label为undefined时报错
                return item.label && item.label.includes(targetText);
            });

            if (trs.length > 0) {
                matchedResults.push(trs[0]);
            }

            // 收集当前目标的所有匹配区域
            if (matchedResults.length > 0) {
                let result = matchedResults[0];
                let region = {
                    targetText: targetText,
                    left: result.bounds.left,
                    top: result.bounds.top,
                    right: result.bounds.right,
                    bottom: result.bounds.bottom,
                    width: result.bounds.right - result.bounds.left,
                    height: result.bounds.bottom - result.bounds.top,
                    centerX: result.bounds.left + (result.bounds.right - result.bounds.left) / 2,
                    centerY: result.bounds.top + (result.bounds.bottom - result.bounds.top) / 2,
                    confidence: result.confidence,
                    label: result.label,
                };
                targetRegions.push(region);
                console.log(`找到目标"${targetText}"的区域：`, region);
            } else {
                console.log(`未找到包含"${targetText}"的区域`);
            }
        }

        img.recycle();
    } catch (e) {
        console.log("识别过程出错：", e.message);
    }

    // 返回所有匹配的区域
    return targetRegions;
}

/**
 * 循环获取能量 随机延迟半秒到一秒是为了看起来更像人。。。
 * 也许大家会有 为什么没有点击找能量代码的疑惑
 * 是因为经过我的测试 #ffc2ff01 这个颜色 不仅在能量球上面有 而且找能量按钮也有这个颜色！
 * 于是我只需要用一个找色循环就可以实现收取能量球与进入下一页面两个操作 是不是很牛呢？ 嘻嘻嘻
 */
function energyHarvester() {
    var image, point, errorCount;
    while (true) {
        delay(random(0.5, 1));
        if (!findViewByClassAndText("Button", "返回我的森林")) {
            //截图
            image = captureScreen();
            //获取能量球颜色坐标
            point = findColor(image, "#ffc2ff01", { threshold: 4 });
            if (point) {
                //获取成功则收取能量
                errorCount = 0;
                click(point.x, point.y);
                console.log("收集能量 : " + point);
                continue;
            } else {
                console.log("能量已收完，下一个");
                /**
                 * 由于找能量按钮是图片，又懒得引入orc去识别文字，所以直接点击坐标，
                 * 880和1055 分别是水平方向按钮的左右两端距屏幕左侧的距离，
                 * 1580和1628 分别是竖直方向按钮的上下两端距屏幕顶部的距离，
                 * 通过random方法随机点击区域内的一个点
                 */
                var left = (880 * device.width) / 1080;
                var right = (1055 * device.width) / 1080;
                var top = (1580 * device.height) / 2248;
                var bottom = (1628 * device.height) / 2248;
                click(random(left, right), random(top, bottom));
                console.log("点击找能量");
            }
        } else {
            console.info("能量收集完毕,返回首页");
            toast("能量收集完毕,返回首页");
            click("返回我的森林");
            delay(random(1, 2));
            break;
        }
    }
    backOut();
}

//退出软件
function backOut() {
    console.log("退出支付宝");
    for (let i = 0; i < 3; i++) {
        delay(0.5);
        back();
    }
}

//↓↓↓ 下面是一些工具人方法 用来获取控件、点击、延时之类的
function findViewByClassAndId(name, viewId) {
    return className(name).id(viewId).findOne(1000);
}

function findViewByClassAndText(name, s) {
    return className(name).text(s).findOne(1000);
}

function randomDelayClick(t1, t2, view) {
    delay(random(t1, t2));
    randomClickBounds(view);
}

function randomClickBounds(view) {
    if (view) {
        bounds = view.bounds();
        return click(
            random(bounds.left, bounds.right),
            random(bounds.top, bounds.bottom),
        );
    }
    console.log("randomClickBounds view == null");
    return false;
}

function delay(seconds) {
    sleep(1000 * seconds);
}

function delayBack(seconds) {
    delay(seconds);
    back();
}

function textExists(str) {
    return textContains(str).exists();
}
