import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { Alert, AlertDescription } from './ui/alert';
import { Separator } from './ui/separator';
import { 
  Lightbulb, 
  Zap, 
  TrendingDown, 
  CheckCircle, 
  AlertCircle, 
  Copy,
  RotateCcw,
  Target,
  Clock
} from 'lucide-react';

interface OptimizationSuggestion {
  type: 'reduce' | 'improve' | 'structure';
  title: string;
  description: string;
  tokenSaving: number;
  priority: 'high' | 'medium' | 'low';
}

interface PromptTemplate {
  name: string;
  category: string;
  description: string;
  template: string;
  avgTokens: number;
}

export function PromptOptimization() {
  // Get more accurate token count using better estimation
  const getTokenCount = (text: string): number => {
    if (!text || text.trim() === '') return 0;
    
    // More accurate token estimation considering:
    // - Average English word is ~1.3 tokens
    // - Punctuation and whitespace
    // - Technical terms tend to be longer
    const words = text.split(/\s+/).filter(word => word.length > 0).length;
    const chars = text.length;
    const avgTokensPerWord = 1.3;
    const tokenEstimate = Math.ceil(words * avgTokensPerWord);
    
    // Adjust based on character density (longer words = more tokens)
    const charDensity = words > 0 ? chars / words : 0;
    const densityMultiplier = charDensity > 6 ? 1.2 : charDensity < 4 ? 0.8 : 1;
    
    return Math.ceil(tokenEstimate * densityMultiplier);
  };

  const [originalPrompt, setOriginalPrompt] = useState(`Please analyze the following code and provide detailed suggestions for improvement. Consider performance, readability, maintainability, and best practices. Also include examples of how to implement each suggestion and explain why each change would be beneficial.

Here's the code:
[CODE_PLACEHOLDER]

Please be thorough in your analysis and provide specific, actionable recommendations.`);

  const [optimizedPrompt, setOptimizedPrompt] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [suggestions, setSuggestions] = useState<OptimizationSuggestion[]>([]);

  const originalTokenCount = getTokenCount(originalPrompt);
  const optimizedTokenCount = getTokenCount(optimizedPrompt);
  const tokenSavings = originalTokenCount - optimizedTokenCount;
  const savingsPercentage = originalTokenCount > 0 ? (tokenSavings / originalTokenCount) * 100 : 0;

  const templates: PromptTemplate[] = [
    {
      name: 'Code Review',
      category: 'Development',
      description: 'Analyze code for improvements',
      template: 'Review this code for:\n• Performance issues\n• Best practices\n• Readability\n\nCode: [CODE]\n\nFormat: Issue | Fix | Impact',
      avgTokens: 32
    },
    {
      name: 'Bug Fix',
      category: 'Development', 
      description: 'Debug and fix code issues',
      template: 'Debug this error:\nCode: [CODE]\nError: [ERROR]\n\nProvide: Root cause, fix, prevention',
      avgTokens: 28
    },
    {
      name: 'Documentation',
      category: 'Development',
      description: 'Generate concise documentation',
      template: 'Document this function:\n[CODE]\n\nInclude: Purpose, params, returns, example',
      avgTokens: 24
    },
    {
      name: 'Test Generation',
      category: 'Testing',
      description: 'Create unit tests',
      template: 'Generate tests for:\n[CODE]\n\nCover: Happy path, edge cases, errors',
      avgTokens: 26
    }
  ];

  // Advanced prompt optimization engine
  const optimizePrompt = (prompt: string): { optimized: string; suggestions: OptimizationSuggestion[] } => {
    let optimized = prompt;
    const appliedSuggestions: OptimizationSuggestion[] = [];

    // Remove politeness words
    const politenessWords = ['please', 'thank you', 'kindly', 'if you could', 'would you mind'];
    politenessWords.forEach(word => {
      const regex = new RegExp(`\\b${word}\\b`, 'gi');
      if (regex.test(optimized)) {
        optimized = optimized.replace(regex, '');
        appliedSuggestions.push({
          type: 'reduce',
          title: `Removed "${word}"`,
          description: 'Eliminated politeness word that adds no functional value',
          tokenSaving: Math.ceil(word.length / 4),
          priority: 'medium'
        });
      }
    });

    // Convert prose to bullet points
    if (optimized.includes(' and ') && !optimized.includes('•') && !optimized.includes('\n-')) {
      const sentences = optimized.split(/[.!?]+/).filter(s => s.trim());
      if (sentences.length > 2) {
        const bulletPoints = sentences.map(s => `• ${s.trim()}`).join('\n');
        const oldLength = optimized.length;
        optimized = bulletPoints;
        if (optimized.length < oldLength) {
          appliedSuggestions.push({
            type: 'structure',
            title: 'Converted to bullet points',
            description: 'Structured prose as bullets for clarity and efficiency',
            tokenSaving: Math.ceil((oldLength - optimized.length) / 4),
            priority: 'high'
          });
        }
      }
    }

    // Add output format specification
    if (!optimized.toLowerCase().includes('format:') && !optimized.toLowerCase().includes('output:')) {
      optimized += '\n\nFormat: [Specific format based on request]';
      appliedSuggestions.push({
        type: 'improve',
        title: 'Added output format specification',
        description: 'Prevents over-generation by defining expected response structure',
        tokenSaving: 15,
        priority: 'high'
      });
    }

    // Remove redundant words
    const redundantPhrases = [
      { phrase: 'detailed and comprehensive', replacement: 'detailed' },
      { phrase: 'quick and fast', replacement: 'quick' },
      { phrase: 'important and crucial', replacement: 'important' },
      { phrase: 'analyze and examine', replacement: 'analyze' }
    ];

    redundantPhrases.forEach(({ phrase, replacement }) => {
      if (optimized.toLowerCase().includes(phrase.toLowerCase())) {
        optimized = optimized.replace(new RegExp(phrase, 'gi'), replacement);
        appliedSuggestions.push({
          type: 'reduce',
          title: `Simplified "${phrase}"`,
          description: `Replaced redundant phrase with "${replacement}"`,
          tokenSaving: Math.ceil((phrase.length - replacement.length) / 4),
          priority: 'medium'
        });
      }
    });

    // Remove excessive adjectives
    const excessiveWords = ['very', 'really', 'quite', 'extremely', 'incredibly'];
    excessiveWords.forEach(word => {
      const regex = new RegExp(`\\b${word}\\s+`, 'gi');
      if (regex.test(optimized)) {
        optimized = optimized.replace(regex, '');
        appliedSuggestions.push({
          type: 'reduce',
          title: `Removed "${word}"`,
          description: 'Eliminated unnecessary intensifier',
          tokenSaving: Math.ceil(word.length / 4),
          priority: 'low'
        });
      }
    });

    // Clean up extra whitespace
    optimized = optimized.replace(/\s+/g, ' ').trim();
    optimized = optimized.replace(/\n\s*\n/g, '\n');

    return { optimized, suggestions: appliedSuggestions };
  };

  const handleAnalyze = () => {
    setIsAnalyzing(true);
    
    // Simulate analysis time for UX
    setTimeout(() => {
      const result = optimizePrompt(originalPrompt);
      setOptimizedPrompt(result.optimized);
      setSuggestions(result.suggestions);
      setIsAnalyzing(false);
    }, 1500);
  };

  const handleUseTemplate = (template: PromptTemplate) => {
    setOriginalPrompt(template.template);
    setOptimizedPrompt('');
    setSuggestions([]);
  };

  // Real-time prompt analysis
  const analyzePromptIssues = (prompt: string) => {
    const issues = [];
    
    if (prompt.toLowerCase().includes('please') || prompt.toLowerCase().includes('kindly')) {
      issues.push('Contains politeness words that add no functional value');
    }
    
    if (!prompt.includes('•') && !prompt.includes('-') && prompt.split('.').length > 3) {
      issues.push('Long prose could be structured as bullet points');
    }
    
    if (!prompt.toLowerCase().includes('format') && !prompt.toLowerCase().includes('output')) {
      issues.push('No output format specified - may lead to over-generation');
    }
    
    const wordCount = prompt.split(/\s+/).length;
    if (wordCount > 100) {
      issues.push('Prompt is quite long - consider simplifying');
    }
    
    return issues;
  };

  const promptIssues = analyzePromptIssues(originalPrompt);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600';
      case 'medium': return 'text-yellow-600';
      case 'low': return 'text-green-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1>Prompt Optimization</h1>
        <p className="text-muted-foreground">
          Reduce token usage and improve prompt efficiency
        </p>
      </div>

      <Tabs defaultValue="analyzer" className="space-y-4">
        <TabsList>
          <TabsTrigger value="analyzer">Prompt Analyzer</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="benchmarks">Benchmarks</TabsTrigger>
        </TabsList>

        <TabsContent value="analyzer" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Original Prompt */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  Original Prompt
                </CardTitle>
                <CardDescription>
                  {originalTokenCount} tokens • {promptIssues.length} potential optimizations found
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder="Enter your prompt here..."
                  value={originalPrompt}
                  onChange={(e) => setOriginalPrompt(e.target.value)}
                  className="min-h-[200px]"
                />
                <div className="flex gap-2">
                  <Button onClick={handleAnalyze} disabled={isAnalyzing}>
                    {isAnalyzing ? (
                      <>
                        <RotateCcw className="w-4 h-4 mr-2 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Target className="w-4 h-4 mr-2" />
                        Analyze & Optimize
                      </>
                    )}
                  </Button>
                  <Button variant="outline" onClick={() => {
                    setOriginalPrompt('');
                    setOptimizedPrompt('');
                    setSuggestions([]);
                  }}>
                    Clear
                  </Button>
                </div>
                
                {/* Real-time Issues */}
                {promptIssues.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm">Potential Issues:</h4>
                    {promptIssues.map((issue, index) => (
                      <div key={index} className="flex items-center gap-2 text-sm text-amber-600">
                        <AlertCircle className="w-3 h-3" />
                        {issue}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Optimized Prompt */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="w-4 h-4" />
                  Optimized Prompt
                </CardTitle>
                <CardDescription>
                  {optimizedPrompt ? `${optimizedTokenCount} tokens • ` : ''}
                  {tokenSavings > 0 && (
                    <span className="text-green-600">
                      {tokenSavings} tokens saved ({savingsPercentage.toFixed(1)}%)
                    </span>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {optimizedPrompt ? (
                  <>
                    <Textarea
                      value={optimizedPrompt}
                      onChange={(e) => setOptimizedPrompt(e.target.value)}
                      className="min-h-[200px]"
                    />
                    <div className="flex gap-2">
                      <Button onClick={() => navigator.clipboard.writeText(optimizedPrompt)}>
                        <Copy className="w-4 h-4 mr-2" />
                        Copy Optimized
                      </Button>
                      <Button variant="outline" onClick={() => setOptimizedPrompt('')}>
                        Clear
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="min-h-[200px] flex items-center justify-center text-muted-foreground border border-dashed rounded">
                    Click "Analyze & Optimize" to see improved version
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Token Savings Summary */}
          {optimizedPrompt && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-green-600" />
                  Optimization Results
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="text-2xl">{tokenSavings}</div>
                    <p className="text-sm text-muted-foreground">Tokens Saved</p>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl">{savingsPercentage.toFixed(1)}%</div>
                    <p className="text-sm text-muted-foreground">Reduction</p>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl">${(tokenSavings * 0.002).toFixed(3)}</div>
                    <p className="text-sm text-muted-foreground">Cost Saved</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Optimization Suggestions */}
          <Card>
            <CardHeader>
              <CardTitle>Applied Optimizations</CardTitle>
              <CardDescription>
                {suggestions.length > 0 ? `${suggestions.length} optimizations applied` : 'Click "Analyze & Optimize" to see suggestions'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {suggestions.length > 0 ? (
                <div className="space-y-4">
                  {suggestions.map((suggestion, index) => (
                    <div key={index} className="flex items-start gap-3 p-3 border rounded-lg bg-green-50 dark:bg-green-950">
                      <div className="mt-1">
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="text-green-800 dark:text-green-200">{suggestion.title}</h4>
                          <Badge variant={suggestion.priority === 'high' ? 'default' : suggestion.priority === 'medium' ? 'secondary' : 'outline'}>
                            {suggestion.priority}
                          </Badge>
                        </div>
                        <p className="text-sm text-green-700 dark:text-green-300 mb-2">{suggestion.description}</p>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-green-600">-{suggestion.tokenSaving} tokens saved</span>
                        </div>
                      </div>
                    </div>
                  ))}
                  <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                    <p className="text-sm text-blue-800 dark:text-blue-200">
                      💡 <strong>Total Impact:</strong> Saved {suggestions.reduce((sum, s) => sum + s.tokenSaving, 0)} tokens 
                      (${(suggestions.reduce((sum, s) => sum + s.tokenSaving, 0) * 0.002).toFixed(3)} cost reduction)
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Lightbulb className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>Enter a prompt and click "Analyze & Optimize" to see optimization suggestions</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="templates" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Optimized Prompt Templates</CardTitle>
              <CardDescription>
                Pre-optimized templates for common use cases
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {templates.map((template, index) => (
                  <Card key={index} className="cursor-pointer hover:shadow-md transition-shadow">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-sm">{template.name}</CardTitle>
                          <CardDescription>{template.category}</CardDescription>
                        </div>
                        <Badge variant="outline">{template.avgTokens} tokens</Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground mb-3">{template.description}</p>
                      <div className="bg-muted p-3 rounded text-sm mb-3">
                        <code>{template.template.substring(0, 80)}...</code>
                      </div>
                      <Button size="sm" onClick={() => handleUseTemplate(template)}>
                        Use Template
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="benchmarks" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Token Efficiency Benchmarks</CardTitle>
                <CardDescription>
                  Compare your prompts against industry standards
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span>Code Review Prompts</span>
                    <span className="text-sm text-muted-foreground">25-40 tokens</span>
                  </div>
                  <Progress value={75} className="h-2" />
                  
                  <div className="flex justify-between items-center">
                    <span>Documentation Generation</span>
                    <span className="text-sm text-muted-foreground">15-30 tokens</span>
                  </div>
                  <Progress value={60} className="h-2" />
                  
                  <div className="flex justify-between items-center">
                    <span>Bug Fixing</span>
                    <span className="text-sm text-muted-foreground">20-35 tokens</span>
                  </div>
                  <Progress value={80} className="h-2" />
                  
                  <div className="flex justify-between items-center">
                    <span>Test Generation</span>
                    <span className="text-sm text-muted-foreground">18-28 tokens</span>
                  </div>
                  <Progress value={65} className="h-2" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Best Practices</CardTitle>
                <CardDescription>
                  Tips for writing efficient prompts
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Alert>
                    <Lightbulb className="w-4 h-4" />
                    <AlertDescription>
                      <strong>Be specific:</strong> Clear requirements reduce back-and-forth and over-generation.
                    </AlertDescription>
                  </Alert>
                  
                  <Alert>
                    <Target className="w-4 h-4" />
                    <AlertDescription>
                      <strong>Use structure:</strong> Bullet points and numbered lists are more token-efficient than prose.
                    </AlertDescription>
                  </Alert>
                  
                  <Alert>
                    <Clock className="w-4 h-4" />
                    <AlertDescription>
                      <strong>Set limits:</strong> Specify desired output length to prevent over-generation.
                    </AlertDescription>
                  </Alert>
                  
                  <Alert>
                    <CheckCircle className="w-4 h-4" />
                    <AlertDescription>
                      <strong>Remove politeness:</strong> Skip "please", "thank you" - they add tokens without value.
                    </AlertDescription>
                  </Alert>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}