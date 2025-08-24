// 游戏启动时触发登录
tt.onShow(() => {
  loginGame();
});

async function loginGame() {
  try {
    tt.login({
      success: (res) => {
        console.log("登录成功！！",res);
        tt.request({
          url: 'http://192.168.1.4:443/api/login',  // 后端接口地址
          method: 'POST',
          data: { code: res.code },
          success(res) {
            console.log("获取成功",res);
            const openid = res.data.data.openid;
            tt.setStorageSync('openid', openid, 7 * 24 * 3600);
            console.log("openid",openid);
          },
          fail:(res) =>{
            console.log("获取失败",res);
          }
        });
      },
      fail: (res) => {
        
      },
    });
  }
  catch{
    console.error("登录失败。。。");
  }
}

const callback = ()=>{
  const openid = tt.getStorageSync('openid', openid, 7 * 24 * 3600);
  console.log("获取openid",openid);
  tt.requestSubscribeMessage({
    tmplIds:["MSG2495265137187539360691879201039"],
  success:(res) =>{
    console.log("请求成功！");
    tt.request({
      url: 'http://192.168.1.4:443/api/send-subscribe-msg',
      method: 'POST',
      data: {
        openid: openid,  // 从数据库或缓存中获取用户A的openid
        tmplid: ["MSG2495265137187539360691879201039"],  // 审核通过的模板ID
        data: { "体力值": 100,"活动名称":"测试" }  // 填充模板参数
      },
      success(res) {
        if (res.data.code === 200) {
          console.log('消息发送成功');
        }
      }
    });
  },
  fail:(res) =>{
    console.log("请求失败！",res);
  }
})
console.log("执行操作。。");
};

tt.onTouchEnd(callback)


