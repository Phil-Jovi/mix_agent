import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const imageFile = formData.get('image') as File | null;

    if (!imageFile) {
      return NextResponse.json({ error: '请上传图片' }, { status: 400 });
    }

    const bytes = await imageFile.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = buffer.toString('base64');
    const mimeType = imageFile.type || 'image/png';
    const imageDataUrl = `data:${mimeType};base64,${base64}`;

    const zai = await ZAI.create();

    const response = await zai.chat.completions.createVision({
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: '请描述这张图片中的内容，特别是其中的界面元素、交互流程、功能模块等产品相关信息。用简洁的中文描述。'
            },
            {
              type: 'image_url',
              image_url: { url: imageDataUrl }
            }
          ]
        }
      ],
      thinking: { type: 'disabled' }
    });

    const description = response.choices[0]?.message?.content || '';

    return NextResponse.json({
      description,
      imageBase64: imageDataUrl,
    });
  } catch (error: any) {
    console.error('Image parse error:', error);
    return NextResponse.json(
      { error: '图片解析失败: ' + error.message },
      { status: 500 }
    );
  }
}
