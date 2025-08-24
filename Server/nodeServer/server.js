const express = require('express');
const cors = require('cors');
const { getAccessToken, sendSubscribeMessage } = require('./utils/wechat');
const axios = require('axios');
require('dotenv').config();  // 加载环境变量

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件：允许跨域（前端与后端不同域名时需要）
app.use(cors());
app.use(express.json());  // 解析JSON请求体

/**
 * 接口1：用户登录，通过code获取openid
 * @route POST /api/login
 * @param {string} code 前端通过wx.login获取的临时登录凭证
 * @returns {object} 包含openid的响应
 */
app.post('/api/login', async (req, res) => {
  const { code } = req.body;
  if (!code) {
    return res.status(400).json({ code: 400, msg: '缺少code参数' });
  }
  console.log("请求登录");

  const APPID = process.env.APPID;
  const APPSECRET = process.env.APPSECRET;
  const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${APPID}&secret=${APPSECRET}&js_code=${code}&grant_type=authorization_code`;

  try {
    const wechatRes = await axios.get(url);
    if (wechatRes.data.errcode) {
      // 微信返回错误（如code过期）
      return res.status(400).json({ 
        code: 400, 
        msg: `微信登录失败：${wechatRes.data.errmsg}` 
      });
    }
    // 返回openid给前端（实际开发中建议加密传输）
    res.json({ 
      code: 200, 
      msg: '登录成功', 
      data: { openid: wechatRes.data.openid } 
    });
  } catch (err) {
    console.error('登录接口异常：', err.message);
    res.status(500).json({ code: 500, msg: '服务器内部错误' });
  }
});

/**
 * 接口2：发送订阅消息（核心功能）
 * @route POST /api/send-subscribe-msg
 * @param {string} openid 用户openid（从前端获取）
 * @param {string} tmplId 模板ID（如TEMPLATE_ID_ABC123）
 * @param {object} data 消息内容（如{ friendName: { value: '好友B' } }）
 * @returns {object} 发送结果
 */
app.post('/api/send-subscribe-msg', async (req, res) => {
  const { openid, tmplId, data } = req.body;
  console.log("请求发送订阅消息");
  // 参数校验
  if (!openid || !tmplId || !data) {
    return res.status(400).json({ code: 400, msg: '缺少必要参数（openid/tmplId/data）' });
  }

  // 调用微信发送接口
  const isSuccess = await sendSubscribeMessage(openid, tmplId, data);
  
  if (isSuccess) {
    res.json({ code: 200, msg: '消息发送成功' });
  } else {
    res.status(500).json({ code: 500, msg: '消息发送失败' });
  }
});

// 启动服务
app.listen(PORT, () => {
  console.log(`服务器已启动，端口：${PORT}`);
});