const axios = require('axios');
const FormData = require('form-data');

// 硅基流动密钥
const API_KEY = "sk-qxefcwmhpchszqkeqsgillucntaeyrgbyadacijrlfsuidrx";

// 图片上传硅基流动文件接口
async function uploadImage(base64Str) {
  const base64Data = base64Str.replace(/^data:image\/\w+;base64,/, '');
  const buffer = Buffer.from(base64Data, 'base64');
  const form = new FormData();
  form.append('file', buffer, 'img.jpg');

  const resp = await axios.post('https://api.siliconflow.cn/v1/files', form, {
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      ...form.getHeaders()
    },
    timeout: 120000
  });
  return resp.data.url;
}

// Zeabur 固定入口
module.exports = async function handler(req, res) {
  // 全局跨域配置，前端随便调用
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // 浏览器预检请求直接放行
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: '仅支持 POST 请求' });

  try {
    const { image, prompt, negativePrompt } = req.body;
    if (!image) return res.status(400).json({ error: '未传入图片 Base64 数据' });

    const imgUrl = await uploadImage(image);
    // 调用 IC-Light 夜景灯光转换模型
    const result = await axios.post('https://api.siliconflow.cn/v1/images/generations', {
      model: "siliconflow/IC-Light",
      prompt: prompt || 'dark night, warm indoor lighting, professional lighting design, high detail',
      negative_prompt: negativePrompt || 'blurry, low quality, distorted, ugly, noisy',
      image: imgUrl,
      image_size: "1024x1024",
      num_inference_steps: 25,
      guidance_scale: 3,
      denoising_strength: 0.8
    }, {
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json"
      },
      timeout: 180000
    });

    return res.status(200).json({
      success: true,
      imageUrl: result.data.images[0].url
    });
  } catch (err) {
    console.error('生成报错：', err);
    return res.status(500).json({
      success: false,
      error: '图片夜景生成失败',
      detail: err.message
    });
  }
};