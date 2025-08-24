// 后端服务器地址（需在微信开发者工具中配置合法域名）
const SERVER_URL = 'http://localhost:3000'; // 开发环境
// 生产环境替换为：https://your-server-domain.com

/**
 * 封装wx.request请求
 * @param {string} url 请求路径
 * @param {string} method 请求方法（GET/POST）
 * @param {object} data 请求参数
 * @returns {Promise<object>} 响应数据
 */
function request(url, method = 'GET', data = {}) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${SERVER_URL}${url}`,
      method: method,
      data: data,
      header: {
        'Content-Type': 'application/json'
      },
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data); // 直接返回业务数据
        } else {
          reject(new Error(`请求失败：${res.statusCode} - ${res.data.msg || '未知错误'}`));
        }
      },
      fail(err) {
        reject(new Error(`网络请求失败：${err.errMsg}`));
      }
    });
  });
}

// 导出接口
module.exports = {
  /**
   * 用户登录获取openid
   * @param {string} code 微信临时登录凭证
   * @returns {Promise<object>} 包含openid的响应
   */
  login: (code) => request('/api/login', 'POST', { code }),

  /**
   * 发送订阅消息
   * @param {object} params 发送参数（openid、tmplId、data）
   * @returns {Promise<object>} 发送结果
   */
  sendSubscribeMsg: (params) => request('/api/send-subscribe-msg', 'POST', params)
};