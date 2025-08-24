const axios = require('axios');
const cache = require('memory-cache');  // 内存缓存（生产环境建议用Redis）

/**
 * 获取微信access_token（带缓存）
 * @returns {Promise<string>} access_token
 */
async function getAccessToken() {
  const APPID = process.env.APPID;
  const APPSECRET = process.env.APPSECRET;
  const cacheKey = `access_token_${APPID}`;
  const cachedToken = cache.get(cacheKey);

  // 缓存有效期内直接返回
  if (cachedToken) {
    return cachedToken;
  }

  // 缓存过期，重新请求
  const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${APPID}&secret=${APPSECRET}`;
  try {
    const res = await axios.get(url);
    if (res.data.errcode) {
      throw new Error(`获取access_token失败：${res.data.errmsg}`);
    }
    const accessToken = res.data.access_token;
    const expiresIn = res.data.expires_in || 7200;

    // 缓存新token（提前5分钟过期，避免临界点失效）
    cache.put(cacheKey, accessToken, expiresIn - 300);
    return accessToken;
  } catch (err) {
    console.error('获取access_token异常：', err.message);
    throw err;  // 向上抛出错误，由调用方处理
  }
}

/**
 * 发送订阅消息（后端接口核心）
 * @param {string} openid 用户openid
 * @param {string} tmplId 模板ID
 * @param {object} data 消息内容（需与模板字段匹配）
 * @returns {Promise<boolean>} 发送是否成功
 */
async function sendSubscribeMessage(openid, tmplId, data) {
  const accessToken = await getAccessToken();
  const url = `https://api.weixin.qq.com/cgi-bin/message/subscribe/send?access_token=${accessToken}`;

  const params = {
    touser: openid,
    template_id: tmplId,
    data: data
  };

  try {
    const res = await axios.post(url, params);
    if (res.data.errcode === 0) {
      console.log(`订阅消息发送成功，msgid: ${res.data.msgid}`);
      return true;
    } else {
      console.error(`订阅消息发送失败，错误码：${res.data.errcode}，错误信息：${res.data.errmsg}`);
      return false;
    }
  } catch (err) {
    console.error('发送订阅消息异常：', err.response ? err.response.data : err.message);
    return false;
  }
}

module.exports = {
  getAccessToken,
  sendSubscribeMessage
};