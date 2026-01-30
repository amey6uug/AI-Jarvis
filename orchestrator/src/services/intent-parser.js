const axios = require('axios');
const config = require('../config/loader');
const logger = require('../utils/logger');

class IntentParser {
  constructor() {
    this.provider = config.llm.provider;
    this.apiKey = config.llm.apiKey;
  }

  async parse(text) {
    try {
      if (this.provider === 'openai') {
        return await this.parseWithOpenAI(text);
      } else if (config.llm.localFallback) {
        return this.parseWithRules(text);
      } else {
        throw new Error('No LLM provider configured');
      }
    } catch (error) {
      logger.error('Intent parsing error:', error);
      // Fallback to rule-based parsing
      if (config.llm.localFallback) {
        return this.parseWithRules(text);
      }
      throw error;
    }
  }

  async parseWithOpenAI(text) {
    const prompt = this.buildPrompt(text);
    
    try {
      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: config.llm.model,
          messages: [
            {
              role: 'system',
              content: 'You are a command parser. Convert natural language to structured commands. Respond ONLY with valid JSON.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: config.llm.temperature,
          max_tokens: config.llm.maxTokens
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const content = response.data.choices[0].message.content.trim();
      const parsed = JSON.parse(content);
      
      logger.info('Intent parsed via OpenAI', { text, command: parsed.command });
      return parsed;
    } catch (error) {
      logger.error('OpenAI API error:', error.response?.data || error.message);
      throw error;
    }
  }

  parseWithRules(text) {
    const lower = text.toLowerCase();
    
    // Simple rule-based patterns
    const patterns = [
      {
        regex: /open (https?:\/\/\S+)/,
        handler: (match) => ({
          command: 'open_url',
          args: { url: match[1] },
          confidence: 0.9
        })
      },
      {
        regex: /take (?:a )?screenshot/,
        handler: () => ({
          command: 'screenshot',
          args: { region: 'full' },
          confidence: 0.8
        })
      },
      {
        regex: /(?:launch|open|start|run) (.+)/,
        handler: (match) => ({
          command: 'run_app',
          args: { app_name: match[1].trim() },
          confidence: 0.7
        })
      },
      {
        regex: /type (.+)/,
        handler: (match) => ({
          command: 'type_text',
          args: { text: match[1].trim() },
          confidence: 0.8
        })
      },
      {
        regex: /(?:show|display) (?:a )?notification (.+)/,
        handler: (match) => ({
          command: 'system_notification',
          args: { 
            title: 'Jarvis',
            message: match[1].trim()
          },
          confidence: 0.7
        })
      },
      {
        regex: /(?:get|show|check) (?:system|battery|cpu|ram|disk) (?:info|status)?/,
        handler: () => ({
          command: 'get_system_info',
          args: {},
          confidence: 0.8
        })
      }
    ];

    for (const pattern of patterns) {
      const match = lower.match(pattern.regex);
      if (match) {
        const result = pattern.handler(match);
        logger.info('Intent parsed via rules', { text, command: result.command });
        return result;
      }
    }

    logger.warn('Could not parse intent', { text });
    return {
      command: null,
      confidence: 0,
      suggestions: [
        'Try: "open https://example.com"',
        'Try: "take a screenshot"',
        'Try: "launch notepad"',
        'Try: "type hello world"'
      ]
    };
  }

  buildPrompt(text) {
    return `Parse this command into a structured format:
"${text}"

Available commands:
- open_url: Open a URL. Args: {url: string}
- run_app: Launch an app. Args: {app_name: string}
- screenshot: Take screenshot. Args: {region: "full"|"window"|"selection"}
- type_text: Type text. Args: {text: string, delay_ms?: number}
- system_notification: Show notification. Args: {title: string, message: string, urgency?: "low"|"normal"|"critical"}
- file_info: Get file info. Args: {path: string}
- get_system_info: Get system info. Args: {}
- open_app: Open mobile app. Args: {package: string}
- get_battery: Get battery status. Args: {}
- set_volume: Set volume. Args: {level: number 0-100, stream?: "media"|"ring"|"alarm"}

Respond with JSON only:
{
  "command": "command_name",
  "args": {...},
  "confidence": 0.0-1.0,
  "deviceId": "optional-if-specified"
}

If you cannot parse the command, set command to null and provide suggestions.`;
  }
}

module.exports = IntentParser;
