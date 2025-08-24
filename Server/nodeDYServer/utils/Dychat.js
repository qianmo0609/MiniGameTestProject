// utils/douyin.js
const axios = require('axios');
const { get } = require('memory-cache');
const NodeCache = require('node-cache');

// 初始化缓存（存储access_token，有效期7200秒）
const tokenCache = new NodeCache({ stdTTL: 7200 });

/**
 * 获取抖音access_token（带缓存）
 * @returns {Promise<string>} access_token
 */
async function getAccessToken() {
  const APP_ID = process.env.APPID;
  const APP_SECRET = process.env.APPSECRET;
  const cacheKey = `douyin_access_token_${APP_ID}`;

  // 优先从缓存获取
  const cachedToken = tokenCache.get(cacheKey);
  if (cachedToken) {
    console.log('从缓存获取access_token');
    return cachedToken;
  }

  // 缓存过期，重新请求
  try {
    const res = await axios.post(
      'https://minigame.zijieapi.com/mgplatform/api/apps/v2/token', // 请求 URL
      { // 请求体（axios 会自动将 JS 对象序列化为 JSON，无需手动调用 JSON.stringify）
        appid: process.env.APPID,
        secret: process.env.APPSECRET,
        grant_type: 'client_credential'
      },
      { // 配置项（可选，用于设置请求头、超时等）
        headers: {
          'content-type': 'application/json' // 显式声明请求体格式（与原 node-fetch 一致）
        },
        // 可选：设置超时时间（单位：毫秒，默认无）
        timeout: 5000,
        // 可选：自定义请求代理（如需通过代理访问）
        // proxy: { host: '127.0.0.1', port: 8888 }
      }
    );
    if (res.data.err_no !== 0) {
      throw new Error(`获取access_token失败：${res.data.err_tips}`);
    }
    const accessToken = res.data.data.access_token;
    const expiresIn = res.data.expires_in || 7200;

    // 缓存新token（提前5分钟过期，避免临界点失效）
    tokenCache.set(cacheKey, accessToken, expiresIn - 300);
    console.log('成功获取并缓存access_token',res.data.data.access_token);
    return accessToken;
  } catch (err) {
    console.error('获取access_token异常：', err.message);
    throw err; // 向上抛出错误，由调用方处理
  }
}

async function getStableAccessToken(){
  const APP_ID = process.env.APPID;
  const APP_SECRET = process.env.APPSECRET;
  const cacheKey = `douyin_access_token_${APP_ID}`;

  // 优先从缓存获取
  const cachedToken = tokenCache.get(cacheKey);
  if (cachedToken) {
    console.log('从缓存获取access_token');
    return cachedToken;
  }

  // 缓存过期，重新请求
  try {
    const res = await axios.post(
      'https://minigame.zijieapi.com/mgplatform/api/apps/stable_token', // 请求 URL
      { // 请求体（axios 会自动将 JS 对象序列化为 JSON，无需手动调用 JSON.stringify）
        appid: process.env.APPID,
        secret: process.env.APPSECRET,
        grant_type: 'client_credential',
        force_refresh: false
      },
      { // 配置项（可选，用于设置请求头、超时等）
        headers: {
          'content-type': 'application/json' // 显式声明请求体格式（与原 node-fetch 一致）
        },
        // 可选：设置超时时间（单位：毫秒，默认无）
        timeout: 5000,
        // 可选：自定义请求代理（如需通过代理访问）
        // proxy: { host: '127.0.0.1', port: 8888 }
      }
    );
    if (res.data.err_no !== 0) {
      throw new Error(`获取access_token失败：${res.data.err_tips}`);
    }
    const accessToken = res.data.data.access_token;
    const expiresIn = res.data.expires_in || 7200;

    // 缓存新token（提前5分钟过期，避免临界点失效）
    tokenCache.set(cacheKey, accessToken, expiresIn - 300);
    console.log('成功获取并缓存access_token');
    return accessToken;
  } catch (err) {
    console.error('获取access_token异常：', err.message);
    throw err; // 向上抛出错误，由调用方处理
  }
}

async function getOpenID(code) {
  const res = await axios.get(
    `https://minigame.zijieapi.com/mgplatform/api/apps/jscode2session?grant_type=client_credential&appid=${process.env.APPID}&secret=${process.env.APPSECRET}&&code=${code}`, // 请求 URL
    { // 配置项（可选，用于设置请求头、超时等）
      headers: {
        'content-type': 'application/json'
      }
    }
  )
  return res;
} 

/**
 * 发送订阅消息（后端核心接口）
 * @param {string} openId 用户open_id
 * @param {string} tmplId 模板ID
 * @param {object} data 消息内容（需与模板字段匹配）
 * @returns {Promise<boolean>} 发送是否成功
 */
async function sendSubscribeMessage(openId, tmplId, tmpdata) {
  const accessToken = await getAccessToken();
  axios.post('https://minigame.zijieapi.com/mgplatform/api/apps/subscribe_notification/developer/v1/notify',
    {
      access_token: `${accessToken}`,
      app_id: `${process.env.APPID}`,
      tpl_id: 'MSG2495265137187539360691879201039', //就是消息ID不是模板ID
      open_id: `${openId}`,
      data: {
        _key: "奖励",
        _value: "100",
      }
    },
    { // 配置项（可选，用于设置请求头、超时等）
      headers: {
        'content-type': 'application/json' // 显式声明请求体格式（与原 node-fetch 一致）
      }
    }
    ).then(response => {
      console.log('请求成功，状态码:', response.status);
      console.log('响应数据:', response.data);
      return true;
    }).catch(error => {
        console.error('请求失败！');
        if (error.response) {
          console.error('服务器返回状态码:', error.response.status);
          console.error('服务器返回数据:', error.response.data); // 关键！查看具体错误信息
        } else {
          console.error('错误详情:', error.message);
        }
        return false;
      });
}

module.exports = {
  getAccessToken,
  sendSubscribeMessage,
  getOpenID,
  getStableAccessToken
};