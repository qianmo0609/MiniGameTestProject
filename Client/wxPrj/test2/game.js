const api = require('./utils/api');
// 游戏主逻辑
wx.onShow(() => {
  // 游戏启动时绘制按钮
  drawButton(buttonConfig, 'normal');
  // 检查本地是否有openid缓存
  const cachedOpenid = wx.getStorageSync('openid');
  if (cachedOpenid) {
    console.log('已缓存openid:', cachedOpenid);
    return;
  }
  // 无缓存时重新登录
  //loginGame();
  // 前端代码示例
wx.login({
  success(res) {
    if (res.code) {
      wx.request({
        url: 'http://xxxx:3000/api/login',  // 后端接口地址
        method: 'POST',
        data: { code: res.code },
        success(res) {
          const openid = res.data.data.openid;
          wx.setStorageSync('openid', openid, 7 * 24 * 3600);
          console.log('用户openid:', openid);
        }
      });
    }
  }
});
});

/**
 * 游戏登录（获取openid）
 */
async function loginGame() {
  try {
    // 1. 获取微信临时登录凭证code
    const { code } = await new Promise((resolve, reject) => {
      wx.login({
        success: resolve,
        fail: reject
      });
    });

    // 2. 调用后端接口获取openid
    const { data } = await api.login(code);
    if (data.code !== 200) throw new Error(data.msg);

    // 3. 缓存openid（有效期7天，可根据需求调整）
    wx.setStorageSync('openid', data.data.openid, 7 * 24 * 3600);
    console.log('登录成功，openid已缓存:', data.data.openid);
  } catch (err) {
    console.error('登录失败:', err.message);
    wx.showToast({ title: '登录失败，请重试', icon: 'none' });
  }
}

// game.js
const canvas = wx.createCanvas(); // 创建画布（覆盖整个屏幕）
const ctx = canvas.getContext('2d'); // 获取2D绘图上下文

// 设置画布尺寸（适配屏幕）
canvas.width = wx.getWindowInfo().windowWidth; // 屏幕宽度
canvas.height = wx.getWindowInfo().windowHeight; // 屏幕高度

// 按钮配置
const buttonConfig = {
  x: canvas.width / 2 - 100, // 按钮左上角x坐标（居中）
  y: canvas.height / 2 - 50, // 按钮左上角y坐标（居中）
  width: 200, // 按钮宽度
  height: 100, // 按钮高度
  normalColor: '#4CAF50', // 正常状态颜色（绿色）
  pressColor: '#45a049', // 按下状态颜色（深绿）
  textColor: '#FFFFFF', // 文字颜色（白色）
  text: '测试', // 按钮文字
  textSize: 32 // 文字大小（单位：px）
};

/**
 * 绘制按钮
 * @param {object} config 按钮配置
 * @param {string} state 按钮状态（'normal'/'press'）
 */
function drawButton(config, state) {
  const { x, y, width, height, normalColor, pressColor, textColor, textSize, text } = config;
  
  // 清除画布（每次绘制前清空）
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 绘制按钮背景
  ctx.fillStyle = state === 'press' ? pressColor : normalColor;
  ctx.beginPath();
  ctx.fillRect(x+35, y+25, 120, 40); // 按钮尺寸
  
  ctx.fill();

  // 绘制按钮文字
  ctx.font = `${textSize}px Arial`; // 设置字体
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center'; // 文字水平居中
  ctx.textBaseline = 'middle'; // 文字垂直居中
  ctx.fillText(text, x + width / 2, y + height / 2); // 文字位置（按钮中心）
}

// 记录当前按钮状态（默认正常）
let buttonState = 'normal';

// 监听触摸开始事件（手指按下）
wx.onTouchStart((e) => {
  const touch = e.touches[0]; // 获取第一个触摸点
  const { clientX, clientY } = touch; // 触摸点坐标（相对于屏幕）

  // 判断触摸点是否在按钮区域内
  const isInside = (
    clientX >= buttonConfig.x &&
    clientX <= buttonConfig.x + buttonConfig.width &&
    clientY >= buttonConfig.y &&
    clientY <= buttonConfig.y + buttonConfig.height
  );

  if (isInside) {
    buttonState = 'press'; // 按下状态
    drawButton(buttonConfig, buttonState); // 重绘按钮
  }
});

// 监听触摸结束事件（手指抬起）
wx.onTouchEnd((e) => {
  const touch = e.changedTouches[0]; // 获取离开时的触摸点
  const { clientX, clientY } = touch;

  // 判断是否在按钮区域内抬起
  const isInside = (
    clientX >= buttonConfig.x &&
    clientX <= buttonConfig.x + buttonConfig.width &&
    clientY >= buttonConfig.y &&
    clientY <= buttonConfig.y + buttonConfig.height
  );

  if (isInside) {
    // 触发按钮点击逻辑（如跳转页面、开始游戏）
    console.log('按钮被点击！');
    buttonState = 'normal'; // 恢复正常状态
    drawButton(buttonConfig, buttonState); // 重绘按钮
    requestSubscribe();
  }
});

// 用户A发起邀请时调用此函数
function requestSubscribe() {
  // 目标模板ID（替换为实际审核通过的模板ID）
  const tmplId = 'myQbOvoPgWihDYTmdIKf-uuyajiW_W_Tmh88PQddMe8'; 

  wx.requestSubscribeMessage({
    tmplIds: [tmplId], // 仅支持单选一次性订阅模板
    success(res) {
      // 用户点击“允许”
      if (res[tmplId] === 'accept') {
        console.log('用户A订阅成功，可发送组队通知');
        // 记录用户A的订阅状态（建议存本地缓存+服务器）
        wx.setStorageSync('subscribedTeamInvite', true);
        const openid = wx.getStorageSync('openid');
        // 前端代码示例（用户B接受邀请后触发）
wx.request({
  url: 'http://xxxx:3000/api/send-subscribe-msg',
  method: 'POST',
  data: {
    openid: openid,  // 从数据库或缓存中获取用户A的openid
    tmplId: tmplId,  // 审核通过的模板ID
    data: { character_string1: { value: '100' },thing4:{value:"测试"} }  // 填充模板参数
  },
  success(res) {
    if (res.data.code === 200) {
      console.log('消息发送成功');
    }
  }
});
      } else {
        console.log('用户A拒绝订阅，无法发送通知');
        // 引导用户A重新订阅（如弹窗提示）
        showSubscribeGuide();
      }
    },
    fail(err) {
      console.error('订阅请求失败', err);
      // 网络问题或接口异常，提示用户检查网络
    }
  });
}

// 引导用户重新订阅的弹窗
function showSubscribeGuide() {
  wx.showModal({
    title: '需要订阅以接收组队通知',
    content: '若想接收好友组队邀请的通知，请点击“允许”订阅服务通知。',
    confirmText: '去订阅',
    success(res) {
      if (res.confirm) {
        requestSubscribe(); // 重新请求订阅
      }
    }
  });
}
