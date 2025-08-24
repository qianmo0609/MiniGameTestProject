const express = require('express');
const bodyParser = require('body-parser');

const app = express();
const PORT = 3000; // 本地服务器监听的端口（可自定义）

// 解析 POST 请求体（抖音消息通常为 JSON 或表单格式）
app.use(bodyParser.json()); // 解析 application/json
app.use(bodyParser.urlencoded({ extended: true })); // 解析 application/x-www-form-urlencoded

/**
 * 生成数据签名
 * @param {Object} header - 包含签名所需头信息的对象
 * @param {string} bodyStr - 请求体原始字符串
 * @param {string} token - 平台设置的 token
 * @returns {string} 生成的签名
 */
function generateSignature(header, bodyStr, token) {
    // 1. 指定需要排序的 4 个 key（严格按业务要求）
    const signKeys = ['x-appid', 'x-msg-type', 'x-nonce-str', 'x-timestamp'];
    
    // 2. 按字典序排序 key
    signKeys.sort();
    
    // 3. 拼接 key=value 列表（处理可能缺失的头信息，缺失时视为空字符串）
    const kvPairs = signKeys.map(key => {
        const value = header[key] !== undefined ? header[key] : '';
        return `${key}=${encodeURIComponent(value)}`; // 注意：原 Go 示例未编码，但实际可能需要 URL 编码？根据业务需求调整
    });
    
    // 4. 拼接 rawData（注意顺序：排序后的头信息 + body + token）
    const rawData = kvPairs.join('&') + bodyStr + token;
    
    // 5. 计算 MD5 并 Base64 编码（与 Go 代码完全一致）
    const md5Hash = crypto.createHash('md5').update(rawData);
    return md5Hash.digest('base64');
}

// 处理抖音发送的 POST 消息（路由需与 localtunnel 转发的路径一致）
app.post('/douyin/message', (req, res) => {
  console.log('收到本地服务器的 POST 请求，数据：', req);
  return res.status(200).json({});
  // 验证消息来源（可选，需根据抖音文档校验签名）
  // const signature = req.headers['x-signature'];
  // if (!verifySignature(signature, req.body)) {
  //   return res.status(403).send('非法请求');
  // }

  try {
        // 1. 从请求头中提取必要信息（HTTP 头会自动转为小写，所以用小写键获取）
        const header = {
            'x-appid': req.headers['x-appid'] || '',
            'x-msg-type': req.headers['x-msg-type'] || '',
            'x-nonce-str': req.headers['x-nonce-str'] || '',
            'x-timestamp': req.headers['x-timestamp'] || ''
        };

        // 2. 获取原始请求体字符串（通过 express.raw() 中间件获取）
        const bodyStr = req.body == undefined?"":req.body.toString('utf8');
    
        
        // 3. 平台配置的 token（替换为实际值）
        const token = 'xxxxxxxx';
        
        // 4. 生成本地签名
        const localSignature = generateSignature(header, bodyStr, token);
        
        // 5. 获取请求头中的签名（注意客户端可能使用大写 X-Signature，这里兼容处理）
        const requestSignature = req.headers['x-signature'] || req.headers['X-Signature'] || '';
        
        // 6. 签名验证
        if (localSignature !== requestSignature) {
            console.error('签名验证失败');
            console.log('本地生成签名:', localSignature);
            console.log('请求携带签名:', requestSignature);
            return res.status(401).json({ code: 401, message: '签名验证失败' });
        }

        // 7. 根据消息类型分发处理
        const msgType = header['x-msg-type'] || '';
        
        // 验证请求直接返回空（常见于微信/抖音等平台的验证机制）
        if (msgType === 'verify_request') {
            return res.status(200).json({});
        }

        // 处理礼包推送消息
        if (msgType === 'gift_delivery') {
            // 这里添加具体的礼包处理逻辑
            // 示例：解析 body 中的礼包信息
            // const giftData = JSON.parse(bodyStr);
            console.log('收到礼包推送，body:', bodyStr);
            return res.status(200).json({ code: 200, message: '礼包消息已接收' });
        }

        // 处理客服消息
        if (msgType === 'douyin_microgame_im') {
            // 这里添加具体的客服消息处理逻辑
            // 示例：解析客户消息内容
            // const imData = JSON.parse(bodyStr);
            console.log('收到客服消息，body:', bodyStr);
            return res.status(200).json({ code: 200, message: '客服消息已接收' });
        }

        // 未知消息类型
        console.warn('收到未知类型的消息:', msgType);
        return res.status(400).json({ code: 400, message: '未知的消息类型' });

    } catch (error) {
        console.error('处理消息时发生错误:', error);
        return res.status(500).json({ code: 500, message: '服务器内部错误' });
    }
});

// 启动本地服务器
app.listen(PORT, () => {
  console.log(`本地服务器已启动，监听端口 ${PORT}，等待 localtunnel 转发请求...`);
});