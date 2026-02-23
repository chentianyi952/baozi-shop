'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { MessageCircle, ShoppingCart, Plus, Minus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

// 包子商品数据
const baoziProducts = [
  {
    id: 1,
    name: '猪肉大葱包',
    description: '精选五花肉配新鲜大葱，汁多味美，皮薄馅大',
    price: 3.5,
    image: 'https://coze-coding-project.tos.coze.site/coze_storage_7609926405610110986/image/generate_image_0dac8505-6439-42ac-b1ae-22830afe5e68.jpeg?sign=1803361470-bcd2da7bfc-0-3b704ed303c79350f4d180be89d4f011ba5549265380991be990ff9f0b755708',
    tag: '招牌',
    sold: 2341,
  },
  {
    id: 2,
    name: '蟹黄小笼包',
    description: '精选蟹黄蟹肉，汤汁鲜美，一口爆汁',
    price: 8.0,
    image: 'https://coze-coding-project.tos.coze.site/coze_storage_7609926405610110986/image/generate_image_24d8103a-4833-4e7f-b1d8-9cea9b74d3d3.jpeg?sign=1803361471-939c13370d-0-aa4286ee8c4d9491f03c8f250afaf421e32dd3619ad1cd25d78328b3f6ccef04',
    tag: '精品',
    sold: 1856,
  },
  {
    id: 3,
    name: '豆沙包',
    description: '精选红豆慢火熬制，甜而不腻，入口即化',
    price: 2.5,
    image: 'https://coze-coding-project.tos.coze.site/coze_storage_7609926405610110986/image/generate_image_d211c66e-45b5-40d3-aa3d-820a676d477b.jpeg?sign=1803361471-af9c22a69e-0-dae9aa1087e9f68ca50fa2bb72daa0fcc8215b2c8a47e59161b8bf6d60c7b2dc',
    tag: '推荐',
    sold: 3127,
  },
  {
    id: 4,
    name: '韭菜鸡蛋素包',
    description: '新鲜韭菜配农家土鸡蛋，清香爽口，营养健康',
    price: 2.0,
    image: 'https://coze-coding-project.tos.coze.site/coze_storage_7609926405610110986/image/generate_image_024b02d5-238d-445e-8529-4d1706f9f070.jpeg?sign=1803361471-64973d1757-0-f30f238c19b55d69422e154c7a19ef6fb3c15704ed8d20c775c4cc5489147eff',
    tag: '素食',
    sold: 1589,
  },
];

// 购物车项类型
interface CartItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

// 聊天消息类型
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function Home() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string>('');
  const scrollRef = useRef<HTMLDivElement>(null);

  // 自动滚动到底部
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // 添加到购物车
  const addToCart = (product: typeof baoziProducts[0]) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { id: product.id, name: product.name, price: product.price, quantity: 1 }];
    });
  };

  // 更新购物车数量
  const updateQuantity = (id: number, delta: number) => {
    setCart((prev) => {
      return prev
        .map((item) => {
          if (item.id === id) {
            const newQuantity = item.quantity + delta;
            return newQuantity > 0 ? { ...item, quantity: newQuantity } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[];
    });
  };

  // 计算总价
  const totalPrice = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  // 发送消息到客服智能体
  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage = inputMessage.trim();
    setInputMessage('');
    
    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: userMessage,
    };
    
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage, sessionId }),
      });

      if (!response.ok) throw new Error('请求失败');

      // 从响应头获取 session_id
      const newSessionId = response.headers.get('X-Session-Id');
      if (newSessionId) {
        setSessionId(newSessionId);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let assistantContent = '';

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '',
      };

      setMessages((prev) => [...prev, assistantMsg]);

      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        assistantContent += chunk;

        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsg.id ? { ...msg, content: assistantContent } : msg
          )
        );
      }
    } catch (error) {
      console.error('Error:', error);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: '抱歉，网络出现问题，请稍后重试。',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-orange-50">
      {/* 头部 */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-amber-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-500 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-lg">包</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">老字号包子铺</h1>
              <p className="text-xs text-gray-500">传承百年 · 匠心制作</p>
            </div>
          </div>
          
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="relative border-amber-200 hover:bg-amber-50">
                <ShoppingCart className="w-5 h-5" />
                {totalItems > 0 && (
                  <Badge className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center bg-red-500 text-white text-xs">
                    {totalItems}
                  </Badge>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>购物车</SheetTitle>
              </SheetHeader>
              <div className="mt-6">
                {cart.length === 0 ? (
                  <p className="text-center text-gray-400 py-8">购物车是空的</p>
                ) : (
                  <>
                    <ScrollArea className="h-[60vh]">
                      <div className="space-y-4">
                        {cart.map((item) => (
                          <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div>
                              <p className="font-medium">{item.name}</p>
                              <p className="text-sm text-gray-500">¥{item.price}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-7 w-7"
                                onClick={() => updateQuantity(item.id, -1)}
                              >
                                <Minus className="w-3 h-3" />
                              </Button>
                              <span className="w-6 text-center">{item.quantity}</span>
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-7 w-7"
                                onClick={() => updateQuantity(item.id, 1)}
                              >
                                <Plus className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                    <div className="mt-4 pt-4 border-t">
                      <div className="flex justify-between items-center mb-4">
                        <span className="font-medium">总计</span>
                        <span className="text-xl font-bold text-amber-600">¥{totalPrice.toFixed(2)}</span>
                      </div>
                      <Button className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600">
                        立即下单
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {/* Banner */}
      <section className="relative h-48 bg-gradient-to-r from-amber-500 to-orange-500 overflow-hidden">
        <div className="absolute inset-0 bg-black/10" />
        <div className="relative max-w-6xl mx-auto px-4 h-full flex items-center">
          <div className="text-white">
            <h2 className="text-3xl font-bold mb-2">新鲜出炉 · 每日现做</h2>
            <p className="text-white/90">传统工艺 · 真材实料 · 温暖每一餐</p>
          </div>
        </div>
        <div className="absolute right-0 bottom-0 w-64 h-64 bg-white/10 rounded-full translate-x-20 translate-y-20" />
        <div className="absolute right-20 top-4 w-32 h-32 bg-white/10 rounded-full" />
      </section>

      {/* 商品列表 */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <span className="w-1 h-6 bg-amber-500 rounded-full" />
          精选包子
        </h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {baoziProducts.map((product) => (
            <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow duration-300 border-amber-100">
              <div className="relative aspect-square">
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                />
                <Badge className="absolute top-3 left-3 bg-amber-500 hover:bg-amber-500">
                  {product.tag}
                </Badge>
              </div>
              <CardContent className="p-4">
                <h3 className="font-bold text-lg text-gray-900">{product.name}</h3>
                <p className="text-sm text-gray-500 mt-1 line-clamp-2">{product.description}</p>
                <div className="flex items-center justify-between mt-3">
                  <div>
                    <span className="text-xl font-bold text-amber-600">¥{product.price}</span>
                    <span className="text-xs text-gray-400 ml-2">月售 {product.sold}</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="p-4 pt-0">
                <Button
                  className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
                  onClick={() => addToCart(product)}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  加入购物车
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        {/* 店铺信息 */}
        <section className="mt-12 bg-white rounded-xl p-6 shadow-sm border border-amber-100">
          <h3 className="text-xl font-bold text-gray-900 mb-4">店铺信息</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-gray-600">
            <div>
              <p className="font-medium text-gray-900">营业时间</p>
              <p className="text-sm mt-1">每日 06:00 - 20:00</p>
            </div>
            <div>
              <p className="font-medium text-gray-900">店铺地址</p>
              <p className="text-sm mt-1">北京市东城区前门大街188号</p>
            </div>
            <div>
              <p className="font-medium text-gray-900">联系电话</p>
              <p className="text-sm mt-1">010-12345678</p>
            </div>
          </div>
        </section>
      </main>

      {/* 客服聊天按钮 */}
      <button
        onClick={() => setIsChatOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-amber-500 to-orange-500 rounded-full shadow-lg flex items-center justify-center hover:scale-110 transition-transform z-50"
      >
        <MessageCircle className="w-6 h-6 text-white" />
      </button>

      {/* 客服聊天窗口 */}
      {isChatOpen && (
        <div className="fixed bottom-24 right-6 w-96 h-[500px] bg-white rounded-xl shadow-2xl flex flex-col z-50 border border-amber-100 overflow-hidden">
          {/* 聊天头部 */}
          <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                <MessageCircle className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-white font-medium text-sm">客服小助手</p>
                <p className="text-white/80 text-xs">在线为您服务</p>
              </div>
            </div>
            <button onClick={() => setIsChatOpen(false)} className="text-white/80 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 消息列表 */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4">
            <div className="space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] px-4 py-2 rounded-2xl text-sm ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-br-none'
                        : 'bg-gray-100 text-gray-800 rounded-bl-none'
                    }`}
                  >
                    {msg.content}
                    {isLoading && msg.role === 'assistant' && !msg.content && (
                      <span className="inline-flex gap-1">
                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 输入框 */}
          <div className="p-3 border-t border-gray-100">
            <div className="flex gap-2">
              <Input
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                placeholder="输入您的问题..."
                className="flex-1 border-amber-200 focus:border-amber-500"
                disabled={isLoading}
              />
              <Button
                onClick={sendMessage}
                disabled={isLoading || !inputMessage.trim()}
                className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
              >
                发送
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 页脚 */}
      <footer className="bg-gray-900 text-gray-400 py-8 mt-12">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <p className="text-sm">© 2024 老字号包子铺 · 传承百年美味</p>
        </div>
      </footer>
    </div>
  );
}
