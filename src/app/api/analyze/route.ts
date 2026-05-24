import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

interface AnalysisRequest {
  text: string;
  imageBase64?: string;
}

// Step 1: Extract features from image/wireframe + text
async function extractRequirements(text: string, imageBase64?: string) {
  const zai = await ZAI.create();

  const messages: any[] = [];

  if (imageBase64) {
    messages.push({
      role: 'user',
      content: [
        {
          type: 'text',
          text: `你是一个专业的产品需求分析师（Agent 1：需求提取器）。请分析以下产品需求描述和附件中的线框图/流程图，提取出所有功能点和交互逻辑。

要求：
1. 列出所有识别到的功能模块
2. 描述每个功能的交互流程
3. 识别用户角色和权限要求
4. 标注数据的输入输出关系

以下是需求描述：
${text}

请以JSON格式返回，结构如下：
{
  "modules": [{"name": "模块名", "features": ["功能1", "功能2"], "interactions": ["交互1"]}],
  "userRoles": [{"role": "角色名", "permissions": ["权限1"]}],
  "dataFlow": [{"from": "来源", "to": "目标", "data": "数据"}],
  "summary": "需求概要总结"
}`
        },
        {
          type: 'image_url',
          image_url: { url: imageBase64 }
        }
      ]
    });
  } else {
    messages.push({
      role: 'user',
      content: `你是一个专业的产品需求分析师（Agent 1：需求提取器）。请分析以下产品需求描述，提取出所有功能点和交互逻辑。

要求：
1. 列出所有识别到的功能模块
2. 描述每个功能的交互流程
3. 识别用户角色和权限要求
4. 标注数据的输入输出关系

以下是需求描述：
${text}

请以JSON格式返回，结构如下：
{
  "modules": [{"name": "模块名", "features": ["功能1", "功能2"], "interactions": ["交互1"]}],
  "userRoles": [{"role": "角色名", "permissions": ["权限1"]}],
  "dataFlow": [{"from": "来源", "to": "目标", "data": "数据"}],
  "summary": "需求概要总结"
}`
    });
  }

  const response = await zai.chat.completions.create({
    messages,
    temperature: 0.3,
  });

  return response.choices[0]?.message?.content || '';
}

// Step 2: Check requirement completeness and add missing parts
async function checkCompleteness(extractedReqs: string) {
  const zai = await ZAI.create();

  const response = await zai.chat.completions.create({
    messages: [
      {
        role: 'system',
        content: '你是一个严格的需求完整性审查专家（Agent 2：完整性检查器）。你的职责是发现需求中的遗漏和不足，补充边界条件、异常流程和非功能需求。'
      },
      {
        role: 'user',
        content: `请对以下提取出的产品需求进行完整性检查，补充遗漏的部分：

${extractedReqs}

请检查以下维度：
1. 边界条件（空数据、超长输入、并发操作等）
2. 异常流程（网络错误、权限不足、数据冲突等）
3. 非功能需求（性能、安全、可用性、兼容性）
4. 业务规则遗漏
5. 状态转换遗漏

以JSON格式返回补充后的完整需求：
{
  "completeness": {"score": 85, "missing": ["遗漏1", "遗漏2"]},
  "addedBoundaryConditions": ["边界条件1"],
  "addedExceptionFlows": ["异常流程1"],
  "addedNonFunctionalReqs": ["非功能需求1"],
  "fullRequirements": "补充后的完整需求描述"
}`
      }
    ],
    temperature: 0.3,
  });

  return response.choices[0]?.message?.content || '';
}

// Step 3: Simulate user walkthrough (long-chain reasoning)
async function simulateUserWalkthrough(fullReqs: string) {
  const zai = await ZAI.create();

  const response = await zai.chat.completions.create({
    messages: [
      {
        role: 'system',
        content: '你是一个用户体验走查专家（Agent 3：用户走查模拟器）。你会模拟不同类型用户的操作路径，发现需求中可能存在的交互漏洞和不合理之处。'
      },
      {
        role: 'user',
        content: `请基于以下完整需求，模拟3种不同类型用户的操作走查，遍历所有交互路径，发现遗漏的需求分支：

${fullReqs}

请返回：
{
  "userPersonas": [
    {"name": "新手用户", "scenario": "场景描述", "steps": ["步骤1", "步骤2"], "foundIssues": ["问题1"]}
  ],
  "missingBranches": ["遗漏的交互分支1"],
  "uxSuggestions": ["UX改进建议1"],
  "walkthroughSummary": "走查总结"
}`
      }
    ],
    temperature: 0.4,
  });

  return response.choices[0]?.message?.content || '';
}

// Step 4: Generate standardized documents (multi-agent collaboration)
async function generateDocuments(fullReqs: string, walkthrough: string) {
  const zai = await ZAI.create();

  const response = await zai.chat.completions.create({
    messages: [
      {
        role: 'system',
        content: '你是一个技术文档生成专家（Agent 4：文档生成器），擅长将产品需求转化为标准化的技术文档。你需要协调三个子Agent的工作：技术方案Agent、API契约Agent、测试用例Agent。'
      },
      {
        role: 'user',
        content: `请基于以下完整需求和用户走查结果，生成三份标准化文档：

===完整需求===
${fullReqs}

===用户走查结果===
${walkthrough}

请生成以下三份文档，以JSON格式返回：
{
  "technicalDoc": {
    "title": "技术方案文档",
    "architecture": "架构设计描述（含前后端技术栈建议、系统架构图描述）",
    "dataModel": "数据模型设计（实体关系描述）",
    "keyDecisions": ["关键技术决策1", "关键技术决策2"],
    "risks": ["技术风险1"],
    "milestones": ["里程碑1"]
  },
  "apiContract": {
    "title": "API接口契约",
    "endpoints": [
      {
        "method": "POST",
        "path": "/api/xxx",
        "description": "接口描述",
        "requestBody": {"field": "type - 描述"},
        "responseBody": {"field": "type - 描述"},
        "errors": [{"code": 400, "message": "错误描述"}]
      }
    ],
    "authMethod": "认证方式描述",
    "rateLimit": "限流策略"
  },
  "testCases": {
    "title": "测试用例骨架",
    "categories": [
      {
        "name": "功能测试",
        "cases": [
          {"id": "TC-001", "title": "测试用例标题", "precondition": "前置条件", "steps": ["步骤1"], "expected": "预期结果"}
        ]
      }
    ],
    "performanceTests": ["性能测试场景1"],
    "securityTests": ["安全测试场景1"]
  }
}`
      }
    ],
    temperature: 0.3,
  });

  return response.choices[0]?.message?.content || '';
}

export async function POST(request: NextRequest) {
  try {
    const body: AnalysisRequest = await request.json();
    const { text, imageBase64 } = body;

    if (!text && !imageBase64) {
      return NextResponse.json(
        { error: '请提供需求描述文本或上传图片' },
        { status: 400 }
      );
    }

    // Step 1: Extract requirements
    const step1Result = await extractRequirements(text || '请根据附件中的图片分析需求', imageBase64);

    // Step 2: Check completeness
    const step2Result = await checkCompleteness(step1Result);

    // Step 3: Simulate user walkthrough
    const step3Result = await simulateUserWalkthrough(step2Result);

    // Step 4: Generate documents
    const step4Result = await generateDocuments(step2Result, step3Result);

    // Parse the JSON results
    let parsedStep1, parsedStep2, parsedStep3, parsedStep4;
    try { parsedStep1 = JSON.parse(extractJsonFromMarkdown(step1Result)); } catch { parsedStep1 = { raw: step1Result }; }
    try { parsedStep2 = JSON.parse(extractJsonFromMarkdown(step2Result)); } catch { parsedStep2 = { raw: step2Result }; }
    try { parsedStep3 = JSON.parse(extractJsonFromMarkdown(step3Result)); } catch { parsedStep3 = { raw: step3Result }; }
    try { parsedStep4 = JSON.parse(extractJsonFromMarkdown(step4Result)); } catch { parsedStep4 = { raw: step4Result }; }

    return NextResponse.json({
      steps: [
        { id: 1, name: '需求提取', agent: 'Agent 1: MiniMax 多模态模型', status: 'complete', result: parsedStep1 },
        { id: 2, name: '完整性检查', agent: 'Agent 2: GPT 需求审查模型', status: 'complete', result: parsedStep2 },
        { id: 3, name: '用户走查模拟', agent: 'Agent 3: 长链推理模型', status: 'complete', result: parsedStep3 },
        { id: 4, name: '文档生成', agent: 'Agent 4: 多Agent协作', status: 'complete', result: parsedStep4 },
      ]
    });
  } catch (error: any) {
    console.error('Analysis error:', error);
    return NextResponse.json(
      { error: '分析过程中出错: ' + error.message },
      { status: 500 }
    );
  }
}

function extractJsonFromMarkdown(text: string): string {
  // Try to extract JSON from markdown code blocks
  const jsonMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (jsonMatch) return jsonMatch[1].trim();

  // Try to find JSON object/array directly
  const objectMatch = text.match(/\{[\s\S]*\}/);
  if (objectMatch) return objectMatch[0];

  return text;
}
