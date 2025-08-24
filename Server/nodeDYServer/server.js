// server.js
const express = require('express');
const cors = require('cors');
const { getAccessToken, sendSubscribeMessage, getOpenID,getStableAccessToken } = require('./utils/Dychat');
require('dotenv').config(); // 加载环境变量

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件：允许跨域（前端与后端不同域名时需要）
app.use(cors());
// 中间件：解析JSON请求体
app.use(express.json());

/**
 * 接口1：用户登录（通过code获取open_id）
 * @route POST /api/login
 * @param {string} code 前端通过tt.login获取的临时登录凭证
 * @returns {object} 包含open_id的响应
 */
app.post('/api/login', async (req, res) => {
  const { code } = req.body;

  // 参数校验
  if (!code) {
    logger.error('登录接口错误：缺少code参数');
    return res.status(400).json({ code: 400, msg: '缺少code参数' });
  }

  try {
    // 1. 获取抖音access_token
    const accessToken = await getAccessToken();

    // 2. 调用抖音接口兑换open_id
    const douyinRes = await getOpenID(code);

    console.log(douyinRes.data);

    // 3. 处理抖音接口响应
    if (douyinRes.data.error != 0) {
      const errorMsg = douyinRes.data.err_tips || '未知错误';
      console.error(`登录接口错误：${errorMsg}（code: ${code}）`);
      return res.status(400).json({ 
        code: 400, 
        msg: `登录失败：${errorMsg}` 
      });
    }

    // 4. 返回open_id给前端
    const openId = douyinRes.data.openid;
    console.log(`用户登录成功，open_id: ${openId}`);
    res.json({ 
      code: 200, 
      msg: '登录成功', 
      data: { openid: openId } 
    });
  } catch (err) {
    console.error('登录接口异常：', err.message);
    res.status(500).json({ code: 500, msg: '服务器内部错误' });
  }
});

/**
 * 接口2：发送订阅消息（核心功能）
 * @route POST /api/send-subscribe-msg
 * @param {string} open_id 用户open_id
 * @param {string} tmpl_id 模板ID
 * @param {object} data 消息内容（需与模板字段匹配）
 * @returns {object} 发送结果
 */
app.post('/api/send-subscribe-msg', async (req, res) => {
  const { openid, tmplid, data } = req.body;
  console.log("请求包体",req.body);


  // 参数校验
  if (!openid || !tmplid || !data) {
    console.error('发送订阅消息错误：缺少必要参数（open_id/tmpl_id/data）');
    return res.status(400).json({ code: 400, msg: '缺少必要参数（open_id/tmpl_id/data）' });
  }

  // 调用发送接口
  const isSuccess = await sendSubscribeMessage(openid, tmplid, data);


  if (isSuccess) {
    res.json({ code: 200, msg: '消息发送成功' });
  } else {
    res.status(500).json({ code: 500, msg: '消息发送失败' });
  }
});

// 启动服务
app.listen(PORT, () => {
  console.log(`抖音小游戏后端服务已启动，端口：${PORT}`);
});