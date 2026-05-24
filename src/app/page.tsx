'use client';

import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload, FileText, Zap, Eye, FileCode, TestTube, ChevronRight,
  Image as ImageIcon, Type, Loader2, Check, Copy, Download,
  Sparkles, Bot, Brain, Users, ArrowRight, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import ReactMarkdown from 'react-markdown';

// Agent step definitions
const AGENT_STEPS = [
  {
    id: 1,
    name: '需求提取',
    agent: 'MiniMax 多模态模型',
    icon: Eye,
    description: '解析产品经理上传的线框图/流程图/语音备注，提取功能点和交互逻辑',
    color: 'from-amber-500 to-orange-500',
    bgColor: 'bg-amber-50 dark:bg-amber-950/30',
    borderColor: 'border-amber-200 dark:border-amber-800',
  },
  {
    id: 2,
    name: '完整性检查',
    agent: 'GPT 需求审查模型',
    icon: Brain,
    description: '自动补充边界条件、异常流程、非功能需求',
    color: 'from-emerald-500 to-teal-500',
    bgColor: 'bg-emerald-50 dark:bg-emerald-950/30',
    borderColor: 'border-emerald-200 dark:border-emerald-800',
  },
  {
    id: 3,
    name: '用户走查模拟',
    agent: '长链推理模型',
    icon: Users,
    description: '模拟不同类型用户操作路径，发现遗漏的需求分支',
    color: 'from-violet-500 to-purple-500',
    bgColor: 'bg-violet-50 dark:bg-violet-950/30',
    borderColor: 'border-violet-200 dark:border-violet-800',
  },
  {
    id: 4,
    name: '文档生成',
    agent: '多 Agent 协作',
    icon: FileCode,
    description: '技术方案Agent + API契约Agent + 测试用例Agent 协同输出',
    color: 'from-rose-500 to-pink-500',
    bgColor: 'bg-rose-50 dark:bg-rose-950/30',
    borderColor: 'border-rose-200 dark:border-rose-800',
  },
];

type StepStatus = 'pending' | 'processing' | 'complete';

interface StepResult {
  id: number;
  name: string;
  agent: string;
  status: StepStatus;
  result?: any;
}

export default function Home() {
  const [requirementText, setRequirementText] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
  const [imageDescription, setImageDescription] = useState<string | null>(null);
  const [isParsingImage, setIsParsingImage] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [stepStatuses, setStepStatuses] = useState<StepStatus[]>(['pending', 'pending', 'pending', 'pending']);
  const [analysisResults, setAnalysisResults] = useState<StepResult[] | null>(null);
  const [activeTab, setActiveTab] = useState('technical');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle image upload
  const handleImageUpload = useCallback(async (file: File) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = e.target?.result as string;
      setImagePreview(dataUrl);
      setImageBase64(dataUrl);
      setIsParsingImage(true);

      try {
        const formData = new FormData();
        formData.append('image', file);
        const res = await fetch('/api/parse-image', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();
        if (data.description) {
          setImageDescription(data.description);
        }
      } catch (err) {
        console.error('Image parse error:', err);
      } finally {
        setIsParsingImage(false);
      }
    };
    reader.readAsDataURL(file);
  }, []);

  // Handle drag & drop
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      handleImageUpload(file);
    }
  }, [handleImageUpload]);

  // Start analysis
  const startAnalysis = async () => {
    if (!requirementText && !imageBase64) return;

    setIsAnalyzing(true);
    setAnalysisResults(null);
    setStepStatuses(['pending', 'pending', 'pending', 'pending']);
    setCurrentStep(0);

    // Simulate step progression
    const stepDelays = [0, 800, 600, 400];

    try {
      // Start the actual API call
      const analysisPromise = fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: requirementText || (imageDescription ? `基于图片分析：${imageDescription}` : '请根据附件中的图片分析需求'),
          imageBase64,
        }),
      }).then(res => res.json());

      // Animate steps while waiting
      for (let i = 0; i < 4; i++) {
        await new Promise(r => setTimeout(r, stepDelays[i]));
        setCurrentStep(i + 1);
        setStepStatuses(prev => {
          const next = [...prev];
          next[i] = 'processing';
          if (i > 0) next[i - 1] = 'complete';
          return next;
        });
      }

      const data = await analysisPromise;

      if (data.error) {
        throw new Error(data.error);
      }

      setStepStatuses(['complete', 'complete', 'complete', 'complete']);
      setCurrentStep(4);
      setAnalysisResults(data.steps);
    } catch (error: any) {
      console.error('Analysis failed:', error);
      setStepStatuses(prev => prev.map(s => s === 'processing' ? 'pending' : s));
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Reset
  const resetAll = () => {
    setRequirementText('');
    setImagePreview(null);
    setImageBase64(undefined);
    setImageDescription(null);
    setAnalysisResults(null);
    setCurrentStep(0);
    setStepStatuses(['pending', 'pending', 'pending', 'pending']);
  };

  // Copy to clipboard
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  // Render markdown content
  const renderContent = (data: any): string => {
    if (!data) return '';
    if (typeof data === 'string') return data;
    return '```json\n' + JSON.stringify(data, null, 2) + '\n```';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Header */}
      <header className="border-b border-border/50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shadow-lg shadow-rose-500/25">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold bg-gradient-to-r from-rose-600 to-pink-600 bg-clip-text text-transparent">
                  多模态产品需求解析 Agent
                </h1>
                <p className="text-xs text-muted-foreground hidden sm:block">
                  4-Agent 协作 · 需求提取 → 完整性检查 → 走查模拟 → 文档生成
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs hidden sm:flex">
                <Bot className="w-3 h-3 mr-1" />
                MiniMax + GPT + 长链推理
              </Badge>
              {analysisResults && (
                <Button variant="outline" size="sm" onClick={resetAll}>
                  <RefreshCw className="w-3 h-3 mr-1" />
                  重新开始
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Panel - Input */}
          <div className="lg:col-span-5 space-y-5">
            {/* Text Input */}
            <Card className="p-5 border-border/50 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Type className="w-4 h-4 text-rose-500" />
                <h2 className="font-semibold text-sm">需求描述</h2>
              </div>
              <Textarea
                placeholder="请描述你的产品需求，例如：&#10;&#10;我需要构建一个在线教育平台，支持课程管理、学生选课、在线直播、作业提交和成绩管理。教师可以创建和发布课程，学生可以浏览和购买课程，平台需要支持支付和退款流程..."
                value={requirementText}
                onChange={(e) => setRequirementText(e.target.value)}
                className="min-h-[160px] resize-none text-sm"
                disabled={isAnalyzing}
              />
              <div className="flex items-center justify-between mt-2">
                <span className="text-xs text-muted-foreground">
                  {requirementText.length} 字
                </span>
                <span className="text-xs text-muted-foreground">
                  建议至少 50 字以获得更好效果
                </span>
              </div>
            </Card>

            {/* Image Upload */}
            <Card className="p-5 border-border/50 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <ImageIcon className="w-4 h-4 text-amber-500" />
                <h2 className="font-semibold text-sm">上传线框图 / 流程图</h2>
                <Badge variant="secondary" className="text-[10px] ml-auto">可选</Badge>
              </div>

              {imagePreview ? (
                <div className="relative group">
                  <img
                    src={imagePreview}
                    alt="上传的图片"
                    className="w-full rounded-lg border border-border/50 max-h-[200px] object-contain bg-white"
                  />
                  <Button
                    variant="destructive"
                    size="sm"
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => { setImagePreview(null); setImageBase64(undefined); setImageDescription(null); }}
                    disabled={isAnalyzing}
                  >
                    移除
                  </Button>
                  {isParsingImage && (
                    <div className="absolute inset-0 bg-white/80 rounded-lg flex items-center justify-center">
                      <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
                      <span className="ml-2 text-sm text-amber-600">AI 正在识别图片...</span>
                    </div>
                  )}
                  {imageDescription && !isParsingImage && (
                    <div className="mt-2 p-2 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800">
                      <p className="text-xs text-amber-700 dark:text-amber-300">
                        <Eye className="w-3 h-3 inline mr-1" />
                        AI 识别结果：{imageDescription.slice(0, 200)}{imageDescription.length > 200 ? '...' : ''}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  className="border-2 border-dashed border-border/60 rounded-lg p-8 text-center cursor-pointer hover:border-amber-400 hover:bg-amber-50/50 dark:hover:bg-amber-950/20 transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                  onDrop={handleDrop}
                  onDragOver={(e) => e.preventDefault()}
                >
                  <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">
                    点击或拖拽上传图片
                  </p>
                  <p className="text-xs text-muted-foreground/60 mt-1">
                    支持 PNG、JPG、WebP 格式
                  </p>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImageUpload(file);
                }}
              />
            </Card>

            {/* Start Button */}
            <Button
              className="w-full h-12 text-base font-semibold bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 shadow-lg shadow-rose-500/25 transition-all"
              onClick={startAnalysis}
              disabled={isAnalyzing || (!requirementText && !imageBase64)}
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Agent 正在协作分析...
                </>
              ) : (
                <>
                  <Zap className="w-5 h-5 mr-2" />
                  开始多 Agent 解析
                </>
              )}
            </Button>

            {/* Progress indicator */}
            {isAnalyzing && (
              <div className="space-y-2">
                <Progress value={(currentStep / 4) * 100} className="h-2" />
                <p className="text-xs text-center text-muted-foreground">
                  正在执行第 {currentStep}/4 步 · {AGENT_STEPS[currentStep - 1]?.name || '准备中...'}
                </p>
              </div>
            )}
          </div>

          {/* Right Panel - Pipeline & Results */}
          <div className="lg:col-span-7 space-y-5">
            {/* Agent Pipeline */}
            <Card className="p-5 border-border/50 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Bot className="w-4 h-4 text-violet-500" />
                <h2 className="font-semibold text-sm">Agent 协作流水线</h2>
              </div>

              <div className="space-y-3">
                {AGENT_STEPS.map((step, index) => {
                  const status = stepStatuses[index];
                  const Icon = step.icon;

                  return (
                    <motion.div
                      key={step.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <div
                        className={`
                          flex items-start gap-3 p-3 rounded-xl border transition-all duration-500
                          ${status === 'processing'
                            ? `${step.bgColor} ${step.borderColor} shadow-sm`
                            : status === 'complete'
                              ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800'
                              : 'bg-muted/30 border-border/30'
                          }
                        `}
                      >
                        <div className={`
                          w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-all
                          ${status === 'processing'
                            ? `bg-gradient-to-br ${step.color} shadow-md animate-pulse`
                            : status === 'complete'
                              ? 'bg-emerald-500 shadow-md'
                              : 'bg-muted'
                          }
                        `}>
                          {status === 'processing' ? (
                            <Loader2 className="w-4 h-4 text-white animate-spin" />
                          ) : status === 'complete' ? (
                            <Check className="w-4 h-4 text-white" />
                          ) : (
                            <Icon className="w-4 h-4 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{step.name}</span>
                            <Badge variant="outline" className="text-[10px]">
                              {step.agent}
                            </Badge>
                            {status === 'complete' && (
                              <Badge className="text-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 border-0">
                                完成
                              </Badge>
                            )}
                            {status === 'processing' && (
                              <Badge className="text-[10px] bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300 border-0 animate-pulse">
                                处理中
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {step.description}
                          </p>
                        </div>
                      </div>
                      {index < 3 && (
                        <div className="flex justify-center py-1">
                          <ArrowRight className="w-4 h-4 text-muted-foreground/40 rotate-90" />
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </Card>

            {/* Results */}
            <AnimatePresence>
              {analysisResults && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                >
                  <Card className="p-5 border-border/50 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-emerald-500" />
                        <h2 className="font-semibold text-sm">生成结果</h2>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const doc = analysisResults[3]?.result;
                          if (doc) {
                            copyToClipboard(JSON.stringify(doc, null, 2));
                          }
                        }}
                      >
                        <Copy className="w-3 h-3 mr-1" />
                        复制
                      </Button>
                    </div>

                    <Tabs value={activeTab} onValueChange={setActiveTab}>
                      <TabsList className="w-full grid grid-cols-3">
                        <TabsTrigger value="technical" className="text-xs sm:text-sm">
                          <FileCode className="w-3 h-3 mr-1 sm:mr-1.5" />
                          技术方案
                        </TabsTrigger>
                        <TabsTrigger value="api" className="text-xs sm:text-sm">
                          <Zap className="w-3 h-3 mr-1 sm:mr-1.5" />
                          API 契约
                        </TabsTrigger>
                        <TabsTrigger value="test" className="text-xs sm:text-sm">
                          <TestTube className="w-3 h-3 mr-1 sm:mr-1.5" />
                          测试用例
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent value="technical" className="mt-4">
                        <ResultContent
                          data={analysisResults[3]?.result?.technicalDoc || analysisResults[3]?.result?.raw}
                          fallback="技术方案文档将在此显示"
                        />
                      </TabsContent>

                      <TabsContent value="api" className="mt-4">
                        <ResultContent
                          data={analysisResults[3]?.result?.apiContract || analysisResults[3]?.result?.raw}
                          fallback="API 接口契约将在此显示"
                        />
                      </TabsContent>

                      <TabsContent value="test" className="mt-4">
                        <ResultContent
                          data={analysisResults[3]?.result?.testCases || analysisResults[3]?.result?.raw}
                          fallback="测试用例骨架将在此显示"
                        />
                      </TabsContent>
                    </Tabs>

                    {/* Intermediate Results Summary */}
                    <Separator className="my-4" />
                    <div className="space-y-3">
                      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        中间过程详情
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {analysisResults.slice(0, 3).map((step) => (
                          <div key={step.id} className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <div className="w-5 h-5 rounded bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center">
                                <Check className="w-3 h-3 text-white" />
                              </div>
                              <span className="text-xs font-medium">{step.name}</span>
                            </div>
                            <details className="text-xs text-muted-foreground">
                              <summary className="cursor-pointer hover:text-foreground transition-colors">
                                查看结果
                              </summary>
                              <pre className="mt-1 p-2 bg-muted/50 rounded text-[10px] max-h-40 overflow-auto whitespace-pre-wrap">
                                {typeof step.result === 'string'
                                  ? step.result
                                  : JSON.stringify(step.result, null, 2)}
                              </pre>
                            </details>
                          </div>
                        ))}
                      </div>
                    </div>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Empty State */}
            {!analysisResults && !isAnalyzing && (
              <Card className="p-8 border-border/50 shadow-sm">
                <div className="text-center space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-100 to-pink-100 dark:from-rose-950/50 dark:to-pink-950/50 flex items-center justify-center mx-auto">
                    <Sparkles className="w-8 h-8 text-rose-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">开始你的需求解析</h3>
                    <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                      在左侧输入需求描述或上传线框图，4 个 AI Agent 将协同工作，
                      自动生成技术方案、API 契约和测试用例
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
                    {AGENT_STEPS.map((step) => {
                      const Icon = step.icon;
                      return (
                        <div key={step.id} className="text-center p-3 rounded-lg bg-muted/30">
                          <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${step.color} flex items-center justify-center mx-auto mb-2`}>
                            <Icon className="w-4 h-4 text-white" />
                          </div>
                          <p className="text-xs font-medium">{step.name}</p>
                          <p className="text-[10px] text-muted-foreground">{step.agent}</p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Quick demo button */}
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => {
                      setRequirementText(`我需要构建一个在线教育平台，主要功能包括：

1. 课程管理：教师可以创建、编辑、发布课程，支持视频、文档等多种内容形式
2. 学生选课：学生可以浏览课程目录，按分类筛选，购买和加入课程
3. 在线直播：教师可以发起直播课程，学生实时观看和互动
4. 作业提交：教师布置作业，学生在线提交，教师批改反馈
5. 成绩管理：自动统计学生成绩，生成学习报告
6. 支付系统：支持微信支付和支付宝，需要退款流程

用户角色：管理员、教师、学生
预期用户量：初期1万，目标10万`);
                    }}
                  >
                    <Zap className="w-3 h-3 mr-1" />
                    使用示例需求体验
                  </Button>
                </div>
              </Card>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/50 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <p className="text-xs text-center text-muted-foreground">
            多模态产品需求解析与文档生成 Agent · 4-Agent 协作架构 · MiniMax + GPT + 长链推理
          </p>
        </div>
      </footer>
    </div>
  );
}

// Result Content Renderer
function ResultContent({ data, fallback }: { data: any; fallback: string }) {
  const [copied, setCopied] = useState(false);

  if (!data) {
    return <p className="text-sm text-muted-foreground text-center py-8">{fallback}</p>;
  }

  const content = typeof data === 'string' ? data : JSON.stringify(data, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Try to render structured content nicely
  if (typeof data === 'object' && data !== null) {
    return (
      <div className="space-y-4">
        {data.title && (
          <h3 className="font-semibold text-base border-b pb-2">{data.title}</h3>
        )}

        {/* Architecture section */}
        {data.architecture && (
          <div className="space-y-1.5">
            <h4 className="font-medium text-sm flex items-center gap-1.5">
              <FileCode className="w-3.5 h-3.5 text-emerald-500" />
              架构设计
            </h4>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{data.architecture}</p>
          </div>
        )}

        {/* Data Model */}
        {data.dataModel && (
          <div className="space-y-1.5">
            <h4 className="font-medium text-sm flex items-center gap-1.5">
              <Brain className="w-3.5 h-3.5 text-violet-500" />
              数据模型
            </h4>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{data.dataModel}</p>
          </div>
        )}

        {/* Key Decisions */}
        {data.keyDecisions && Array.isArray(data.keyDecisions) && (
          <div className="space-y-1.5">
            <h4 className="font-medium text-sm">关键技术决策</h4>
            <ul className="space-y-1">
              {data.keyDecisions.map((d: string, i: number) => (
                <li key={i} className="text-sm text-muted-foreground flex items-start gap-1.5">
                  <ChevronRight className="w-3 h-3 mt-1 text-rose-400 shrink-0" />
                  {d}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Risks */}
        {data.risks && Array.isArray(data.risks) && (
          <div className="space-y-1.5">
            <h4 className="font-medium text-sm">技术风险</h4>
            <ul className="space-y-1">
              {data.risks.map((r: string, i: number) => (
                <li key={i} className="text-sm text-muted-foreground flex items-start gap-1.5">
                  <ChevronRight className="w-3 h-3 mt-1 text-amber-400 shrink-0" />
                  {r}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Milestones */}
        {data.milestones && Array.isArray(data.milestones) && (
          <div className="space-y-1.5">
            <h4 className="font-medium text-sm">里程碑</h4>
            <ul className="space-y-1">
              {data.milestones.map((m: string, i: number) => (
                <li key={i} className="text-sm text-muted-foreground flex items-start gap-1.5">
                  <ChevronRight className="w-3 h-3 mt-1 text-emerald-400 shrink-0" />
                  {m}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* API Endpoints */}
        {data.endpoints && Array.isArray(data.endpoints) && (
          <div className="space-y-3">
            <h4 className="font-medium text-sm">接口列表</h4>
            {data.endpoints.map((ep: any, i: number) => (
              <div key={i} className="p-3 rounded-lg bg-muted/40 border border-border/30 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge className="text-[10px] font-mono bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 border-0">
                    {ep.method}
                  </Badge>
                  <code className="text-xs font-mono">{ep.path}</code>
                </div>
                <p className="text-xs text-muted-foreground">{ep.description}</p>
                {ep.requestBody && (
                  <div className="text-[11px]">
                    <span className="font-medium">请求体：</span>
                    <code className="ml-1 text-muted-foreground">{JSON.stringify(ep.requestBody)}</code>
                  </div>
                )}
                {ep.responseBody && (
                  <div className="text-[11px]">
                    <span className="font-medium">响应体：</span>
                    <code className="ml-1 text-muted-foreground">{JSON.stringify(ep.responseBody)}</code>
                  </div>
                )}
                {ep.errors && Array.isArray(ep.errors) && ep.errors.length > 0 && (
                  <div className="text-[11px]">
                    <span className="font-medium">错误码：</span>
                    {ep.errors.map((err: any, j: number) => (
                      <span key={j} className="ml-1 text-rose-500">{err.code} {err.message}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {data.authMethod && (
              <p className="text-xs"><span className="font-medium">认证方式：</span>{data.authMethod}</p>
            )}
            {data.rateLimit && (
              <p className="text-xs"><span className="font-medium">限流策略：</span>{data.rateLimit}</p>
            )}
          </div>
        )}

        {/* Test Cases */}
        {data.categories && Array.isArray(data.categories) && (
          <div className="space-y-4">
            {data.categories.map((cat: any, i: number) => (
              <div key={i} className="space-y-2">
                <h4 className="font-medium text-sm">{cat.name}</h4>
                {cat.cases && Array.isArray(cat.cases) && cat.cases.map((tc: any, j: number) => (
                  <div key={j} className="p-3 rounded-lg bg-muted/40 border border-border/30 space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] font-mono">{tc.id}</Badge>
                      <span className="font-medium text-xs">{tc.title}</span>
                    </div>
                    {tc.precondition && <p className="text-[11px] text-muted-foreground">前置：{tc.precondition}</p>}
                    {tc.steps && (
                      <ol className="text-[11px] text-muted-foreground list-decimal list-inside">
                        {tc.steps.map((s: string, k: number) => <li key={k}>{s}</li>)}
                      </ol>
                    )}
                    {tc.expected && <p className="text-[11px] text-emerald-600 dark:text-emerald-400">预期：{tc.expected}</p>}
                  </div>
                ))}
              </div>
            ))}
            {data.performanceTests && Array.isArray(data.performanceTests) && (
              <div className="space-y-1.5">
                <h4 className="font-medium text-sm">性能测试场景</h4>
                <ul className="space-y-1">
                  {data.performanceTests.map((pt: string, i: number) => (
                    <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                      <ChevronRight className="w-3 h-3 mt-0.5 text-amber-400 shrink-0" />
                      {pt}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {data.securityTests && Array.isArray(data.securityTests) && (
              <div className="space-y-1.5">
                <h4 className="font-medium text-sm">安全测试场景</h4>
                <ul className="space-y-1">
                  {data.securityTests.map((st: string, i: number) => (
                    <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                      <ChevronRight className="w-3 h-3 mt-0.5 text-rose-400 shrink-0" />
                      {st}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Fallback: raw JSON display */}
        {!data.title && !data.architecture && !data.endpoints && !data.categories && (
          <pre className="text-xs bg-muted/50 p-4 rounded-lg overflow-auto max-h-96 whitespace-pre-wrap">
            {JSON.stringify(data, null, 2)}
          </pre>
        )}

        {/* Copy button */}
        <div className="flex justify-end pt-2">
          <Button variant="ghost" size="sm" onClick={handleCopy}>
            {copied ? <Check className="w-3 h-3 mr-1" /> : <Copy className="w-3 h-3 mr-1" />}
            {copied ? '已复制' : '复制 JSON'}
          </Button>
        </div>
      </div>
    );
  }

  // String content - render as markdown
  return (
    <div className="relative">
      <div className="prose prose-sm dark:prose-invert max-w-none">
        <ReactMarkdown>{content}</ReactMarkdown>
      </div>
      <div className="flex justify-end pt-2">
        <Button variant="ghost" size="sm" onClick={handleCopy}>
          {copied ? <Check className="w-3 h-3 mr-1" /> : <Copy className="w-3 h-3 mr-1" />}
          {copied ? '已复制' : '复制'}
        </Button>
      </div>
    </div>
  );
}
