import { NextRequest } from 'next/server';

export const runtime = 'edge';
// 智能体配置
const COZE_API_URL = 'https://k2bxknkynn.coze.site/stream_run';
const COZE_PROJECT_ID = '7609923282934054963';

export async function POST(request: NextRequest) {
  try {
    const { message, sessionId } = await request.json();

    if (!message) {
      return new Response(JSON.stringify({ error: '消息不能为空' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 从环境变量获取 Token
    const token = process.env.COZE_API_TOKEN;
    if (!token) {
      console.error('COZE_API_TOKEN not configured');
      return new Response(JSON.stringify({ error: '智能体未配置' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 生成或使用现有的 session_id
    const currentSessionId = sessionId || `session_${Date.now()}_${Math.random().toString(36).slice(2)}`;

    // 调用智能体 API
    const response = await fetch(COZE_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream',
      },
      body: JSON.stringify({
        content: {
          query: {
            prompt: [
              {
                type: 'text',
                content: {
                  text: message,
                },
              },
            ],
          },
        },
        type: 'query',
        session_id: currentSessionId,
        project_id: COZE_PROJECT_ID,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Coze API error:', response.status, errorText);
      return new Response(JSON.stringify({ error: '智能体调用失败' }), {
        status: response.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!response.body) {
      return new Response(JSON.stringify({ error: '无响应内容' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 创建流式响应，将 SSE 转换为简单文本流
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            
            // 按行处理 SSE 格式
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? ''; // 保留不完整的行

            for (const line of lines) {
              // 解析 data: 行
              if (line.startsWith('data:')) {
                const dataText = line.slice(5).trim();
                if (!dataText || dataText === '[DONE]') continue;

                try {
                  const parsed = JSON.parse(dataText);
                  
                  // 处理 answer 类型的消息
                  if (parsed.type === 'answer' && parsed.content?.answer) {
                    controller.enqueue(encoder.encode(parsed.content.answer));
                  }
                } catch {
                  // JSON 解析失败，忽略
                }
              }
            }
          }

          controller.close();
        } catch (error) {
          console.error('Stream processing error:', error);
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-Session-Id': currentSessionId,
      },
    });
  } catch (error) {
    console.error('API Error:', error);
    return new Response(JSON.stringify({ error: '服务器内部错误' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
