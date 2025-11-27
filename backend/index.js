const { KendraClient, RetrieveCommand } = require('@aws-sdk/client-kendra');
const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
const { DynamoDBClient, PutItemCommand, ScanCommand } = require('@aws-sdk/client-dynamodb');

const kendra = new KendraClient({});
const bedrock = new BedrockRuntimeClient({});
const dynamodb = new DynamoDBClient({});

const KENDRA_INDEX_ID = process.env.KENDRA_INDEX_ID;
const QUERY_HISTORY_TABLE = process.env.QUERY_HISTORY_TABLE;
const SAMPLE_QUESTIONS_TABLE = process.env.SAMPLE_QUESTIONS_TABLE;

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const path = event.path;
    
    if (path === '/query' && event.httpMethod === 'POST') {
      const { question } = JSON.parse(event.body);
      
      // Retrieve from Kendra using Retrieve API for comprehensive content
      const retrieveCommand = new RetrieveCommand({
        IndexId: KENDRA_INDEX_ID,
        QueryText: question,
        PageSize: 10
      });
      
      const kendraResponse = await kendra.send(retrieveCommand);
      
      // Extract comprehensive content from retrieved documents
      const context = kendraResponse.ResultItems?.map(item => 
        item.Content || item.DocumentExcerpt?.Text || ''
      ).join('\n\n') || '';
      
      if (!context) {
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({
            answer: "I couldn't find relevant information in the documents to answer your question.",
            sources: []
          })
        };
      }

      // Generate response with Bedrock Claude
      const prompt = `Human: Based on the following context from documents, please answer the question comprehensively and accurately.

Context:
${context}

Question: ${question}

Please provide a detailed response based on the context provided. If the context doesn't contain enough information to answer the question, please say so.
Assistant: I'll provide a comprehensive answer based on the document context.`;

      const bedrockCommand = new InvokeModelCommand({
        modelId: 'anthropic.claude-3-sonnet-20240229-v1:0',
        body: JSON.stringify({
          anthropic_version: "bedrock-2023-05-31",
          max_tokens: 4000,
          temperature: 0.1,
          messages: [{ role: "user", content: prompt }]
        }),
        contentType: 'application/json'
      });

      const bedrockResponse = await bedrock.send(bedrockCommand);
      const responseBody = JSON.parse(new TextDecoder().decode(bedrockResponse.body));
      const answer = responseBody.content[0].text;

      // Log query to DynamoDB
      const queryId = crypto.randomUUID();
      await dynamodb.send(new PutItemCommand({
        TableName: QUERY_HISTORY_TABLE,
        Item: {
          queryId: { S: queryId },
          timestamp: { N: Date.now().toString() },
          question: { S: question },
          response: { S: answer }
        }
      }));

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          answer,
          sources: kendraResponse.ResultItems?.map(item => ({
            title: item.DocumentTitle || 'Document',
            excerpt: item.DocumentExcerpt?.Text || ''
          })) || []
        })
      };
    }
    
    if (path === '/samples' && event.httpMethod === 'GET') {
      const scanCommand = new ScanCommand({
        TableName: SAMPLE_QUESTIONS_TABLE
      });
      
      const result = await dynamodb.send(scanCommand);
      const questions = result.Items?.map(item => ({
        id: item.questionId.S,
        question: item.question.S,
        category: item.category?.S || 'General'
      })) || [];

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ questions })
      };
    }

    return {
      statusCode: 404,
      headers,
      body: JSON.stringify({ error: 'Not found' })
    };

  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};
